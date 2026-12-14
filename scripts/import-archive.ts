/**
 * Imports the curated archive content (scripts/archive-content.json) into the
 * GovernmentNotice collection.
 *
 * - Only official HTTPS links are stored (the JSON was already filtered).
 * - Previous archive imports are removed first, so re-running is safe.
 * - Live NTA/SSC/state notices are never touched.
 *
 * Usage: npx tsx scripts/import-archive.ts
 */
import '../backend/env.ts';
import { readFileSync } from 'node:fs';
import { connectDB, isMongoConnected } from '../backend/config/db.ts';
import { GovernmentNoticeModel } from '../backend/models/index.ts';
import { canonicalState } from '../shared/states.mjs';

interface ArchiveItem {
  archiveId: string;
  sourceKey: string;
  slug: string;
  title: string;
  titleHi?: string;
  description?: string;
  descriptionHi?: string;
  category: 'job' | 'result' | 'admit-card' | 'exam' | 'admission' | 'scholarship';
  state: string;
  sourceName: string;
  sourceUrl: string;
  websiteUrl?: string;
  applyUrl: string;
  applicationUrl?: string;
  syllabusUrl?: string;
  vacancyCount?: number;
  qualification?: string;
  ageLimit?: string;
  applicationFee?: string;
  applicationStartDate?: string;
  publishedAt?: string;
  lastDate?: string;
  samvida?: boolean;
}

const data = JSON.parse(readFileSync('scripts/archive-content.json', 'utf8')) as {
  items: ArchiveItem[];
};

await connectDB();
if (!isMongoConnected()) throw new Error('MongoDB connection is required.');

const removed = await GovernmentNoticeModel.deleteMany({ sourceKey: /^archive:/ });
console.log(`[archive] removed previous archive notices: ${removed.deletedCount || 0}`);

// Do not publish the same notice twice when a live source already carries it.
const normalize = (value: unknown) => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const existing = await GovernmentNoticeModel.find({ sourceKey: { $not: /^archive:/ } }).lean();
const seen = new Set((existing as Array<Record<string, any>>).map(notice =>
  `${notice.category}|${normalize(notice.state)}|${normalize(notice.title)}`
));

let imported = 0;
let skippedDuplicates = 0;
for (const item of data.items) {
  const key = `${item.category}|${normalize(item.state)}|${normalize(item.title)}`;
  if (seen.has(key)) {
    skippedDuplicates++;
    continue;
  }
  const set: Record<string, unknown> = {
    slug: item.slug,
    title: item.title,
    description: item.description || '',
    category: item.category,
    state: canonicalState(item.state),
    sourceName: item.sourceName || 'Official source',
    sourceUrl: item.sourceUrl,
    applyUrl: item.applyUrl,
    samvida: Boolean(item.samvida),
    status: 'published'
  };
  if (item.titleHi) set.titleHi = item.titleHi;
  if (item.descriptionHi) set.descriptionHi = item.descriptionHi;
  if (item.websiteUrl) set.websiteUrl = item.websiteUrl;
  if (item.applicationUrl) set.applicationUrl = item.applicationUrl;
  if (item.syllabusUrl) set.syllabusUrl = item.syllabusUrl;
  if (item.vacancyCount) set.vacancyCount = item.vacancyCount;
  if (item.qualification) set.qualification = item.qualification;
  if (item.ageLimit) set.ageLimit = item.ageLimit;
  if (item.applicationFee) set.applicationFee = item.applicationFee;
  if (item.applicationStartDate) set.applicationStartDate = new Date(item.applicationStartDate);
  if (item.publishedAt) set.publishedAt = new Date(item.publishedAt);
  if (item.lastDate) set.lastDate = new Date(item.lastDate);

  await GovernmentNoticeModel.updateOne(
    { sourceKey: item.sourceKey },
    { $set: set, $setOnInsert: { id: item.archiveId } },
    { upsert: true }
  );
  seen.add(key);
  imported++;
}

console.log(`[archive] imported ${imported} notices; skipped ${skippedDuplicates} duplicates from ${data.items.length} archive items.`);
process.exit(0);
