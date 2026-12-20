import { PortalItem } from '../types';

export function isZeroFeeItem(item: PortalItem): boolean {
  const feeStr = `${item.fee} ${item.feeBreakdown?.general || ''} ${item.feeBreakdown?.scSt || ''} ${
    item.feeBreakdown?.femalePwbd || ''
  }`;
  return /(₹\s*0\b|\brs\.?\s*0\b|\bnil\b|\bfree\b|exempted|कोई शुल्क नहीं)/i.test(feeStr);
}

export function isWalkInOrNoExamItem(item: PortalItem): boolean {
  const text = `${item.examOrInterviewDate || ''} ${item.description.en} ${item.benefits.en} ${
    (item.selectionProcess?.en || []).join(' ')
  }`;
  return /(walk-in|walk in|no exam|no written exam|merit list|merit-based|direct merit|interview only|direct selection|document verification|without exam|year-round|continuous)/i.test(
    text
  );
}

export function matchesQualification(item: PortalItem, filter: string): boolean {
  if (!filter || filter === 'all') return true;
  const text = `${item.qualification} ${(item.postBreakdown || [])
    .map((p) => `${p.postName} ${p.qualification}`)
    .join(' ')}`.toLowerCase();
  if (filter === '10th') return /(10th|8th|matric|high school|ssc pass)/i.test(text);
  if (filter === '12th') return /(12th|10\+2|intermediate|higher secondary)/i.test(text);
  if (filter === 'iti-diploma') return /(iti|diploma|polytechnic|ncvt|scvt|dmlt|d\.pharma|trade)/i.test(text);
  if (filter === 'medical-nursing') {
    return /(mbbs|md|ms|nursing|gnm|anm|cho|paramedical|pharmacist|medical|doctor|ayush|bams|health)/i.test(text);
  }
  if (filter === 'graduate') return /(graduate|graduation|bachelor|b\.a|b\.sc|b\.com|b\.tech|b\.e|llb|bba|bca)/i.test(text);
  if (filter === 'pg-tech') return /(post.?grad|master|m\.sc|m\.a|m\.tech|mba|mca|ph\.?d|b\.tech|b\.e|eng)/i.test(text);
  return true;
}

export function toListCardItem(item: PortalItem): PortalItem {
  return {
    id: item.id,
    category: item.category,
    sectorTheme: item.sectorTheme,
    securityTrack: item.securityTrack,
    institutionType: item.institutionType,
    advertisementNo: item.advertisementNo,
    title: item.title,
    organization: item.organization,
    state: item.state,
    stateSlug: item.stateSlug,
    sector: item.sector,
    qualification: item.qualification,
    ageLimit: item.ageLimit,
    deadlineType: item.deadlineType,
    startDate: item.startDate,
    lastDate: item.lastDate,
    noticeYear: item.noticeYear,
    districtsCovered: item.districtsCovered,
    description: item.description,
    benefits: item.benefits,
    salaryDetails: item.salaryDetails,
    salaryBreakdown: item.salaryBreakdown
      ? {
          basicPay: '',
          allowances: '',
          deductions: '',
          netInHand: item.salaryBreakdown.netInHand
        }
      : undefined,
    eligibility: { en: [], hi: [] },
    documentsRequired: { en: [], hi: [] },
    applyUrl: item.applyUrl,
    otrUrl: item.otrUrl,
    officialUrl: item.officialUrl,
    notificationPdfUrl: item.notificationPdfUrl,
    slug: item.slug,
    totalPosts: item.totalPosts,
    fee: item.fee,
    imageUrl: item.imageUrl,
    lifecycleStatus: item.lifecycleStatus,
    daysRemaining: item.daysRemaining,
    verification: item.verification
      ? {
          level1SourceDomain: item.verification.level1SourceDomain,
          level2DateSanity: item.verification.level2DateSanity,
          level3PortalReachable: item.verification.level3PortalReachable,
          level4YearSanityPass: item.verification.level4YearSanityPass,
          verifiedAt: item.verification.verifiedAt,
          note: '',
          securityTrack: item.verification.securityTrack,
          zeroMiddlemanFeeCheck: item.verification.zeroMiddlemanFeeCheck
        }
      : undefined
  };
}

export interface OfficialNoticeLinkMeta {
  url: string;
  kind: 'direct_pdf' | 'notice_page' | 'portal_home';
  labelEn: string;
  labelHi: string;
  detailHeadingEn: string;
  detailHeadingHi: string;
  detailDescEn: string;
  detailDescHi: string;
}

export function getOfficialNoticeLinkMeta(item: Pick<PortalItem, 'officialUrl' | 'notificationPdfUrl' | 'advertisementNo'>): OfficialNoticeLinkMeta {
  const url = item.notificationPdfUrl || item.officialUrl;
  const isDirectPdf = /\.pdf(?:$|\?|#)/i.test(url);

  if (isDirectPdf) {
    return {
      url,
      kind: 'direct_pdf',
      labelEn: 'Official Notice PDF',
      labelHi: 'आधिकारिक नोटिस PDF',
      detailHeadingEn: 'Download Official Notification PDF',
      detailHeadingHi: 'आधिकारिक अधिसूचना PDF डाउनलोड करें',
      detailDescEn: 'Direct verified PDF notice matching this exact recruitment/scheme.',
      detailDescHi: 'इस भर्ती/योजना का सीधा सत्यापित आधिकारिक PDF नोटिस खोलें।'
    };
  }

  let isSubPage = false;
  try {
    const parsed = new URL(url);
    isSubPage = parsed.pathname !== '/' && parsed.pathname.length > 1;
  } catch {
    isSubPage = false;
  }

  if (isSubPage || (item.notificationPdfUrl && item.notificationPdfUrl !== item.officialUrl)) {
    return {
      url,
      kind: 'notice_page',
      labelEn: 'Official Notices Page',
      labelHi: 'आधिकारिक नोटिस पेज',
      detailHeadingEn: 'Open Official Notices / Circulars Page',
      detailHeadingHi: 'आधिकारिक नोटिस / सूचना पेज खोलें',
      detailDescEn: item.advertisementNo
        ? `No standalone direct PDF link is locked here — open this page and look for Advt. No. ${item.advertisementNo}.`
        : 'Opens the official notifications/recruitment section of the board portal.',
      detailDescHi: item.advertisementNo
        ? `यहाँ सीधा PDF लिंक उपलब्ध नहीं है — इस पेज पर जाकर विज्ञापन सं. ${item.advertisementNo} देखें।`
        : 'आधिकारिक बोर्ड के नोटिस / भर्ती सेक्शन को खोलें।'
    };
  }

  return {
    url,
    kind: 'portal_home',
    labelEn: 'Official Portal',
    labelHi: 'आधिकारिक पोर्टल',
    detailHeadingEn: 'Open Official Portal (Find Latest Notice)',
    detailHeadingHi: 'आधिकारिक पोर्टल खोलें (नया नोटिस देखें)',
    detailDescEn: item.advertisementNo
      ? `Direct PDF is not published statically — visit the official portal and search Advt. No. ${item.advertisementNo}.`
      : 'Opens the official government/institutional website — check the Notices or Careers section.',
    detailDescHi: item.advertisementNo
      ? `सीधा PDF लिंक स्थिर नहीं है — आधिकारिक पोर्टल पर विज्ञापन सं. ${item.advertisementNo} खोजें।`
      : 'आधिकारिक वेबसाइट खोलकर नोटिस / भर्ती / करियर सेक्शन में देखें।'
  };
}
