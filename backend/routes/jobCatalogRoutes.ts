import { Router } from 'express';
import {
  findSamvidaCatalogJob,
  getPermanentCatalogPage,
  getSamvidaCatalogPage,
} from '../services/jobCatalogService.ts';

export const jobCatalogRouter = Router();

function numberParam(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : fallback;
}

function booleanParam(value: unknown): boolean {
  return value === '1' || value === 'true';
}

function savedIdsParam(value: unknown): string[] {
  if (typeof value !== 'string' || value.length > 10_000) return [];
  return value.split(',').filter(Boolean).slice(0, 500);
}

jobCatalogRouter.get('/catalog/samvida', async (req, res, next) => {
  const offset = numberParam(req.query.offset, 0);
  const limit = Math.min(Math.max(numberParam(req.query.limit, 15), 1), 15);
  try {
  const page = await getSamvidaCatalogPage(offset, limit, {
    query: typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : undefined,
    state: typeof req.query.state === 'string' ? req.query.state.slice(0, 80) : undefined,
    sector: typeof req.query.sector === 'string' ? req.query.sector.slice(0, 80) : undefined,
    qualification: typeof req.query.qualification === 'string' ? req.query.qualification.slice(0, 80) : undefined,
    district: typeof req.query.district === 'string' ? req.query.district.slice(0, 80) : undefined,
    quickListMode: req.query.quickListMode === 'saved' || req.query.quickListMode === 'closing-soon'
      ? req.query.quickListMode
      : 'all',
    savedIds: savedIdsParam(req.query.savedIds),
    zeroFeeOnly: booleanParam(req.query.zeroFeeOnly),
    walkInOnly: booleanParam(req.query.walkInOnly),
    showExpiredArchive: booleanParam(req.query.showExpiredArchive),
    sortMode: req.query.sortMode === 'closing-soon' ||
      req.query.sortMode === 'highest-salary' ||
      req.query.sortMode === 'most-vacancies'
      ? req.query.sortMode
      : 'default',
  });
  res.json({ success: true, ...page });
  } catch (error) {
    next(error);
  }
});

jobCatalogRouter.get('/catalog/permanent', (req, res) => {
  const offset = numberParam(req.query.offset, 0);
  const limit = Math.min(Math.max(numberParam(req.query.limit, 15), 1), 15);
  const page = getPermanentCatalogPage(offset, limit, {
    query: typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : undefined,
    regionScope: req.query.regionScope === 'central' ||
      req.query.regionScope === 'state' ||
      req.query.regionScope === 'ut'
      ? req.query.regionScope
      : 'all',
    category: typeof req.query.category === 'string' ? req.query.category.slice(0, 80) : 'all',
    state: typeof req.query.state === 'string' ? req.query.state.slice(0, 80) : 'All',
    qualification: typeof req.query.qualification === 'string' ? req.query.qualification.slice(0, 80) : 'All',
    latestOnly: booleanParam(req.query.latestOnly),
    showArchived: booleanParam(req.query.showArchived),
  });
  res.json({ success: true, ...page });
});

jobCatalogRouter.get('/catalog/samvida/:slug', async (req, res, next) => {
  try {
    const job = await findSamvidaCatalogJob(req.params.slug);
    if (!job) return res.status(404).json({ success: false, error: 'Vacancy not found.' });
    res.json({ success: true, job });
  } catch (error) {
    next(error);
  }
});
