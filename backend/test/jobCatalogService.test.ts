import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPermanentCatalogPage,
  getSamvidaCatalogPage,
} from '../services/jobCatalogService.ts';

test('Samvida catalog filters before returning distinct 15-item pages', async () => {
  const filters = { showExpiredArchive: true };
  const first = await getSamvidaCatalogPage(0, 15, filters);
  const second = await getSamvidaCatalogPage(15, 15, filters);

  assert.equal(first.items.length, 15);
  assert.equal(second.items.length, 15);
  assert.equal(first.hasMore, true);
  assert.notEqual(first.items[14].id, second.items[0].id);
  assert.equal(new Set([...first.items, ...second.items].map(job => job.id)).size, 30);

  const byState = await getSamvidaCatalogPage(0, 15, {
    ...filters,
    state: 'Uttar Pradesh',
  });
  assert.ok(byState.items.every(job => job.state === 'Uttar Pradesh'));
});

test('Permanent catalog returns later pages without repeating the first page', () => {
  const filters = { showArchived: true };
  const first = getPermanentCatalogPage(0, 15, filters);
  const second = getPermanentCatalogPage(15, 15, filters);

  assert.equal(first.items.length, 15);
  assert.equal(second.items.length, 15);
  assert.equal(first.hasMore, true);
  assert.notEqual(first.items[14].id, second.items[0].id);
  assert.equal(new Set([...first.items, ...second.items].map(job => job.id)).size, 30);
  assert.ok(first.summary && 'states' in first.summary && Array.isArray(first.summary.states));
});
