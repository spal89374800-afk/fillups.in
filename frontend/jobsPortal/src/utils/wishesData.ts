import { CategoryType } from '../types';

export interface MascotPoseInfo {
  id: string;
  image: string;
  labelEn: string;
  labelHi: string;
}

export const MASCOT_POSES: MascotPoseInfo[] = [
  { id: 'victory', image: '/assets/poses/victory.png', labelEn: 'Victory Cheer', labelHi: 'जीत की शुभकामना' },
  { id: 'thumbsup', image: '/assets/poses/thumbsup.png', labelEn: 'All the Best', labelHi: 'ऑल द बेस्ट' },
  { id: 'star', image: '/assets/poses/star.png', labelEn: 'Good Luck Star', labelHi: 'गुड लक स्टार' },
  { id: 'celebrate', image: '/assets/poses/celebrate.png', labelEn: 'Happy Cheer', labelHi: 'खुशी भरी बधाई' },
  { id: 'trophy', image: '/assets/poses/trophy.png', labelEn: 'Winner Trophy', labelHi: 'सफलता ट्रॉफी' },
  { id: 'gradcap', image: '/assets/poses/gradcap.png', labelEn: 'Scholar Spirit', labelHi: 'उज्ज्वल भविष्य' },
  { id: 'magnifier', image: '/assets/poses/magnifier.png', labelEn: 'Smart Check', labelHi: 'सटीक जांच' },
  { id: 'notebook', image: '/assets/poses/notebook.png', labelEn: 'Topper Prep', labelHi: 'तैयारी मोड' },
  { id: 'briefcase', image: '/assets/poses/briefcase.png', labelEn: 'Career Ready', labelHi: 'करियर के लिए तैयार' },
  { id: 'clipboard', image: '/assets/poses/clipboard.png', labelEn: 'Checklist Ready', labelHi: 'पूरी तैयारी' },
  { id: 'rocket', image: '/assets/poses/rocket.png', labelEn: 'Career Boost', labelHi: 'तेज़ उड़ान' },
  { id: 'namaste', image: '/assets/poses/namaste.png', labelEn: 'Warm Wishes', labelHi: 'हार्दिक शुभकामनाएं' }
];

export interface CategoryWish {
  headingEn: string;
  headingHi: string;
  messageEn: string;
  messageHi: string;
  blessingsEn: string;
  blessingsHi: string;
}

const ADMIT_WISHES: CategoryWish[] = [
  {
    headingEn: 'All the Best for Your Exam!',
    headingHi: 'परीक्षा की शुभकामनाएं!',
    messageEn: 'Stay confident and do your best — wishing you great success in your exam!',
    messageHi: 'पूरे आत्मविश्वास से परीक्षा दें — शानदार सफलता की शुभकामनाएं!',
    blessingsEn: 'Your official admit card portal is open in a new tab.',
    blessingsHi: 'आधिकारिक एडमिट कार्ड पोर्टल नए टैब में खुल चुका है।'
  },
  {
    headingEn: 'Go Shine in the Exam Hall!',
    headingHi: 'शानदार प्रदर्शन के लिए ऑल द बेस्ट!',
    messageEn: 'Trust your hard work and stay calm — wishing you top marks ahead!',
    messageHi: 'अपनी मेहनत पर भरोसा रखें — बेहतरीन अंकों की शुभकामनाएं!',
    blessingsEn: 'Verify your exam centre, roll number & reporting time.',
    blessingsHi: 'परीक्षा केंद्र, रोल नंबर व समय ध्यान से जांच लें।'
  }
];

const JOB_FORM_WISHES: CategoryWish[] = [
  {
    headingEn: 'Best Wishes for Your Application!',
    headingHi: 'आवेदन के लिए हार्दिक शुभकामनाएं!',
    messageEn: 'Thank you for choosing fillupo.in! Wishing you a smooth, error-free submission and great success ahead.',
    messageHi: 'fillupo.in चुनने के लिए धन्यवाद! आपका फॉर्म बिना त्रुटि के जमा हो और सफलता मिले।',
    blessingsEn: 'Keep your photo, signature & PDF receipt saved safely.',
    blessingsHi: 'फोटो, हस्ताक्षर और आवेदन रसीद सुरक्षित रखें।'
  },
  {
    headingEn: 'Cheers to Your Next Career Step!',
    headingHi: 'उज्ज्वल करियर की शुभकामनाएं!',
    messageEn: 'Thank you for applying through fillupo.in! Wishing you good luck in every selection stage.',
    messageHi: 'fillupo.in से आवेदन करने के लिए धन्यवाद! हर चरण में सफलता की शुभकामनाएं।',
    blessingsEn: 'Double-check your category & details before final submit.',
    blessingsHi: 'अंतिम सबमिट से पहले सभी विवरण जरूर जांच लें।'
  }
];

const GET_FORM_WISHES: CategoryWish[] = [
  {
    headingEn: 'Smart Decision! Welcome to fillupo.in',
    headingHi: 'सही निर्णय! fillupo.in में स्वागत है',
    messageEn: 'Thank you for trusting fillupo.in to fill your form! Wishing you a smooth submission and a bright future ahead.',
    messageHi: 'fillupo.in से फॉर्म भरने का सही निर्णय लेने के लिए धन्यवाद! आपके उज्ज्वल भविष्य की शुभकामनाएं।',
    blessingsEn: 'Verified official portal link & checklist ready for you.',
    blessingsHi: 'सत्यापित आधिकारिक लिंक व दस्तावेज़ सूची तैयार है।'
  }
];

const RESULT_WISHES: CategoryWish[] = [
  {
    headingEn: 'Best Wishes for Your Result!',
    headingHi: 'परिणाम के लिए शुभकामनाएं!',
    messageEn: 'Wishing you proud scores and happy news in the merit list ahead!',
    messageHi: 'मेरिट लिस्ट में आपके शानदार परिणाम और सफलता की शुभकामनाएं!',
    blessingsEn: 'Keep your Roll Number & DOB ready.',
    blessingsHi: 'रोल नंबर और जन्मतिथि तैयार रखें।'
  }
];

const ANSWER_KEY_WISHES: CategoryWish[] = [
  {
    headingEn: 'Good Luck Checking Your Score!',
    headingHi: 'उत्तर कुंजी जांचने की शुभकामनाएं!',
    messageEn: 'Wishing you a strong score well above the cutoff!',
    messageHi: 'कटऑफ से शानदार अंक प्राप्त होने की शुभकामनाएं!',
    blessingsEn: 'Compare each response carefully on the official portal.',
    blessingsHi: 'आधिकारिक पोर्टल पर सभी उत्तर ध्यान से मिलाएं।'
  }
];

const EDUCATION_WISHES: CategoryWish[] = [
  {
    headingEn: 'Best Wishes for Your Application!',
    headingHi: 'उज्ज्वल भविष्य की शुभकामनाएं!',
    messageEn: 'Thank you for choosing fillupo.in! Wishing you a smooth submission and bright academic success ahead.',
    messageHi: 'fillupo.in चुनने के लिए धन्यवाद! आपके प्रवेश और छात्रवृत्ति की शुभकामनाएं।',
    blessingsEn: 'Keep marksheets, Aadhaar & certificates ready.',
    blessingsHi: 'अंकपत्र, आधार व प्रमाणपत्र तैयार रखें।'
  }
];

const YOJANA_WISHES: CategoryWish[] = [
  {
    headingEn: 'Best Wishes for Your Application!',
    headingHi: 'योजना आवेदन की शुभकामनाएं!',
    messageEn: 'Thank you for choosing fillupo.in! Wishing you smooth verification and full scheme benefits ahead.',
    messageHi: 'fillupo.in चुनने के लिए धन्यवाद! आपको योजना का पूरा लाभ मिले।',
    blessingsEn: 'Apply only on the verified official portal.',
    blessingsHi: 'केवल सत्यापित सरकारी पोर्टल से आवेदन करें।'
  }
];

const SYLLABUS_WISHES: CategoryWish[] = [
  {
    headingEn: 'Happy Studying — Aim High!',
    headingHi: 'बेहतरीन तैयारी की शुभकामनाएं!',
    messageEn: 'Stay focused topic by topic — wishing you top rank success ahead!',
    messageHi: 'नियमित तैयारी के साथ टॉप रैंक की शुभकामनाएं!',
    blessingsEn: 'Save the official syllabus PDF for quick revision.',
    blessingsHi: 'तैयारी के लिए आधिकारिक सिलेबस PDF सेव करें।'
  }
];

const CATEGORY_POSE_POOLS: Record<CategoryType, string[]> = {
  'admit-card': ['victory', 'star', 'thumbsup', 'celebrate', 'clipboard', 'rocket'],
  'samvida-admit-card': ['star', 'victory', 'thumbsup', 'clipboard', 'celebrate'],
  permanent: ['briefcase', 'rocket', 'thumbsup', 'victory', 'clipboard', 'star'],
  samvida: ['clipboard', 'thumbsup', 'namaste', 'briefcase', 'victory'],
  'private-jobs': ['rocket', 'briefcase', 'thumbsup', 'celebrate', 'victory'],
  result: ['trophy', 'celebrate', 'star', 'victory', 'thumbsup'],
  'answer-key': ['magnifier', 'thumbsup', 'clipboard', 'star', 'victory'],
  admission: ['gradcap', 'notebook', 'star', 'thumbsup', 'celebrate'],
  scholarship: ['gradcap', 'star', 'celebrate', 'namaste', 'thumbsup'],
  yojna: ['namaste', 'thumbsup', 'star', 'celebrate'],
  syllabus: ['notebook', 'gradcap', 'magnifier', 'thumbsup', 'star']
};

export function pickPoseAndWishForCategory(
  category: CategoryType,
  clickSequence: number
): { pose: MascotPoseInfo; wish: CategoryWish } {
  const poolIds = CATEGORY_POSE_POOLS[category] || ['victory', 'thumbsup', 'star', 'celebrate'];
  const poseId = poolIds[clickSequence % poolIds.length];
  const pose = MASCOT_POSES.find((p) => p.id === poseId) || MASCOT_POSES[0];

  let wishes: CategoryWish[] = JOB_FORM_WISHES;
  if (category === 'admit-card' || category === 'samvida-admit-card') wishes = ADMIT_WISHES;
  else if (category === 'result') wishes = RESULT_WISHES;
  else if (category === 'answer-key') wishes = ANSWER_KEY_WISHES;
  else if (category === 'admission' || category === 'scholarship') wishes = EDUCATION_WISHES;
  else if (category === 'yojna') wishes = YOJANA_WISHES;
  else if (category === 'syllabus') wishes = SYLLABUS_WISHES;

  const wish = wishes[clickSequence % wishes.length];
  return { pose, wish };
}

export function pickGetFormDecisionWish(clickSequence: number): {
  pose: MascotPoseInfo;
  wish: CategoryWish;
} {
  const poolIds = ['thumbsup', 'briefcase', 'victory', 'clipboard', 'star'];
  const poseId = poolIds[clickSequence % poolIds.length];
  const pose = MASCOT_POSES.find((p) => p.id === poseId) || MASCOT_POSES[1];
  return { pose, wish: GET_FORM_WISHES[0] };
}
