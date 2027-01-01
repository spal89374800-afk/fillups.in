// API for the standalone `fillupo.in` Sarkari Jobs & Yojana portal that now
// serves every vacancy / sarkari / result / latest-update route. Mounted on the
// existing Jan Seva Express app so both portals share one server / domain.

import { Router } from 'express';
import type { Request, Response } from 'express';
import { INDIA_STATES_AND_UTS } from '../../frontend/jobsPortal/src/data/states';
import { getStoreMode } from '../jobsPortal/catalogStore';
import {
  extractAndValidateOfficialPdf,
  getLastSyncSummary,
  getVerifiedCatalog,
  resolveItemNoticeOnDemand,
  runLiveAutoSync,
  verifyItemPortalUrl
} from '../jobsPortal/verificationEngine';
import { getResolvedNoticeStats } from '../jobsPortal/noticeResolver';
import { getGovernmentNoticeBridgeItems } from '../jobsPortal/governmentNoticeBridge.ts';
import {
  INSTITUTIONAL_HOSPITAL_WATCHLIST,
  OFFICIAL_PORTAL_WATCHLIST
} from '../jobsPortal/officialPortalsRegistry';
import {
  isWalkInOrNoExamItem,
  isZeroFeeItem,
  matchesQualification,
  toListCardItem
} from '../../frontend/jobsPortal/src/utils/itemFilters';

export const jobsPortalRouter = Router();

function isLiveReleaseSplitCategory(cat: string): boolean {
  return cat === 'admit-card' || cat === 'samvida-admit-card' || cat === 'answer-key' || cat === 'result';
}

function isLiveReleasedNotice(item: { category: string; deadlineType?: string; verification?: { autoDiscovered?: boolean } }): boolean {
  if (!isLiveReleaseSplitCategory(item.category)) return true;
  return item.deadlineType === 'fixed' || Boolean(item.verification?.autoDiscovered);
}

jobsPortalRouter.get('/items', (req: Request, res: Response) => {
  const category = typeof req.query.category === 'string' ? req.query.category : 'all';
  const stateSlug = typeof req.query.state === 'string' ? req.query.state : 'all';
  const district = typeof req.query.district === 'string' ? req.query.district : 'all';
  const sector = typeof req.query.sector === 'string' ? req.query.sector : 'all';
  const qualification = typeof req.query.qualification === 'string' ? req.query.qualification : 'all';
  const status = typeof req.query.status === 'string' ? req.query.status : 'all';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const zeroFeeOnly = req.query.zeroFee === '1' || req.query.zeroFee === 'true';
  const walkInOnly = req.query.walkIn === '1' || req.query.walkIn === 'true';
  const sortBy = req.query.sort === 'closing' ? 'closing' : 'latest';
  const rawIds = typeof req.query.ids === 'string' && req.query.ids.trim()
    ? req.query.ids.split(',').map((s) => s.trim()).filter(Boolean)
    : [];
  const savedSet = new Set(rawIds);

  const parsedLimit = typeof req.query.limit === 'string' ? parseInt(req.query.limit, 10) : NaN;
  const parsedOffset = typeof req.query.offset === 'string' ? parseInt(req.query.offset, 10) : 0;
  const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 100) : 15;
  const offset = Number.isFinite(parsedOffset) && parsedOffset >= 0 ? parsedOffset : 0;

  const allVerified = getVerifiedCatalog();

  const categoryActiveCounts: Record<string, number> = {};
  for (const item of allVerified) {
    if (item.lifecycleStatus !== 'closed' && isLiveReleasedNotice(item)) {
      categoryActiveCounts[item.category] = (categoryActiveCounts[item.category] || 0) + 1;
    }
  }

  const stateSchemeCounts: Record<string, number> = {};
  for (const st of INDIA_STATES_AND_UTS) {
    stateSchemeCounts[st.slug] = 0;
  }
  for (const item of allVerified) {
    if (item.category === 'yojna' && item.lifecycleStatus !== 'closed' && stateSchemeCounts[item.stateSlug] !== undefined) {
      stateSchemeCounts[item.stateSlug] += 1;
    }
  }

  const categoryItems = (category !== 'all' ? allVerified.filter((i) => i.category === category) : allVerified).filter(
    (i) => {
      if (isLiveReleaseSplitCategory(category) && status !== 'saved') {
        return isLiveReleasedNotice(i);
      }
      return true;
    }
  );
  const districtSet = new Set<string>();
  const sectorSet = new Set<string>();
  for (const item of categoryItems) {
    if (item.sector) sectorSet.add(item.sector);
    if (stateSlug !== 'all' && item.stateSlug !== stateSlug && item.stateSlug !== 'all-india') continue;
    if (!item.districtsCovered) continue;
    for (const rawPart of item.districtsCovered.split(/[,&/·]+/)) {
      const cleaned = rawPart
        .replace(/^(all\s+\d+\s+districts\s+(of|in)\s+|across\s+)/i, '')
        .replace(/\s*\(.*?\)\s*/g, '')
        .trim();
      if (cleaned.length >= 3 && cleaned.length <= 30 && !/all india|all districts|etc\.?/i.test(cleaned)) {
        districtSet.add(cleaned);
      }
    }
  }
  const availableDistricts = Array.from(districtSet).sort((a, b) => a.localeCompare(b));
  const availableSectors = Array.from(sectorSet).sort((a, b) => a.localeCompare(b));

  const baseItems = categoryItems.filter((item) => {
    if (stateSlug !== 'all') {
      if (stateSlug === 'all-india') {
        if (item.stateSlug !== 'all-india') return false;
      } else if (item.stateSlug !== stateSlug && item.stateSlug !== 'all-india') {
        return false;
      }
    }
    if (district !== 'all') {
      const distHaystack = `${item.districtsCovered || ''} ${item.state}`.toLowerCase();
      if (!distHaystack.includes(district.toLowerCase())) return false;
    }
    if (sector !== 'all' && item.sector !== sector) return false;
    if (!matchesQualification(item, qualification)) return false;
    if (search !== '') {
      const haystack = `${item.title.en} ${item.title.hi} ${item.organization.en} ${item.state} ${item.sector} ${item.qualification} ${item.districtsCovered || ''}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });

  const activeBase = baseItems.filter((i) => i.lifecycleStatus === 'active' || i.lifecycleStatus === 'closing_soon');
  const counts = {
    active: activeBase.length,
    closingSoon: baseItems.filter((i) => i.lifecycleStatus === 'closing_soon').length,
    closed: baseItems.filter((i) => i.lifecycleStatus === 'closed').length,
    saved: savedSet.size > 0 ? baseItems.filter((i) => savedSet.has(i.id)).length : 0,
    zeroFee: activeBase.filter(isZeroFeeItem).length,
    walkInNoExam: activeBase.filter(isWalkInOrNoExamItem).length
  };

  const filtered = baseItems
    .filter((item) => {
      if (status === 'active') {
        if (item.lifecycleStatus !== 'active' && item.lifecycleStatus !== 'closing_soon') return false;
      } else if (status === 'closing_soon') {
        if (item.lifecycleStatus !== 'closing_soon') return false;
      } else if (status === 'closed') {
        if (item.lifecycleStatus !== 'closed') return false;
      } else if (status === 'saved') {
        if (!savedSet.has(item.id)) return false;
      }
      if (zeroFeeOnly && !isZeroFeeItem(item)) return false;
      if (walkInOnly && !isWalkInOrNoExamItem(item)) return false;
      return true;
    })
    .sort((a, b) => {
      if (stateSlug !== 'all' && stateSlug !== 'all-india') {
        if (a.stateSlug === stateSlug && b.stateSlug !== stateSlug) return -1;
        if (b.stateSlug === stateSlug && a.stateSlug !== stateSlug) return 1;
      }
      if (sortBy === 'closing') {
        const da = a.lastDate ? new Date(a.lastDate).getTime() : Number.MAX_SAFE_INTEGER;
        const db = b.lastDate ? new Date(b.lastDate).getTime() : Number.MAX_SAFE_INTEGER;
        return da - db;
      }
      return new Date(b.startDate).getTime() - new Date(a.startDate).getTime();
    });

  res.json({
    items: filtered.slice(offset, offset + limit).map(toListCardItem),
    total: filtered.length,
    offset,
    limit,
    hasMore: offset + Math.min(limit, filtered.length - offset) < filtered.length,
    counts,
    categoryActiveCounts,
    stateSchemeCounts,
    availableDistricts,
    availableSectors,
    summary: getLastSyncSummary()
  });
});

const handlePortalWatchlist = (req: Request, res: Response) => {
  const category = typeof req.query.category === 'string' ? req.query.category : 'all';
  const portals = getVerifiedCatalog()
    .filter((i) => {
      if (!isLiveReleaseSplitCategory(i.category)) return false;
      if (category !== 'all' && i.category !== category) return false;
      return i.lifecycleStatus !== 'closed' && !isLiveReleasedNotice(i);
    })
    .map((i) => ({
      id: i.id,
      slug: i.slug,
      category: i.category,
      title: i.title,
      organization: i.organization,
      state: i.state,
      officialUrl: i.officialUrl,
      applyUrl: i.applyUrl
    }));
  res.json({ count: portals.length, portals });
};
jobsPortalRouter.get('/admit-card-watchlist', handlePortalWatchlist);
jobsPortalRouter.get('/portal-watchlist', handlePortalWatchlist);

jobsPortalRouter.get('/urgent', (_req: Request, res: Response) => {
  const allVerified = getVerifiedCatalog();
  const inWindow = (maxDays: number) => allVerified
    .filter(
      (i) =>
        i.deadlineType === 'fixed' &&
        i.lifecycleStatus !== 'closed' &&
        typeof i.daysRemaining === 'number' &&
        i.daysRemaining >= 0 &&
        i.daysRemaining <= maxDays
    )
    .sort((a, b) => (a.daysRemaining ?? 99) - (b.daysRemaining ?? 99))
    .slice(0, 8)
    .map(toListCardItem);
  res.json({
    within48h: inWindow(2),
    within7d: inWindow(7),
    count48h: allVerified.filter((i) => i.deadlineType === 'fixed' && i.lifecycleStatus !== 'closed' && typeof i.daysRemaining === 'number' && i.daysRemaining >= 0 && i.daysRemaining <= 2).length,
    count7d: allVerified.filter((i) => i.deadlineType === 'fixed' && i.lifecycleStatus !== 'closed' && typeof i.daysRemaining === 'number' && i.daysRemaining >= 0 && i.daysRemaining <= 7).length
  });
});

// Lightweight minimal catalog for edge sitemap / list rendering — 1 tiny payload
// instead of paginating multi-megabyte full card payloads 7 times.
jobsPortalRouter.get('/items-sitemap-index', (_req: Request, res: Response) => {
  const items = getVerifiedCatalog()
    .filter((item) => item.slug && item.category)
    .map((item) => ({
      slug: item.slug,
      category: item.category,
      stateSlug: item.stateSlug || '',
      startDate: item.startDate || '',
      lifecycleStatus: item.lifecycleStatus || 'active',
      title: { en: typeof item.title?.en === 'string' ? item.title.en : '' }
    }));
  res.setHeader('cache-control', 'public, max-age=30, s-maxage=60');
  res.json({ items, total: items.length });
});

jobsPortalRouter.get('/items/:slug', (req: Request, res: Response) => {
  const slug = typeof req.params.slug === 'string' ? req.params.slug : '';
  const allVerified = getVerifiedCatalog();
  const item = allVerified.find((i) => i.slug === slug);
  if (!item) {
    res.status(404).json({ error: 'Item not found' });
    return;
  }
  const relatedItems = allVerified
    .filter(
      (other) =>
        other.id !== item.id &&
        other.lifecycleStatus !== 'closed' &&
        (other.category === item.category || (item.stateSlug !== 'all-india' && other.stateSlug === item.stateSlug))
    )
    .slice(0, 4)
    .map(toListCardItem);
  res.json({ item, relatedItems });
});

jobsPortalRouter.get('/sync-status', (_req: Request, res: Response) => {
  res.json({
    storageMode: getStoreMode(),
    mongoConfigured: Boolean(process.env.MONGODB_URI?.trim()),
    officialNoticeBridgeItems: getGovernmentNoticeBridgeItems().length,
    totalVerifiedCatalogItems: getVerifiedCatalog().length,
    officialNoticeSyncStatusUrl: '/api/public/notices-sync-status',
    summary: getLastSyncSummary()
  });
});

jobsPortalRouter.post('/extract-pdf', async (req: Request, res: Response) => {
  const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  if (!url) {
    res.status(400).json({ ok: false, error: 'Missing official PDF or notice page URL' });
    return;
  }
  const matchContext =
    req.body?.jobTitle || req.body?.advertisementNo || req.body?.category || req.body?.noticeYear
      ? {
          jobTitle: typeof req.body?.jobTitle === 'string' ? req.body.jobTitle.trim() : undefined,
          advertisementNo: typeof req.body?.advertisementNo === 'string' ? req.body.advertisementNo.trim() : undefined,
          category: typeof req.body?.category === 'string' ? req.body.category.trim() : undefined,
          noticeYear: typeof req.body?.noticeYear === 'number' ? req.body.noticeYear : undefined
        }
      : undefined;
  const result = await extractAndValidateOfficialPdf(url, matchContext);
  const statusCode =
    result.ok ||
    result.reason === 'scanned_or_empty_pdf' ||
    result.reason === 'pdf_link_not_found' ||
    result.reason === 'job_mismatch'
      ? 200
      : result.reason === 'domain_not_allowed'
      ? 403
      : result.reason === 'invalid_url'
      ? 400
      : 502;
  res.status(statusCode).json(result);
});

jobsPortalRouter.post('/resolve-notice', async (req: Request, res: Response) => {
  const itemId = typeof req.body?.itemId === 'string' ? req.body.itemId.trim() : '';
  if (!itemId) {
    res.status(400).json({ found: false, kind: 'none', reason: 'missing_item_id' });
    return;
  }
  try {
    res.json(await resolveItemNoticeOnDemand(itemId, { useSearch: true, save: true }));
  } catch {
    res.status(500).json({ found: false, kind: 'none', reason: 'resolver_error' });
  }
});

jobsPortalRouter.get('/notice-stats', (_req: Request, res: Response) => {
  res.json(getResolvedNoticeStats());
});

jobsPortalRouter.post('/sync', async (_req: Request, res: Response) => {
  const result = await runLiveAutoSync();
  res.json({
    storageMode: getStoreMode(),
    items: result.items,
    summary: result.summary,
    states: INDIA_STATES_AND_UTS
  });
});

jobsPortalRouter.get('/watchlist', (_req: Request, res: Response) => {
  res.json({
    totalPortals: OFFICIAL_PORTAL_WATCHLIST.length + INSTITUTIONAL_HOSPITAL_WATCHLIST.length,
    govtPortalsCount: OFFICIAL_PORTAL_WATCHLIST.length,
    institutionalHospitalPortalsCount: INSTITUTIONAL_HOSPITAL_WATCHLIST.length,
    portals: OFFICIAL_PORTAL_WATCHLIST,
    institutionalPortals: INSTITUTIONAL_HOSPITAL_WATCHLIST
  });
});

jobsPortalRouter.get('/verify-url', async (req: Request, res: Response) => {
  const id = typeof req.query.id === 'string' ? req.query.id : '';
  if (!id) {
    res.status(400).json({ error: 'Missing item id' });
    return;
  }
  try {
    res.json(await verifyItemPortalUrl(id));
  } catch {
    res.status(404).json({ error: 'Item not found' });
  }
});
