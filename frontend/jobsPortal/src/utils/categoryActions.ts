import { CategoryType } from '../types';

export interface CategoryActionCopy {
  primaryBtnEn: string;
  primaryBtnHi: string;
  secondaryBtnEn: string;
  secondaryBtnHi: string;
  showSecondaryAsHelp: boolean;
  detailBoxTitleEn: string;
  detailBoxTitleHi: string;
  detailAction1HeadingEn: string;
  detailAction1HeadingHi: string;
  detailAction1SubEn: string;
  detailAction1SubHi: string;
  detailAction1BtnEn: string;
  detailAction1BtnHi: string;
  detailAction2HeadingEn: string;
  detailAction2HeadingHi: string;
  detailAction2SubEn: string;
  detailAction2SubHi: string;
  detailClosedBtnEn: string;
  detailClosedBtnHi: string;
  showSyllabusChip: boolean;
  isNonApplication: boolean;
}

export function getCategoryActionCopy(category: CategoryType): CategoryActionCopy {
  if (category === 'admit-card' || category === 'samvida-admit-card') {
    return {
      primaryBtnEn: 'Download Admit Card',
      primaryBtnHi: 'एडमिट कार्ड डाउनलोड',
      secondaryBtnEn: 'Exam Day Instructions',
      secondaryBtnHi: 'परीक्षा निर्देश देखें',
      showSecondaryAsHelp: true,
      detailBoxTitleEn: 'Important Official Links — Admit Card & Instructions',
      detailBoxTitleHi: 'महत्वपूर्ण आधिकारिक लिंक — एडमिट कार्ड एवं निर्देश',
      detailAction1HeadingEn: 'Download Admit Card / Hall Ticket & City Slip',
      detailAction1HeadingHi: 'एडमिट कार्ड / हॉल टिकट व परीक्षा शहर पर्ची डाउनलोड',
      detailAction1SubEn: 'Keep your Registration / Roll Number and Date of Birth ready for official download.',
      detailAction1SubHi: 'आधिकारिक डाउनलोड के लिए अपनी पंजीकरण / रोल संख्या व जन्मतिथि तैयार रखें।',
      detailAction1BtnEn: 'Download Admit Card',
      detailAction1BtnHi: 'एडमिट कार्ड डाउनलोड करें',
      detailAction2HeadingEn: 'Exam Day Instructions & ID Checklist',
      detailAction2HeadingHi: 'परीक्षा दिवस निर्देश व पहचान पत्र चेकलिस्ट',
      detailAction2SubEn: 'Check photo ID requirements, reporting time, and official centre guidelines.',
      detailAction2SubHi: 'वैध फोटो पहचान पत्र, रिपोर्टिंग समय व परीक्षा केंद्र के निर्देश देखें।',
      detailClosedBtnEn: 'Admit Card Window Closed',
      detailClosedBtnHi: 'एडमिट कार्ड लिंक समाप्त',
      showSyllabusChip: true,
      isNonApplication: true
    };
  }

  if (category === 'result') {
    return {
      primaryBtnEn: 'Check Result',
      primaryBtnHi: 'रिजल्ट देखें',
      secondaryBtnEn: 'Cutoff & Scorecard Help',
      secondaryBtnHi: 'कटऑफ व स्कोरकार्ड जानकारी',
      showSecondaryAsHelp: true,
      detailBoxTitleEn: 'Important Official Links — Result & Merit List',
      detailBoxTitleHi: 'महत्वपूर्ण आधिकारिक लिंक — रिजल्ट व मेरिट लिस्ट',
      detailAction1HeadingEn: 'Check Official Result / Merit List & Scorecard',
      detailAction1HeadingHi: 'आधिकारिक रिजल्ट / मेरिट लिस्ट व स्कोरकार्ड देखें',
      detailAction1SubEn: 'Keep your Roll Number / Application ID and Date of Birth ready to check result.',
      detailAction1SubHi: 'रिजल्ट देखने के लिए रोल नंबर / आवेदन संख्या व जन्मतिथि तैयार रखें।',
      detailAction1BtnEn: 'Check Result Now',
      detailAction1BtnHi: 'रिजल्ट देखें',
      detailAction2HeadingEn: 'Document Verification & Next Steps',
      detailAction2HeadingHi: 'दस्तावेज सत्यापन व आगे की प्रक्रिया',
      detailAction2SubEn: 'Review required original certificates for DV, counselling, or joining stage.',
      detailAction2SubHi: 'DV, काउंसलिंग या जॉइनिंग के लिए आवश्यक मूल प्रमाणपत्रों की सूची देखें।',
      detailClosedBtnEn: 'Result Link Archived',
      detailClosedBtnHi: 'रिजल्ट लिंक आर्काइव',
      showSyllabusChip: false,
      isNonApplication: true
    };
  }

  if (category === 'answer-key') {
    return {
      primaryBtnEn: 'Download Answer Key',
      primaryBtnHi: 'उत्तर कुंजी डाउनलोड',
      secondaryBtnEn: 'Objection Steps',
      secondaryBtnHi: 'आपत्ति दर्ज निर्देश',
      showSecondaryAsHelp: true,
      detailBoxTitleEn: 'Important Official Links — Answer Key & Response Sheet',
      detailBoxTitleHi: 'महत्वपूर्ण आधिकारिक लिंक — उत्तर कुंजी व रिस्पांस शीट',
      detailAction1HeadingEn: 'Download Official Answer Key / Response Sheet',
      detailAction1HeadingHi: 'आधिकारिक उत्तर कुंजी व रिस्पांस शीट डाउनलोड',
      detailAction1SubEn: 'Log in with your Roll Number / Application ID to view provisional or final key.',
      detailAction1SubHi: 'प्रोविजनल या फाइनल उत्तर कुंजी देखने के लिए रोल नंबर / आवेदन संख्या से लॉगिन करें।',
      detailAction1BtnEn: 'Download Answer Key',
      detailAction1BtnHi: 'उत्तर कुंजी डाउनलोड करें',
      detailAction2HeadingEn: 'How to Match Answers & File Objection',
      detailAction2HeadingHi: 'उत्तर मिलान व आपत्ति दर्ज करने के निर्देश',
      detailAction2SubEn: 'Check official marking scheme, question ID proof, and objection window rules.',
      detailAction2SubHi: 'अंक योजना, प्रश्न प्रमाण व आपत्ति शुल्क नियम देखें।',
      detailClosedBtnEn: 'Answer Key / Objection Closed',
      detailClosedBtnHi: 'उत्तर कुंजी / आपत्ति तिथि समाप्त',
      showSyllabusChip: false,
      isNonApplication: true
    };
  }

  if (category === 'syllabus') {
    return {
      primaryBtnEn: 'Download Syllabus',
      primaryBtnHi: 'सिलेबस डाउनलोड',
      secondaryBtnEn: 'Exam Pattern Guide',
      secondaryBtnHi: 'परीक्षा पैटर्न देखें',
      showSecondaryAsHelp: true,
      detailBoxTitleEn: 'Important Official Links — Syllabus & Exam Pattern',
      detailBoxTitleHi: 'महत्वपूर्ण आधिकारिक लिंक — सिलेबस एवं परीक्षा पैटर्न',
      detailAction1HeadingEn: 'Download Official Syllabus & Exam Pattern PDF',
      detailAction1HeadingHi: 'आधिकारिक सिलेबस व परीक्षा पैटर्न PDF डाउनलोड',
      detailAction1SubEn: 'Opens the verified official board/exam portal for the latest syllabus.',
      detailAction1SubHi: 'नवीनतम आधिकारिक सिलेबस के लिए सत्यापित बोर्ड पोर्टल खुलता है।',
      detailAction1BtnEn: 'Download Syllabus PDF',
      detailAction1BtnHi: 'सिलेबस PDF डाउनलोड करें',
      detailAction2HeadingEn: 'Exam Subjects & Preparation Checklist',
      detailAction2HeadingHi: 'परीक्षा विषय व तैयारी चेकलिस्ट',
      detailAction2SubEn: 'Review subject weightage, marking scheme, and eligibility details.',
      detailAction2SubHi: 'विषयवार अंक, निगेटिव मार्किंग व योग्यता विवरण देखें।',
      detailClosedBtnEn: 'Syllabus Link Archived',
      detailClosedBtnHi: 'सिलेबस लिंक आर्काइव',
      showSyllabusChip: false,
      isNonApplication: true
    };
  }

  return {
    primaryBtnEn: 'Apply Online',
    primaryBtnHi: 'ऑनलाइन आवेदन',
    secondaryBtnEn: 'Get Form Filled Online',
    secondaryBtnHi: 'ऑनलाइन फॉर्म भरवाएं',
    showSecondaryAsHelp: false,
    detailBoxTitleEn: 'Important Official Links — Apply & Notification PDF',
    detailBoxTitleHi: 'महत्वपूर्ण आधिकारिक लिंक — आवेदन एवं अधिसूचना PDF',
    detailAction1HeadingEn: 'Apply Online — Direct OTR / Registration & Form Start',
    detailAction1HeadingHi: 'ऑनलाइन आवेदन — सीधा OTR / पंजीकरण एवं फॉर्म पृष्ठ',
    detailAction1SubEn: 'Opens directly on the verified official portal registration / career page.',
    detailAction1SubHi: 'सीधे सत्यापित आधिकारिक पोर्टल के पंजीकरण / करियर पृष्ठ पर खुलता है।',
    detailAction1BtnEn: 'Click Here — Direct Apply / OTR Form',
    detailAction1BtnHi: 'सीधे आवेदन / OTR फॉर्म खोलें',
    detailAction2HeadingEn: 'Get the Form Filled Online (Jan Seva / CSC Assistance)',
    detailAction2HeadingHi: 'जन सेवा केंद्र (CSC) से फॉर्म भरवाने की सहायता',
    detailAction2SubEn: 'Verify required documents, find authorized nearby CSC / Jan Seva Kendras, or review assisted submission steps.',
    detailAction2SubHi: 'आवश्यक दस्तावेज सूची और नज़दीकी अधिकृत जन सेवा केंद्र (CSC) से फॉर्म भरवाने के निर्देश देखें।',
    detailClosedBtnEn: 'Application Window Closed',
    detailClosedBtnHi: 'आवेदन तिथि समाप्त',
    showSyllabusChip: true,
    isNonApplication: false
  };
}
