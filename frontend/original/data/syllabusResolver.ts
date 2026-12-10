export interface SyllabusSubjectBlock {
  subjectEn: string;
  subjectHi: string;
  weightage: string;
  topics: string[];
}

export interface ResolvedSyllabusProfile {
  examNameEn: string;
  examNameHi: string;
  hasWrittenExam: boolean;
  selectionModeEn: string;
  selectionModeHi: string;
  totalQuestions: string;
  totalMarks: string;
  duration: string;
  negativeMarking: string;
  officialSyllabusPageUrl?: string;
  subjects: SyllabusSubjectBlock[];
  prepNoteEn: string;
  prepNoteHi: string;
}

export interface SyllabusTargetInput {
  itemId?: string;
  title: string;
  englishTitle?: string;
  department: string;
  state: string;
  sectorOrCategory?: string;
  selectionText?: string;
  qualificationText?: string;
  portalUrl: string;
  isPermanent?: boolean;
  mode?: 'samvida' | 'permanent' | 'admission';
}

export function resolveSyllabusProfile(input: SyllabusTargetInput): ResolvedSyllabusProfile {
  const effectiveTitle = (input.englishTitle || input.title || '').toLowerCase();
  const idStr = (input.itemId || '').toLowerCase();
  const deptStr = (input.department || '').toLowerCase();
  const portalStr = (input.portalUrl || '').toLowerCase();
  const selStr = (input.selectionText || '').toLowerCase();
  const catStr = (input.sectorOrCategory || '').toLowerCase();

  // Primary title/ID/portal haystack (prevents secondary words like "State PSC / SSC" or "Sainik Kalyan" from hijacking matches)
  const coreHay = [idStr, effectiveTitle, deptStr, portalStr].join(' ');
  const fullHay = [idStr, effectiveTitle, deptStr, input.state.toLowerCase(), catStr, selStr, (input.qualificationText || '').toLowerCase(), portalStr].join(' ');

  const isAdmission = input.mode === 'admission';

  // =========================================================================
  // PART 1: ADMISSIONS & ENTRANCE EXAMS (EXACT EXAM-SPECIFIC PROFILES)
  // =========================================================================

  // 1A. Direct Merit / Lottery / Open University Admissions (NO Written Exam)
  if (/up-iti-scvtup|scvtup\.in/.test(coreHay)) {
    return {
      examNameEn: 'UP ITI Admission (SCVTUP) — 100% Direct Academic Merit (No Exam)',
      examNameHi: 'UP ITI प्रवेश (SCVTUP) — सीधी 8वीं / 10वीं मेरिट (कोई परीक्षा नहीं)',
      hasWrittenExam: false,
      selectionModeEn: 'Online Choice Filling (Govt/Private ITI Trades) → 10th / 8th Percentage Merit List → District Document Verification',
      selectionModeHi: 'ऑनलाइन ट्रेड चॉइस फिलिंग → 8वीं / 10वीं अंकों की मेरिट लिस्ट → जिला ITI डॉक्यूमेंट वेरिफिकेशन',
      totalQuestions: 'No Entrance Exam (0 Questions)',
      totalMarks: '100% Class 10th / 8th Board Marks',
      duration: '4 Merit Counselling Rounds',
      negativeMarking: 'Not Applicable',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'Merit List Preparation Criteria (Group A & Group B Trades)',
          subjectHi: 'मेरिट लिस्ट तैयार करने के नियम (ग्रुप A व ग्रुप B ट्रेड)',
          weightage: '100% Academic Marks',
          topics: [
            'Group A (Electrician, Fitter, COPA, Welder, Mechanic): Based strictly on High School (Class 10) percentage',
            'Group B (8th Pass Trades): Based on Class 8 percentage + State Reservation & District Priority',
          ],
        },
        {
          subjectEn: 'Mandatory Admission Documents Checklist',
          subjectHi: 'एडमिशन के समय जरूरी दस्तावेज़ (Documents)',
          weightage: 'Required at ITI',
          topics: [
            'SCVTUP Allotment Letter, 8th/10th Original Marksheet, TC, Caste/Domicile/EWS Certificate, Aadhaar & Photos',
          ],
        },
      ],
      prepNoteEn: 'There is NO written entrance exam for UP ITI (SCVTUP). Higher 10th marks get priority for Government ITI seats.',
      prepNoteHi: 'UP ITI में कोई लिखित परीक्षा नहीं होती — 10वीं/8वीं के अंकों की सीधी मेरिट से सरकारी ITI सीट मिलती है।',
    };
  }

  if (/up-deled-btc|updeled\.gov\.in/.test(coreHay)) {
    return {
      examNameEn: 'UP D.El.Ed (BTC) Admission — 100% Direct Academic Merit (No Exam)',
      examNameHi: 'UP D.El.Ed (BTC) एडमिशन — सीधी शैक्षणिक मेरिट (कोई परीक्षा नहीं)',
      hasWrittenExam: false,
      selectionModeEn: '10th % + 12th % + Graduation % Combined Merit → State Rank → Online DIET / Private College Choice Filling',
      selectionModeHi: '10वीं % + 12वीं % + स्नातक % का योग (गुणांक) → स्टेट रैंक → ऑनलाइन DIET/कॉलेज काउंसलिंग',
      totalQuestions: 'No Written Exam (0 Questions)',
      totalMarks: 'Combined 10th + 12th + Graduation %',
      duration: 'Online Choice Filling & Counselling',
      negativeMarking: 'Not Applicable',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'UP D.El.Ed Merit Gunank Formula (No Entrance Exam)',
          subjectHi: 'UP D.El.Ed मेरिट गुणांक गणना का तरीका',
          weightage: '100% Academic Merit',
          topics: [
            'Merit Score = Class 10 Percentage + Class 12 Percentage + Graduation Percentage (Max 300)',
            'Higher State Rank gets Government DIET seat (~₹10,200/yr fee); remaining ranks get Private Colleges (~₹41,000/yr)',
          ],
        },
        {
          subjectEn: 'Documents Required for DIET / College Reporting',
          subjectHi: 'काउंसलिंग व कॉलेज रिपोर्टिंग के जरूरी दस्तावेज़',
          weightage: 'Mandatory DV',
          topics: [
            '10th, 12th & Graduation Original Marksheets/Degrees, UP Domicile, Caste/EWS/Income Certificate, Allotment Letter',
          ],
        },
      ],
      prepNoteEn: 'UP D.El.Ed (BTC) has NO entrance test. Selection is purely via PNP Prayagraj State Merit Rank.',
      prepNoteHi: 'UP D.El.Ed (BTC) में कोई प्रवेश परीक्षा नहीं होती — 10वीं, 12वीं व स्नातक के प्रतिशत से सीधी स्टेट रैंक बनती है।',
    };
  }

  if (/kvs-balvatika|kvsonlineadmission/.test(coreHay)) {
    return {
      examNameEn: 'KVS School Admission (Balvatika & Class 1–11) — Direct Online Lottery',
      examNameHi: 'केंद्रीय विद्यालय (KVS) एडमिशन — ऑनलाइन लॉटरी व प्राथमिकता चयन',
      hasWrittenExam: false,
      selectionModeEn: 'Online Registration → RTE 25% / Service Category Priority Lottery → Document Verification at School',
      selectionModeHi: 'ऑनलाइन रजिस्ट्रेशन → RTE 25% व सर्विस कैटेगरी लॉटरी → स्कूल में डॉक्यूमेंट वेरिफिकेशन',
      totalQuestions: 'No Entrance Exam (Lottery System)',
      totalMarks: 'Priority Category & Online Draw',
      duration: '3 Lottery Selection Lists',
      negativeMarking: 'Not Applicable',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'KVS Admission Priority Order & Reservation Quota',
          subjectHi: 'KVS प्रवेश प्राथमिकता श्रेणी एवं आरक्षण कोटा',
          weightage: 'Lottery + Quota',
          topics: [
            '25% RTE Quota (SC/ST/EWS/BPL/OBC-NCL), 15% SC, 7.5% ST, 27% OBC-NCL & Single Girl Child Quota',
            'Service Priority: Cat-1 (Central Govt/Ex-Servicemen), Cat-2 (Central PSUs), Cat-3 (State Govt), Cat-5 (General Public)',
          ],
        },
        {
          subjectEn: 'Mandatory Documents for Admission Verification',
          subjectHi: 'एडमिशन के समय जरूरी दस्तावेज़',
          weightage: 'School Verification',
          topics: [
            'Child Birth Certificate, Residence Proof (within 5/8 km for RTE), Caste/EWS/BPL Certificate & Service Certificate (if Govt)',
          ],
        },
      ],
      prepNoteEn: 'No admission test is conducted for Balvatika to Class 8 in KVS. Class 11 streams depend on Class 10 Board marks.',
      prepNoteHi: 'KVS बालवाटिका से कक्षा 8 तक कोई टेस्ट नहीं होता — पूरी प्रक्रिया ऑनलाइन लॉटरी से होती है।',
    };
  }

  if (/ignou-online|uprtou-state-open|ignouadmission\.samarth|uprtou\.ac\.in/.test(coreHay)) {
    return {
      examNameEn: 'IGNOU / UPRTOU Open University — Direct Online Admission (No Entrance)',
      examNameHi: 'IGNOU / UPRTOU मुक्त विश्वविद्यालय — सीधा ऑनलाइन एडमिशन (बिना प्रवेश परीक्षा)',
      hasWrittenExam: false,
      selectionModeEn: 'Direct Online Registration on Samarth Portal → Document Verification → Study Material + Assignments + Term-End Exam',
      selectionModeHi: 'ऑनलाइन रजिस्ट्रेशन व शुल्क भुगतान → डॉक्यूमेंट वेरिफिकेशन → असाइनमेंट + टर्म-एंड परीक्षा',
      totalQuestions: 'No Entrance Test (Direct UG/PG Admission)',
      totalMarks: '30% Assignments + 70% Term-End Exam',
      duration: 'Jan & July Two Admission Cycles/Year',
      negativeMarking: 'Not Applicable',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'How Direct Admission & Evaluation Works',
          subjectHi: 'डायरेक्ट एडमिशन और परीक्षा प्रणाली की जानकारी',
          weightage: 'Direct Admission',
          topics: [
            'Direct enrollment for BA, B.Com, B.Sc, MA, M.Com, Diploma & Certificate courses without entrance exam',
            'Evaluation: 30% weightage to Tutor Marked Assignments (TMA) + 70% to June/December Term-End Exam',
          ],
        },
        {
          subjectEn: 'Documents Required for Online Application',
          subjectHi: 'ऑनलाइन फॉर्म के लिए आवश्यक दस्तावेज़',
          weightage: 'Mandatory Upload',
          topics: [
            'Scanned Photo, Signature, 10th/12th/Graduation Marksheets, DEB ID / ABC ID (Academic Bank of Credits) & Category Certificate',
          ],
        },
      ],
      prepNoteEn: 'Only B.Ed / PhD / Post-Basic Nursing in IGNOU/UPRTOU require an entrance test; all standard UG/PG courses are direct admission.',
      prepNoteHi: 'सामान्य BA/B.Com/B.Sc/MA/M.Com और डिप्लोमा में सीधा प्रवेश मिलता है (केवल B.Ed/PhD में एंट्रेंस होता है)।',
    };
  }

  if (/du-csas-bhu-au|ugadmission\.uod/.test(coreHay)) {
    return {
      examNameEn: 'DU CSAS / BHU / AU Counselling — Based Strictly on CUET Score',
      examNameHi: 'DU CSAS / BHU / AU काउंसलिंग — केवल CUET स्कोर आधारित प्रवेश',
      hasWrittenExam: false,
      selectionModeEn: 'Appear in NTA CUET (UG/PG) → Register on DU CSAS / BHU / AU Samarth Portal → College-Course Preference Allocation',
      selectionModeHi: 'NTA CUET परीक्षा दें → DU CSAS / BHU / AU पोर्टल पर रजिस्ट्रेशन → कॉलेज-कोर्स चॉइस लॉक व सीट अलॉटमेंट',
      totalQuestions: 'No Separate Exam (CUET Score Used)',
      totalMarks: 'Best CUET Language + 3 Domain Scores',
      duration: '3 CSAS Allocation Rounds + Spot Round',
      negativeMarking: 'As per CUET (+5 / -1)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'DU / BHU / AU Eligibility & CUET Subject Mapping',
          subjectHi: 'DU / BHU / AU कॉलेज अलॉटमेंट व CUET विषय मैपिंग',
          weightage: '100% CUET Score',
          topics: [
            'DU UG: Must appear in CUET in ONLY those subjects studied & passed in Class 12 Board',
            'BHU & Allahabad University: Specific Language + Domain + General Test combinations as per course bulletin',
          ],
        },
      ],
      prepNoteEn: 'No university conducts a separate written test — register on CSAS/Samarth immediately after CUET result.',
      prepNoteHi: 'DU, BHU या इलाहाबाद विश्वविद्यालय अलग परीक्षा नहीं लेते — प्रवेश केवल CUET स्कोर व CSAS काउंसलिंग से होता है।',
    };
  }

  // 1B. B.Ed / D.El.Ed / Teacher Entrances (MUST come BEFORE JEE & Teaching Job rules!)
  if (/up-bed-jee|bujhansi\.ac\.in|up b\.ed/.test(coreHay)) {
    return {
      examNameEn: 'UP B.Ed JEE Official Entrance Exam Syllabus (Paper-1 & Paper-2)',
      examNameHi: 'UP B.Ed JEE आधिकारिक प्रवेश परीक्षा सिलेबस (पेपर-1 व पेपर-2)',
      hasWrittenExam: true,
      selectionModeEn: 'Offline OMR Written Exam (2 Papers on Same Day) → State Rank → Online Pool Counselling',
      selectionModeHi: 'ऑफलाइन OMR परीक्षा (पेपर-1 व पेपर-2) → स्टेट रैंक → ऑनलाइन काउंसलिंग व कॉलेज अलॉटमेंट',
      totalQuestions: '200 MCQs (Paper-1: 100 Qs + Paper-2: 100 Qs)',
      totalMarks: '400 Marks (200 + 200)',
      duration: '3 Hours + 3 Hours (2 Shifts)',
      negativeMarking: '1/3rd Negative Marking (0.66 Marks per wrong)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'Paper-1 Part A: General Knowledge (Mandatory for All)',
          subjectHi: 'पेपर-1 भाग-A: सामान्य ज्ञान (सभी के लिए अनिवार्य)',
          weightage: '50 Qs · 100 Marks',
          topics: [
            'Indian History, Geography, Polity, General Science, UP Special GK, Social Issues & Current Affairs',
          ],
        },
        {
          subjectEn: 'Paper-1 Part B: Language — Hindi OR English (Choose One)',
          subjectHi: 'पेपर-1 भाग-B: भाषा — हिंदी या अंग्रेजी (कोई एक)',
          weightage: '50 Qs · 100 Marks',
          topics: [
            'हिंदी: संधि, समास, उपसर्ग-प्रत्यय, रस-छंद-अलंकार, मुहावरे, पर्यायवाची, विलोम, गद्यांश व व्याकरण',
            'English: Reading Comprehension, Grammar, Idioms, Vocabulary, Error Correction & Synonyms/Antonyms',
          ],
        },
        {
          subjectEn: 'Paper-2 Part A: General Aptitude & Reasoning (Mandatory)',
          subjectHi: 'पेपर-2 भाग-A: सामान्य अभिरुचि एवं तर्कशक्ति (Reasoning)',
          weightage: '50 Qs · 100 Marks',
          topics: [
            'Coding-Decoding, Series, Syllogism, Blood Relations, Direction, Puzzles, Basic Arithmetic & Dice',
          ],
        },
        {
          subjectEn: 'Paper-2 Part B: Subject Ability (Arts / Science / Commerce / Agriculture)',
          subjectHi: 'पेपर-2 भाग-B: विषय योग्यता (कला / विज्ञान / वाणिज्य / कृषि)',
          weightage: '50 Qs · 100 Marks',
          topics: [
            'Graduation-level questions strictly from candidate’s chosen stream (Arts, Science, Commerce, or Agriculture)',
          ],
        },
      ],
      prepNoteEn: 'UP B.Ed JEE is NOT engineering JEE — it has 2 papers (400 Marks total) for 2-Year B.Ed colleges across UP.',
      prepNoteHi: 'UP B.Ed JEE में कुल 2 पेपर (200-200 अंक) होते हैं — नेगेटिव मार्किंग 1/3rd लागू है।',
    };
  }

  if (/bihar-bed-deled|deledbihar|lnmu\.ac\.in/.test(coreHay)) {
    return {
      examNameEn: 'Bihar B.Ed CET (LNMU) & Bihar D.El.Ed Joint Entrance Syllabus',
      examNameHi: 'बिहार B.Ed CET (LNMU) व बिहार D.El.Ed संयुक्त प्रवेश परीक्षा सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'OMR (B.Ed CET) / CBT (D.El.Ed) Entrance Exam → State Merit Rank → Online College Counselling',
      selectionModeHi: 'प्रवेश परीक्षा (120 प्रश्न) → स्टेट मेरिट रैंक → ऑनलाइन कॉलेज काउंसलिंग',
      totalQuestions: '120 MCQs',
      totalMarks: '120 Marks (1 Mark each)',
      duration: '120 Minutes (2 Hours)',
      negativeMarking: 'Zero Negative Marking (कोई नेगेटिव मार्किंग नहीं)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'General Hindi & General English Comprehension',
          subjectHi: 'सामान्य हिंदी एवं सामान्य अंग्रेजी',
          weightage: '30–45 Qs',
          topics: [
            'व्याकरण, संधि, समास, मुहावरे, रस-अलंकार, गद्यांश · English Fill in the Blanks, Idioms, Synonyms & Passage',
          ],
        },
        {
          subjectEn: 'Logical & Analytical Reasoning + Mathematics (for D.El.Ed)',
          subjectHi: 'तार्किक एवं विश्लेषणात्मक रीजनिंग + गणित (D.El.Ed हेतु)',
          weightage: '25–35 Qs',
          topics: [
            'Syllogism, Statement-Conclusion, Series, Analogy, Blood Relations · Class 10 Maths & Science (in Bihar D.El.Ed)',
          ],
        },
        {
          subjectEn: 'General Awareness (GK / Bihar GK) & Teaching-Learning Environment',
          subjectHi: 'सामान्य ज्ञान (GK / बिहार GK) एवं शिक्षण-अधिगम वातावरण',
          weightage: '40–65 Qs',
          topics: [
            'History, Geography, Polity, Science, Current Affairs · Classroom Management, Child Learning & School Environment (25 Qs in B.Ed)',
          ],
        },
      ],
      prepNoteEn: 'Zero negative marking in both Bihar B.Ed CET and Bihar D.El.Ed entrance exams.',
      prepNoteHi: 'बिहार B.Ed CET और बिहार D.El.Ed दोनों परीक्षाओं में कोई नेगेटिव मार्किंग नहीं होती।',
    };
  }

  if (/rajasthan-ptet-bstc|vmou\.ac\.in|pre-d\.el\.ed/.test(coreHay)) {
    return {
      examNameEn: 'Rajasthan PTET (B.Ed) & Pre-D.El.Ed (BSTC) Official Syllabus',
      examNameHi: 'राजस्थान PTET (B.Ed) व Pre-D.El.Ed (BSTC) आधिकारिक सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Offline OMR Written Entrance Exam (200 MCQs) → State Merit Counselling → College Allotment',
      selectionModeHi: 'ऑफलाइन OMR प्रवेश परीक्षा (200 प्रश्न) → ऑनलाइन काउंसलिंग व कॉलेज आवंटन',
      totalQuestions: '200 MCQs (4 Sections × 50 Qs)',
      totalMarks: '600 Marks (3 Marks per question)',
      duration: '180 Minutes (3 Hours)',
      negativeMarking: 'Zero Negative Marking (कोई नेगेटिव मार्किंग नहीं)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'Section A: Mental Ability (Reasoning)',
          subjectHi: 'भाग-A: मानसिक योग्यता (Reasoning)',
          weightage: '50 Qs · 150 Marks',
          topics: ['Reasoning, Imagination, Judgement & Decision Making, Creative Thinking, Generalization & Inferences'],
        },
        {
          subjectEn: 'Section B: Teaching Attitude & Aptitude Test',
          subjectHi: 'भाग-B: शिक्षण अभिरुचि एवं अभिवृत्ति (Teaching Aptitude)',
          weightage: '50 Qs · 150 Marks',
          topics: ['Social Maturity, Leadership, Professional Commitment, Interpersonal Relations, Communication & Awareness (3/2/1/0 graded marks)'],
        },
        {
          subjectEn: 'Section C: General Awareness & Rajasthan Special GK',
          subjectHi: 'भाग-C: सामान्य ज्ञान एवं राजस्थान विशेष GK',
          weightage: '50 Qs · 150 Marks',
          topics: ['Rajasthan History, Art & Culture, Geography, Polity, Indian History, Current Affairs & Environmental Awareness'],
        },
        {
          subjectEn: 'Section D: Language Proficiency (Hindi / English / Sanskrit)',
          subjectHi: 'भाग-D: भाषा दक्षता (हिंदी / अंग्रेजी / संस्कृत)',
          weightage: '50 Qs · 150 Marks',
          topics: ['Vocabulary, Functional Grammar, Sentence Structures & Comprehension'],
        },
      ],
      prepNoteEn: 'No negative marking; Teaching Aptitude awards 3, 2, 1, or 0 marks depending on best response.',
      prepNoteHi: 'कोई नेगेटिव मार्किंग नहीं है; शिक्षण अभिरुचि में उत्तर की सटीकता के अनुसार 3, 2, 1 या 0 अंक मिलते हैं।',
    };
  }

  if (/nta-ncet|itep/.test(coreHay)) {
    return {
      examNameEn: 'NTA NCET 4-Year ITEP (B.A. B.Ed / B.Sc B.Ed / B.Com B.Ed) Syllabus',
      examNameHi: 'NTA NCET 4-वर्षीय ITEP (B.A/B.Sc/B.Com B.Ed) प्रवेश सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'NTA CBT Entrance Exam → IIT / NIT / RIE / Central University ITEP Seat Counselling',
      selectionModeHi: 'NTA CBT परीक्षा (160 प्रश्न) → IIT/NIT/RIE व केंद्रीय विश्वविद्यालय काउंसलिंग',
      totalQuestions: '160 MCQs (All Compulsory)',
      totalMarks: '640 Marks (+4 per correct)',
      duration: '180 Minutes (3 Hours)',
      negativeMarking: '+4 Correct · -1 Wrong',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'Section 1: Two Languages (Language-1 & Language-2)',
          subjectHi: 'भाग-1: दो भाषाएं (भाषा-1 एवं भाषा-2)',
          weightage: '40 Qs (20 + 20)',
          topics: ['Reading Comprehension, Literary Aptitude, Grammar & Vocabulary in 2 chosen Indian/English languages'],
        },
        {
          subjectEn: 'Section 2: Three Domain-Specific Subjects (Class 12 NCERT)',
          subjectHi: 'भाग-2: तीन डोमेन विषय (कक्षा 12 NCERT स्तर)',
          weightage: '75 Qs (25 × 3)',
          topics: ['Exact Class 12 NCERT Syllabus of 3 subjects selected according to BA/BSc/BCom B.Ed stream'],
        },
        {
          subjectEn: 'Section 3 & 4: General Test (25 Qs) + Teaching Aptitude (20 Qs)',
          subjectHi: 'भाग-3 व 4: जनरल टेस्ट (25 प्रश्न) + टीचिंग एप्टीट्यूड (20 प्रश्न)',
          weightage: '45 Qs (25 + 20)',
          topics: ['GK, Current Affairs, Reasoning, Basic Maths + Teaching-Learning Process, NEP 2020 & Classroom Aptitude'],
        },
      ],
      prepNoteEn: 'NCET is mandatory for admission to 4-Year ITEP courses at IITs, NITs, RIEs, and Central Universities.',
      prepNoteHi: 'IIT, NIT, RIE और केंद्रीय विश्वविद्यालयों के 4-वर्षीय ITEP कोर्स में प्रवेश हेतु NCET अनिवार्य है।',
    };
  }

  if (/cbse-ctet|\bctet\b|uptet|htet|reet/.test(coreHay)) {
    return {
      examNameEn: 'CBSE CTET (Paper-1 Primary & Paper-2 Junior) Official Syllabus',
      examNameHi: 'CBSE CTET (पेपर-1 प्राथमिक व पेपर-2 जूनियर) आधिकारिक सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Offline OMR Exam (Paper-1 Class 1–5 / Paper-2 Class 6–8) → Lifetime Valid Eligibility Certificate on DigiLocker',
      selectionModeHi: 'ऑफलाइन OMR परीक्षा (150 प्रश्न) → 90 अंक (UR) / 82 अंक (SC/ST/OBC) पर लाइफटाइम सर्टिफिकेट',
      totalQuestions: '150 MCQs per Paper',
      totalMarks: '150 Marks (90 Pass UR · 82 Reserved)',
      duration: '150 Minutes (2.5 Hours)',
      negativeMarking: 'Zero Negative Marking (कोई नेगेटिव मार्किंग नहीं)',
      officialSyllabusPageUrl: 'https://ctet.nic.in/',
      subjects: [
        {
          subjectEn: 'Child Development & Pedagogy (CDP — Compulsory)',
          subjectHi: 'बाल विकास एवं शिक्षाशास्त्र (CDP)',
          weightage: '30 Qs · 30 Marks',
          topics: ['Piaget, Vygotsky, Kohlberg, Inclusive Education, Learning Disabilities, NCF 2005 & NEP 2020'],
        },
        {
          subjectEn: 'Language-I & Language-II (Hindi / English / Sanskrit — 15 Passage + 15 Pedagogy each)',
          subjectHi: 'भाषा-1 एवं भाषा-2 (गद्यांश/पद्यांश + भाषा शिक्षणशास्त्र)',
          weightage: '60 Qs (30 + 30)',
          topics: ['Unseen Prose & Poetry Passages, Basic Grammar, Language Acquisition, LSRW Skills & Remedial Teaching'],
        },
        {
          subjectEn: 'Paper-1: Maths (30) + EVS (30) · OR · Paper-2: Maths & Science (60) / Social Studies (60)',
          subjectHi: 'पेपर-1: गणित (30) + पर्यावरण (30) · या · पेपर-2: गणित-विज्ञान (60) / सामाजिक अध्ययन (60)',
          weightage: '60 Qs · 60 Marks',
          topics: ['Strictly NCERT Class 1–5 (Paper-1) or NCERT Class 6–8 (Paper-2) Content + Subject Pedagogy'],
        },
      ],
      prepNoteEn: 'Half of CTET questions test Pedagogy (how to teach children) and half test NCERT Class 1–8 concepts.',
      prepNoteHi: 'CTET में लगभग 50% प्रश्न पेडागॉजी (शिक्षणशास्त्र) और 50% प्रश्न NCERT कक्षा 1–8 से आते हैं।',
    };
  }

  // 1C. Polytechnic, Bihar DCECE/ITI CAT, DGT CITS (BEFORE Engineering JEE!)
  if (/jeecup|up-polytechnic|up polytechnic/.test(coreHay)) {
    return {
      examNameEn: 'UP Polytechnic Entrance Exam (JEECUP) — Group A / E / K Syllabus',
      examNameHi: 'UP पॉलिटेक्निक प्रवेश परीक्षा (JEECUP) — ग्रुप A, E, K सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Online CBT Entrance Test (100 MCQs) → State Rank → Online UP Polytechnic Counselling',
      selectionModeHi: 'ऑनलाइन CBT परीक्षा (100 प्रश्न) → रैंक कार्ड → ऑनलाइन सरकारी/एडेड कॉलेज काउंसलिंग',
      totalQuestions: '100 MCQs',
      totalMarks: '400 Marks (4 Marks per Q)',
      duration: '150 Minutes (2.5 Hours)',
      negativeMarking: 'Zero Negative Marking (कोई नेगेटिव मार्किंग नहीं)',
      officialSyllabusPageUrl: 'https://jeecup.admissions.nic.in/',
      subjects: [
        {
          subjectEn: 'Group A (3-Year Engineering Diploma): Mathematics (50%)',
          subjectHi: 'ग्रुप A (इंजीनियरिंग डिप्लोमा): गणित (कक्षा 10 स्तर — 50%)',
          weightage: '50 Qs · 200 Marks',
          topics: ['Number System, Algebra, Quadratic Eq, Trigonometry, Mensuration, Geometry, Profit-Loss, SI/CI & Statistics'],
        },
        {
          subjectEn: 'Group A: Physics & Chemistry (50% — Class 10 UP Board / NCERT)',
          subjectHi: 'ग्रुप A: भौतिक विज्ञान (25) एवं रसायन विज्ञान (25)',
          weightage: '50 Qs · 200 Marks',
          topics: ['Physics: Measurement, Motion, Work-Energy, Electricity, Optics · Chemistry: Atomic Structure, Acids-Bases, Metals, Organic Basics'],
        },
        {
          subjectEn: 'Group E (D.Pharm Pharmacy — 12th Level) / Group K (Lateral Entry)',
          subjectHi: 'ग्रुप E (D.Pharm फार्मेसी) / ग्रुप K (लेटरल एंट्री 2nd Year)',
          weightage: '100 Qs (50 Bio/Maths + 50 Phy/Chem)',
          topics: ['Group E: Class 12 Physics, Chemistry & Biology/Maths · Group K: 40% High School PCM + 60% Trade/Engineering'],
        },
      ],
      prepNoteEn: 'JEECUP removed negative marking! Focus strongly on Class 10 NCERT/UP Board Maths & Science for Group A.',
      prepNoteHi: 'JEECUP में नेगेटिव मार्किंग हटा दी गई है — ग्रुप A के लिए कक्षा 10 स्तर के गणित व विज्ञान सबसे महत्वपूर्ण हैं।',
    };
  }

  if (/bihar-polytechnic|dcece|bceceboard/.test(coreHay)) {
    return {
      examNameEn: 'Bihar Polytechnic (DCECE PE/PM/PMM) & Bihar ITI CAT Syllabus',
      examNameHi: 'बिहार पॉलिटेक्निक (DCECE PE/PM) व बिहार ITI CAT आधिकारिक सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Offline OMR Entrance Exam → BCECEB Merit Rank Card → Online Seat Counselling',
      selectionModeHi: 'ऑफलाइन OMR प्रवेश परीक्षा → BCECEB रैंक कार्ड → ऑनलाइन कॉलेज/ट्रेड काउंसलिंग',
      totalQuestions: '90 Qs (PE/PM) · 150 Qs (ITI CAT)',
      totalMarks: '450 Marks (PE) · 300 Marks (ITI CAT)',
      duration: '135 Minutes (2 Hrs 15 Min)',
      negativeMarking: 'Zero Negative Marking (कोई नेगेटिव मार्किंग नहीं)',
      officialSyllabusPageUrl: 'https://bceceboard.bihar.gov.in/',
      subjects: [
        {
          subjectEn: 'Polytechnic Engineering (PE): Physics, Chemistry & Mathematics (10th Level)',
          subjectHi: 'पॉलिटेक्निक (PE): भौतिकी (30) + रसायन (30) + गणित (30)',
          weightage: '90 Qs · 450 Marks (5 Marks each)',
          topics: ['Class 10 Bihar Board / NCERT Physics, Chemistry & Mathematics (30 Qs each × 5 marks)'],
        },
        {
          subjectEn: 'Para Medical (PM / PMM): Science, Maths, Hindi, English & GK',
          subjectHi: 'पैरामेडिकल (PM/PMM): विज्ञान, गणित, हिंदी, अंग्रेजी व सामान्य ज्ञान',
          weightage: '90 Qs · 450 Marks',
          topics: ['General Science (25), Arithmetic (15), Hindi (15), English (15) & General Knowledge (20)'],
        },
        {
          subjectEn: 'Bihar ITI CAT: Mathematics (50), General Science (50) & General Knowledge (50)',
          subjectHi: 'बिहार ITI CAT: गणित (50) + सामान्य विज्ञान (50) + सामान्य ज्ञान (50)',
          weightage: '150 Qs · 300 Marks (2 Marks each)',
          topics: ['Class 10 Level Arithmetic/Geometry, General Science & India/Bihar GK'],
        },
      ],
      prepNoteEn: 'No negative marking in Bihar Polytechnic (DCECE) or Bihar ITI CAT.',
      prepNoteHi: 'बिहार पॉलिटेक्निक (DCECE) व बिहार ITI CAT दोनों में कोई नेगेटिव मार्किंग नहीं होती।',
    };
  }

  if (/dgt-cits|nimionlineadmission|cits\b/.test(coreHay)) {
    return {
      examNameEn: 'DGT CITS / CTI All-India Common Entrance Test (AICET) Syllabus',
      examNameHi: 'DGT CITS / CTI (ITI इंस्ट्रक्टर कोर्स) AICET प्रवेश परीक्षा सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Online CBT (AICET) → NSTI / ITOT Merit Rank → Online Institute Counselling',
      selectionModeHi: 'ऑनलाइन CBT परीक्षा (100 प्रश्न) → NSTI / ITOT ऑनलाइन काउंसलिंग',
      totalQuestions: '100 MCQs',
      totalMarks: '100 Marks',
      duration: '120 Minutes (2 Hours)',
      negativeMarking: 'Zero Negative Marking (कोई नेगेटिव मार्किंग नहीं)',
      officialSyllabusPageUrl: 'https://nimionlineadmission.in/',
      subjects: [
        {
          subjectEn: 'Part A: ITI Trade Theory (Relevant CTS Trade Level — 75%)',
          subjectHi: 'भाग-A: संबंधित ITI ट्रेड थ्योरी (75% वेटेज)',
          weightage: '75 Qs · 75 Marks',
          topics: ['Complete NIMI / DGT CTS ITI Syllabus of your applied trade (Electrician, Fitter, COPA, Welder, Turner, etc.)'],
        },
        {
          subjectEn: 'Part B: Logical, Numerical & Reasoning Ability (25%)',
          subjectHi: 'भाग-B: गणितीय, तार्किक एवं रीजनिंग योग्यता (25% वेटेज)',
          weightage: '25 Qs · 25 Marks',
          topics: ['Basic Arithmetic, Percentage, Ratio, Profit-Loss, Number Series, Analogy & Verbal Reasoning'],
        },
      ],
      prepNoteEn: '75% of CITS AICET questions come directly from NIMI Bharat Skills trade theory books.',
      prepNoteHi: 'CITS परीक्षा के 75% प्रश्न सीधे NIMI (Bharat Skills) की ट्रेड थ्योरी किताबों से आते हैं।',
    };
  }

  // 1D. NCHMCT Hotel Management, NATA Architecture, NIFT/UCEED Design, GATE, NIMCET (BEFORE JEE!)
  if (/nchmct|hotel management/.test(coreHay)) {
    return {
      examNameEn: 'NTA NCHMCT JEE (B.Sc Hospitality & Hotel Administration) Syllabus',
      examNameHi: 'NTA NCHMCT JEE (होटल मैनेजमेंट IHM) आधिकारिक सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'NTA CBT Exam (200 MCQs) → All-India Rank → Central & State IHM Online Counselling',
      selectionModeHi: 'NTA CBT परीक्षा (200 प्रश्न) → ऑल इंडिया रैंक → IHM कॉलेज काउंसलिंग',
      totalQuestions: '200 MCQs',
      totalMarks: '800 Marks (+4 per Q)',
      duration: '180 Minutes (3 Hours)',
      negativeMarking: '+4 Correct · -1 Wrong',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'English Language (Highest Weightage — 60 Qs)',
          subjectHi: 'अंग्रेजी भाषा एवं बोध (सर्वाधिक 60 प्रश्न)',
          weightage: '60 Qs · 240 Marks',
          topics: ['Vocabulary, Synonyms/Antonyms, Idioms, Reading Comprehension, Grammar, One-Word Substitution & Para-Jumbles'],
        },
        {
          subjectEn: 'Aptitude for Service Sector (50 Qs — Graded Marks)',
          subjectHi: 'हॉस्पिटैलिटी व सर्विस सेक्टर अभिरुचि (50 प्रश्न)',
          weightage: '50 Qs · 200 Marks',
          topics: ['Customer Handling, Hospitality Ethics, Communication, Problem Solving & Service Attitude (4/3/2/1 graded marks)'],
        },
        {
          subjectEn: 'Numerical Ability (30), Reasoning (30) & General Knowledge (30)',
          subjectHi: 'गणित (30), रीजनिंग (30) एवं सामान्य ज्ञान (30)',
          weightage: '90 Qs · 360 Marks',
          topics: ['Elementary Maths (Ratio, Percentage, SI/CI, Average), Logical Puzzles, Static GK, Tourism & Current Affairs'],
        },
      ],
      prepNoteEn: 'NCHMCT JEE is for Hotel Management (IHMs) — it does NOT test Physics or Chemistry.',
      prepNoteHi: 'NCHMCT JEE होटल मैनेजमेंट (IHM) के लिए है — इसमें फिजिक्स/केमिस्ट्री नहीं बल्कि इंग्लिश व सर्विस एप्टीट्यूड मुख्य हैं।',
    };
  }

  if (/nata-coa|nata\.in|architecture/.test(coreHay)) {
    return {
      examNameEn: 'NATA (Council of Architecture — B.Arch) Official Exam Syllabus',
      examNameHi: 'NATA (B.Arch आर्किटेक्चर प्रवेश परीक्षा) आधिकारिक सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Part-A Offline Drawing & Composition Test + Part-B Computer Adaptive MCQ Test → B.Arch Counselling',
      selectionModeHi: 'भाग-A ड्रॉइंग एवं कम्पोजीशन (80 अंक) + भाग-B ऑनलाइन MCQ एप्टीट्यूड (120 अंक) = 200 अंक',
      totalQuestions: 'Part-A: 3 Drawing Qs · Part-B: 50 MCQs',
      totalMarks: '200 Marks (80 + 120)',
      duration: '180 Minutes (90 Min + 90 Min)',
      negativeMarking: 'Zero Negative Marking',
      officialSyllabusPageUrl: 'https://www.nata.in/',
      subjects: [
        {
          subjectEn: 'Part A: Drawing & Composition Test (Offline Pen & Paper)',
          subjectHi: 'भाग-A: ड्रॉइंग, स्केचिंग व 3D कम्पोजीशन टेस्ट',
          weightage: '80 Marks (90 Min)',
          topics: ['Composition & Color (25), Sketching & Composition — Black & White (25), 3D Composition Kit Model (30)'],
        },
        {
          subjectEn: 'Part B: Visual Reasoning, Logical Derivation, Architectural GK & Design Sensitivity',
          subjectHi: 'भाग-B: विजुअल रीजनिंग, आर्किटेक्चरल GK व डिजाइन थिंकिंग',
          weightage: '120 Marks (90 Min)',
          topics: ['2D/3D Spatial Visualization, Famous Architects & Monuments, Building Materials, Color Theory, Geometry & Light/Shadow'],
        },
      ],
      prepNoteEn: 'NATA scores remain valid for 2 academic years; candidates can take up to 3 attempts per season.',
      prepNoteHi: 'NATA स्कोर 2 शैक्षणिक वर्षों के लिए मान्य होता है और इसमें कोई नेगेटिव मार्किंग नहीं होती।',
    };
  }

  if (/nift-nid-uceed|nift|uceed|nid dat/.test(coreHay)) {
    return {
      examNameEn: 'NIFT (NTA) / NID DAT / IIT UCEED Design Entrance Syllabus',
      examNameHi: 'NIFT / NID DAT / IIT UCEED (फैशन व डिजाइन प्रवेश) सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Stage-1: GAT (CBT) + CAT (Drawing/Sketching) → Stage-2: Situation Test / Studio Test → Seat Allotment',
      selectionModeHi: 'चरण-1: GAT (CBT) + CAT (क्रिएटिव ड्रॉइंग) → चरण-2: सिचुएशन / स्टूडियो टेस्ट → सीट अलॉटमेंट',
      totalQuestions: 'GAT: 100 Qs · CAT: 3 Drawing Qs (NIFT)',
      totalMarks: '50% CAT + 30% GAT + 20% Situation Test',
      duration: 'GAT: 120 Min · CAT: 180 Min',
      negativeMarking: '-0.25 in NIFT GAT · No Negative in CAT',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'CAT (Creative Ability Test) & UCEED Part-B Drawing',
          subjectHi: 'CAT (क्रिएटिव एबिलिटी टेस्ट) एवं स्केचिंग / प्रोडक्ट डिजाइन',
          weightage: '50% Weightage (B.Des)',
          topics: ['Perspective Drawing, Human Figures, Poster/Storyboarding, Product Redesign, Color Composition & Observation Skills'],
        },
        {
          subjectEn: 'GAT (General Ability Test) — Quant, English, Reasoning & Design GK',
          subjectHi: 'GAT (जनरल एबिलिटी टेस्ट) — गणित, अंग्रेजी, रीजनिंग व फैशन/डिजाइन GK',
          weightage: '30% Weightage',
          topics: ['Quantitative Ability, Reading Comprehension, Analytical Reasoning, Indian Handloom/Crafts, Fashion & Design Current Affairs'],
        },
      ],
      prepNoteEn: 'B.F.Tech (NIFT) requires only GAT (with Class 12 PCM); B.Des requires GAT + CAT + Situation Test.',
      prepNoteHi: 'B.Des के लिए GAT + CAT + सिचुएशन टेस्ट और B.F.Tech के लिए केवल GAT परीक्षा होती है।',
    };
  }

  if (/gate-iit|\bgate\b/.test(coreHay)) {
    return {
      examNameEn: 'GATE (IIT M.Tech / PhD & Maharatna PSU Recruitment) Official Syllabus',
      examNameHi: 'GATE (IIT M.Tech एवं PSU नौकरी) आधिकारिक सिलेबस व पैटर्न',
      hasWrittenExam: true,
      selectionModeEn: 'Online CBT (65 Qs: MCQ, MSQ & NAT) → 3-Year Valid GATE Score → COAP / CCMT / PSU Interview',
      selectionModeHi: 'ऑनलाइन CBT परीक्षा (65 प्रश्न · 100 अंक) → 3-वर्ष मान्य GATE स्कोर → M.Tech / PSU चयन',
      totalQuestions: '65 Qs (10 GA + 55 Core Branch)',
      totalMarks: '100 Marks (15 GA + 13 Engg Maths + 72 Core)',
      duration: '180 Minutes (3 Hours)',
      negativeMarking: '-1/3 (1-Mark MCQ), -2/3 (2-Mark MCQ) · Zero for MSQ/NAT',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'General Aptitude (Common for All 30 GATE Papers)',
          subjectHi: 'जनरल एप्टीट्यूड (सभी 30 GATE पेपर्स के लिए अनिवार्य)',
          weightage: '10 Qs · 15 Marks',
          topics: ['Verbal Aptitude (Grammar, Comprehension), Quantitative Aptitude, Analytical & Spatial Aptitude'],
        },
        {
          subjectEn: 'Engineering Mathematics (For Engineering Papers)',
          subjectHi: 'इंजीनियरिंग गणित (Engineering Mathematics)',
          weightage: '~13 Marks',
          topics: ['Linear Algebra, Calculus, Differential Equations, Vector Calculus, Probability & Statistics, Numerical Methods'],
        },
        {
          subjectEn: 'Core Engineering / Science Subject Paper (CS, DA, EE, EC, ME, CE, etc.)',
          subjectHi: 'मुख्य इंजीनियरिंग / विज्ञान विषय (72% वेटेज)',
          weightage: '~72 Marks',
          topics: ['Complete B.Tech / Graduation syllabus of chosen GATE paper (e.g., CS: Algorithms, OS, DBMS, CN, TOC, COA, Digital Logic)'],
        },
      ],
      prepNoteEn: 'No negative marking for MSQ (Multiple Select) or NAT (Numerical Answer Type) questions in GATE.',
      prepNoteHi: 'GATE में MSQ और NAT प्रश्नों में कोई नेगेटिव मार्किंग नहीं होती — केवल MCQ पर नेगेटिव मार्किंग है।',
    };
  }

  if (/nimcet/.test(coreHay)) {
    return {
      examNameEn: 'NIMCET (NIT MCA Common Entrance Test) Official Syllabus',
      examNameHi: 'NIMCET (NIT MCA प्रवेश परीक्षा) आधिकारिक सिलेबस व पैटर्न',
      hasWrittenExam: true,
      selectionModeEn: 'Online CBT (120 MCQs · 1000 Marks) → All-India NIMCET Rank → NIT MCA Seat Counselling',
      selectionModeHi: 'ऑनलाइन CBT परीक्षा (120 प्रश्न · 1000 अंक) → ऑल इंडिया रैंक → NIT MCA काउंसलिंग',
      totalQuestions: '120 MCQs',
      totalMarks: '1000 Marks (Weighted Section Marks)',
      duration: '120 Minutes (2 Hours — Sectional Timers)',
      negativeMarking: '-25% per wrong answer (-3 Maths, -1.5 LR/Comp, -1 Eng)',
      officialSyllabusPageUrl: 'https://nimcet.admissions.nic.in/',
      subjects: [
        {
          subjectEn: 'Mathematics (Highest Weightage — 60% of Total Marks)',
          subjectHi: 'गणित (सर्वाधिक 600 अंक — 50 प्रश्न × 12 अंक)',
          weightage: '50 Qs · 600 Marks',
          topics: ['Set Theory, Probability & Statistics, Algebra, Coordinate Geometry, Calculus, Vectors & Trigonometry (Class 11–12)'],
        },
        {
          subjectEn: 'Analytical Ability & Logical Reasoning',
          subjectHi: 'विश्लेषणात्मक क्षमता एवं लॉजिकल रीजनिंग',
          weightage: '40 Qs · 240 Marks (6 Marks each)',
          topics: ['Logical Situations, Quantitative Reasoning, Puzzles, Coding, Syllogism & Data Interpretation'],
        },
        {
          subjectEn: 'Computer Awareness (20 Qs · 120 Marks) & General English (10 Qs · 40 Marks)',
          subjectHi: 'कंप्यूटर अवेयरनेस (20 प्रश्न) एवं सामान्य अंग्रेजी (10 प्रश्न)',
          weightage: '30 Qs · 160 Marks',
          topics: ['Computer Basics, Binary/Hex Data Representation, Boolean Algebra, K-Map, Logic Gates + English Comprehension/Grammar'],
        },
      ],
      prepNoteEn: 'Mathematics carries 600 out of 1000 marks in NIMCET — mastering Class 11–12 Maths decides top NIT ranks.',
      prepNoteHi: 'NIMCET में 1000 में से अकेले 600 अंक गणित के होते हैं — यही NIT रैंक तय करता है।',
    };
  }

  // 1E. JEE Main / JEE Advanced / State Engineering CETs (NEVER bare /jee/!)
  if (/jee-advanced|jeeadv/.test(coreHay)) {
    return {
      examNameEn: 'JEE Advanced (IIT B.Tech / Dual Degree) Official Syllabus',
      examNameHi: 'JEE Advanced (IIT प्रवेश परीक्षा) पेपर-1 व पेपर-2 सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Qualify Top 2.5 Lakh in JEE Main → Paper-1 (3 Hrs) + Paper-2 (3 Hrs) CBT → JoSAA IIT Seat Allocation',
      selectionModeHi: 'JEE Main क्वालिफाई → पेपर-1 (3 घंटे) + पेपर-2 (3 घंटे) CBT → JoSAA IIT काउंसलिंग',
      totalQuestions: 'Paper-1 + Paper-2 (Physics, Chemistry, Maths)',
      totalMarks: '360 Marks (180 + 180 Approx.)',
      duration: '6 Hours Total (3 Hrs + 3 Hrs Compulsory)',
      negativeMarking: 'Varies by Question Type (+4/-2, Partial Marking, 0 for Integer)',
      officialSyllabusPageUrl: 'https://jeeadv.ac.in/',
      subjects: [
        {
          subjectEn: 'Physics (Mechanics, Electromagnetism, Optics, Thermal & Modern Physics)',
          subjectHi: 'भौतिक विज्ञान (एडवांस्ड कॉन्सेप्ट्स — NCERT + IIT लेवल)',
          weightage: '33.3% Weightage',
          topics: ['Rotational Mechanics, Fluids, Thermodynamics, Electrostatics, Magnetism, EMI, Wave Optics & Modern Physics'],
        },
        {
          subjectEn: 'Chemistry (Physical, Organic Mechanisms & Inorganic Coordination)',
          subjectHi: 'रसायन विज्ञान (फिजिकल, ऑर्गेनिक व इनऑर्गेनिक)',
          weightage: '33.3% Weightage',
          topics: ['Electrochemistry, Chemical Kinetics, Thermodynamics, Stereochemistry, Named Organic Reactions, Qualitative Analysis'],
        },
        {
          subjectEn: 'Mathematics (Calculus, Algebra, Coordinate Geometry & Vectors/3D)',
          subjectHi: 'गणित (कलन, बीजगणित, निर्देशांक ज्यामिति व वेक्टर 3D)',
          weightage: '33.3% Weightage',
          topics: ['Complex Numbers, Matrices, Probability, Differential & Integral Calculus, Conic Sections & 3D Geometry'],
        },
      ],
      prepNoteEn: 'Both Paper-1 and Paper-2 are mandatory to qualify for IIT Common Rank List (CRL).',
      prepNoteHi: 'IIT रैंक लिस्ट में शामिल होने के लिए पेपर-1 और पेपर-2 दोनों देना अनिवार्य है।',
    };
  }

  if (/jee-main|jeemain|state-cet|mht-cet|wbjee|kcet|eapcet/.test(coreHay)) {
    const isStateCet = /state-cet|mht-cet|wbjee|kcet|eapcet/.test(coreHay);
    return {
      examNameEn: isStateCet
        ? 'State Engineering & Pharmacy CET (MHT-CET / WBJEE / KCET / EAPCET) Syllabus'
        : 'NTA JEE Main (B.E./B.Tech Paper-1) Official NCERT Syllabus',
      examNameHi: isStateCet
        ? 'राज्य इंजीनियरिंग व फार्मेसी CET (MHT-CET / WBJEE / KCET) सिलेबस'
        : 'NTA JEE Main (NIT / IIIT / CFTI) आधिकारिक सिलेबस व पैटर्न',
      hasWrittenExam: true,
      selectionModeEn: isStateCet
        ? 'State CET CBT/OMR Exam → State Rank → State CAP / Engineering Seat Counselling'
        : 'NTA CBT (Session-1 & Session-2 — Best NTA Score) → JoSAA / CSAB Counselling',
      selectionModeHi: isStateCet
        ? 'राज्य CET प्रवेश परीक्षा → स्टेट रैंक → ऑनलाइन इंजीनियरिंग/फार्मेसी काउंसलिंग'
        : 'NTA CBT (सेशन-1 व सेशन-2 — बेस्ट स्कोर) → JoSAA / CSAB काउंसलिंग',
      totalQuestions: isStateCet ? '150–180 MCQs (State-wise)' : '75 Qs (25 Phy + 25 Chem + 25 Maths)',
      totalMarks: isStateCet ? '180–200 Marks' : '300 Marks (20 MCQ + 5 Numerical/Subject)',
      duration: '180 Minutes (3 Hours)',
      negativeMarking: isStateCet ? 'No Negative (MHT-CET/KCET) · -1/4 (WBJEE)' : '+4 Correct · -1 Wrong (Both MCQ & Numerical)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'Mathematics (Class 11 & 12 NCERT — 25 Qs in JEE Main)',
          subjectHi: 'गणित (कक्षा 11 व 12 NCERT स्तर)',
          weightage: '25 Qs · 100 Marks (JEE Main)',
          topics: ['Sets & Functions, Matrices & Determinants, Permutations, Sequences, Calculus, Differential Eq, Coordinate Geometry, Vectors, 3D & Probability'],
        },
        {
          subjectEn: 'Physics (Class 11 & 12 NCERT + Experimental Skills)',
          subjectHi: 'भौतिक विज्ञान (यांत्रिकी, विद्युत, प्रकाशिकी व आधुनिक भौतिकी)',
          weightage: '25 Qs · 100 Marks (JEE Main)',
          topics: ['Kinematics, Laws of Motion, Work-Energy, Rotation, Gravitation, Thermodynamics, Electrostatics, Current, Magnetism, Optics & Semiconductors'],
        },
        {
          subjectEn: 'Chemistry (Physical, Inorganic & Organic — Rationalized NCERT)',
          subjectHi: 'रसायन विज्ञान (फिजिकल, इनऑर्गेनिक एवं ऑर्गेनिक)',
          weightage: '25 Qs · 100 Marks (JEE Main)',
          topics: ['Atomic Structure, Bonding, Equilibrium, Solutions, Electrochemistry, Kinetics, d/f-Block, Coordination Compounds & Organic Chemistry'],
        },
      ],
      prepNoteEn: isStateCet
        ? 'MHT-CET gives 80% weightage to Class 12 & 20% to Class 11 with zero negative marking.'
        : 'JEE Main Paper-1 has 20 MCQs + 5 compulsory Numerical questions per subject (75 Qs total).',
      prepNoteHi: isStateCet
        ? 'MHT-CET और KCET में कोई नेगेटिव मार्किंग नहीं होती और 80% प्रश्न कक्षा 12 स्तर से आते हैं।'
        : 'JEE Main पेपर-1 में प्रति विषय 20 MCQ + 5 अनिवार्य न्यूमेरिकल प्रश्न (कुल 75 प्रश्न) होते हैं।',
    };
  }

  // 1F. Medical, Nursing & Pharmacy Entrances (Each with Exact Pattern!)
  if (/neet-pg|ini-cet|natboard\.edu\.in/.test(coreHay) && !/gpat/.test(coreHay)) {
    return {
      examNameEn: 'NEET PG (NBEMS) & AIIMS INI-CET (MD / MS / PG Diploma) Syllabus',
      examNameHi: 'NEET PG (NBEMS) एवं AIIMS INI-CET (MD / MS) आधिकारिक सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Online CBT (200 MCQs in Time-Bound Sections) → All-India Rank → MCC / State PG Medical Counselling',
      selectionModeHi: 'ऑनलाइन CBT परीक्षा (200 क्लीनिकल MCQs) → ऑल इंडिया रैंक → MCC / राज्य PG काउंसलिंग',
      totalQuestions: '200 MCQs (5 Time-Bound Sections × 40 Qs)',
      totalMarks: '800 Marks',
      duration: '210 Minutes (3 Hrs 30 Min)',
      negativeMarking: '+4 Correct · -1 Wrong (NEET PG) · -1/3 (INI-CET)',
      officialSyllabusPageUrl: 'https://natboard.edu.in/',
      subjects: [
        {
          subjectEn: 'Pre-Clinical MBBS Subjects (~15–18% Weightage)',
          subjectHi: 'प्री-क्लीनिकल MBBS विषय (Anatomy, Physiology, Biochemistry)',
          weightage: '~30–35 Qs',
          topics: ['Human Anatomy, Physiology & Medical Biochemistry (NMC Graduate Medical Education Regulations)'],
        },
        {
          subjectEn: 'Para-Clinical MBBS Subjects (~25% Weightage)',
          subjectHi: 'पैरा-क्लीनिकल विषय (Pathology, Pharmacology, Microbiology, PSM)',
          weightage: '~50 Qs',
          topics: ['Pathology, Pharmacology, Microbiology, Forensic Medicine & Preventive/Social Medicine (Community Medicine)'],
        },
        {
          subjectEn: 'Clinical MBBS Subjects (~55–60% Highest Weightage)',
          subjectHi: 'क्लीनिकल विषय (Medicine, Surgery, OBG, Pediatrics — सर्वाधिक वेटेज)',
          weightage: '~115–120 Qs',
          topics: ['General Medicine, General Surgery, Obstetrics & Gynecology, Pediatrics, Ophthalmology, ENT, Orthopedics, Psychiatry, Dermatology, Radiology & Anesthesia'],
        },
      ],
      prepNoteEn: 'NEET PG features mandatory time-bound sections (42 minutes per 40-question section) with clinical vignette questions.',
      prepNoteHi: 'NEET PG में 5 टाइम-बाउंड सेक्शन (प्रति सेक्शन 42 मिनट) होते हैं और 60%+ प्रश्न क्लीनिकल केस आधारित होते हैं।',
    };
  }

  if (/gpat-pharmacy|\bgpat\b/.test(coreHay)) {
    return {
      examNameEn: 'GPAT (NBEMS — M.Pharm Admission & AICTE Fellowship) Official Syllabus',
      examNameHi: 'GPAT (M.Pharm प्रवेश व छात्रवृत्ति परीक्षा) आधिकारिक सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Online CBT (125 MCQs) → All-India GPAT Rank → NIPER JEE / M.Pharm Counselling + ₹12,400/mo Fellowship',
      selectionModeHi: 'ऑनलाइन CBT परीक्षा (125 प्रश्न · 500 अंक) → ऑल इंडिया रैंक → M.Pharm प्रवेश व फेलोशिप',
      totalQuestions: '125 MCQs (Time-Bound Sections)',
      totalMarks: '500 Marks',
      duration: '180 Minutes (3 Hours)',
      negativeMarking: '+4 Correct · -1 Wrong',
      officialSyllabusPageUrl: 'https://natboard.edu.in/',
      subjects: [
        {
          subjectEn: 'Pharmaceutics & Pharmaceutical Chemistry (Highest Weightage)',
          subjectHi: 'फार्मास्यूटिक्स (38 Qs) एवं फार्मास्युटिकल केमिस्ट्री (38 Qs)',
          weightage: '76 Qs · 304 Marks',
          topics: ['Physical Pharmacy, Dosage Forms, Biopharmaceutics, NDDS, Medicinal Chemistry, Organic/Inorganic Drug Analysis'],
        },
        {
          subjectEn: 'Pharmacology (28 Qs), Pharmacognosy (10 Qs) & Other Subjects (11 Qs)',
          subjectHi: 'फार्माकोलॉजी (28 Qs), फार्माकोग्नॉसी (10 Qs) व बायोकेमिस्ट्री/बायोटेक',
          weightage: '49 Qs · 196 Marks',
          topics: ['Systemic Pharmacology, Toxicology, Crude Drugs, Alkaloids/Glycosides, Microbiology, Jurisprudence & Clinical Pharmacy'],
        },
      ],
      prepNoteEn: 'GPAT is now conducted by NBEMS (natboard.edu.in) and strictly follows the PCI B.Pharm syllabus.',
      prepNoteHi: 'GPAT परीक्षा अब NBEMS द्वारा आयोजित होती है और इसका सिलेबस PCI के B.Pharm पाठ्यक्रम पर आधारित है।',
    };
  }

  if (/aiims-bsc-nursing/.test(coreHay)) {
    return {
      examNameEn: 'AIIMS B.Sc (Hons) Nursing & Paramedical Entrance Exam Syllabus',
      examNameHi: 'AIIMS B.Sc (Hons) नर्सिंग एवं पैरामेडिकल प्रवेश परीक्षा सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Online CBT (100 MCQs) → All-India AIIMS Rank → Online AIIMS Seat Allocation & Medical Check',
      selectionModeHi: 'ऑनलाइन CBT परीक्षा (100 प्रश्न) → ऑल इंडिया AIIMS रैंक → ऑनलाइन काउंसलिंग',
      totalQuestions: '100 MCQs (90 Qs for Paramedical)',
      totalMarks: '100 Marks',
      duration: '120 Minutes (90 Min Paramedical)',
      negativeMarking: '-1/3rd (-0.33 Marks per wrong answer)',
      officialSyllabusPageUrl: 'https://www.aiimsexams.ac.in/',
      subjects: [
        {
          subjectEn: 'Biology, Physics & Chemistry (Class 12 NCERT Level — 90%)',
          subjectHi: 'जीव विज्ञान (30), भौतिक विज्ञान (30) व रसायन विज्ञान (30)',
          weightage: '90 Qs · 90 Marks',
          topics: ['NCERT Class 11 & 12 Biology (Human Physiology, Genetics, Ecology), Physics (Optics, Current, Modern Physics) & Organic/Inorganic Chemistry'],
        },
        {
          subjectEn: 'General Knowledge (For B.Sc Hons Nursing Only)',
          subjectHi: 'सामान्य ज्ञान व करंट अफेयर्स (केवल B.Sc नर्सिंग हेतु)',
          weightage: '10 Qs · 10 Marks',
          topics: ['General Policy, Health & Science Current Affairs, Indian Geography, History & National Awards'],
        },
      ],
      prepNoteEn: 'AIIMS B.Sc (Hons) Nursing is open to female candidates across India; Paramedical courses are open to both Male & Female.',
      prepNoteHi: 'AIIMS B.Sc (Hons) नर्सिंग केवल महिला अभ्यर्थियों के लिए तथा पैरामेडिकल महिला व पुरुष दोनों के लिए है।',
    };
  }

  if (/up-abvmu-cnet|state-nursing-ruhs|abvmuup\.edu\.in|\bcnet\b/.test(coreHay)) {
    return {
      examNameEn: 'UP ABVMU CNET / State B.Sc Nursing & GNM Entrance Exam Syllabus',
      examNameHi: 'UP ABVMU CNET / राज्य B.Sc नर्सिंग व पैरामेडिकल प्रवेश सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'OMR / CBT State Nursing Entrance Test → State Merit Rank → Govt & Private Nursing College Counselling',
      selectionModeHi: 'राज्य नर्सिंग प्रवेश परीक्षा → स्टेट मेरिट रैंक → सरकारी व प्राइवेट नर्सिंग कॉलेज काउंसलिंग',
      totalQuestions: '120–200 MCQs (UP CNET: 120 Qs)',
      totalMarks: '120–200 Marks (1 Mark each)',
      duration: '140–180 Minutes',
      negativeMarking: 'Zero Negative Marking (UP CNET / RUHS / PNST)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'Physics, Chemistry & Biology (Class 12 NCERT — 60% Weightage)',
          subjectHi: 'भौतिक विज्ञान, रसायन विज्ञान एवं जीव विज्ञान (NCERT 12वीं स्तर — 60%)',
          weightage: '20% Phy + 20% Chem + 20% Bio',
          topics: ['Class 12 NCERT Biology (Human Health, Reproduction, Genetics, Biotech), Physics & Chemistry fundamentals'],
        },
        {
          subjectEn: 'Nursing Aptitude (20%) + English & General Knowledge (20%)',
          subjectHi: 'नर्सिंग अभिरुचि (20%) + अंग्रेजी एवं सामान्य ज्ञान (20%)',
          weightage: '40% Weightage',
          topics: ['Hospital Ethics, First Aid, Vital Signs, Nursing Symbols, National Health Programs, English Grammar & Basic GK'],
        },
      ],
      prepNoteEn: 'UP CNET (ABVMU) has ZERO negative marking and is mandatory for all Govt & Private B.Sc Nursing colleges in UP.',
      prepNoteHi: 'UP CNET में कोई नेगेटिव मार्किंग नहीं होती — उत्तर प्रदेश के सभी सरकारी/प्राइवेट B.Sc नर्सिंग कॉलेजों हेतु यह अनिवार्य है।',
    };
  }

  if (/neet-ug|neet\.nta/.test(coreHay)) {
    return {
      examNameEn: 'NTA NEET UG (MBBS / BDS / AYUSH / B.Sc Nursing) Official Syllabus',
      examNameHi: 'NTA NEET UG (MBBS / BDS / AYUSH) आधिकारिक NCERT सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Offline Pen-Paper OMR Exam (180 Compulsory MCQs) → All-India Rank → MCC (15% AIQ) & State (85%) Counselling',
      selectionModeHi: 'ऑफलाइन OMR परीक्षा (180 प्रश्न · 720 अंक) → MCC (15% AIQ) व राज्य (85%) काउंसलिंग',
      totalQuestions: '180 Compulsory MCQs (45 Phy + 45 Chem + 90 Bio)',
      totalMarks: '720 Marks',
      duration: '180 Minutes (3 Hours)',
      negativeMarking: '+4 Correct · -1 Wrong',
      officialSyllabusPageUrl: 'https://neet.nta.nic.in/',
      subjects: [
        {
          subjectEn: 'Biology — Botany & Zoology (50% Weightage — NCERT Line-by-Line)',
          subjectHi: 'जीव विज्ञान — वनस्पति व जंतु विज्ञान (50% वेटेज)',
          weightage: '90 Qs · 360 Marks',
          topics: ['Diversity in Living World, Cell Biology, Plant & Human Physiology, Reproduction, Genetics, Biotechnology & Ecology'],
        },
        {
          subjectEn: 'Physics (NMC Rationalized Class 11 & 12 NCERT)',
          subjectHi: 'भौतिक विज्ञान (NCERT कक्षा 11 व 12)',
          weightage: '45 Qs · 180 Marks',
          topics: ['Mechanics, Work-Energy, Rotation, Gravitation, Thermodynamics, Electrostatics, Current, Magnetism, Optics & Modern Physics'],
        },
        {
          subjectEn: 'Chemistry — Physical, Inorganic & Organic',
          subjectHi: 'रसायन विज्ञान (फिजिकल, इनऑर्गेनिक व ऑर्गेनिक)',
          weightage: '45 Qs · 180 Marks',
          topics: ['Atomic Structure, Bonding, Equilibrium, Kinetics, Electrochemistry, p/d/f-Block, Coordination, Hydrocarbons & Biomolecules'],
        },
      ],
      prepNoteEn: 'Strictly follows NMC rationalized NCERT Class 11 & 12 syllabus. 180 compulsory questions in 180 minutes.',
      prepNoteHi: 'NEET UG में प्रश्न पूरी तरह NMC द्वारा जारी संशोधित NCERT कक्षा 11 व 12 सिलेबस से आते हैं।',
    };
  }

  // 1G. CUET UG / CUET PG / ICAR AIEEA
  if (/cuet-pg/.test(coreHay)) {
    return {
      examNameEn: 'NTA CUET PG (MA / M.Sc / M.Com / MBA / LLB / B.Ed) Official Syllabus',
      examNameHi: 'NTA CUET PG (स्नातकोत्तर केंद्रीय विश्वविद्यालय प्रवेश) सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'NTA CBT Exam (75 Subject-Specific MCQs) → University-wise PG Counselling Portal Registration',
      selectionModeHi: 'NTA CBT परीक्षा (75 विषय-आधारित प्रश्न) → संबंधित विश्वविद्यालय PG काउंसलिंग',
      totalQuestions: '75 MCQs (100% Domain Specific — No Part-A)',
      totalMarks: '300 Marks',
      duration: '90 Minutes (1 Hr 30 Min)',
      negativeMarking: '+4 Correct · -1 Wrong',
      officialSyllabusPageUrl: 'https://exams.nta.nic.in/cuet-pg/',
      subjects: [
        {
          subjectEn: '100% Chosen PG Subject / Paper Code Syllabus (Graduation Level)',
          subjectHi: 'चुने गए PG विषय कोड का संपूर्ण स्नातक स्तरीय सिलेबस (75 प्रश्न)',
          weightage: '75 Qs · 300 Marks',
          topics: [
            'General Paper (COQP11/12 for LLB/MBA): English/Hindi Comprehension, General Knowledge, Computer Basics, Quant & Logical Reasoning',
            'Subject Papers (MA/M.Sc/M.Com): Complete Graduation-level syllabus of chosen paper code published on exams.nta.nic.in/cuet-pg/',
          ],
        },
      ],
      prepNoteEn: 'NTA removed the general Part-A from subject papers — all 75 questions are strictly from your chosen PG paper code.',
      prepNoteHi: 'CUET PG के विषय पेपर्स में अब सभी 75 प्रश्न सीधे आपके चुने हुए विषय कोड से ही आते हैं।',
    };
  }

  if (/icar-aieea/.test(coreHay)) {
    return {
      examNameEn: 'ICAR AIEEA (UG / PG / PhD Agriculture & Horticulture) Syllabus',
      examNameHi: 'ICAR AIEEA (कृषि / बागवानी / डेयरी प्रवेश परीक्षा) सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'CUET-ICAR (UG) / NTA AIEEA (PG) CBT → ICAR All-India Agricultural Universities Online Counselling',
      selectionModeHi: 'CUET-ICAR (UG) / NTA AIEEA (PG) CBT → ICAR कृषि विश्वविद्यालय ऑनलाइन काउंसलिंग',
      totalQuestions: '120 MCQs (PG) · CUET Domain (UG)',
      totalMarks: '480 Marks (PG)',
      duration: '120 Minutes (2 Hours)',
      negativeMarking: '+4 Correct · -1 Wrong',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'UG Agriculture: Any 3 of Physics, Chemistry, Biology, Maths or Agriculture (Class 12)',
          subjectHi: 'UG कृषि: फिजिक्स, केमिस्ट्री, बायोलॉजी, गणित या कृषि में से कोई 3 विषय (12वीं)',
          weightage: 'CUET-ICAR UG',
          topics: ['NCERT Class 12 Agrometeorology, Genetics, Crop Production, Horticulture, Soil Science & Livestock Production'],
        },
        {
          subjectEn: 'PG AIEEA: Major Subject Group (Agronomy, Horticulture, Plant/Animal Sciences)',
          subjectHi: 'PG AIEEA: चुना गया मुख्य कृषि विषय (120 प्रश्न)',
          weightage: '120 Qs · 480 Marks',
          topics: ['Complete B.Sc Agriculture / Horticulture / Forestry / Veterinary major group syllabus'],
        },
      ],
      prepNoteEn: 'For B.Sc (Hons) Agriculture UG admission across State & Central Agri Universities, appear via CUET (ICAR-UG).',
      prepNoteHi: 'B.Sc Agriculture (UG) प्रवेश हेतु CUET-ICAR तथा M.Sc Agriculture हेतु NTA AIEEA (PG) देना होता है।',
    };
  }

  if (/cuet-ug|cuet\.nta/.test(coreHay)) {
    return {
      examNameEn: 'NTA CUET UG (Central & State Universities BA/B.Sc/B.Com/B.Tech) Syllabus',
      examNameHi: 'NTA CUET UG (केंद्रीय विश्वविद्यालय स्नातक प्रवेश) आधिकारिक सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'NTA CBT Exam (Up to 5 Subjects) → University-wise CSAS / Samarth Online Counselling',
      selectionModeHi: 'NTA CBT परीक्षा (अधिकतम 5 विषय) → विश्वविद्यालयवार CSAS / समर्थ काउंसलिंग',
      totalQuestions: '50 Compulsory Qs per Subject Paper',
      totalMarks: '250 Marks per Paper',
      duration: '60 Minutes per Subject Paper',
      negativeMarking: '+5 Correct · -1 Wrong',
      officialSyllabusPageUrl: 'https://cuet.nta.nic.in/',
      subjects: [
        {
          subjectEn: 'Section I: Languages (English / Hindi / 13 Indian Languages)',
          subjectHi: 'भाग-I: भाषा (अंग्रेजी / हिंदी / क्षेत्रीय भाषा)',
          weightage: '50 Qs · 250 Marks',
          topics: ['Reading Comprehension (Factual, Literary, Narrative), Verbal Ability, Synonyms/Antonyms, Idioms & Vocabulary'],
        },
        {
          subjectEn: 'Section II: Domain Subjects (Strictly NCERT Class 12 Only)',
          subjectHi: 'भाग-II: डोमेन विषय (केवल कक्षा 12 NCERT सिलेबस)',
          weightage: '50 Qs · 250 Marks each',
          topics: ['Accountancy, Economics, History, Polity, Physics, Chemistry, Maths, Biology, Computer Science (Strictly Class 12 NCERT)'],
        },
        {
          subjectEn: 'Section III: General Aptitude Test (GAT)',
          subjectHi: 'भाग-III: जनरल एप्टीट्यूड टेस्ट (GK, गणित व रीजनिंग)',
          weightage: '50 Qs · 250 Marks',
          topics: ['General Knowledge, Current Affairs, Mental Ability, Class 8 Numerical Ability & Logical Reasoning'],
        },
      ],
      prepNoteEn: 'CUET UG Domain papers ask questions strictly from Class 12 NCERT (Class 11 chapters are excluded).',
      prepNoteHi: 'CUET UG के डोमेन पेपर में प्रश्न केवल कक्षा 12 NCERT से ही पूछे जाते हैं (कक्षा 11 शामिल नहीं)।',
    };
  }

  // 1H. School Entrances (Navodaya JNVST, Sainik School AISSEE, CHS BHU, RMS, Atal Awasiya)
  // NOTE: Uses "jnvst|aissee|sainik school" (NOT bare "navodaya" or "sainik") so KVS/NVS Teacher Bharti & UPNL never collide!
  if (
    /jnvst|aissee|sainik school|bhu-chs|chs set|military school|rms-rimc|atal awasiya/.test(coreHay) ||
    (isAdmission && /navodaya/.test(coreHay))
  ) {
    return {
      examNameEn: 'Navodaya (JNVST) / Sainik School (AISSEE) / CHS BHU / RMS School Entrance Syllabus',
      examNameHi: 'नवोदय (JNVST) / सैनिक स्कूल (AISSEE) / CHS BHU / अटल आवासीय प्रवेश सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Offline OMR Written Entrance Exam → Merit Selection List → Medical & Document Verification',
      selectionModeHi: 'ऑफलाइन OMR प्रवेश परीक्षा → मेरिट लिस्ट → मेडिकल व डॉक्यूमेंट वेरिफिकेशन',
      totalQuestions: '80 Qs (JNVST/Atal) · 100 Qs (CHS) · 125–150 Qs (AISSEE)',
      totalMarks: '100 Marks (JNVST) · 300–400 Marks (AISSEE/CHS)',
      duration: '120–150 Minutes',
      negativeMarking: 'Zero Negative Marking (कोई नेगेटिव मार्किंग नहीं)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'Mental Ability / Intelligence Test (50% Weightage in JNVST)',
          subjectHi: 'मानसिक योग्यता परीक्षण (Mental Ability — JNVST में 50%)',
          weightage: '40 Qs (JNVST) · 25 Qs (Sainik)',
          topics: ['Odd-Man Out, Figure Matching, Pattern Completion, Series, Analogy, Mirror Imaging, Paper Folding & Space Visualization'],
        },
        {
          subjectEn: 'Arithmetic / Mathematics (Class 5 or Class 8 NCERT Level)',
          subjectHi: 'अंकगणित / गणित (कक्षा 5 या कक्षा 8 NCERT स्तर)',
          weightage: '20 Qs (JNVST) · 50 Qs (Sainik)',
          topics: ['Number System, Fractions, Decimals, LCM/HCF, Percentage, Profit-Loss, Simple Interest, Ratio, Area, Perimeter & Volume'],
        },
        {
          subjectEn: 'Language Comprehension (Hindi/English) & General Knowledge/Science',
          subjectHi: 'भाषा परीक्षण (गद्यांश व व्याकरण) एवं सामान्य ज्ञान / विज्ञान',
          weightage: '20 Qs (JNVST) · 50 Qs (AISSEE/CHS)',
          topics: ['Unseen Passages, Grammar, Synonyms/Antonyms · General Science, Indian Heritage, Defence & National Symbols (AISSEE/RMS/CHS)'],
        },
      ],
      prepNoteEn: 'Zero negative marking in JNVST, AISSEE Sainik School, BHU CHS SET, RMS CET, and UP Atal Awasiya.',
      prepNoteHi: 'नवोदय, सैनिक स्कूल, CHS BHU, RMS और अटल आवासीय परीक्षा में कोई नेगेटिव मार्किंग नहीं होती।',
    };
  }

  // 1I. CLAT Law, CAT MBA, NIELIT CCC / O-Level
  if (/clat-nlu|\bclat\b|consortiumofnlus/.test(coreHay)) {
    return {
      examNameEn: 'CLAT (24 National Law Universities — BA LLB & LLM) Official Syllabus',
      examNameHi: 'CLAT (राष्ट्रीय विधि विश्वविद्यालय — BA LLB / LLM) आधिकारिक सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Offline OMR Passage-Based Exam (120 MCQs) → All-India Rank → Consortium NLU Counselling',
      selectionModeHi: 'ऑफलाइन OMR पैसेज आधारित परीक्षा (120 प्रश्न) → NLU ऑनलाइन काउंसलिंग',
      totalQuestions: '120 Passage-Based MCQs',
      totalMarks: '120 Marks',
      duration: '120 Minutes (2 Hours)',
      negativeMarking: '+1 Correct · -0.25 Wrong',
      officialSyllabusPageUrl: 'https://consortiumofnlus.ac.in/',
      subjects: [
        {
          subjectEn: 'Legal Reasoning (~25%) & Current Affairs including GK (~25%)',
          subjectHi: 'लीगल रीजनिंग (~25%) एवं करंट अफेयर्स / GK (~25%)',
          weightage: '~56–64 Qs',
          topics: ['Legal Principles applied to Fact Situations (No prior law knowledge required), Contemporary National/International Events & Legal GK'],
        },
        {
          subjectEn: 'English Language (~20%) & Logical Reasoning (~20%)',
          subjectHi: 'अंग्रेजी बोध (~20%) एवं लॉजिकल रीजनिंग (~20%)',
          weightage: '~44–52 Qs',
          topics: ['450-word Contemporary Passages, Main Idea, Inference, Critical Reasoning Arguments, Assumptions & Conclusions'],
        },
        {
          subjectEn: 'Quantitative Techniques (~10% — Class 10 Data Caselets)',
          subjectHi: 'क्वांटिटेटिव टेक्निक्स (~10% — कक्षा 10 डेटा केसलेट्स)',
          weightage: '~10–14 Qs',
          topics: ['Short Data Sets, Graphs, Ratios, Percentages, Averages & Elementary Mensuration'],
        },
      ],
      prepNoteEn: 'CLAT tests reading speed and comprehension — almost every question is based on 300–450 word passages.',
      prepNoteHi: 'CLAT में लगभग सभी प्रश्न 300–450 शब्दों के पैसेज पर आधारित होते हैं — रीडिंग स्पीड सबसे महत्वपूर्ण है।',
    };
  }

  if (/cat-iim|iimcat\.ac\.in/.test(coreHay)) {
    return {
      examNameEn: 'IIM CAT (MBA / PGDM — 21 IIMs & Top B-Schools) Official Syllabus',
      examNameHi: 'IIM CAT (MBA / PGDM राष्ट्रीय प्रवेश परीक्षा) आधिकारिक सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Online CBT (3 Timed Sections × 40 Min) → CAT Percentile → IIM WAT / GD / Personal Interview',
      selectionModeHi: 'ऑनलाइन CBT परीक्षा (68 प्रश्न · 3 सेक्शन) → परसेंटाइल → IIM इंटरव्यू (WAT-PI)',
      totalQuestions: '68 Qs (24 VARC + 22 DILR + 22 QA)',
      totalMarks: '204 Marks',
      duration: '120 Minutes (40 Min per Section Locked)',
      negativeMarking: '+3 Correct · -1 Wrong (Zero Negative on TITA)',
      officialSyllabusPageUrl: 'https://iimcat.ac.in/',
      subjects: [
        {
          subjectEn: 'Section 1: Verbal Ability & Reading Comprehension (VARC)',
          subjectHi: 'भाग-1: वर्बल एबिलिटी एवं रीडिंग कॉम्प्रिहेंशन (VARC)',
          weightage: '24 Qs · 40 Min',
          topics: ['4 RC Passages (16 Qs) + Para-Jumbles, Odd One Out, Para-Summary & Sentence Insertion (8 Qs)'],
        },
        {
          subjectEn: 'Section 2: Data Interpretation & Logical Reasoning (DILR)',
          subjectHi: 'भाग-2: डेटा इंटरप्रिटेशन एवं लॉजिकल रीजनिंग (DILR)',
          weightage: '22 Qs · 40 Min',
          topics: ['4–5 Multi-Variable Caselet Sets: Arrangements, Games & Tournaments, Venn Diagrams, Charts, Routes & Networks'],
        },
        {
          subjectEn: 'Section 3: Quantitative Aptitude (QA — Class 10–12 Maths)',
          subjectHi: 'भाग-3: क्वांटिटेटिव एप्टीट्यूड (गणित — QA)',
          weightage: '22 Qs · 40 Min',
          topics: ['Arithmetic (40% weightage), Algebra (30%), Geometry & Mensuration, Number System & Modern Maths'],
        },
      ],
      prepNoteEn: 'No negative marking on TITA (Type-In-The-Answer) non-MCQ questions in CAT.',
      prepNoteHi: 'CAT में TITA (बिना विकल्प वाले) प्रश्नों में कोई नेगेटिव मार्किंग नहीं होती।',
    };
  }

  if (/nielit|student\.nielit|\bccc\b|o-level/.test(coreHay)) {
    return {
      examNameEn: 'NIELIT CCC & O-Level (NSQF) Official Computer Exam Syllabus',
      examNameHi: 'NIELIT CCC एवं O-Level आधिकारिक कंप्यूटर परीक्षा सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'CCC: Monthly 100-MCQ CBT (50% Pass) · O-Level: 4 Theory + 4 Practical Modules + Project → Digital Certificate',
      selectionModeHi: 'CCC: 100 MCQ ऑनलाइन CBT (50% पास) · O-Level: 4 थ्योरी + 4 प्रैक्टिकल → डिजिटल सर्टिफिकेट',
      totalQuestions: '100 Objective MCQs (CCC & Each O-Level Module)',
      totalMarks: '100 Marks (50 Marks Qualifying)',
      duration: '90 Minutes (CCC) · 120 Min (O-Level)',
      negativeMarking: 'Zero Negative Marking (कोई नेगेटिव मार्किंग नहीं)',
      officialSyllabusPageUrl: 'https://student.nielit.gov.in/',
      subjects: [
        {
          subjectEn: 'CCC Modules 1–5: Computer Intro, OS & LibreOffice (Writer, Calc, Impress)',
          subjectHi: 'CCC भाग 1–5: कंप्यूटर परिचय, OS एवं LibreOffice (Writer, Calc, Impress)',
          weightage: '55% Weightage',
          topics: ['Hardware/Software, Windows & Ubuntu OS, LibreOffice Writer Shortcuts, Calc Formulas & Impress Slides'],
        },
        {
          subjectEn: 'CCC Modules 6–9: Internet, Email, Digital Financial Tools (UPI/AEPS) & Cyber Security',
          subjectHi: 'CCC भाग 6–9: इंटरनेट, ईमेल, डिजिटल बैंकिंग (UPI/AEPS), ई-गवर्नेंस व FutureSkills',
          weightage: '45% Weightage',
          topics: ['WWW, UMANG, DigiLocker, UPI/NEFT/RTGS/IMPS, Cyber Hygiene, AI, IoT, Cloud Computing & Blockchain'],
        },
        {
          subjectEn: 'O-Level 4 Modules (M1-R5 to M4-R5)',
          subjectHi: 'O-Level के 4 मॉड्यूल (M1-R5 से M4-R5)',
          weightage: '4 Theory + 4 Practical',
          topics: ['M1: IT Tools & Network Basics, M2: Web Designing (HTML/CSS/JS), M3: Python Programming, M4: Internet of Things (IoT)'],
        },
      ],
      prepNoteEn: 'NIELIT CCC now tests LibreOffice (not MS Office) and has ZERO negative marking.',
      prepNoteHi: 'NIELIT CCC में अब LibreOffice (Writer/Calc/Impress) से प्रश्न आते हैं और कोई नेगेटिव मार्किंग नहीं है।',
    };
  }

  // =========================================================================
  // PART 2: PERMANENT GOVT EXAMS & SAMVIDA JOBS (ZERO COLLISIONS!)
  // =========================================================================

  // 2A. India Post GDS (Permanent but 100% Direct 10th Merit — NO Exam!)
  if (/india-post|gramin dak|\bgds\b|indiapostgdsonline/.test(coreHay)) {
    return {
      examNameEn: 'India Post GDS (BPM / ABPM / Dak Sevak) — 100% Class 10 Merit (No Exam)',
      examNameHi: 'भारतीय डाक GDS भर्ती — सीधी 10वीं अंकों की मेरिट (कोई परीक्षा नहीं)',
      hasWrittenExam: false,
      selectionModeEn: 'System-Generated 10th Board Marks Merit List (Up to 4 Decimal Places) → Circle Document Verification',
      selectionModeHi: 'कक्षा 10 के अंकों से ऑटोमेटिक मेरिट लिस्ट → डॉक्यूमेंट वेरिफिकेशन → सीधी जॉइनिंग',
      totalQuestions: 'No Written Exam (0 Questions)',
      totalMarks: '100% Class 10 Board Percentage',
      duration: 'Multiple Merit Lists Published Circle-Wise',
      negativeMarking: 'Not Applicable',
      officialSyllabusPageUrl: 'https://indiapostgdsonline.gov.in/',
      subjects: [
        {
          subjectEn: 'Merit Selection Criteria & Mandatory Eligibility',
          subjectHi: 'चयन के मुख्य आधार व अनिवार्य योग्यता',
          weightage: '100% Class 10 Marks',
          topics: [
            'Class 10 pass with Mathematics & English + Local Language studied up to Class 10',
            'Knowledge of Cycling, Basic Computer Operation & Adequate Means of Livelihood',
          ],
        },
      ],
      prepNoteEn: 'India Post GDS does NOT conduct any written exam or interview — only Class 10 percentage counts.',
      prepNoteHi: 'इंडिया पोस्ट GDS में कोई परीक्षा या इंटरव्यू नहीं होता — केवल 10वीं बोर्ड के अंकों पर सीधी मेरिट बनती है।',
    };
  }

  // 2B. Direct Merit / Outsourcing / Consultant / Walk-in Samvida Jobs (CHECK BEFORE Central/IT/Teaching!)
  const isSamvida = !input.isPermanent && !isAdmission;
  const isExplicitWrittenExam = /\b(written test|written exam|cbt\b|online written|mcq\s*\d+|objective exam)/i.test(selStr);
  const isExplicitNoExam =
    /no written exam|no exam|pure academic merit|direct merit|walk-in|walk in|service record|apar|deputation|retired|100-point|sewayojan|hkrn|upnl|anganwadi|icds|dlsa|para legal|gram rozgar|kvk|shortlisting on qualification|cv shortlisting|telephonic|merit list on qualification|academic marks|career assessment/i.test(
      `${coreHay} ${selStr}`
    );

  // Samvida Medical/NHM/Hospital/AIIMS/ECHS (Split cleanly between CBT vs Direct Merit/Walk-in!)
  if (
    isSamvida &&
    !/sewayojan|upnl|hkrn/.test(coreHay) &&
    /nhm|nurse|nursing|anm|gnm|\bcho\b|pharmacist|lab tech|paramedical|hospital|medical|aiims|echs|arogyasathi|arogyakeralam|oshfws|jrhms|hmfw|dhs\b/.test(
      coreHay
    )
  ) {
    const hasExam = isExplicitWrittenExam && !/no written exam|pure academic merit|direct merit score/i.test(selStr);
    return {
      examNameEn: hasExam
        ? 'NHM / State Health Samvida Staff Nurse, CHO & Paramedical Written Exam Syllabus'
        : 'NHM / Hospital / ECHS Samvida — Direct Merit & Clinical Verification (No Exam)',
      examNameHi: hasExam
        ? 'NHM / स्वास्थ्य विभाग संविदा नर्स, CHO व पैरामेडिकल लिखित परीक्षा सिलेबस'
        : 'NHM / अस्पताल / ECHS संविदा — सीधी मेरिट / वॉक-इन इंटरव्यू (कोई लिखित परीक्षा नहीं)',
      hasWrittenExam: hasExam,
      selectionModeEn: hasExam
        ? 'Online/OMR Written MCQ Exam (80% Nursing/Medical + 20% GK/Aptitude) → Document Verification'
        : 'Academic Marks Merit / COVID-Govt Experience Bonus / Walk-in Interview → Council Registration & DV',
      selectionModeHi: hasExam
        ? 'लिखित MCQ परीक्षा (80% नर्सिंग/मेडिकल + 20% सामान्य ज्ञान) → डॉक्यूमेंट वेरिफिकेशन'
        : 'शैक्षणिक मेरिट / अनुभव अंक / वॉक-इन इंटरव्यू → नर्सिंग काउंसलिंग रजिस्ट्रेशन व DV',
      totalQuestions: hasExam ? '100 Objective MCQs' : 'No Written Exam (Merit / Walk-in)',
      totalMarks: hasExam ? '100 Marks' : 'Academic % + Experience Bonus',
      duration: hasExam ? '90–120 Minutes' : 'Direct Merit / Interview Schedule',
      negativeMarking: hasExam ? 'Zero Negative Marking (Most State NHM)' : 'Not Applicable',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: hasExam
        ? [
            {
              subjectEn: 'Core Nursing / CHO / Paramedical Subject (80% Weightage)',
              subjectHi: 'मुख्य नर्सिंग / CHO / पैरामेडिकल विषय (80% वेटेज)',
              weightage: '80 Qs · 80 Marks',
              topics: [
                'Anatomy & Physiology, Fundamentals of Nursing, Medical-Surgical, Midwifery & OBG, Pediatrics',
                'Community Health Nursing (CHO), Immunization, Pharmacology, Microbiology, Lab Diagnostics & First Aid',
              ],
            },
            {
              subjectEn: 'National Health Programs, Reasoning, GK & Basic Computer (20%)',
              subjectHi: 'राष्ट्रीय स्वास्थ्य योजनाएं (NHM), GK, रीजनिंग व बेसिक कंप्यूटर (20%)',
              weightage: '20 Qs · 20 Marks',
              topics: ['Ayushman Bharat, JSY, RBSK, Maternal-Child Health Schemes, Basic Maths/Reasoning & Hospital IT'],
            },
          ]
        : [
            {
              subjectEn: 'Merit Score Formula & Experience Weightage',
              subjectHi: 'मेरिट गणना और अनुभव अंकों का आधार',
              weightage: 'Primary Selection',
              topics: [
                '10th / 12th / GNM / B.Sc Nursing / B.Pharm / DMLT Percentage Marks + Govt/COVID Contractual Experience Bonus (where applicable)',
              ],
            },
            {
              subjectEn: 'Mandatory Council Registration & Clinical DV Checklist',
              subjectHi: 'अनिवार्य रजिस्ट्रेशन व डॉक्यूमेंट वेरिफिकेशन सूची',
              weightage: 'Mandatory DV',
              topics: [
                'Valid State Nursing / Pharmacy / Paramedical Council Registration, Degree/Diploma Marksheets, Domicile, Caste & Experience Certificate',
              ],
            },
          ],
      prepNoteEn: 'Valid State Nursing / Paramedical Council Registration Certificate is compulsory at verification.',
      prepNoteHi: 'डॉक्यूमेंट वेरिफिकेशन के समय वैध राज्य नर्सिंग/पैरामेडिकल काउंसिल रजिस्ट्रेशन अनिवार्य है।',
    };
  }

  // Samvida IT / BELTRON / DEO / CPCT (Check BEFORE generic No-Exam!)
  if (isSamvida && !/upnl|sewayojan|hkrn/.test(coreHay) && /beltron|data entry|\bdeo\b|cpct/.test(coreHay)) {
    return {
      examNameEn: 'BELTRON / Samvida Data Entry Operator (DEO) CBT & Typing Test Syllabus',
      examNameHi: 'BELTRON / संविदा डेटा एंट्री ऑपरेटर (DEO) CBT व टाइपिंग सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Computer MCQ CBT (60 Qs, 50% Qualifying — NIOS 336) / CPCT Score → Hindi & English Typing Test → DV',
      selectionModeHi: 'कंप्यूटर MCQ CBT (60 प्रश्न, 50% पास) → हिंदी/अंग्रेजी टाइपिंग टेस्ट → डॉक्यूमेंट वेरिफिकेशन',
      totalQuestions: '60 MCQs (BELTRON) · 75 Qs (MP CPCT)',
      totalMarks: '60 Marks (30 Qualifying)',
      duration: '60 Minutes',
      negativeMarking: 'Zero Negative Marking (कोई नेगेटिव मार्किंग नहीं)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'Computer Fundamentals, Operating System & Hardware (NIOS Code 336)',
          subjectHi: 'कंप्यूटर फंडामेंटल्स, हार्डवेयर व ऑपरेटिंग सिस्टम (NIOS 336)',
          weightage: '35% Weightage',
          topics: ['Input/Output Devices, Memory, Windows OS, File Management, Control Panel & Shortcut Keys'],
        },
        {
          subjectEn: 'MS Office Suite (MS Word, Excel Formulas, PowerPoint & Mail Merge)',
          subjectHi: 'MS Word, MS Excel (Formulas), PowerPoint एवं मेल मर्ज',
          weightage: '45% Weightage',
          topics: ['Document Formatting, Mail Merge, Excel Functions (SUM, IF, VLOOKUP, Pivot), Charts & Slide Design'],
        },
        {
          subjectEn: 'Internet, Email & Typing Speed Skill Test',
          subjectHi: 'इंटरनेट, ईमेल एवं हिंदी/अंग्रेजी टाइपिंग स्किल टेस्ट',
          weightage: '20% + Qualifying Typing',
          topics: ['English Typing: 30 WPM · Hindi Typing: 25 WPM (Mangal Inscript / Remington Gail as per notice)'],
        },
      ],
      prepNoteEn: 'BELTRON DEO questions strictly follow NIOS Data Entry Operations (Code 336) with zero negative marking.',
      prepNoteHi: 'BELTRON DEO के प्रश्न सीधे NIOS कोड 336 (Data Entry Operations) सिलेबस से आते हैं।',
    };
  }

  // Samvida Electricity DISCOM Technical CBT
  if (isSamvida && /electricity|discom/.test(coreHay)) {
    return {
      examNameEn: 'State Electricity DISCOM Samvida Technical CBT & Practical Syllabus',
      examNameHi: 'बिजली विभाग (DISCOM) संविदा टेक्नीशियन / लाइनमैन CBT सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Technical CBT Exam (100 Marks) → Practical Pole/Line Trade Test → Document Verification',
      selectionModeHi: 'टेक्निकल CBT परीक्षा (100 अंक) → प्रैक्टिकल ट्रेड टेस्ट → डॉक्यूमेंट वेरिफिकेशन',
      totalQuestions: '100 Objective MCQs',
      totalMarks: '100 Marks',
      duration: '120 Minutes',
      negativeMarking: '0.25 Marks (or No Negative — Check Notice)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'ITI Electrician / Lineman / Wireman Trade Theory (75% Weightage)',
          subjectHi: 'ITI इलेक्ट्रिशियन / लाइनमैन ट्रेड थ्योरी (75% वेटेज)',
          weightage: '75 Qs · 75 Marks',
          topics: ['Ohm’s Law, AC/DC Circuits, Transformers, Motors, Overhead Lines, Earthing, Safety Tools & Domestic Wiring'],
        },
        {
          subjectEn: 'General Awareness, Reasoning & Basic Computer (25% Weightage)',
          subjectHi: 'सामान्य ज्ञान, रीजनिंग एवं बेसिक कंप्यूटर (25% वेटेज)',
          weightage: '25 Qs · 25 Marks',
          topics: ['State GK, Elementary Maths, Logical Reasoning & Basic Computer Knowledge'],
        },
      ],
      prepNoteEn: 'Practical electrical safety and pole-climbing/wiring skill tests are mandatory after CBT.',
      prepNoteHi: 'CBT के बाद बिजली सुरक्षा व वायरिंग/पोल प्रैक्टिकल टेस्ट पास करना अनिवार्य होता है।',
    };
  }

  // Samvida Teaching (KVS Contractual, Delhi Guest Teacher, KGBV)
  if (isSamvida && /kvs|guest teacher|kgbv|teacher/.test(coreHay)) {
    return {
      examNameEn: 'Samvida Teacher / KVS Contractual / KGBV — Academic Merit & Demo Interview',
      examNameHi: 'संविदा शिक्षक / KVS कॉन्ट्रैक्ट / KGBV — शैक्षणिक मेरिट व डेमो इंटरव्यू',
      hasWrittenExam: false,
      selectionModeEn: 'Academic Merit (10th + 12th + Graduation + B.Ed/D.El.Ed + CTET) → Demo Class / Walk-in Interview → DV',
      selectionModeHi: 'शैक्षणिक मेरिट (10वीं, 12वीं, स्नातक, B.Ed/BTC) → डेमो टीचिंग / इंटरव्यू → डॉक्यूमेंट वेरिफिकेशन',
      totalQuestions: 'No Written Exam (Merit + Interview)',
      totalMarks: '100% Academic Merit / Interview Score',
      duration: 'Walk-in / Merit Schedule',
      negativeMarking: 'Not Applicable',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'Academic Merit Calculation & Demo Teaching Topics',
          subjectHi: 'मेरिट गणना व डेमो इंटरव्यू की तैयारी',
          weightage: 'Merit + Demo',
          topics: [
            'NCERT Class 1–12 Core Subject Concepts (as per PRT/TGT/PGT post), Lesson Planning & Classroom Communication',
            'Child-Centered Teaching, NEP 2020 Basics, Bilingual Fluency & Computer/Smart-Board Familiarity',
          ],
        },
        {
          subjectEn: 'Mandatory Documents for Interview / DV',
          subjectHi: 'इंटरव्यू / वेरिफिकेशन के जरूरी दस्तावेज़',
          weightage: 'Mandatory DV',
          topics: ['All Original Marksheets, B.Ed/D.El.Ed Degree, CTET/TET Certificate, Bio-data Form & Experience Certificates'],
        },
      ],
      prepNoteEn: 'Guest Teacher (Delhi DoE) & KGBV selections are purely academic merit-based; KVS Contractual holds walk-in interviews.',
      prepNoteHi: 'गेस्ट टीचर व KGBV में सीधी शैक्षणिक मेरिट से और KVS संविदा में वॉक-इन इंटरव्यू से चयन होता है।',
    };
  }

  // ALL Other Direct Merit / Outsourcing / Consultant / Walk-in Samvida Jobs (Sewayojan, HKRN, UPNL, Anganwadi, Panchayat, DLSA, KVK, Nagar Nigam, SSC HQ Consultant, SBI BC, Metro Screening)
  if (isSamvida && (isExplicitNoExam || !isExplicitWrittenExam)) {
    return {
      examNameEn: `${input.department} Samvida — Direct Merit / Shortlisting & Skill/Interview (No Exam)`,
      examNameHi: `${input.department} संविदा — सीधी मेरिट / शॉर्टलिस्टिंग / इंटरव्यू (बिना लिखित परीक्षा)`,
      hasWrittenExam: false,
      selectionModeEn: input.selectionText || 'Qualification Merit / Portal Shortlisting → Practical Skill Test / Interview → Document Verification',
      selectionModeHi: 'शैक्षणिक योग्यता मेरिट / पोर्टल शॉर्टलिस्टिंग → स्किल टेस्ट / इंटरव्यू → डॉक्यूमेंट वेरिफिकेशन',
      totalQuestions: 'No Written Exam (0 Questions)',
      totalMarks: 'Academic Merit / Portal Score / Interview',
      duration: 'Direct Shortlisting / Interview Schedule',
      negativeMarking: 'Not Applicable',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'Selection & Merit Shortlisting Criteria',
          subjectHi: 'चयन व मेरिट शॉर्टलिस्टिंग के मुख्य नियम',
          weightage: 'Primary Selection',
          topics: [
            'Qualification Percentage (8th/10th/12th/ITI/Graduation as per post) & Relevant Prior Work Experience',
            'Sewayojan / HKRN / UPNL: Online Portal Profile Verification, Income/Domicile Priority & Automated Shortlisting',
            'Consultant / Deputation / Banking BC / Court PLV: Service Record, APAR Scrutiny & Personal Interview',
          ],
        },
        {
          subjectEn: 'Practical Readiness & Document Verification Checklist',
          subjectHi: 'इंटरव्यू / स्किल टेस्ट व डॉक्यूमेंट वेरिफिकेशन तैयारी',
          weightage: 'Final Verification',
          topics: [
            'Original Educational Marksheets, Domicile, Caste/Income/EWS Certificate, Aadhaar, Photos & Experience Letters',
            'Basic Post-Specific Practical Knowledge, Typing/Computer Handling (for clerical posts) & Local Language Skills',
          ],
        },
      ],
      prepNoteEn: 'No written exam is held for this Samvida/outsourcing recruitment. Always verify exact terms in the official PDF above.',
      prepNoteHi: 'इस संविदा/आउटसोर्सिंग भर्ती में लिखित परीक्षा नहीं होती — चयन सीधे मेरिट/शॉर्टलिस्टिंग/इंटरव्यू से होता है।',
    };
  }

  // =========================================================================
  // PART 3: PERMANENT CENTRAL & STATE GOVERNMENT EXAMS (EXACT BOARD MATCHING)
  // =========================================================================

  // 3A. Permanent Central UPSC
  if (/perm-central-upsc|\bupsc\b|upsconline|upsc\.gov\.in/.test(coreHay)) {
    return {
      examNameEn: 'UPSC (CSE IAS/IPS, NDA, CDS, CAPF, EPFO) Official Exam Syllabus',
      examNameHi: 'UPSC (IAS/IPS, NDA, CDS, CAPF, EPFO) आधिकारिक परीक्षा सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Prelims (Objective) → Mains (Written / Descriptive) → Personality Test / SSB Interview',
      selectionModeHi: 'प्रारंभिक परीक्षा (Prelims) → मुख्य परीक्षा (Mains) → साक्षात्कार (Interview / SSB)',
      totalQuestions: 'GS-I: 100 Qs · CSAT: 80 Qs (CSE Prelims)',
      totalMarks: '400 Marks Prelims (200 + 200)',
      duration: '120 Minutes per Paper',
      negativeMarking: '1/3rd (0.33 Marks per wrong answer)',
      officialSyllabusPageUrl: 'https://upsc.gov.in/examinations/revised-syllabus-scheme',
      subjects: [
        {
          subjectEn: 'General Studies Paper-I (Prelims Merit Deciding)',
          subjectHi: 'सामान्य अध्ययन पेपर-I (GS Core — मेरिट आधारित)',
          weightage: '100 Qs · 200 Marks',
          topics: [
            'National/International Current Affairs, Indian History & Freedom Struggle, Indian & World Geography',
            'Indian Polity & Constitution, Economic & Social Development, Environment, Ecology & General Science',
          ],
        },
        {
          subjectEn: 'CSAT Paper-II (33% Qualifying) / NDA-CDS Maths & English',
          subjectHi: 'CSAT पेपर-II (33% क्वालिफाइंग) / NDA-CDS गणित व अंग्रेजी',
          weightage: '80 Qs · 200 Marks',
          topics: ['Reading Comprehension, Logical Reasoning, Analytical Ability, Class 10 Numeracy & Data Interpretation'],
        },
        {
          subjectEn: 'Mains Written Papers (Essay, GS I–IV & 1 Optional Subject)',
          subjectHi: 'मुख्य परीक्षा (निबंध, GS I–IV व 1 वैकल्पिक विषय)',
          weightage: '1750 Marks + 275 Interview',
          topics: ['Essay (250), GS-I Heritage/Geo, GS-II Polity/IR, GS-III Economy/Tech, GS-IV Ethics + Optional (500)'],
        },
      ],
      prepNoteEn: 'Download the official UPSC revised scheme & syllabus PDF directly from upsc.gov.in above.',
      prepNoteHi: 'UPSC का आधिकारिक सिलेबस PDF ऊपर upsc.gov.in लिंक से सीधा डाउनलोड करें।',
    };
  }

  // 3B. Permanent Central Banking & Insurance (IBPS, SBI, RBI, NABARD, LIC)
  if (/perm-central-ibps|perm-central-sbi|\bibps\b|\bsbi\b|\brbi\b|nabard|\blic\b/.test(coreHay)) {
    return {
      examNameEn: 'IBPS / SBI / RBI / NABARD / LIC Prelims & Mains CBT Exam Syllabus',
      examNameHi: 'बैंकिंग व बीमा (IBPS / SBI / RBI / LIC) प्रीलिम्स व मेन्स सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Prelims CBT → Mains CBT (+ Descriptive Letter/Essay for PO/Officer) → Interview / LPT',
      selectionModeHi: 'प्रीलिम्स CBT → मेन्स CBT → इंटरव्यू / स्थानीय भाषा परीक्षण (LPT)',
      totalQuestions: '100 Qs (Prelims) · 155–190 Qs (Mains)',
      totalMarks: '100 Marks (Prelims) · 200 Marks (Mains)',
      duration: '60 Min (Prelims — 20 Min Sectional Timers)',
      negativeMarking: '0.25 Marks (1/4th)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'Reasoning Ability & Computer Aptitude',
          subjectHi: 'तर्कशक्ति एवं कंप्यूटर अभिरुचि (Reasoning)',
          weightage: '35 Qs (Pre) · 45–50 Qs (Mains)',
          topics: ['Puzzles & Seating Arrangement (Floor, Box, Circular), Syllogism, Inequality, Coding, Input-Output & Logical Reasoning'],
        },
        {
          subjectEn: 'Quantitative Aptitude & Data Analysis (DI)',
          subjectHi: 'गणित एवं डेटा इंटरप्रिटेशन (Quant & DI)',
          weightage: '35 Qs (Pre) · 35–50 Qs (Mains)',
          topics: ['DI (Table, Pie, Bar, Caselet), Simplification, Number Series, Quadratic Eq & Arithmetic Word Problems'],
        },
        {
          subjectEn: 'English Language + Financial/Banking Awareness (Mains)',
          subjectHi: 'अंग्रेजी भाषा + बैंकिंग व वित्तीय जागरूकता (Mains)',
          weightage: '30 Qs (Pre) · 75–90 Qs (Mains)',
          topics: ['Reading Comprehension, Cloze Test, Para Jumbles, RBI Monetary Policy, Banking Terms, Union Budget & 6-Month Current Affairs'],
        },
      ],
      prepNoteEn: 'Sectional timers apply in IBPS/SBI Prelims & Mains; Descriptive Essay/Letter is required for PO/Officer posts.',
      prepNoteHi: 'IBPS/SBI परीक्षा में हर सेक्शन का समय अलग से निर्धारित (Sectional Timing) होता है।',
    };
  }

  // 3C. Permanent Central Railway RRB / RRC
  if (/perm-central-rrb|rrbcdg|rrbapply|\brrb\b|indian railways/.test(coreHay)) {
    return {
      examNameEn: 'Indian Railways (RRB NTPC, Group D, ALP, Technician, RPF, JE) CBT Syllabus',
      examNameHi: 'भारतीय रेलवे (RRB NTPC / Group D / ALP / RPF / JE) CBT सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'CBT-1 → CBT-2 / CBAT Psycho / Typing / PET (Post-wise) → Document Verification & Medical',
      selectionModeHi: 'CBT-1 → CBT-2 / साइको / टाइपिंग / फिजिकल PET → डॉक्यूमेंट वेरिफिकेशन व मेडिकल',
      totalQuestions: '100 Qs (NTPC / Group D) · 75 Qs (ALP CBT-1)',
      totalMarks: '100 Marks',
      duration: '90 Minutes (60 Min ALP CBT-1)',
      negativeMarking: '1/3rd (0.33 Marks per wrong answer)',
      officialSyllabusPageUrl: 'https://www.rrbcdg.gov.in/',
      subjects: [
        {
          subjectEn: 'Mathematics (Arithmetic & Elementary)',
          subjectHi: 'गणित (Mathematics)',
          weightage: '25–30 Qs',
          topics: ['Number System, BODMAS, LCM/HCF, Ratio, Percentage, Profit-Loss, SI/CI, Time-Work, Mensuration, Algebra & Trigonometry'],
        },
        {
          subjectEn: 'General Intelligence & Reasoning',
          subjectHi: 'सामान्य बुद्धिमत्ता व रीजनिंग',
          weightage: '25–30 Qs',
          topics: ['Analogies, Series, Coding-Decoding, Relationships, Syllogism, Venn Diagram, Statement-Conclusion & Data Sufficiency'],
        },
        {
          subjectEn: 'General Science (NCERT 10th) & General Awareness / Current Affairs',
          subjectHi: 'सामान्य विज्ञान (NCERT कक्षा 10) एवं सामान्य ज्ञान / करंट अफेयर्स',
          weightage: '40–45 Qs',
          topics: ['Physics, Chemistry, Biology (10th NCERT), Indian Polity, History, Geography, Railways GK & National Current Affairs'],
        },
      ],
      prepNoteEn: 'For ALP/Technician/JE CBT-2, Part-B tests Relevant ITI Trade or Engineering Branch (35% Qualifying).',
      prepNoteHi: 'ALP/टेक्नीशियन/JE CBT-2 में संबंधित ITI ट्रेड या इंजीनियरिंग विषय का अलग पेपर शामिल होता है।',
    };
  }

  // 3D. Permanent Central Defence & CAPF + State Police (UP Police etc.)
  if (
    !/perm-central-ssc|ssc\.gov\.in|staff selection commission/.test(coreHay) &&
    /perm-central-defence|perm-up-police|uppbpb|constable|sub inspector|capf|agniveer|army|navy|air force/.test(coreHay)
  ) {
    const isUpPolice = /up-police|uppbpb/.test(coreHay);
    return {
      examNameEn: isUpPolice
        ? 'UP Police (UPPRPB Constable / SI / Radio Operator) Written Exam & PET/PST'
        : 'Indian Army / Navy / Air Force Agniveer & CAPF (BSF/CRPF/CISF) Exam Syllabus',
      examNameHi: isUpPolice
        ? 'UP पुलिस (UPPRPB सिपाही / दरोगा SI) लिखित परीक्षा सिलेबस व फिजिकल'
        : 'सेना अग्निवीर (Army/Navy/Air Force) एवं CAPF डिफेंस परीक्षा सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Written Exam (OMR/CBT) → Physical Standard & Race (PST/PET) → Medical & Document Verification',
      selectionModeHi: 'लिखित परीक्षा (OMR/CBT) → शारीरिक मापतौल व दौड़ (PST/PET) → मेडिकल व DV',
      totalQuestions: isUpPolice ? '150 Qs (Constable) · 160 Qs (SI)' : '50–100 Qs (Agniveer / CAPF)',
      totalMarks: isUpPolice ? '300 Marks (Constable) · 400 Marks (SI)' : '100–200 Marks',
      duration: isUpPolice ? '120 Minutes (2 Hours)' : '60–120 Minutes',
      negativeMarking: isUpPolice ? '0.50 Marks (Constable) · Zero (UP SI)' : '0.25 Marks (1/4th)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'General Knowledge, Current Affairs & Basic Law/Constitution (Moolvidhi for SI)',
          subjectHi: 'सामान्य ज्ञान, करंट अफेयर्स, UP GK एवं मूलविधि/संविधान (SI हेतु)',
          weightage: isUpPolice ? '38–40 Qs' : '30% Weightage',
          topics: ['Indian History, Constitution, Geography, Science, Current Affairs · UP Police Admin, Human Rights & BNS/BNSS (for SI)'],
        },
        {
          subjectEn: isUpPolice ? 'General Hindi (सामान्य हिंदी)' : 'General Science (Physics/Chem/Bio) & English',
          subjectHi: isUpPolice ? 'सामान्य हिंदी (व्याकरण एवं साहित्य)' : 'सामान्य विज्ञान एवं अंग्रेजी',
          weightage: isUpPolice ? '37–40 Qs' : '35% Weightage',
          topics: isUpPolice
            ? ['वर्णमाला, तद्भव-तत्सम, पर्यायवाची, विलोम, संधि, समास, रस-छंद-अलंकार, मुहावरे, गद्यांश व प्रसिद्ध लेखक']
            : ['NCERT Class 10/12 Physics, Chemistry, Biology (Agniveer GD/Tech) & English Grammar/Comprehension'],
        },
        {
          subjectEn: 'Numerical Ability (Maths) & Mental Aptitude / Reasoning',
          subjectHi: 'गणित एवं मानसिक अभिरुचि / रीजनिंग',
          weightage: isUpPolice ? '75–80 Qs' : '35% Weightage',
          topics: ['Arithmetic (Percentage, Ratio, Profit-Loss, SI/CI, Time-Work, Mensuration) + Logical Reasoning, Blood Relation & Coding'],
        },
      ],
      prepNoteEn: isUpPolice
        ? 'Physical PET: 4.8 km in 25 min (Male) / 2.4 km in 14 min (Female) after clearing written exam.'
        : 'Phase-2 Physical Fitness Test (1.6 km run, push-ups, chin-ups) & Medical Examination follow the CBT.',
      prepNoteHi: isUpPolice
        ? 'लिखित परीक्षा पास करने के बाद पुरुष 4.8 किमी (25 मिनट) और महिला 2.4 किमी (14 मिनट) दौड़ (PET) अनिवार्य है।'
        : 'CBT के बाद 1.6 किमी दौड़, फिजिकल फिटनेस टेस्ट और मेडिकल परीक्षण होता है।',
    };
  }

  // 3E. Permanent Teaching (KVS, NVS, EMRS, UPESSC, Chandigarh Education)
  if (/perm-central-kvs|perm-up-upessc|perm-ut-chandigarh/.test(coreHay)) {
    return {
      examNameEn: `${input.department} Permanent Teacher (PRT / TGT / PGT) CBT Exam Syllabus`,
      examNameHi: `${input.department} परमानेंट शिक्षक (PRT / TGT / PGT) लिखित परीक्षा सिलेबस`,
      hasWrittenExam: true,
      selectionModeEn: 'Written Exam (CBT / OMR) → Demo Teaching & Interview (KVS/NVS) / Merit (UP TGT) → Document Verification',
      selectionModeHi: 'लिखित परीक्षा (CBT / OMR) → डेमो टीचिंग / इंटरव्यू (पद अनुसार) → डॉक्यूमेंट वेरिफिकेशन',
      totalQuestions: '150–180 Objective MCQs',
      totalMarks: '150–180 Marks (UP TGT: 125 Qs · 500 Marks)',
      duration: '150–180 Minutes',
      negativeMarking: 'Zero (KVS / UP TGT-PGT) · 0.25 (NVS / EMRS)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'Concerned Teaching Subject Specific (Highest Weightage — 50–100%)',
          subjectHi: 'संबंधित शिक्षण विषय (NCERT / स्नातक-स्नातकोत्तर स्तर)',
          weightage: '80–125 Qs',
          topics: [
            'PRT: Hindi, English, Maths & EVS (NCERT Class 1–8)',
            'TGT/PGT: Complete Subject Syllabus (Hindi, Maths, Science, SST, English, Commerce, Bio, etc. up to Graduation/PG)',
          ],
        },
        {
          subjectEn: 'Pedagogy, Child Development, NEP 2020 & Education Psychology',
          subjectHi: 'शिक्षणशास्त्र (Pedagogy), बाल विकास व NEP 2020',
          weightage: '40–60 Marks (KVS/NVS/EMRS)',
          topics: ['Understanding the Learner, Inclusive Education, RTE Act 2009, Assessment, Classroom Leadership & NEP 2020'],
        },
        {
          subjectEn: 'General Hindi, English, GK, Reasoning & ICT Computer',
          subjectHi: 'सामान्य हिंदी, अंग्रेजी, GK, रीजनिंग एवं कंप्यूटर (ICT)',
          weightage: '30–40 Marks',
          topics: ['Language Competency, Current Affairs, Analytical Reasoning & Computer Literacy in Education'],
        },
      ],
      prepNoteEn: 'CTET / State TET qualification is required for PRT & TGT posts; UP TGT/PGT has 125 subject-only MCQs.',
      prepNoteHi: 'PRT व TGT के लिए CTET/TET अनिवार्य है; UP TGT/PGT में सभी 125 प्रश्न संबंधित विषय से आते हैं।',
    };
  }

  // 3F. Permanent AIIMS NORCET / CRE & ESIC Nursing/Medical
  if (/perm-central-aiims-norcet/.test(coreHay)) {
    return {
      examNameEn: 'AIIMS NORCET (Prelims + Mains) & ESIC Nursing Officer / CRE CBT Syllabus',
      examNameHi: 'AIIMS NORCET (प्री + मेन्स) व ESIC नर्सिंग ऑफिसर CBT सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'NORCET Stage-I (Prelims Qualifying) → Stage-II (Mains Clinical Scenario CBT) → AIIMS Allotment & DV',
      selectionModeHi: 'NORCET स्टेज-I (प्रीलिम्स) → स्टेज-II (मेन्स क्लीनिकल CBT) → AIIMS सीट अलॉटमेंट व DV',
      totalQuestions: '100 Qs (Stage-I: 80 Nursing + 20 GK) · 160 Qs (Stage-II)',
      totalMarks: '100 Marks (Stage-I) · 160 Marks (Stage-II)',
      duration: '90 Min (Stage-I) · 180 Min (Stage-II)',
      negativeMarking: '1/3rd (-0.33 Marks per wrong answer)',
      officialSyllabusPageUrl: 'https://www.aiimsexams.ac.in/',
      subjects: [
        {
          subjectEn: 'Core Nursing Clinical & Theory Subjects (80% in Pre · 100% in Mains)',
          subjectHi: 'मुख्य नर्सिंग व क्लीनिकल प्रैक्टिस विषय (80% प्री · 100% मेन्स)',
          weightage: '80 Qs (Pre) · 160 Qs (Mains)',
          topics: [
            'Fundamentals of Nursing, Medical-Surgical Nursing, Critical Care/ICU, OBG & Midwifery, Pediatric Nursing',
            'Community Health, Psychiatric Nursing, Pharmacology, Anatomy/Physiology & Image/Clinical-Scenario Questions',
          ],
        },
        {
          subjectEn: 'General Knowledge & Aptitude (Stage-I Prelims Only)',
          subjectHi: 'सामान्य ज्ञान, करंट अफेयर्स व रीजनिंग (केवल स्टेज-I प्रीलिम्स)',
          weightage: '20 Qs · 20 Marks',
          topics: ['Current Affairs, General Science, Basic Maths, Logical Reasoning & Indian Polity'],
        },
      ],
      prepNoteEn: 'NORCET Stage-II Mains tests practical hospital clinical scenarios and nursing procedures with sectional timers.',
      prepNoteHi: 'NORCET स्टेज-II मेन्स में 100% प्रश्न अस्पताल के क्लीनिकल केस व नर्सिंग प्रैक्टिस पर आधारित होते हैं।',
    };
  }

  // 3G. Permanent Supreme Court & High Courts (SCI, Allahabad HC)
  if (/perm-central-sci|perm-up-allahabad-hc|allahabadhighcourt|sci\.gov\.in/.test(coreHay)) {
    return {
      examNameEn: `${input.department} (RO / ARO / Junior Court Assistant / Group C & D) Syllabus`,
      examNameHi: `${input.department} (RO / ARO / जूनियर कोर्ट असिस्टेंट / ग्रुप C व D) सिलेबस`,
      hasWrittenExam: true,
      selectionModeEn: 'Stage-1 Objective Written Exam → Stage-2 Computer Typing / Shorthand / Descriptive Test → DV',
      selectionModeHi: 'चरण-1 वस्तुनिष्ठ लिखित परीक्षा → चरण-2 कंप्यूटर टाइपिंग / स्टेनोग्राफी टेस्ट → डॉक्यूमेंट वेरिफिकेशन',
      totalQuestions: '100–200 Objective MCQs',
      totalMarks: '100–200 Marks',
      duration: '90–180 Minutes',
      negativeMarking: 'Zero Negative (Allahabad HC) · 0.25 (SCI JCA)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'General English & General Hindi (Grammar, Vocabulary & Comprehension)',
          subjectHi: 'सामान्य अंग्रेजी एवं सामान्य हिंदी (व्याकरण व गद्यांश)',
          weightage: '35–50% Weightage',
          topics: ['Error Detection, Comprehension, Idioms, Translation, Precis/Essay (for SCI JCA) & Hindi Vyakaran (for AHC)'],
        },
        {
          subjectEn: 'General Studies, Indian Constitution, Judiciary GK & Current Affairs',
          subjectHi: 'सामान्य अध्ययन, भारतीय संविधान, न्यायपालिका GK व करंट अफेयर्स',
          weightage: '25–30% Weightage',
          topics: ['Indian Polity, Supreme/High Court Articles, History, Geography, State GK & National Current Events'],
        },
        {
          subjectEn: 'General Aptitude, Computer Knowledge & Typing Skill Test',
          subjectHi: 'गणित/रीजनिंग, कंप्यूटर ज्ञान एवं अनिवार्य टाइपिंग टेस्ट',
          weightage: '25% + Qualifying Typing',
          topics: ['Arithmetic, Reasoning, MS Office/Internet Basics + English (30–35 WPM) / Hindi (25 WPM) Computer Typing'],
        },
      ],
      prepNoteEn: 'Allahabad High Court RO/ARO & Group C/D exams have ZERO negative marking; typing accuracy is critical.',
      prepNoteHi: 'इलाहाबाद हाईकोर्ट की परीक्षाओं में कोई नेगेटिव मार्किंग नहीं होती — कंप्यूटर टाइपिंग स्पीड व एक्यूरेसी निर्णायक होती है।',
    };
  }

  // 3H. Permanent ISRO / DRDO / BARC / Maharatna PSU & UPPCL / KGMU / SGPGI
  if (/perm-central-psu-isro|perm-up-uppcl/.test(coreHay)) {
    const isUppcl = /uppcl/.test(coreHay);
    return {
      examNameEn: isUppcl
        ? 'UPPCL (TG-2 / JE / Executive Assistant) & State Medical Tech CBT Syllabus'
        : 'ISRO / DRDO CEPTAM / BARC / Maharatna PSU Technical & Aptitude CBT Syllabus',
      examNameHi: isUppcl
        ? 'UPPCL (TG-2, JE, एग्जीक्यूटिव असिस्टेंट) एवं राज्य मेडिकल टेक सिलेबस'
        : 'ISRO / DRDO CEPTAM / BARC एवं महारत्न PSU टेक्निकल परीक्षा सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: isUppcl
        ? 'CBT Part-1 (CCC Computer Qualifying 20/50) + Part-2 (Technical Trade / Aptitude Merit) → Typing/DV'
        : 'GATE Score / Written CBT (Technical Core + General Aptitude) → Trade Test / Personal Interview → DV',
      selectionModeHi: isUppcl
        ? 'CBT भाग-1 (CCC कंप्यूटर 50 में से 20 अंक अनिवार्य) + भाग-2 (मुख्य ट्रेड/एप्टीट्यूड मेरिट) → DV'
        : 'GATE स्कोर / टेक्निकल CBT परीक्षा → स्किल/ट्रेड टेस्ट / इंटरव्यू → डॉक्यूमेंट वेरिफिकेशन',
      totalQuestions: isUppcl ? '50 Qs (CCC Computer) + 180–200 Qs (Main)' : '80–120 Objective MCQs',
      totalMarks: isUppcl ? '200 Marks (Merit) + 50 Qualifying' : '100–300 Marks',
      duration: '120–180 Minutes',
      negativeMarking: '0.25 Marks (1/4th) · 1/3rd (ISRO)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'Core Engineering / ITI Trade / Technical Discipline (70–75%)',
          subjectHi: 'मुख्य इंजीनियरिंग / ITI ट्रेड / टेक्निकल विषय (70–75%)',
          weightage: '150 Qs (UPPCL) · 80–100 Qs (ISRO/DRDO)',
          topics: [
            'Electrical / Electronics / Mechanical / Civil / CS Core B.Tech/Diploma Syllabus OR ITI Electrician/Fitter NIMI Theory',
          ],
        },
        {
          subjectEn: isUppcl
            ? 'NIELIT CCC Computer (50 Qs — Min 20 Qualifying) + GK, Reasoning, Hindi & English'
            : 'General Intelligence, Quantitative Aptitude, English & General Science',
          subjectHi: isUppcl
            ? 'NIELIT CCC कंप्यूटर (50 में से 20 अनिवार्य) + GK, रीजनिंग, हिंदी व अंग्रेजी'
            : 'रीजनिंग, गणित, सामान्य अंग्रेजी एवं सामान्य विज्ञान',
          weightage: isUppcl ? '50 Qs CCC + 50 Qs Non-Tech' : '25–30% Weightage',
          topics: [
            'Computer Fundamentals, LibreOffice/MS Office, Networking + Logical Reasoning, Elementary Maths & Grammar',
          ],
        },
      ],
      prepNoteEn: isUppcl
        ? 'In UPPCL exams, Part-2 merit copy is evaluated ONLY if you score 20+ out of 50 in Part-1 CCC Computer.'
        : 'DRDO CEPTAM STA-B/Tech-A conducts Tier-I Screening + Tier-II Trade/Subject CBT with zero negative marking.',
      prepNoteHi: isUppcl
        ? 'UPPCL में भाग-1 (CCC कंप्यूटर) में 50 में से 20 अंक लाना अनिवार्य है, तभी भाग-2 की कॉपी जांची जाती है।'
        : 'ISRO/BARC/PSU में कोर इंजीनियरिंग/ट्रेड विषय से 75% से अधिक प्रश्न पूछे जाते हैं।',
    };
  }

  // 3I. Permanent State PSC & State SSC (ALL 28 States + UTs + UPSSSC + UPPSC!)
  // MUST come BEFORE Central SSC so "State PSC / SSC" NEVER falls into Central SSC!
  if (/perm-state-|perm-ut-|perm-up-upsssc|perm-up-uppsc|state-psc-ssc|upsssc|uppsc|\bbpsc\b|\brpsc\b|\bmpsc\b|\bhpsc\b|\btnpsc\b|\bkpsc\b|\bopsc\b|\bjpsc\b|\bgpsc\b|\bappsc\b|\btgpsc\b|\bwbpsc\b|\bapsc\b|\bdsssb\b/.test(coreHay) || /state-psc-ssc/.test(catStr)) {
    const isUpsssc = /upsssc/.test(coreHay);
    return {
      examNameEn: isUpsssc
        ? 'UPSSSC PET, Lekhpal, VDO, Junior Assistant & State Group-C Syllabus'
        : `${input.state} State PSC & State SSC (${input.department}) Official Syllabus`,
      examNameHi: isUpsssc
        ? 'UPSSSC PET, लेखपाल, VDO, जूनियर असिस्टेंट व ग्रुप-C सिलेबस'
        : `${input.state} राज्य लोक सेवा आयोग व चयन बोर्ड (${input.department}) सिलेबस`,
      hasWrittenExam: true,
      selectionModeEn: isUpsssc
        ? 'UPSSSC PET Qualifying Score → Post-Wise Mains Written Exam (100 Qs) → Typing / DV'
        : 'Prelims / State CET → Mains Written / CBT → Skill Test / Interview (Post-wise) → Document Verification',
      selectionModeHi: isUpsssc
        ? 'UPSSSC PET स्कोर → पदवार मुख्य परीक्षा (100 प्रश्न) → टाइपिंग / डॉक्यूमेंट वेरिफिकेशन'
        : 'प्रारंभिक परीक्षा (Prelims/CET) → मुख्य परीक्षा → स्किल टेस्ट / इंटरव्यू → डॉक्यूमेंट वेरिफिकेशन',
      totalQuestions: isUpsssc ? '100 Objective MCQs' : '100–150 Objective MCQs (Prelims)',
      totalMarks: isUpsssc ? '100 Marks' : '150–200 Marks',
      duration: '120 Minutes (2 Hours)',
      negativeMarking: isUpsssc ? '0.25 Marks (1/4th)' : '0.25 or 1/3rd (As per State Board Notice)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: `General Studies & ${input.state} State Special GK (Highest Weightage)`,
          subjectHi: `सामान्य अध्ययन एवं ${input.state} राज्य विशेष GK (सर्वाधिक वेटेज)`,
          weightage: '40–50% Weightage',
          topics: [
            'Indian History, Polity & Constitution, Geography, Indian Economy, Environment & General Science',
            `${input.state} History, Culture, Geography, Districts, State Budget, Welfare Schemes & Current Affairs`,
          ],
        },
        {
          subjectEn: 'General Hindi / State Official Language & Comprehension',
          subjectHi: 'सामान्य हिंदी / राज्य भाषा एवं व्याकरण',
          weightage: '20–25% Weightage',
          topics: ['संधि, समास, विलोम, पर्यायवाची, वाक्यांश के लिए एक शब्द, मुहावरे, शुद्ध वर्तनी, अपठित गद्यांश व पत्र लेखन'],
        },
        {
          subjectEn: 'Mathematics, Graph/Table Interpretation (DI) & Logical Reasoning',
          subjectHi: 'गणित, ग्राफ/तालिका विश्लेषण (DI) एवं तर्कशक्ति',
          weightage: '20–25% Weightage',
          topics: ['Arithmetic (Percentage, Average, Ratio, Profit-Loss), Graph & Table Analysis (20 Marks in UPSSSC PET) & Reasoning'],
        },
        {
          subjectEn: 'Computer Knowledge (CCC Level) / Post-Specific Technical Section',
          subjectHi: 'कंप्यूटर ज्ञान (CCC स्तर) / पद संबंधित विषय',
          weightage: '10–15% Weightage',
          topics: ['MS Office, Internet, Cyber Security, e-Governance, AI Basics & Post-Specific Technical/Revenue Laws'],
        },
      ],
      prepNoteEn: `Every ${input.state} board uploads post-wise syllabus PDFs alongside each Advertisement on its official portal.`,
      prepNoteHi: `${input.state} राज्य बोर्ड हर विज्ञापन के साथ पद-विशेष का आधिकारिक सिलेबस PDF अपनी वेबसाइट पर जारी करता है।`,
    };
  }

  // 3J. Permanent Central SSC & EPFO / FCI / AAI National CBT
  if (/perm-central-ssc|perm-central-epfo|ssc\.gov\.in|staff selection commission/.test(coreHay)) {
    const isEpfoFci = /epfo|fci|aai/.test(coreHay);
    return {
      examNameEn: isEpfoFci
        ? 'EPFO SSA / ESIC UDC / FCI AG-III / AAI ATC National CBT Exam Syllabus'
        : 'SSC (CGL, CHSL, MTS, GD, CPO, Stenographer, JE) Tier-I & Tier-II CBT Syllabus',
      examNameHi: isEpfoFci
        ? 'EPFO / ESIC / FCI / AAI राष्ट्रीय CBT परीक्षा सिलेबस'
        : 'SSC (CGL, CHSL, MTS, GD, CPO, स्टेनो) टियर-I व टियर-II सिलेबस',
      hasWrittenExam: true,
      selectionModeEn: 'Tier-I CBT → Tier-II CBT / Typing / Shorthand / PET (Post-wise) → Document Verification',
      selectionModeHi: 'टियर-I CBT → टियर-II CBT / टाइपिंग / फिजिकल (पद अनुसार) → डॉक्यूमेंट वेरिफिकेशन',
      totalQuestions: '100 Qs (CGL/CHSL Tier-I) · 80 Qs (GD) · 150 Qs (EPFO)',
      totalMarks: '200 Marks (Tier-I)',
      duration: '60 Minutes (SSC Tier-I)',
      negativeMarking: '0.50 Marks (CGL/CHSL) · 0.25 Marks (GD/FCI)',
      officialSyllabusPageUrl: input.portalUrl,
      subjects: [
        {
          subjectEn: 'General Intelligence & Reasoning',
          subjectHi: 'सामान्य बुद्धिमत्ता एवं तर्कशक्ति (Reasoning)',
          weightage: '25 Qs · 50 Marks',
          topics: ['Analogy, Classification, Series, Coding-Decoding, Syllogism, Blood Relations, Venn Diagram, Mirror/Paper Folding'],
        },
        {
          subjectEn: 'General Awareness & Current Affairs (GK / GS)',
          subjectHi: 'सामान्य जागरूकता एवं करंट अफेयर्स (GK/GS)',
          weightage: '25 Qs · 50 Marks',
          topics: ['Indian History, Polity, Geography, Economy, NCERT 10th Science, Static GK & Last 12 Months Current Affairs'],
        },
        {
          subjectEn: 'Quantitative Aptitude (Arithmetic + Advance Maths)',
          subjectHi: 'गणित (अंकगणित + एडवांस मैथ्स)',
          weightage: '25 Qs · 50 Marks',
          topics: ['Number System, Percentage, Ratio, Profit-Loss, SI/CI, Time-Work, Mensuration, Algebra, Geometry & Trigonometry'],
        },
        {
          subjectEn: 'English Comprehension (or Hindi for SSC GD) + Computer (Tier-II)',
          subjectHi: 'अंग्रेजी व्याकरण एवं बोध (या GD हेतु हिंदी) + कंप्यूटर (टियर-II)',
          weightage: '25 Qs · 50 Marks',
          topics: ['Error Spotting, Cloze Test, Synonyms/Antonyms, Idioms, Active-Passive, Direct-Indirect Speech & Computer Basics'],
        },
      ],
      prepNoteEn: 'Exact post-wise syllabus & Tier-II scheme is always published inside the official Notice PDF on ssc.gov.in.',
      prepNoteHi: 'हर परीक्षा का सटीक टियर-I व टियर-II सिलेबस आधिकारिक नोटिफिकेशन PDF के भीतर दिया होता है।',
    };
  }

  // =========================================================================
  // PART 4: CLEAN GENERAL FALLBACK (If any newly synced dynamic notice arrives)
  // =========================================================================
  return {
    examNameEn: `${input.department} Recruitment Written Exam & Syllabus Pattern`,
    examNameHi: `${input.department} भर्ती परीक्षा पैटर्न एवं सामान्य सिलेबस`,
    hasWrittenExam: true,
    selectionModeEn: 'Written Objective Exam (CBT/OMR) → Skill/Typing/Interview (Post-wise) → Document Verification',
    selectionModeHi: 'लिखित परीक्षा (CBT/OMR) → स्किल टेस्ट / इंटरव्यू (पद अनुसार) → डॉक्यूमेंट वेरिफिकेशन',
    totalQuestions: '100 Objective Questions',
    totalMarks: '100 Marks',
    duration: '90–120 Minutes',
    negativeMarking: 'As per Official Notification PDF',
    officialSyllabusPageUrl: input.portalUrl,
    subjects: [
      {
        subjectEn: 'General Knowledge, Current Affairs & State GK',
        subjectHi: 'सामान्य ज्ञान, करंट अफेयर्स एवं राज्य विशेष',
        weightage: '25–30%',
        topics: ['Indian History, Constitution & Polity, Geography, General Science & National/State Current Affairs'],
      },
      {
        subjectEn: 'General Hindi & General English',
        subjectHi: 'सामान्य हिंदी एवं अंग्रेजी भाषा',
        weightage: '25%',
        topics: ['Grammar, Vocabulary, Comprehension Passage, Sentence Correction, Synonyms/Antonyms & Idioms'],
      },
      {
        subjectEn: 'Quantitative Aptitude & Logical Reasoning',
        subjectHi: 'गणित एवं तर्कशक्ति (Maths & Reasoning)',
        weightage: '25–30%',
        topics: ['Arithmetic (Percentage, Ratio, Average, Profit-Loss, Time & Work) & Analytical Reasoning'],
      },
      {
        subjectEn: 'Post-Specific Subject / Computer Basics',
        subjectHi: 'पद से संबंधित विषय एवं कंप्यूटर ज्ञान',
        weightage: '15–25%',
        topics: ['Relevant Post Domain Questions, Office Procedures, MS Office & Internet Fundamentals'],
      },
    ],
    prepNoteEn: 'Open the Official Website Syllabus PDF link above to verify the exact department-issued syllabus.',
    prepNoteHi: 'सटीक विषयवार सिलेबस के लिए ऊपर आधिकारिक वेबसाइट का PDF लिंक अवश्य देखें।',
  };
}
