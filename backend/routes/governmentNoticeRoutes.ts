import { randomUUID, timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import { getAdminToken } from '../env.ts';
import { isMongoConnected } from '../config/db.ts';
import {
  GovernmentNoticeModel,
  GovernmentNoticeSourceModel
} from '../models/index.ts';
import { getGovernmentNoticeBridgeItems } from '../jobsPortal/governmentNoticeBridge.ts';
import {
  GOVERNMENT_NOTICE_CATEGORIES,
  isOfficialGovernmentUrl,
  listGovernmentNotices,
  getGovernmentNoticeBySlug,
  syncGovernmentNoticeSources
} from '../services/governmentNoticeService.ts';

export const governmentNoticeRouter = Router();

function adminTokenMatches(provided: string, expected: string): boolean {
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  return providedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(providedBuffer, expectedBuffer);
}

function requireNoticeAdmin(req: import('express').Request, res: import('express').Response): boolean {
  const expected = getAdminToken();
  if (!expected) {
    res.status(503).json({ success: false, error: 'Admin updates are not configured. Set ADMIN_TOKEN on the server.' });
    return false;
  }
  const header = req.headers['x-admin-token'];
  const provided = (Array.isArray(header) ? header[0] : header) || req.body?.adminToken || '';
  if (typeof provided !== 'string' || !adminTokenMatches(provided.trim(), expected)) {
    res.status(401).json({ success: false, error: 'Invalid admin token.' });
    return false;
  }
  return true;
}

governmentNoticeRouter.get('/public/notices', async (req, res) => {
  try {
    const result = await listGovernmentNotices({
      state: typeof req.query.state === 'string' ? req.query.state.trim().slice(0, 80) : undefined,
      category: typeof req.query.category === 'string' ? req.query.category.trim() : undefined,
      query: typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : undefined,
      samvida: req.query.samvida === '1' || req.query.samvida === 'true',
      limit: Number(req.query.limit) || 50
    });
    res.json({ success: true, count: result.notices.length, ...result });
  } catch (error) {
    console.error('[government-notices] Public list failed:', error);
    res.status(isMongoConnected() ? 500 : 503).json({
      success: false,
      error: isMongoConnected() ? 'Could not load government notices.' : 'Government notices are temporarily unavailable.'
    });
  }
});

// Public, read-only sync health: real per-source lastSyncedAt timestamps and the
// number of live official notices currently bridged into /api/items + sitemap.
governmentNoticeRouter.get('/public/notices-sync-status', async (_req, res) => {
  try {
    if (!isMongoConnected()) {
      return res.status(503).json({ success: false, error: 'MongoDB not connected.' });
    }
    const now = new Date();
    const [sources, publishedActive] = await Promise.all([
      GovernmentNoticeSourceModel.find()
        .sort({ lastSyncedAt: -1 })
        .select('id name lastSyncedAt lastItemCount lastSyncError enabled')
        .lean(),
      GovernmentNoticeModel.countDocuments({
        status: 'published',
        $or: [{ lastDate: { $exists: false } }, { lastDate: null }, { lastDate: { $gt: now } }]
      })
    ]);
    res.setHeader('cache-control', 'no-store');
    res.json({
      success: true,
      serverTime: now.toISOString(),
      mongoConnected: true,
      publishedActiveInMongo: publishedActive,
      bridgedIntoPortalCatalog: getGovernmentNoticeBridgeItems().length,
      sources: sources.map((s: any) => ({
        id: s.id,
        name: s.name,
        lastSyncedAt: s.lastSyncedAt ? new Date(s.lastSyncedAt).toISOString() : null,
        lastItemCount: s.lastItemCount ?? null,
        hasError: Boolean(s.lastSyncError),
        enabled: s.enabled !== false
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Status query failed' });
  }
});

governmentNoticeRouter.get('/public/notices/:slug', async (req, res) => {
  try {
    const result = await getGovernmentNoticeBySlug(req.params.slug);
    if (result.expired) {
      return res.status(410).json({ success: false, expired: true, error: 'This notice has expired.' });
    }
    if (!result.notice) {
      return res.status(404).json({ success: false, error: 'Government notice not found.' });
    }
    res.json({ success: true, notice: result.notice });
  } catch (error) {
    console.error('[government-notices] Public detail failed:', error);
    res.status(isMongoConnected() ? 500 : 503).json({
      success: false,
      error: isMongoConnected() ? 'Could not load this government notice.' : 'Government notices are temporarily unavailable.'
    });
  }
});

governmentNoticeRouter.get('/admin/government-updates/sources', async (req, res) => {
  if (!requireNoticeAdmin(req, res)) return;
  if (!isMongoConnected()) {
    return res.status(503).json({ success: false, error: 'Source management requires a connected MongoDB database.' });
  }
  try {
    const sources = await GovernmentNoticeSourceModel.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, sources });
  } catch (error) {
    console.error('[government-notices] Admin source list failed:', error);
    res.status(500).json({ success: false, error: 'Could not load government notice sources.' });
  }
});

governmentNoticeRouter.post('/admin/government-updates/sources', async (req, res) => {
  if (!requireNoticeAdmin(req, res)) return;
  if (!isMongoConnected()) {
    return res.status(503).json({ success: false, error: 'Source management requires a connected MongoDB database.' });
  }
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 100) : '';
  const feedUrl = typeof req.body?.feedUrl === 'string' ? req.body.feedUrl.trim() : '';
  const category = typeof req.body?.category === 'string' ? req.body.category : '';
  const state = typeof req.body?.state === 'string' ? req.body.state.trim().slice(0, 80) : '';
  if (!name || !state || !feedUrl || !GOVERNMENT_NOTICE_CATEGORIES.includes(category as typeof GOVERNMENT_NOTICE_CATEGORIES[number])) {
    return res.status(400).json({ success: false, error: 'Name, official feed URL, category, and state are required.' });
  }
  if (feedUrl.length > 2000 || !isOfficialGovernmentUrl(feedUrl)) {
    return res.status(400).json({
      success: false,
      error: 'Use an HTTPS RSS, Atom, or JSON feed hosted on an official .gov.in, .nic.in, .gov, or .ac.in domain.'
    });
  }
  try {
    const existing = await GovernmentNoticeSourceModel.findOne({ feedUrl }).lean();
    if (existing) {
      return res.status(409).json({ success: false, error: 'This feed is already configured.' });
    }
    const source = await GovernmentNoticeSourceModel.create({
      id: randomUUID(),
      name,
      feedUrl,
      category,
      state,
      active: true
    });
    res.status(201).json({ success: true, source });
  } catch (error) {
    console.error('[government-notices] Admin source creation failed:', error);
    res.status(500).json({ success: false, error: 'Could not save this government notice source.' });
  }
});

governmentNoticeRouter.delete('/admin/government-updates/sources/:id', async (req, res) => {
  if (!requireNoticeAdmin(req, res)) return;
  if (!isMongoConnected()) {
    return res.status(503).json({ success: false, error: 'Source management requires a connected MongoDB database.' });
  }
  try {
    const result = await GovernmentNoticeSourceModel.deleteOne({ id: req.params.id });
    if (!result.deletedCount) return res.status(404).json({ success: false, error: 'Source not found.' });
    res.json({ success: true });
  } catch (error) {
    console.error('[government-notices] Admin source deletion failed:', error);
    res.status(500).json({ success: false, error: 'Could not remove this source.' });
  }
});

governmentNoticeRouter.post('/admin/government-updates/sync', async (req, res) => {
  if (!requireNoticeAdmin(req, res)) return;
  try {
    const result = await syncGovernmentNoticeSources();
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('[government-notices] Manual sync failed:', error);
    res.status(isMongoConnected() ? 500 : 503).json({
      success: false,
      error: error instanceof Error ? error.message : 'Could not sync government notices.'
    });
  }
});

