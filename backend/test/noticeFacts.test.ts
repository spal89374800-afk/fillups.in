import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findAgeLimitFromText,
  findApplicationFeeFromText,
  findApplicationStartDateFromText,
  findLastDateFromText,
  findQualificationFromText,
  findVacancyCountFromText,
  parseNoticeDate,
  parseNoticeFacts,
  pickOfficialLinksFromAnnotations
} from '../../shared/noticeFacts.mjs';

test('extracts only explicitly written vacancy counts', () => {
  assert.equal(findVacancyCountFromText('Total vacancies: 1,200'), 1200);
  assert.equal(findVacancyCountFromText('Total no. of posts - 45'), 45);
  assert.equal(findVacancyCountFromText('Recruitment notice with no count'), undefined);
  assert.equal(findVacancyCountFromText('The total is 6863 in a table'), undefined);
});

test('extracts qualification, age and fee from labelled notice text', () => {
  const text = [
    'Educational Qualification: B.Sc Nursing / GNM from a recognised institute.',
    'Age limit: 18 to 40 years as on 01/01/2027. Age relaxation as per rules.',
    'Application Fee: Rs. 500 for General and Rs. 250 for SC/ST candidates.',
    'Online application starts on 01/07/2026 and last date to apply: 31/07/2026.',
    'Apply online at https://health.gov.in/apply'
  ].join('\n');

  assert.match(findQualificationFromText(text) || '', /B\.Sc Nursing/);
  assert.match(findAgeLimitFromText(text) || '', /18 to 40 years/);
  assert.match(findApplicationFeeFromText(text) || '', /Rs\. 500/);
  assert.equal(findApplicationStartDateFromText(text)?.toISOString(), '2026-07-01T18:29:59.999Z');
  assert.equal(findLastDateFromText(text)?.toISOString(), '2026-07-31T18:29:59.999Z');
});

test('does not invent missing fields', () => {
  const facts = parseNoticeFacts('Provisional answer key notice. Check the official website.');
  assert.equal(facts.vacancyCount, undefined);
  assert.equal(facts.qualification, undefined);
  assert.equal(facts.ageLimit, undefined);
  assert.equal(facts.applicationFee, undefined);
  assert.equal(facts.lastDate, undefined);
});

test('rejects broken PDF glyphs and vague fee/age text', () => {
  assert.equal(findAgeLimitFromText('Age limit 1'), undefined);
  assert.equal(findAgeLimitFromText('Examination held in 2025-26 session'), undefined);
  assert.equal(findApplicationFeeFromText('Application fee will be charged from the candidates of these subjects.'), undefined);
  assert.equal(findQualificationFromText('Qualification \uFFFD\uFFFD\uFFFD 1 of 39 (To be uploaded)'), undefined);
  assert.equal(findAgeLimitFromText('Age limit: 18-27 yrs'), '18 to 27 years');
  assert.equal(findAgeLimitFromText('Age as on the last date of application; engaged on contract for a period of 2 years'), undefined);
  assert.equal(findAgeLimitFromText('Age relaxation is applicable as per rules for a period of 2 years'), undefined);
});

test('reads real SSC-style recruitment wording', () => {
  const text = [
    '2. Vacancies: 2.1 Tentative vacancies: There are approx. 2536 tentative vacancies.',
    '5. Age Limit (As on 01-08-2026): Age limit for the posts is 18-27 years.',
    'Educational Qualifications (As on 07-10-2026): 8.1 For Data Entry Operator (DEO): 12th Standard pass in Science stream with Mathematics as a subject from a recognized Board or equivalent.',
    'Application Fee: 10.1 Fee payable: Rs 100/- (Rs one hundred only). 10.2 Women candidates are exempted from payment of fee.'
  ].join('\n');

  assert.equal(findVacancyCountFromText(text), 2536);
  assert.equal(findAgeLimitFromText(text), '18 to 27 years');
  assert.equal(findQualificationFromText(text), '12th Standard pass in Science stream with Mathematics as a subject from a recognized Board or equivalent');
  assert.equal(findApplicationFeeFromText(text), 'Rs 100/- (Rs one hundred only)');
});

test('does not mistake a recruitment year for a vacancy count', () => {
  assert.equal(findVacancyCountFromText('Tentative vacancies for the recruitment year, 2026 are as follows'), undefined);
  assert.equal(findVacancyCountFromText('Tentative Vacancies: 1748 (One Thousand Seven Hundred Forty-Eight)'), 1748);
  assert.equal(findVacancyCountFromText('Total no. of posts: 2,026'), 2026);
  assert.equal(findQualificationFromText('Qualification: Graduation & Above Level) from 16.09.2026 to 26.09.2026 in the Computer Based Examination Mode'), undefined);
});

test('parses common Indian date formats', () => {
  assert.equal(parseNoticeDate('31/07/2026')?.toISOString(), '2026-07-31T18:29:59.999Z');
  assert.equal(parseNoticeDate('31-07-2026')?.toISOString(), '2026-07-31T18:29:59.999Z');
  assert.equal(parseNoticeDate('31 July 2026')?.toISOString(), '2026-07-31T18:29:59.999Z');
  assert.equal(parseNoticeDate('not a date'), undefined);
});

test('picks only official application and syllabus links from PDF annotations', () => {
  const links = pickOfficialLinksFromAnnotations([
    { url: 'https://health.gov.in/apply/staff-nurse' },
    { url: 'https://health.gov.in/syllabus/staff-nurse.pdf' },
    { url: 'https://external.example/apply' },
    { url: 'mailto:help@health.gov.in' }
  ]);
  assert.equal(links.applicationUrl, 'https://health.gov.in/apply/staff-nurse');
  assert.equal(links.syllabusUrl, 'https://health.gov.in/syllabus/staff-nurse.pdf');
});
