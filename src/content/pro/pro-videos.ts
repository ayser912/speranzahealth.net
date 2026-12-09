/**
 * Videos for healthcare professionals: page copy, Arabic and English side by side (moved out of
 * src/pages/[lang]/professional-wound-care-videos.astro on 9 Dec 2026 so the mobile app shows the same text through
 * /portal/app.json; the app uses the English copy). The pitch cards follow the page language (Aissar, 6 Dec 2026).
 */
import { person } from '../../config/site';

export const proVideosCopy = {
  ar: {
    title: 'فيديوهات تعليمية للكوادر الصحية في العناية بالجروح | سبيرانزا',
    description: 'مكتبة فيديوهات تعليمية للأطباء والممرضين والصيادلة وأخصائيي العلاج الطبيعي في تقييم الجروح والضمادات والقدم السكري والضغط السلبي، مع حجز الكورس المحترف.',
    eyebrow: 'للكوادر الصحية',
    h1: 'فيديوهات تعليمية للكوادر الصحية',
    lead: 'مكتبة فيديوهات تعليمية للأطباء والممرضين والصيادلة وأخصائيي العلاج الطبيعي، مرتّبة حسب موضوعات العناية بالجروح. ابحث عن الموضوع الذي تحتاجه، واحجز الكورس الكامل لتتقن التطبيق العملي خطوة بخطوة.',
    book: 'احجز الكورس المحترف الآن',
    abwm: 'التحضير لامتحان ABWM',
    pitch: [
      ['award', `تعلّم مع ${person.name.ar}، أخصائي الجروح المعتمد من البورد الأمريكي CWS®، أو مع أحد أخصائيي الجروح المعتمدين`],
      ['shield', 'محتوى مبني على الإرشادات الدولية في العناية بالجروح'],
      ['globe', 'باللغة الإنجليزية، أونلاين أو وجاهيًا، من أي مكان في العالم'],
    ],
    libH: 'المكتبة حسب الموضوع',
    libP: 'الفيديوهات الأولى قيد الإعداد. كل موضوع هنا هو أيضًا وحدة في الكورس المحترف، فلا تنتظر: احجز مكانك وتعلّم الآن.',
    bandH: 'من المعرفة إلى المهارة',
    bandP: 'الفيديو يعطيك الفكرة، والكورس المحترف يعطيك التطبيق: حالات عملية، وتقييم، واختيار ضمادات، ومتابعة.',
    bookH: 'احجز مكانك في الكورس المحترف',
    bookP: 'سجّل اسمك وطريقة التواصل المفضلة، وسيتواصل معك فريق سبيرانزا هيلث بتفاصيل الكورس القادم: الموضوعات، والمدة، والموعد، والرسوم، ومكان الانعقاد أو رابط الحضور أونلاين.',
    bookTopic: 'الموضوع: حجز الكورس المحترف في العناية بالجروح',
    bookSubmit: 'احجز مكاني',
    moreH: 'أدوات ومساحات أخرى للكوادر الصحية',
  },
  en: {
    title: 'Wound-Care Videos for Healthcare Professionals | Speranza',
    description: 'Educational videos for physicians, nurses, pharmacists and physiotherapists on wound assessment, dressings, diabetic foot and NPWT, plus the professional course.',
    eyebrow: 'For healthcare professionals',
    h1: 'Educational videos for healthcare professionals',
    lead: 'A library of educational videos for physicians, nurses, pharmacists and physiotherapists, organised by wound-care topic. Find the topic you need, and book the full course to master the practical side step by step.',
    book: 'Book the professional course now',
    abwm: 'ABWM exam preparation',
    pitch: [
      ['award', `Learn with ${person.name.en}, American Board–Certified Wound Specialist (CWS®), or one of our certified wound specialists`],
      ['shield', 'Content based on international wound-care guidelines'],
      ['globe', 'In English, online or in person, from anywhere in the world'],
    ],
    libH: 'The library by topic',
    libP: 'The first videos are in production. Every topic here is also a module of the professional course, so there is no need to wait: book your place and start learning now.',
    bandH: 'From knowledge to skill',
    bandP: 'A video gives you the idea; the professional course gives you the practice: real cases, assessment, dressing choice and follow-up.',
    bookH: 'Book your place on the professional course',
    bookP: 'Leave your name and preferred contact method, and the Speranza Health team will send you the details of the next course: topics, duration, dates, fees, and the venue or online link.',
    bookTopic: 'Topic: booking the professional wound-care course',
    bookSubmit: 'Book my place',
    moreH: 'More for healthcare professionals',
  },
};
