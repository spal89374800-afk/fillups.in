import type { LanguageMode, QualificationLevel, SalaryBreakdownDetail, SamvidaJob } from '../types/job';

export const QUALIFICATION_LEVELS: QualificationLevel[] = [
  '10th Pass',
  '12th Pass',
  'ITI / Diploma',
  'ANM / GNM / Nursing',
  'Graduation',
  'Post Graduate / Medical',
];

export const QUALIFICATION_LABELS_HI: Record<QualificationLevel, string> = {
  '10th Pass': '10वीं पास',
  '12th Pass': '12वीं पास',
  'ITI / Diploma': 'ITI / डिप्लोमा',
  'ANM / GNM / Nursing': 'ANM / GNM / नर्सिंग',
  'Graduation': 'स्नातक (Graduation)',
  'Post Graduate / Medical': 'PG / मेडिकल / MBBS',
};

export const STATE_DEFAULT_DISTRICTS: Record<string, string[]> = {
  'Uttar Pradesh': [
    'Lucknow', 'Prayagraj', 'Varanasi', 'Kanpur', 'Noida', 'Ghaziabad', 'Agra', 'Meerut',
    'Gorakhpur', 'Bareilly', 'Aligarh', 'Moradabad', 'Jhansi', 'Ayodhya', 'Mathura', 'Saharanpur', 'Azamgarh',
    'Raebareli', 'Etawah', 'Basti', 'Bahraich', 'Firozabad', 'Shahjahanpur', 'Etah', 'Hardoi',
    'Fatehpur', 'Deoria', 'Ghazipur', 'Mirzapur', 'Siddharthnagar', 'Pratapgarh', 'Jaunpur',
    'Sultanpur', 'Bulandshahr', 'Kushinagar', 'Bijnor', 'Gonda', 'Lakhimpur Kheri', 'Banda', 'Sonbhadra',
  ],
  'Madhya Pradesh': [
    'Bhopal', 'Indore', 'Jabalpur', 'Gwalior', 'Ujjain', 'Rewa', 'Sagar', 'Satna',
    'Dewas', 'Ratlam', 'Chhindwara', 'Singrauli',
  ],
  Bihar: [
    'Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur', 'Darbhanga', 'Purnia', 'Begusarai',
    'Ara', 'Chapra', 'Samastipur', 'Motihari', 'Katihar',
  ],
  Rajasthan: [
    'Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Bikaner', 'Alwar', 'Bhilwara',
    'Sikar', 'Bharatpur', 'Pali', 'Sri Ganganagar',
  ],
  Delhi: ['New Delhi', 'Central Delhi', 'South Delhi', 'North Delhi', 'East Delhi', 'West Delhi', 'Dwarka', 'Rohini'],
  Maharashtra: [
    'Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Chhatrapati Sambhajinagar', 'Kolhapur',
    'Solapur', 'Amravati', 'Nanded', 'Jalgaon',
  ],
  Gujarat: [
    'Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar', 'Bhavnagar', 'Jamnagar', 'Junagadh', 'Anand',
  ],
  Haryana: [
    'Gurugram', 'Faridabad', 'Rohtak', 'Hisar', 'Panipat', 'Karnal', 'Ambala', 'Sonipat', 'Panchkula', 'Yamunanagar',
  ],
  Uttarakhand: [
    'Dehradun', 'Haridwar', 'Haldwani', 'Nainital', 'Roorkee', 'Udham Singh Nagar', 'Rishikesh', 'Almora', 'Pauri Garhwal',
  ],
  Jharkhand: [
    'Ranchi', 'Dhanbad', 'Jamshedpur', 'Bokaro', 'Hazaribagh', 'Deoghar', 'Giridih', 'Dumka',
  ],
  Chhattisgarh: [
    'Raipur', 'Bilaspur', 'Durg', 'Korba', 'Rajnandgaon', 'Jagdalpur', 'Ambikapur', 'Raigarh',
  ],
  'West Bengal': [
    'Kolkata', 'Howrah', 'North 24 Parganas', 'South 24 Parganas', 'Siliguri', 'Durgapur', 'Asansol', 'Malda', 'Murshidabad',
  ],
  Punjab: [
    'Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Mohali', 'Pathankot', 'Hoshiarpur',
  ],
  Odisha: [
    'Bhubaneswar', 'Cuttack', 'Puri', 'Rourkela', 'Sambalpur', 'Berhampur', 'Balasore', 'Koraput',
  ],
  'Himachal Pradesh': [
    'Shimla', 'Kangra', 'Mandi', 'Solan', 'Hamirpur', 'Kullu', 'Una', 'Bilaspur HP',
  ],
  'Jammu & Kashmir': [
    'Srinagar', 'Jammu', 'Anantnag', 'Baramulla', 'Udhampur', 'Kathua', 'Pulwama', 'Rajouri',
  ],
  Assam: [
    'Guwahati', 'Dibrugarh', 'Silchar', 'Jorhat', 'Tezpur', 'Nagaon', 'Tinsukia', 'Barpeta',
  ],
  Karnataka: [
    'Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi-Dharwad', 'Belagavi', 'Kalaburagi', 'Shivamogga', 'Ballari',
  ],
  'Tamil Nadu': [
    'Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Tirunelveli', 'Vellore', 'Erode',
  ],
  Telangana: [
    'Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Khammam', 'Nalgonda', 'Mahabubnagar',
  ],
  'Andhra Pradesh': [
    'Visakhapatnam', 'Vijayawada', 'Guntur', 'Tirupati', 'Kurnool', 'Kakinada', 'Nellore', 'Anantapur',
  ],
  Kerala: [
    'Thiruvananthapuram', 'Kochi', 'Kozhikode', 'Thrissur', 'Kollam', 'Kannur', 'Palakkad',
  ],
  Goa: ['Panaji', 'Margao', 'Vasco da Gama', 'Mapusa', 'Ponda'],
  Chandigarh: ['Chandigarh', 'Sector 17', 'Manimajra'],
  Puducherry: ['Puducherry', 'Karaikal', 'Mahe', 'Yanam'],
  Ladakh: ['Leh', 'Kargil'],
  Tripura: ['Agartala', 'Udaipur Tripura', 'Dharmanagar', 'Kailashahar'],
  Meghalaya: ['Shillong', 'Tura', 'Jowai', 'Nongstoin'],
  Manipur: ['Imphal', 'Thoubal', 'Bishnupur', 'Churachandpur'],
  Mizoram: ['Aizawl', 'Lunglei', 'Champhai', 'Kolasib'],
  Nagaland: ['Kohima', 'Dimapur', 'Mokokchung', 'Tuensang'],
  'Arunachal Pradesh': ['Itanagar', 'Naharlagun', 'Pasighat', 'Tawang', 'Tezu'],
  Sikkim: ['Gangtok', 'Namchi', 'Gyalshing', 'Mangan'],
  'Andaman & Nicobar': ['Port Blair', 'Diglipur', 'Car Nicobar'],
  'All India': [
    'New Delhi', 'Lucknow', 'Bhopal', 'Patna', 'Jaipur', 'Mumbai', 'Bengaluru', 'Kolkata',
    'Hyderabad', 'Chennai', 'Ahmedabad', 'Chandigarh', 'Ranchi', 'Raipur', 'Bhubaneswar',
    'Guwahati', 'Shimla', 'Srinagar', 'Dehradun', 'Thiruvananthapuram', 'Panaji', 'Imphal', 'Shillong',
  ],
};

export function getDeadlineStatus(isoDeadline?: string): {
  labelEn: string;
  labelHi: string;
  tone: 'urgent' | 'open' | 'closed' | 'neutral';
  daysLeft: number | null;
} {
  if (!isoDeadline) {
    return {
      labelEn: 'Active Notice',
      labelHi: 'सक्रिय सूचना',
      tone: 'neutral',
      daysLeft: null,
    };
  }
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const parsed = new Date(`${isoDeadline}T23:59:59`);
  if (Number.isNaN(parsed.getTime())) {
    return {
      labelEn: 'Active Notice',
      labelHi: 'सक्रिय सूचना',
      tone: 'neutral',
      daysLeft: null,
    };
  }
  const diffMs = parsed.getTime() - todayMidnight.getTime();
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (daysLeft < 0) {
    return {
      labelEn: 'Deadline Passed',
      labelHi: 'तिथि समाप्त',
      tone: 'closed',
      daysLeft,
    };
  }
  if (daysLeft <= 7) {
    return {
      labelEn: daysLeft === 0 ? 'Closes Today' : `${daysLeft}d Left · Closing Soon`,
      labelHi: daysLeft === 0 ? 'आज अंतिम तिथि' : `${daysLeft} दिन शेष · जल्द बंद`,
      tone: 'urgent',
      daysLeft,
    };
  }
  return {
    labelEn: `${daysLeft}d Left · Open`,
    labelHi: `${daysLeft} दिन शेष · खुला है`,
    tone: 'open',
    daysLeft,
  };
}

export function getJobQualifications(job: SamvidaJob): QualificationLevel[] {
  if (job.qualificationLevels && job.qualificationLevels.length > 0) {
    return job.qualificationLevels;
  }
  const blob = [
    job.qualificationSummary,
    job.titleEn,
    ...job.vacancyBreakdown.map((r) => `${r.postName} ${r.qualification}`),
  ]
    .join(' ')
    .toLowerCase();

  const found = new Set<QualificationLevel>();

  if (/\b(10th|matric|high school|ward attendant|dresser|lineman)\b/.test(blob)) {
    found.add('10th Pass');
  }
  if (/\b(12th|10\+2|intermediate|higher secondary|deo|data entry|gram rozgar)\b/.test(blob)) {
    found.add('12th Pass');
  }
  if (/\b(iti|diploma|dmlt|dca|adca|pgdca|polytechnic|radiology|ot tech|d\.el\.ed|wireman|electrician)\b/.test(blob)) {
    found.add('ITI / Diploma');
  }
  if (/\b(anm|gnm|nursing|staff nurse|cho|cch|midwifery|nurse)\b/.test(blob)) {
    found.add('ANM / GNM / Nursing');
  }
  if (/\b(graduat|b\.sc|b\.com|b\.tech|b\.e\.|bca|b\.ed|officer|accountant|consultant|degree)\b/.test(blob)) {
    found.add('Graduation');
  }
  if (/\b(mbbs|md|ms|post graduate|master|pgt|m\.sc|mca|m\.com|pg degree|medical officer|doctor)\b/.test(blob)) {
    found.add('Post Graduate / Medical');
  }

  if (found.size === 0) {
    found.add('Graduation');
  }
  return Array.from(found);
}

export function getJobDistricts(job: SamvidaJob): string[] {
  const stateList = STATE_DEFAULT_DISTRICTS[job.state];
  if (job.districts && job.districts.length > 0) {
    // State-wide recruitments (>= 3 districts) inherit the full state district list so candidates from every major district can find them
    if (job.districts.length >= 3 && stateList && job.state !== 'All India') {
      return Array.from(new Set([...job.districts, ...stateList]));
    }
    return job.districts;
  }
  if (stateList) {
    return stateList;
  }
  return [job.state === 'All India' ? 'New Delhi' : job.state];
}

export function getJobSalaryBreakdown(job: SamvidaJob): SalaryBreakdownDetail {
  if (job.salaryBreakdown) {
    return job.salaryBreakdown;
  }

  const raw = job.salarySummary || '';
  const numbers = Array.from(raw.matchAll(/₹\s?([\d,]+)/g))
    .map((m) => Number(m[1].replace(/,/g, '')))
    .filter((n) => n >= 5000 && n <= 300000);

  if (numbers.length === 0) {
    return {
      basicMonthly: raw || 'As per Samvida Pay Rules',
      allowancesOrIncentive: 'TA / DA / PBI as applicable in Official Notice',
      deductionsEstimate: 'Standard EPF / Tax (if applicable)',
      estimatedInHand: raw || 'Check Official PDF',
      notes: 'Contractual pay is governed by Department/DoE/NHM norms.',
    };
  }

  const base = numbers[0];
  const hasPbi = /pbi|incentive/i.test(raw);
  const hasHra = /hra/i.test(raw);
  const hasEpf = /epf|esic/i.test(raw);
  const isPayLevel = /level[-\s]?\d|7th cpc/i.test(raw);

  let allowanceAmt = 0;
  let allowanceText = 'Fixed Consolidated Honorarium (No Extra DA)';

  if (hasPbi) {
    const pbiNum = numbers[1] || 15000;
    allowanceAmt = Math.round(pbiNum * 0.7);
    allowanceText = `Up to ₹${pbiNum.toLocaleString('en-IN')} / mo Performance-Based Incentive (PBI)`;
  } else if (hasHra) {
    allowanceAmt = Math.round(base * 0.27);
    allowanceText = `27% HRA (~₹${allowanceAmt.toLocaleString('en-IN')} / mo)`;
  } else if (isPayLevel) {
    allowanceAmt = Math.round(base * 0.53);
    allowanceText = `DA + HRA + TA as per 7th CPC (~₹${allowanceAmt.toLocaleString('en-IN')})`;
  } else if (/allowance/i.test(raw)) {
    allowanceAmt = Math.round(base * 0.1);
    allowanceText = `Department / Safety Allowance (~₹${allowanceAmt.toLocaleString('en-IN')})`;
  }

  const epfDeduction = hasEpf || base <= 25000 ? Math.min(1800, Math.round(base * 0.12)) : Math.round(base * 0.1);
  const grossLow = base + allowanceAmt;
  const inHandLow = Math.max(base - epfDeduction, grossLow - epfDeduction);
  const upperBase = numbers.length > 1 && !hasPbi ? numbers[1] : null;
  const inHandHigh = upperBase ? Math.round(upperBase + allowanceAmt - Math.min(2200, upperBase * 0.1)) : null;

  return {
    basicMonthly: upperBase
      ? `₹${base.toLocaleString('en-IN')} – ₹${upperBase.toLocaleString('en-IN')} / mo`
      : `₹${base.toLocaleString('en-IN')} / mo`,
    allowancesOrIncentive: allowanceText,
    deductionsEstimate: `~₹${epfDeduction.toLocaleString('en-IN')} / mo (EPF / ESIC / Prof. Tax est.)`,
    estimatedInHand: inHandHigh
      ? `₹${inHandLow.toLocaleString('en-IN')} – ₹${inHandHigh.toLocaleString('en-IN')} / month`
      : `~₹${inHandLow.toLocaleString('en-IN')} / month`,
    notes: 'Estimate based on published consolidated pay & standard statutory deductions.',
  };
}

export function getJobDocuments(job: SamvidaJob): string[] {
  if (job.requiredDocuments && job.requiredDocuments.length > 0) {
    return job.requiredDocuments;
  }

  const docs = [
    'Recent Passport Size Color Photograph (JPG, 20–50 KB)',
    'Clear Scanned Signature on White Paper (JPG, 10–30 KB)',
    'Aadhaar Card / Valid Government Photo ID Proof',
    '10th (High School) & 12th Marksheet / Date of Birth Certificate',
  ];

  const blob = `${job.qualificationSummary} ${job.sector} ${job.titleEn}`.toLowerCase();
  if (/nursing|gnm|anm|cho|medical|mbbs|dmlt|paramedical|hospital/.test(blob)) {
    docs.push('Degree / Diploma Certificate + Active State Nursing / Medical / Paramedical Council Registration');
  } else if (/iti|electrician|diploma|engineer/.test(blob)) {
    docs.push('NCVT / SCVT ITI Certificate or Polytechnic Engineering Diploma Marksheets');
  } else if (/cpct|computer|deo|dca|adca|pgdca|typing/.test(blob)) {
    docs.push('Computer Diploma (DCA / ADCA / PGDCA) & CPCT / Typing Scorecard (if required)');
  } else if (/retired|deputation|apar|ppo/.test(blob)) {
    docs.push('PPO / LPC / Last 5 Years APAR Grading & Vigilance / Cadre Clearance');
  } else {
    docs.push('Highest Qualifying Degree / Marksheet & Relevant Experience Certificate');
  }

  docs.push('Caste Certificate (SC / ST / OBC-NCL / EWS) & State Domicile Certificate (if claiming reservation)');
  docs.push('Active Mobile Number & Personal Email ID for OTP and Admit Card Updates');

  return docs;
}

export function getJobApplySteps(job: SamvidaJob, lang: LanguageMode): string[] {
  if (job.howToApplySteps && job.howToApplySteps.length > 0) {
    return job.howToApplySteps;
  }

  if (lang === 'hi') {
    if (job.applyMode === 'Offline / Email') {
      return [
        `सबसे पहले ऊपर दिए गए "Official PDF" बटन से ${job.departmentShort} का आधिकारिक नोटिफिकेशन डाउनलोड कर पूरी योग्यता व शर्तें पढ़ें।`,
        `PDF के अंत में दिए गए आवेदन प्रोफार्मा (Application Form / Annexure) का साफ प्रिंट निकालें या भरने योग्य फॉर्मेट तैयार करें।`,
        'सभी आवश्यक दस्तावेजों की स्व-प्रमाणित (Self-Attested) प्रतियाँ और पासपोर्ट फोटो संलग्न करें।',
        `अंतिम तिथि (${job.dates.lastDate}) से पहले आधिकारिक पते पर स्पीड पोस्ट या नोटिस में दी गई आधिकारिक ईमेल आईडी पर भेजें।`,
        'भेजे गए आवेदन की रसीद / ईमेल सेंट कॉपी को सुरक्षित संभाल कर रखें।',
      ];
    }
    return [
      `आवेदन शुरू करने से पहले ऊपर दिए गए "Official PDF" से ${job.departmentShort} की पात्रता, पद व आयु सीमा सत्यापित करें।`,
      `"Apply फॉर्म खोलें" बटन पर क्लिक करें — आप सीधे आधिकारिक पोर्टल (${job.applyOnlineUrl}) पर पहुँच जाएंगे।`,
      'नया रजिस्ट्रेशन (New Registration / OTR / SSO) पूरा करें और मोबाइल OTP से लॉगिन करें।',
      'व्यक्तिगत विवरण, शैक्षणिक योग्यता, जिला प्राथमिकता भरें और फोटो, हस्ताक्षर व प्रमाणपत्र अपलोड करें।',
      `आवेदन शुल्क (${job.fees.summary}) का भुगतान करें (यदि लागू हो), अंतिम तिथि (${job.dates.lastDate}) से पहले फाइनल सबमिट कर प्रिंटआउट सुरक्षित रखें।`,
    ];
  }

  if (job.applyMode === 'Offline / Email') {
    return [
      `Download and read the complete ${job.departmentShort} Official PDF notice to confirm eligibility and required annexures.`,
      'Print or fill the prescribed Application Proforma / Bio-Data attached inside the official notification PDF.',
      'Attach self-attested copies of all marksheets, ID proof, experience/service records, and passport photographs.',
      `Dispatch via Speed Post or official email mentioned in the notice before the closing date (${job.dates.lastDate}).`,
      'Save a copy of the filled application and postal/email acknowledgment for verification.',
    ];
  }

  return [
    `Open the Official PDF first to verify post-wise eligibility, reservation rules, and required documents for ${job.departmentShort}.`,
    `Click "Apply Online" to open the verified portal (${job.applyOnlineUrl}) directly.`,
    'Complete One-Time Registration (OTR / SSO / New Candidate Sign-Up) with your active mobile number and email.',
    'Fill personal, educational, and district preference fields accurately, then upload scanned photo, signature, and certificates.',
    `Pay the application fee (${job.fees.summary}) if applicable, submit before ${job.dates.lastDate}, and download the confirmation PDF.`,
  ];
}

export function buildGoogleCalendarUrl(job: SamvidaJob): string {
  const baseDate = job.dates.isoDeadline && /^\d{4}-\d{2}-\d{2}$/.test(job.dates.isoDeadline)
    ? job.dates.isoDeadline
    : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [y, m, d] = baseDate.split('-').map(Number);
  const startDt = new Date(Date.UTC(y, m - 1, d));
  // Remind 1 day before deadline if it's in the future
  if (startDt.getTime() - Date.now() > 2 * 24 * 60 * 60 * 1000) {
    startDt.setUTCDate(startDt.getUTCDate() - 1);
  }
  const endDt = new Date(startDt.getTime() + 24 * 60 * 60 * 1000);
  const fmt = (dt: Date) => dt.toISOString().split('T')[0].replace(/-/g, '');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Last Date Reminder: ${job.departmentShort} – ${job.titleEn.slice(0, 60)}`,
    dates: `${fmt(startDt)}/${fmt(endDt)}`,
    details: [
      `Vacancy: ${job.titleEn}`,
      `Department: ${job.department}`,
      `Total Posts: ${job.totalVacancies}`,
      `Official Last Date: ${job.dates.lastDate}`,
      `Fee: ${job.fees.summary}`,
      `Apply Online: ${job.applyOnlineUrl}`,
      `Official PDF: ${job.officialPdfUrl}`,
      `Tracked via fillupo.in`,
    ].join('\n'),
    location: job.officialWebsiteUrl,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadJobIcsFile(job: SamvidaJob): void {
  const baseDate = job.dates.isoDeadline && /^\d{4}-\d{2}-\d{2}$/.test(job.dates.isoDeadline)
    ? job.dates.isoDeadline
    : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [y, m, d] = baseDate.split('-').map(Number);
  const startDt = new Date(Date.UTC(y, m - 1, d));
  const endDt = new Date(startDt.getTime() + 24 * 60 * 60 * 1000);
  const fmt = (dt: Date) => dt.toISOString().split('T')[0].replace(/-/g, '');
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//fillupo.in//Samvida Jobs Reminder//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${job.id}@fillupo.in`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;VALUE=DATE:${fmt(startDt)}`,
    `DTEND;VALUE=DATE:${fmt(endDt)}`,
    `SUMMARY:${esc(`Last Date: ${job.departmentShort} - ${job.titleEn}`)}`,
    `DESCRIPTION:${esc(`Total Posts: ${job.totalVacancies}\\nLast Date: ${job.dates.lastDate}\\nFee: ${job.fees.summary}\\nApply Online: ${job.applyOnlineUrl}\\nOfficial PDF: ${job.officialPdfUrl}`)}`,
    `URL:${job.applyOnlineUrl}`,
    'BEGIN:VALARM',
    'TRIGGER:-P2D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(`2 Days Left to Apply for ${job.departmentShort} Samvida Bharti!`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${job.slug}-deadline-reminder.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function getRelatedJobs(currentJob: SamvidaJob, allJobs: SamvidaJob[], limit = 4): SamvidaJob[] {
  const currentQuals = new Set(getJobQualifications(currentJob));
  return allJobs
    .filter((j) => j.id !== currentJob.id)
    .map((candidate) => {
      let score = 0;
      if (candidate.sector === currentJob.sector) score += 4;
      if (candidate.state === currentJob.state) score += 3;
      if (candidate.state === 'All India') score += 1;
      for (const q of getJobQualifications(candidate)) {
        if (currentQuals.has(q)) score += 1;
      }
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.candidate);
}

export function buildShareMessage(job: SamvidaJob, lang: 'en' | 'hi'): string {
  if (lang === 'hi') {
    return [
      `📢 ${job.titleHi}`,
      `🏛 विभाग: ${job.department}`,
      `📍 राज्य: ${job.state}`,
      `👥 कुल पद: ${job.totalVacancies}`,
      `📅 आवेदन प्रारंभ: ${job.dates.startDate}`,
      `⏳ अंतिम तिथि: ${job.dates.lastDate}`,
      `💰 आवेदन शुल्क: ${job.fees.summary}`,
      `✅ ऑनलाइन आवेदन: ${job.applyOnlineUrl}`,
      `📄 आधिकारिक PDF: ${job.officialPdfUrl}`,
      `🌐 वेबसाइट: ${job.officialWebsiteUrl}`,
      `— fillupo.in (संविदा भर्ती अपडेट)`,
    ].join('\n');
  }
  return [
    `📢 ${job.titleEn}`,
    `🏛 Department: ${job.department}`,
    `📍 State: ${job.state}`,
    `👥 Total Vacancies: ${job.totalVacancies}`,
    `📅 Start Date: ${job.dates.startDate}`,
    `⏳ Last Date: ${job.dates.lastDate}`,
    `💰 Application Fee: ${job.fees.summary}`,
    `✅ Apply Online: ${job.applyOnlineUrl}`,
    `📄 Official PDF: ${job.officialPdfUrl}`,
    `🌐 Official Website: ${job.officialWebsiteUrl}`,
    `— fillupo.in (Samvida Jobs)`,
  ].join('\n');
}

export function sanitizeExternalUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return 'https://www.india.gov.in/';
  if (trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('http://')) {
    return trimmed.replace('http://', 'https://');
  }
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

export function isZeroFeeJob(job: SamvidaJob): boolean {
  const combined = `${job.fees.summary || ''} ${job.fees.generalObc || ''}`.toLowerCase();
  return /₹\s*0\b|\brs\.?\s*0\b|\bfree\b|no\s*(application\s*)?fee|\bnil\b|निःशुल्क|कोई शुल्क नहीं/.test(
    combined
  );
}

export function isWalkInOrNoExamJob(job: SamvidaJob): boolean {
  if (job.applyMode === 'Walk-in + Online') return true;
  const blob = `${job.selectionProcess || ''} ${job.syllabus || ''} ${job.dates.examOrInterviewDate || ''}`.toLowerCase();
  return /walk[\s-]?in|no\s+written\s+exam|direct\s+merit|merit\s+list|merit[\s-]?based|interview\s+only|shortlisting.*interview/.test(
    blob
  );
}

export function extractMaxSalaryNumber(job: SamvidaJob): number {
  const sources = [
    job.salarySummary || '',
    ...job.vacancyBreakdown.map((r) => r.salary || ''),
  ].join(' ');
  const nums = Array.from(sources.matchAll(/₹\s?([\d,]+)/g))
    .map((m) => Number(m[1].replace(/,/g, '')))
    .filter((n) => !Number.isNaN(n) && n >= 3000 && n <= 350000);
  return nums.length > 0 ? Math.max(...nums) : 0;
}

export function extractVacancyNumber(job: SamvidaJob): number {
  const match = (job.totalVacancies || '').replace(/,/g, '').match(/\d+/);
  return match ? Number(match[0]) : 0;
}

export function isDateExpired(isoDate?: string): boolean {
  if (!isoDate) return false;
  const dl = getDeadlineStatus(isoDate);
  return dl.daysLeft !== null && dl.daysLeft < 0;
}


