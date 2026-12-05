import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../index.ts';

const originalFetch = globalThis.fetch;

function runWorker(url: string): Promise<Response> {
  return worker.fetch(
    new Request(url),
    {},
    { waitUntil: () => undefined }
  );
}

test('government updates index renders official-feed notices and filters', async () => {
  globalThis.fetch = async input => {
    assert.match(String(input), /\/api\/public\/notices\?/);
    assert.match(String(input), /state=Rajasthan/);
    assert.match(String(input), /category=job/);
    return Response.json({
      success: true,
      states: ['Rajasthan'],
      notices: [{
        slug: 'rsmssb-recruitment-a1234567',
        title: 'RSMSSB Recruitment',
        description: 'Official recruitment notice.',
        category: 'job',
        state: 'Rajasthan',
        sourceName: 'RSMSSB',
        applyUrl: 'https://rsmssb.rajasthan.gov.in/apply',
        lastDate: '2026-12-20T18:29:59.999Z'
      }]
    });
  };
  try {
    const response = await runWorker('https://fillupo.in/updates?state=Rajasthan&category=job');
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.match(response.headers.get('x-worker') || '', /HIT/);
    assert.match(html, /RSMSSB Recruitment/);
    assert.match(html, /name="state"/);
    assert.match(html, /\/updates\/rsmssb-recruitment-a1234567/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('expired notice details return 410 and are not indexable', async () => {
  globalThis.fetch = async () => Response.json({
    success: false,
    expired: true,
    error: 'This notice has expired.'
  }, { status: 410 });
  try {
    const response = await runWorker('https://fillupo.in/updates/expired-notice-a1234567');
    const html = await response.text();
    assert.equal(response.status, 410);
    assert.match(html, /noindex, nofollow/);
    assert.match(html, /This notice has expired/);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('unavailable notice API returns a visible 503 rather than an empty success page', async () => {
  globalThis.fetch = async () => new Response('Unavailable', { status: 503 });
  try {
    const response = await runWorker('https://fillupo.in/updates');
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
