import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BUILT_IN_GOVERNMENT_NOTICE_SOURCES,
  categorizeGovernmentNotice,
  findVacancyCount,
  isDirectPdfUrl,
  isOfficialGovernmentUrl,
  isSamvidaNotice,
  officialHomepageUrl,
  parseBsscNoticeBoardHtml,
  parseGovernmentFeed,
  parseNhmMpVacancyHtml,
  parseNtaNoticeBoardHtml,
  parseShsBiharAdvertisementHtml,
  parseSscNoticeBoardPage,
  parseUppbpbNoticeJson,
  transliterateDevanagari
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

test('reads optional English summary fields only when the feed provides them', () => {
  const items = parseGovernmentFeed(JSON.stringify({
    items: [{
      title: 'Contractual Staff Nurse recruitment',
      url: 'https://health.gov.in/notices/staff-nurse.pdf',
      application_url: 'https://health.gov.in/apply/staff-nurse',
      qualification: 'B.Sc Nursing / GNM',
      age_limit: '18-40 years',
      application_fee: 'No fee',
      application_start_date: '2026-07-01',
      last_date: '2026-07-12'
    }]
  }), 'application/json');

  assert.equal(items[0].applicationUrl, 'https://health.gov.in/apply/staff-nurse');
  assert.equal(items[0].qualification, 'B.Sc Nursing / GNM');
  assert.equal(items[0].ageLimit, '18-40 years');
  assert.equal(items[0].applicationFee, 'No fee');
  assert.equal(items[0].applicationStartDate?.toISOString(), '2026-07-01T18:29:59.999Z');
  assert.equal(isDirectPdfUrl(items[0].link), true);
  assert.equal(isDirectPdfUrl('https://health.gov.in/notices/staff-nurse'), false);
  assert.equal(isDirectPdfUrl('https://health.gov.in/notice.pdf?download=1'), true);
});

test('only accepts official HTTPS feed domains', () => {
  assert.equal(isOfficialGovernmentUrl('https://ssc.gov.in/feeds/notices.xml'), true);
  assert.equal(isOfficialGovernmentUrl('http://ssc.gov.in/feeds/notices.xml'), false);
  assert.equal(isOfficialGovernmentUrl('https://example.com/feed.xml'), false);
  assert.equal(isOfficialGovernmentUrl('https://user:pass@ssc.gov.in/feed.xml'), false);
});

test('parses NTA notice-board rows and links only to official NTA notices', () => {
  const items = parseNtaNoticeBoardHtml(`
    <table>
      <tr><th>#</th><th>Notice Title</th><th>Attachment</th></tr>
      <tr><td>1</td><td>Application update &#8211; last date to apply: 30/06/2026</td>
        <td><a href="/Download/Notice/update.pdf">Read More</a></td></tr>
      <tr><td>2</td><td>External link</td><td><a href="https://example.com/notice">Read More</a></td></tr>
    </table>`);

  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Application update – last date to apply: 30/06/2026');
  assert.equal(items[0].link, 'https://nta.ac.in/Download/Notice/update.pdf');
  assert.equal(items[0].lastDate?.toISOString(), '2026-06-30T18:29:59.999Z');
  assert.equal(BUILT_IN_GOVERNMENT_NOTICE_SOURCES[0].id, 'nta-notice-board');
  assert.equal(BUILT_IN_GOVERNMENT_NOTICE_SOURCES[0].format, 'nta-notice-board');
  assert.equal(isOfficialGovernmentUrl(BUILT_IN_GOVERNMENT_NOTICE_SOURCES[0].feedUrl), true);
  assert.throws(() => parseNtaNoticeBoardHtml('<html><body>Changed page</body></html>'), /No linked notices/);
});

test('parses SSC notice API records and rejects non-official notice links', () => {
  const { items, recordCount } = parseSscNoticeBoardPage(JSON.stringify({
    data: [
      {
        headline: 'SSC recruitment notice',
        redirectUrl: 'https://external.example/notice',
        createdAt: '2026-12-04T11:59:34.503Z',
        attachments: [{ path: 'uploads\\\\masterData\\\\NoticeBoards\\\\notice.pdf' }]
      },
      {
        headline: 'External-only notice',
        redirectUrl: 'https://external.example/notice',
        attachments: []
      }
    ]
  }));

  assert.equal(recordCount, 2);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'SSC recruitment notice');
  assert.equal(items[0].link, 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/notice.pdf');
  assert.equal(items[0].publishedAt?.toISOString(), '2026-12-04T11:59:34.503Z');
  assert.equal(BUILT_IN_GOVERNMENT_NOTICE_SOURCES[1].id, 'ssc-notice-board');
});

test('groups official notices into the correct home-screen card', () => {
  assert.equal(categorizeGovernmentNotice('SSC GD Constable Recruitment 2026 - 39481 posts'), 'job');
  assert.equal(categorizeGovernmentNotice('Combined Graduate Level Examination 2026 Result'), 'result');
  assert.equal(categorizeGovernmentNotice('Admit Card for Tier-I Examination'), 'admit-card');
  assert.equal(categorizeGovernmentNotice('City of Examination and Admission Certificate'), 'admit-card');
  assert.equal(categorizeGovernmentNotice('National Scholarship Portal applications'), 'scholarship');
  assert.equal(categorizeGovernmentNotice('Central universities admission counselling'), 'admission');
  assert.equal(categorizeGovernmentNotice('Corrigendum to examination notice'), 'exam');
});

test('reads total posts only when the notice states it', () => {
  assert.equal(findVacancyCount('SSC GD Constable 2026 - 39,481 posts'), 39481);
  assert.equal(findVacancyCount('Total vacancies: 120'), 120);
  assert.equal(findVacancyCount('Recruitment notice with no count'), undefined);
});

test('tags samvida and contractual notices without changing their category', () => {
  assert.equal(isSamvidaNotice('Engagement of Office Assistant at NTA on contractual basis'), true);
  assert.equal(isSamvidaNotice('Filling up 04 ex-cadre posts on deputation basis'), true);
  assert.equal(isSamvidaNotice('Samvida Shikshak recruitment 2026'), true);
  assert.equal(isSamvidaNotice('Walk-in interview for guest faculty'), true);
  assert.equal(isSamvidaNotice('SSC GD Constable recruitment 2026'), false);
  assert.equal(categorizeGovernmentNotice('Engagement of Office Assistant on contractual basis'), 'job');
});

test('turns feed and API URLs into human official homepages', () => {
  assert.equal(officialHomepageUrl('https://ssc.gov.in/api/general-website/portal/notice-boards'), 'https://ssc.gov.in/');
  assert.equal(officialHomepageUrl('https://nta.ac.in/NoticeBoardArchive'), 'https://nta.ac.in/');
  assert.equal(officialHomepageUrl('https://example.com/api/feed'), 'https://example.com/api/feed');
  assert.equal(BUILT_IN_GOVERNMENT_NOTICE_SOURCES[0].websiteUrl, 'https://nta.ac.in/');
  assert.equal(BUILT_IN_GOVERNMENT_NOTICE_SOURCES[1].websiteUrl, 'https://ssc.gov.in/');
});

test('parses the official BSSC notice board and skips third-party links', () => {
  const items = parseBsscNoticeBoardHtml(`
    <table>
      <tr><td>Date</td><td>Adv. No.</td><td>Subject</td></tr>
      <tr><td>01-12-2026</td><td>03/25</td>
        <td><a href="Advertisement/notice.pdf">Download Admit Card for Field Assistant</a></td></tr>
      <tr><td>30-11-2026</td><td>07/25</td>
        <td>Admit card link <a href="https://bsscsteno.cbrt.co.in/login">Login</a></td></tr>
    </table>`);

  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Adv. No. 03/25: Download Admit Card for Field Assistant');
  assert.equal(items[0].link, 'https://bssc.bihar.gov.in/Advertisement/notice.pdf');
  assert.equal(items[0].publishedAt?.toISOString(), '2026-12-01T18:29:59.999Z');
});

test('imports only main SHS Bihar advertisement PDFs', () => {
  const items = parseShsBiharAdvertisementHtml(`
    <a href="shs/advertisement/1785486104.pdf">WALK-IN-RECRUITMENT FOR SPECIALIST DOCTORS AGAINST ADVT. NO. - 03/2026</a>
    <a href="shs/advertisement/1785486104.pdf">Advertisement</a>
    <a href="shs/advertisement/1768102855.pdf">Result against Advt. No. 10/2025</a>
    <a href="shs/hr/HR POLICY.pdf">WALK-IN-RECRUITMENT HR policy document</a>
    <a href="shs/advertisement/1768102583.pdf">WALK-IN-RECRUITMENT FOR SPECIALIST DOCTORS AGAINST ADVT. NO. - 01/2026</a>`);

  assert.equal(items.length, 2);
  assert.equal(items[0].title, 'WALK-IN-RECRUITMENT FOR SPECIALIST DOCTORS AGAINST ADVT. NO. - 03/2026');
  assert.equal(items[1].title, 'WALK-IN-RECRUITMENT FOR SPECIALIST DOCTORS AGAINST ADVT. NO. - 01/2026');
  assert.equal(items[0].link, 'https://shs.bihar.gov.in/shs/advertisement/1785486104.pdf');
  assert.equal(items[0].publishedAt?.getUTCFullYear(), 2026);
});

test('parses the NHM Madhya Pradesh vacancy table with its official last date', () => {
  const items = parseNhmMpVacancyHtml(`
    <table>
      <tr><td>#</td><td>Programme</td><td>Notice</td><td>Last date</td></tr>
      <tr><td>1</td><td>NHM-HR</td>
        <td><a href="WebContent/Vacancy/20261208131830410_Staff_Narse.pdf">संविदा स्टाफ नर्स की सूचना</a></td>
        <td>15-12-2026</td></tr>
    </table>`);

  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'NHM-HR: संविदा स्टाफ नर्स की सूचना');
  assert.equal(items[0].link, 'https://nhmmp.gov.in/WebContent/Vacancy/20261208131830410_Staff_Narse.pdf');
  assert.equal(items[0].publishedAt?.toISOString(), '2026-12-08T13:18:30.000Z');
  assert.equal(items[0].lastDate?.toISOString(), '2026-12-15T18:29:59.999Z');
});

test('parses UPPBPB notices and prefers the official uploaded PDF', () => {
  const items = parseUppbpbNoticeJson(JSON.stringify([
    {
      Subject: 'Admit card notice for constable recruitment',
      NoticeDate: '/Date(1791743400000)/',
      fileURL: 'https://admitcards.example.com/login',
      filename: 'VIG 12-10-2026.pdf'
    },
    {
      Subject: 'Official PDF link',
      NoticeDate: '/Date(1791397800000)/',
      fileURL: 'https://uppbpb.gov.in/FilesUploaded/Notice/official.pdf',
      filename: ''
    }
  ]));

  assert.equal(items.length, 2);
  assert.equal(items[0].link, 'https://uppbpb.gov.in/FilesUploaded/Notice/VIG%2012-10-2026.pdf');
  assert.equal(items[0].publishedAt?.toISOString(), '2026-10-11T18:30:00.000Z');
  assert.equal(items[1].link, 'https://uppbpb.gov.in/FilesUploaded/Notice/official.pdf');
});

test('recognises Hindi samvida and result/admit-card wording', () => {
  assert.equal(isSamvidaNotice('संविदा स्टाफ नर्स की ऑनलाईन आवेदन सूचना'), true);
  assert.equal(isSamvidaNotice('अनुबंध के आधार पर नियुक्ति'), true);
  assert.equal(isSamvidaNotice('सीधी भर्ती आरक्षी नागरिक पुलिस'), false);
  assert.equal(categorizeGovernmentNotice('मेरिट सूची पीजीएमओ स्त्री रोग विशेषज्ञ'), 'result');
  assert.equal(categorizeGovernmentNotice('शारीरिक दक्षता परीक्षा के प्रवेश पत्र'), 'admit-card');
  assert.equal(categorizeGovernmentNotice('संविदा स्टाफ नर्स भर्ती 2026'), 'job');
});

test('registers verified state sources for Bihar, Uttar Pradesh, and Madhya Pradesh', () => {
  const byId = new Map(BUILT_IN_GOVERNMENT_NOTICE_SOURCES.map(source => [source.id, source]));
  for (const id of ['bssc-notice-board', 'uppbpb-notice-board', 'shs-bihar-advertisement', 'nhm-mp-vacancy']) {
    const source = byId.get(id);
    assert.ok(source, `${id} should be registered`);
    assert.equal(isOfficialGovernmentUrl(source.feedUrl), true);
    assert.ok(source.websiteUrl && isOfficialGovernmentUrl(source.websiteUrl));
  }
  assert.equal(byId.get('bssc-notice-board')?.state, 'Bihar');
  assert.equal(byId.get('uppbpb-notice-board')?.state, 'Uttar Pradesh');
  assert.equal(byId.get('nhm-mp-vacancy')?.state, 'Madhya Pradesh');
});

test('transliterates Devanagari so Hindi notice URLs stay readable', () => {
  assert.equal(
    transliterateDevanagari('संविदा स्टाफ नर्स भर्ती 2026'),
    'sanvidaa staapha narsa bhartee 2026'
  );
  assert.equal(transliterateDevanagari('मेरिट सूची'), 'merita soochee');
  assert.equal(transliterateDevanagari('उ0प्र0 पुलिस'), 'u0pra0 pulisa');
});
