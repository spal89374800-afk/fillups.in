import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isOfficialGovernmentUrl,
  parseGovernmentFeed
} from '../services/governmentNoticeService.ts';

test('parses RSS entries and labeled application deadlines', () => {
  const items = parseGovernmentFeed(`
    <rss><channel><item>
      <title>Recruitment Notice</title>
      <link>https://department.gov.in/recruitment/notice</link>
      <description><![CDATA[Applications close. Last date to apply: 30/06/2026]]></description>
      <pubDate>Tue, 02 Jun 2026 10:00:00 GMT</pubDate>
    </item></channel></rss>`, 'application/rss+xml');

  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Recruitment Notice');
  assert.equal(items[0].link, 'https://department.gov.in/recruitment/notice');
  assert.equal(items[0].lastDate?.toISOString(), '2026-06-30T18:29:59.999Z');
});

test('parses Atom links and JSON feed deadlines', () => {
  const atomItems = parseGovernmentFeed(`
    <feed><entry>
      <title>Exam notification</title>
      <link rel="alternate" href="https://exam.nic.in/notice"/>
      <summary>Details are on the official website.</summary>
    </entry></feed>`, 'application/atom+xml');
  const jsonItems = parseGovernmentFeed(JSON.stringify({
    items: [{
      title: 'Scholarship application',
      url: 'https://scholarship.gov.in/apply',
      syllabus_url: 'https://scholarship.gov.in/documents/official-guidelines.pdf',
      lastDate: '2026-07-12'
    }]
  }), 'application/json');

  assert.equal(atomItems[0].link, 'https://exam.nic.in/notice');
  assert.equal(jsonItems[0].lastDate?.toISOString(), '2026-07-12T18:29:59.999Z');
  assert.equal(jsonItems[0].syllabusUrl, 'https://scholarship.gov.in/documents/official-guidelines.pdf');
});

test('only accepts official HTTPS feed domains', () => {
  assert.equal(isOfficialGovernmentUrl('https://ssc.gov.in/feeds/notices.xml'), true);
  assert.equal(isOfficialGovernmentUrl('http://ssc.gov.in/feeds/notices.xml'), false);
  assert.equal(isOfficialGovernmentUrl('https://example.com/feed.xml'), false);
  assert.equal(isOfficialGovernmentUrl('https://user:pass@ssc.gov.in/feed.xml'), false);
});
