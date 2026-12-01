/**
 * COURSE PORTAL — every course of the portal for healthcare professionals lives in this one file
 * (Aissar, 1 Dec 2026: «إعادة هيكلة قسم التدريب والتعليم»).
 *
 * The portal has two separate sections, always shown apart:
 *   1. FREE courses   (freeCourses)     open to every registered healthcare professional.
 *   2. ADVANCED paid  (advancedCourses) online recorded, or on request (live online or in person),
 *      for individuals, groups (prior coordination with the Speranza team), companies and hospitals.
 *
 * Where it shows: the Education page (/…/wound-care-education/, the catalogue) and the portal itself
 * (/…/course-portal/: sign-in, account, free course viewer, enrolment requests).
 * The server (gallery app, cases.speranzahealth.net/portal/api) reads the public copy of this file at
 * /portal/courses.json to check enrolment requests.
 *
 * To publish a lesson video for a free course: set `video: { youtubeId: '…' }` on that course.
 * Until then the course page shows its outline, reading on the site and "video in preparation".
 * Prices are never shown: the team sends the price after an enrolment request (no payment on the site).
 */
import type { PageKey } from '../lib/routes';

type T = { ar: string; en: string };

/** Booking API for accounts and requests (gallery app on Vercel). Override with PUBLIC_PORTAL_API locally. */
export const portalApi = ((import.meta.env?.PUBLIC_PORTAL_API as string | undefined) || 'https://cases.speranzahealth.net/portal/api').replace(/\/$/, '');

/** Reading on the site that goes with a free course: a page from the registry or an article slug. */
export type Reading = { page: PageKey } | { article: string };

export interface FreeCourse {
  id: string;
  title: T;
  desc: T;
  /** what the learner will be able to do (3 points) */
  learn: T[];
  read: Reading[];
  /** lesson video once recorded (YouTube, loads only after a click) */
  video: { youtubeId: string } | null;
}

export const freeCourses: FreeCourse[] = [
  {
    id: 'wound-assessment',
    title: { ar: 'تقييم الجرح', en: 'Wound assessment' },
    desc: { ar: 'تقييم الجرح خطوة بخطوة: التاريخ الصحي، والقياس، ووصف قاع الجرح والإفرازات والحواف والجلد المحيط.', en: 'Assessing a wound step by step: health history, measurement, and describing the wound bed, exudate, edges and surrounding skin.' },
    learn: [
      { ar: 'قياس الطول والعرض والعمق والأنفاق بطريقة ثابتة.', en: 'Measure length, width, depth and tunnelling consistently.' },
      { ar: 'وصف أنسجة قاع الجرح وكمية الإفرازات ونوعها.', en: 'Describe wound-bed tissue and the amount and type of exudate.' },
      { ar: 'توثيق التقييم بطريقة تُظهر التقدم مع الوقت.', en: 'Document the assessment so that progress is visible over time.' },
    ],
    read: [{ article: 'how-to-measure-a-wound' }, { page: 'reportTool' }],
    video: null,
  },
  {
    id: 'types-of-wounds',
    title: { ar: 'أنواع الجروح', en: 'Types of wounds' },
    desc: { ar: 'الفرق بين الجروح الحادة والمزمنة، وأهم أنواع الجروح المزمنة وأسبابها، ولماذا يحدد السبب خطة العلاج.', en: 'Acute versus chronic wounds, the main types of chronic wound and their causes, and why the cause drives the care plan.' },
    learn: [
      { ar: 'التمييز بين الجرح الحاد والجرح المزمن.', en: 'Tell an acute wound from a chronic one.' },
      { ar: 'التعرّف على قرح الضغط والقدم السكري والقرح الوريدية والشريانية والجروح الجراحية.', en: 'Recognise pressure injuries, diabetic foot ulcers, venous and arterial ulcers and surgical wounds.' },
      { ar: 'ربط نوع الجرح بسببه وبالإحالة المناسبة.', en: 'Link the wound type to its cause and to the right referral.' },
    ],
    read: [{ page: 'articles' }, { article: 'venous-vs-arterial-leg-ulcers' }],
    video: null,
  },
  {
    id: 'dressing-change-technique',
    title: { ar: 'تقنية تغيير الضماد', en: 'Dressing change technique' },
    desc: { ar: 'خطوات تغيير الضماد بأمان: التحضير، ومنع العدوى، وتنظيف الجرح، وتثبيت الضماد الجديد وحماية الجلد المحيط.', en: 'Changing a dressing safely: preparation, infection prevention, cleansing the wound, and securing the new dressing while protecting the skin.' },
    learn: [
      { ar: 'تحضير الأدوات ومكان العمل ونظافة اليدين.', en: 'Prepare the equipment, the workspace and hand hygiene.' },
      { ar: 'إزالة الضماد القديم وتنظيف الجرح دون إيذاء الأنسجة.', en: 'Remove the old dressing and cleanse the wound without harming tissue.' },
      { ar: 'تثبيت الضماد الجديد وحماية الجلد المحيط بالجرح.', en: 'Secure the new dressing and protect the surrounding skin.' },
    ],
    read: [{ page: 'dressings' }, { article: 'home-wound-care-mistakes' }],
    video: null,
  },
  {
    id: 'choosing-your-dressing',
    title: { ar: 'كيف تختار الضماد المناسب', en: 'How to choose your dressing' },
    desc: { ar: 'اختيار الضماد حسب نوع الأنسجة وكمية الإفرازات وحالة الجلد المحيط، دون التحيز لأي علامة تجارية.', en: 'Choosing a dressing by tissue type, exudate level and surrounding skin, without bias towards any brand.' },
    learn: [
      { ar: 'فهم فئات الضمادات الحديثة وما تقدّمه كل فئة.', en: 'Understand the families of advanced dressings and what each one does.' },
      { ar: 'مطابقة الضماد مع الأنسجة وكمية الإفرازات.', en: 'Match the dressing to the tissue and the exudate level.' },
      { ar: 'معرفة متى لا يناسب الضماد الجرح ومتى يجب تغييره.', en: 'Know when a dressing does not suit the wound and must be changed.' },
    ],
    read: [{ page: 'dressings' }],
    video: null,
  },
  {
    id: 'best-time-for-dressing',
    title: { ar: 'أفضل وقت لتغيير الضماد', en: 'The best time to change a dressing' },
    desc: { ar: 'متى يُغيَّر الضماد ومتى يُترك: علاقة التوقيت بنوع الضماد وكمية الإفرازات وعلامات الخطر.', en: 'When to change a dressing and when to leave it: how timing depends on the dressing, the exudate and warning signs.' },
    learn: [
      { ar: 'تحديد موعد التغيير حسب نوع الضماد وكمية الإفرازات.', en: 'Set the change interval by dressing type and exudate level.' },
      { ar: 'تجنّب أضرار التغيير المتكرر دون داعٍ.', en: 'Avoid the harm of changing dressings more often than needed.' },
      { ar: 'التعرّف على العلامات التي تستدعي التغيير أو المراجعة قبل الموعد.', en: 'Recognise the signs that call for an earlier change or review.' },
    ],
    read: [{ page: 'dressings' }, { article: 'wound-infection-warning-signs' }],
    video: null,
  },
  {
    id: 'types-of-debridement',
    title: { ar: 'أنواع إزالة الأنسجة الميتة (Debridement)', en: 'Types of debridement' },
    desc: { ar: 'لماذا تُزال الأنسجة الميتة، وطرق الإزالة المختلفة، ومتى تناسب كل طريقة ومتى لا تُجرى.', en: 'Why non-viable tissue is removed, the different methods of debridement, and when each one is or is not appropriate.' },
    learn: [
      { ar: 'فهم دور إزالة الأنسجة الميتة في تحضير قاع الجرح.', en: 'Understand the role of debridement in wound-bed preparation.' },
      { ar: 'المقارنة بين الطرق الذاتية والإنزيمية والميكانيكية والحادّة والبيولوجية.', en: 'Compare autolytic, enzymatic, mechanical, sharp and biological methods.' },
      { ar: 'معرفة موانع الإزالة وحدود نطاق ممارسة كل مهنة.', en: 'Know the contraindications and each profession’s scope of practice.' },
    ],
    read: [{ page: 'chronic' }, { article: 'inflammation-and-infection-in-chronic-wounds' }],
    video: null,
  },
  {
    id: 'wound-care-specialist-traits',
    title: { ar: 'صفات أخصائي العناية بالجروح', en: 'Characteristics of a wound care specialist' },
    desc: { ar: 'المعرفة والمهارات والسلوك المهني الذي يميّز أخصائي العناية بالجروح، ودوره داخل الفريق متعدد التخصصات.', en: 'The knowledge, skills and professional behaviour of a wound care specialist, and their role in the multidisciplinary team.' },
    learn: [
      { ar: 'المعرفة السريرية التي يحتاجها أخصائي الجروح.', en: 'The clinical knowledge a wound specialist needs.' },
      { ar: 'مهارات التواصل والتوثيق والعمل مع الفريق.', en: 'Communication, documentation and teamwork skills.' },
      { ar: 'متى يُحيل الأخصائي ولمن.', en: 'When the specialist refers, and to whom.' },
    ],
    read: [{ article: 'when-to-see-a-wound-care-specialist' }],
    video: null,
  },
  {
    id: 'npwt-principles',
    title: { ar: 'مبادئ العلاج بالضغط السلبي NPWT', en: 'NPWT principles' },
    desc: { ar: 'كيف يعمل العلاج بالضغط السلبي، ودواعي استعماله وموانعه، وأساسيات تطبيقه ومتابعته.', en: 'How negative pressure wound therapy works, its indications and contraindications, and the basics of applying and monitoring it.' },
    learn: [
      { ar: 'فهم آلية عمل العلاج بالضغط السلبي.', en: 'Understand how negative pressure therapy works.' },
      { ar: 'معرفة دواعي الاستعمال والموانع.', en: 'Know the indications and contraindications.' },
      { ar: 'أساسيات تطبيق الضماد وإحكام إغلاقه والتعامل مع الإنذارات.', en: 'Basics of applying and sealing the dressing and handling alarms.' },
    ],
    read: [{ page: 'npwt' }],
    video: null,
  },
  {
    id: 'why-stoma',
    title: { ar: 'لماذا الفغرة (Stoma)؟', en: 'Why a stoma?' },
    desc: { ar: 'لماذا تُجرى الفغرة وما أنواعها، والعناية بالجلد حولها، ودور الكادر الصحي في تأهيل المريض.', en: 'Why a stoma is created and its types, care of the skin around it, and the healthcare team’s role in preparing the patient.' },
    learn: [
      { ar: 'أسباب إجراء الفغرة وأنواعها.', en: 'The reasons for a stoma and its types.' },
      { ar: 'العناية بالجلد المحيط بالفغرة والوقاية من مشكلاته.', en: 'Peristomal skin care and preventing its problems.' },
      { ar: 'دعم المريض وأسرته في الحياة مع الفغرة.', en: 'Supporting the patient and family in living with a stoma.' },
    ],
    read: [{ article: 'colostomy-types-and-peristomal-skin' }, { article: 'stoma-complications' }, { article: 'living-with-a-colostomy' }],
    video: null,
  },
  {
    id: 'skin-dermatitis-fundamentals',
    title: { ar: 'أساسيات التهاب الجلد (Dermatitis)', en: 'Fundamentals of skin dermatitis' },
    desc: { ar: 'أساسيات التهاب الجلد المرتبط بالعناية بالجروح، مثل التهاب الجلد المرتبط بسلس البول وتهيّج الجلد حول الجرح والفغرة، والوقاية منها.', en: 'The basics of dermatitis in wound care, such as incontinence-associated dermatitis and irritation around wounds and stomas, and how to prevent it.' },
    learn: [
      { ar: 'التمييز بين أنواع التهاب الجلد الشائعة في العناية بالجروح.', en: 'Tell apart the common types of dermatitis seen in wound care.' },
      { ar: 'التفريق بين التهاب الجلد وقرح الضغط.', en: 'Distinguish dermatitis from pressure injury.' },
      { ar: 'خطة وقاية وعناية يومية بالجلد.', en: 'A daily skin protection and care plan.' },
    ],
    read: [{ article: 'incontinence-associated-dermatitis' }],
    video: null,
  },
  {
    id: 'lab-tests-in-wound-assessment',
    title: { ar: 'أهم الفحوصات المخبرية في تقييم الجروح', en: 'The most important lab tests in wound assessment' },
    desc: { ar: 'أي الفحوصات المخبرية تساعد في تقييم الجرح، وماذا تعني نتائجها لخطة العناية.', en: 'Which laboratory tests help in assessing a wound, and what their results mean for the care plan.' },
    learn: [
      { ar: 'الفحوصات الأساسية المرتبطة بالالتئام والعدوى.', en: 'The core tests related to healing and infection.' },
      { ar: 'دلالات التغذية والسكري ووظائف الكلى في الالتئام.', en: 'What nutrition, diabetes and kidney markers mean for healing.' },
      { ar: 'متى تُطلب الفحوصات ومتى تُعاد.', en: 'When to request tests and when to repeat them.' },
    ],
    read: [{ article: 'lab-tests-and-imaging-for-wounds' }, { article: 'nutrition-and-vitamins-for-wound-healing' }],
    video: null,
  },
  {
    id: 'how-to-educate-family',
    title: { ar: 'كيف تثقّف الأسرة', en: 'How to educate the family' },
    desc: { ar: 'كيف تشرح خطة العناية المنزلية للمريض وأسرته بوضوح وأمان، وتتأكد من أنها فُهمت.', en: 'Explaining the home-care plan to the patient and family clearly and safely, and checking that it has been understood.' },
    learn: [
      { ar: 'تبسيط خطة العناية دون فقدان الدقة.', en: 'Simplify the care plan without losing accuracy.' },
      { ar: 'التأكد من الفهم بطريقة «اشرحها لي».', en: 'Check understanding with the teach-back method.' },
      { ar: 'علامات الخطر التي يجب أن تعرفها الأسرة.', en: 'The warning signs every family should know.' },
    ],
    read: [{ article: 'home-wound-care-mistakes' }, { article: 'wound-infection-warning-signs' }],
    video: null,
  },
  {
    id: 'who-is-cws',
    title: { ar: 'من هو CWS®؟', en: 'Who is a CWS®?' },
    desc: { ar: 'ما شهادة أخصائي الجروح المعتمد CWS®، وما الذي تعنيه للمريض وللفريق الصحي.', en: 'What the Certified Wound Specialist (CWS®) credential is, and what it means for patients and the healthcare team.' },
    learn: [
      { ar: 'معنى شهادة CWS® والجهة التي تمنحها.', en: 'What the CWS® credential means and who awards it.' },
      { ar: 'المعرفة والمهارات التي تغطيها.', en: 'The knowledge and skills it covers.' },
      { ar: 'دور حامل الشهادة داخل الفريق متعدد التخصصات.', en: 'The credential holder’s role in the multidisciplinary team.' },
    ],
    read: [{ page: 'abwm' }],
    video: null,
  },
  {
    id: 'why-get-certified',
    title: { ar: 'لماذا تحصل على شهادة في إدارة الجروح؟', en: 'Why get certified in wound management?' },
    desc: { ar: 'قيمة الشهادة المعتمدة في إدارة الجروح للمهني وللمرضى وللمنشأة الصحية، والطريق إليها.', en: 'The value of a recognised wound-management certification for the professional, patients and the facility, and the path to it.' },
    learn: [
      { ar: 'ما تضيفه الشهادة لممارستك المهنية.', en: 'What certification adds to your practice.' },
      { ar: 'أثرها على جودة العناية بالمرضى.', en: 'Its effect on the quality of patient care.' },
      { ar: 'خطوات التحضير والتقديم.', en: 'The steps to prepare and apply.' },
    ],
    read: [{ page: 'abwm' }],
    video: null,
  },
];

/* ------------------------------------------------------------------ advanced (paid) */

export interface Module { code: string; title: T; items?: T[] }
export interface AdvancedCourse {
  id: string;
  title: T;
  desc: T;
  modules: Module[];
  /** the all-in-one course lists the courses it includes instead of modules */
  includes?: string[];
}

const m = (code: string, ar: string, en: string, items?: Array<[string, string]>): Module => ({ code, title: { ar, en }, ...(items ? { items: items.map(([a, e]) => ({ ar: a, en: e })) } : {}) });

export const advancedCourses: AdvancedCourse[] = [
  {
    id: 'wound-healing-environment',
    title: { ar: 'بيئة التئام الجروح', en: 'Wound healing environment' },
    desc: { ar: 'التشريح ووظائف الأعضاء المرتبطة بالجروح، ومراحل الالتئام ووظائف الخلايا، والفرق بين الجرح الحاد والمزمن.', en: 'The anatomy and physiology behind wounds, the phases of healing and cell function, and acute versus chronic wounds.' },
    modules: [
      m('A', 'التشريح ووظائف الأعضاء', 'Anatomy and physiology', [
        ['الجهاز الجلدي', 'Integumentary'],
        ['الجهاز العضلي الهيكلي', 'Musculoskeletal'],
        ['الجهاز الوعائي', 'Vascular'],
        ['الجهاز العصبي', 'Neurological'],
        ['الجهاز اللمفاوي', 'Lymphatic'],
        ['أجهزة أخرى: الغدد الصماء والكلى والتنفس والمناعة', 'Other systems (e.g., endocrine, renal, respiratory, immunologic)'],
      ]),
      m('B', 'التئام الجروح', 'Wound healing', [
        ['مراحل الالتئام', 'Phases'],
        ['وظائف الخلايا: بروتينات الإشارة والوسائط الخلوية', 'Cell function (e.g., signaling proteins, cellular mediators)'],
        ['الجرح الحاد مقابل المزمن', 'Acute vs. chronic'],
      ]),
    ],
  },
  {
    id: 'assessment-and-diagnosis',
    title: { ar: 'التقييم والتشخيص', en: 'Assessment and diagnosis' },
    desc: { ar: 'تقييم شامل للمريض والجرح: التاريخ الصحي والفحص السريري وتقييم الألم والخطر والوظيفة، والفحوصات المخبرية والتصوير والخزعة، والتغذية.', en: 'A complete patient and wound assessment: history, physical examination, pain, risk and functional assessment, laboratory tests, imaging and biopsy, and nutrition.' },
    modules: [
      m('A', 'التاريخ الصحي', 'History'),
      m('B', 'الفحص السريري', 'Physical examination'),
      m('C', 'تقييم الجرح والجلد', 'Wound and skin assessment'),
      m('D', 'تقييم الألم', 'Pain assessment'),
      m('E', 'تقييم الخطر', 'Risk assessment'),
      m('F', 'التقييم الوظيفي', 'Functional assessment'),
      m('G', 'الفحوصات المخبرية والتصوير والخزعة', 'Laboratory / imaging / biopsy'),
      m('H', 'التغذية', 'Nutrition'),
    ],
  },
  {
    id: 'patient-management',
    title: { ar: 'إدارة المريض', en: 'Patient management' },
    desc: { ar: 'من تحضير قاع الجرح والضمادات إلى التقنيات الحيوية الفيزيائية والضغط العلاجي والضغط السلبي والأكسجين عالي الضغط والإغلاق الجراحي، مع مراجعة الحالات والفغرة.', en: 'From wound-bed preparation and dressings to biophysical technologies, compression, negative pressure, hyperbaric oxygen and surgical closure, with case review and ostomy care.' },
    modules: [
      m('A', 'تحضير قاع الجرح وإزالة الأنسجة الميتة', 'Wound bed preparation / debridement'),
      m('B', 'الضمادات', 'Dressings'),
      m('C', 'المنتجات الخلوية والنسيجية للجروح', 'Cellular and/or tissue products for wounds'),
      m('D', 'العوامل الموضعية', 'Topical agents'),
      m('E', 'مضاعفات الالتئام: الغشاء الحيوي والعدوى والعوامل الجهازية والسمنة والأدوية', 'Complications in healing (e.g., biofilm management, infection, systemic factors, bariatrics, pharmacological)'),
      m('F', 'التغذية', 'Nutrition'),
      m('G', 'التقنيات الحيوية الفيزيائية', 'Biophysical technologies', [
        ['التحفيز الكهربائي', 'Electrical stimulation'],
        ['الموجات فوق الصوتية', 'Ultrasound'],
      ]),
      m('H', 'العلاج بالضغط', 'Compression therapy'),
      m('I', 'العلاج بالضغط السلبي', 'Negative pressure wound therapy'),
      m('J', 'العلاج بالأكسجين عالي الضغط', 'Hyperbaric oxygen therapy'),
      m('K', 'إعادة توزيع الضغط (تخفيف الضغط)', 'Pressure redistribution (i.e., offloading)'),
      m('L', 'الإغلاق الجراحي أو نقل الأنسجة', 'Surgical closure or tissue transfer'),
      m('M', 'مراجعة الحالات: تحليل الفحوصات والتصوير والحالات الاستثنائية والتوقعات وتجميع البيانات', 'Case review (e.g., analyzing labs/imaging, outliers, prognosis, synthesis of data)'),
      m('N', 'الفغرة', 'Ostomy'),
    ],
  },
  {
    id: 'etiologic-considerations',
    title: { ar: 'الاعتبارات حسب سبب الجرح', en: 'Etiologic considerations' },
    desc: { ar: 'العناية بالجرح حسب سببه: الاعتلال العصبي والسكري والقصور الوريدي ونقص التروية والضغط والوذمة اللمفية والإصابات والجراحة والأسباب غير النمطية والحروق والأطفال وغيرها.', en: 'Wound care by cause: neuropathy, diabetes, venous insufficiency, ischaemia, pressure, lymphoedema, trauma, surgery, atypical causes, burns, paediatrics and more.' },
    modules: [
      m('A', 'الاعتلال العصبي', 'Neuropathy'),
      m('B', 'السكري', 'Diabetes'),
      m('C', 'القصور الوريدي', 'Venous insufficiency'),
      m('D', 'نقص التروية', 'Ischemia'),
      m('E', 'الجروح المرتبطة بالضغط', 'Pressure related wounds'),
      m('F', 'الوذمة اللمفية', 'Lymphedema'),
      m('G', 'الإصابات', 'Trauma'),
      m('H', 'الجروح الجراحية والإجراءات الجراحية', 'Surgical / surgical procedure'),
      m('I', 'الأسباب غير النمطية: الأورام والجروح الناتجة عن الأدوية', 'Atypical etiologies (e.g., malignancy, medication-induced)'),
      m('J', 'الأمراض الجلدية', 'Dermatological'),
      m('K', 'الأسباب المعدية', 'Infectious'),
      m('L', 'الحروق', 'Burns'),
      m('M', 'الوذمة: جهازية أو موضعية', 'Edema (i.e., systemic vs. local)'),
      m('N', 'قضايا الأطفال', 'Pediatric issues'),
      m('O', 'الأسباب الالتهابية', 'Inflammatory'),
    ],
  },
  {
    id: 'professional-issues',
    title: { ar: 'القضايا المهنية', en: 'Professional issues' },
    desc: { ar: 'التوثيق والمفاهيم القانونية، والتزام المريض، واقتصاديات الرعاية، والأخلاقيات الطبية، والعمل في الفريق متعدد التخصصات، وعلم الوبائيات، والممارسة المبنية على الدليل.', en: 'Documentation and legal concepts, patient adherence, healthcare economics, medical ethics, multidisciplinary teamwork, epidemiology and evidence-based practice.' },
    modules: [
      m('A', 'التوثيق والمفاهيم القانونية', 'Documentation / legal concepts'),
      m('B', 'التزام المريض: العوامل الاجتماعية والاقتصادية والقدرة على الالتزام', 'Patient adherence (e.g., socioeconomic factors, ability to comply)'),
      m('C', 'التعويض المالي واقتصاديات الرعاية الصحية', 'Reimbursement and medical economics'),
      m('D', 'الأخلاقيات الطبية: الرعاية التلطيفية والتوقعات الواقعية للنتائج', 'Medical ethics (e.g., palliative care, reasonable expectation of outcomes)'),
      m('E', 'الفرق متعددة التخصصات', 'Multidisciplinary teams'),
      m('F', 'علم الوبائيات', 'Epidemiology'),
      m('G', 'الممارسة المبنية على الدليل والبحث العلمي', 'Evidence-based practice and research'),
    ],
  },
  {
    id: 'all-in-one',
    title: { ar: 'الكورس الشامل (الكل في واحد)', en: 'All-in-one course' },
    desc: { ar: 'الكورسات المتقدمة الخمسة في برنامج واحد متكامل، من بيئة الالتئام إلى القضايا المهنية.', en: 'All five advanced courses in one complete programme, from the healing environment to professional issues.' },
    modules: [],
    includes: ['wound-healing-environment', 'assessment-and-diagnosis', 'patient-management', 'etiologic-considerations', 'professional-issues'],
  },
];

/* ------------------------------------------------------------------ how advanced courses are taken */

/** Ways to take an advanced course. `onRequest` formats are arranged with the team. */
export const formats = {
  recorded: { title: { ar: 'أونلاين مسجّل', en: 'Online, recorded' }, desc: { ar: 'محاضرات مسجّلة تتعلّم منها في الوقت الذي يناسبك.', en: 'Recorded lectures you follow at your own pace.' }, onRequest: false },
  live: { title: { ar: 'أونلاين مباشر (حسب الطلب)', en: 'Live online (on request)' }, desc: { ar: 'جلسات مباشرة عبر الإنترنت بمواعيد يُتفق عليها.', en: 'Live online sessions at agreed times.' }, onRequest: true },
  onsite: { title: { ar: 'وجاهي (حسب الطلب)', en: 'In person (on request)' }, desc: { ar: 'تدريب حضوري في مكان يُتفق عليه، أو داخل منشأتكم.', en: 'Face-to-face training at an agreed venue, or at your facility.' }, onRequest: true },
} as const;
export type FormatKey = keyof typeof formats;

/** Who the request is for. Everything except `individual` needs prior coordination with the team. */
export const audiences = {
  individual: { ar: 'فرد (مقدم رعاية صحية)', en: 'An individual healthcare professional' },
  group: { ar: 'مجموعة من مقدمي الرعاية الصحية', en: 'A group of healthcare professionals' },
  company: { ar: 'شركة', en: 'A company' },
  hospital: { ar: 'مستشفى أو منشأة صحية', en: 'A hospital or healthcare facility' },
} as const;
export type AudienceKey = keyof typeof audiences;

/** Professions offered at sign-up. */
export const professions = {
  physician: { ar: 'طبيب', en: 'Physician' },
  nurse: { ar: 'ممرض أو ممرضة', en: 'Nurse' },
  pharmacist: { ar: 'صيدلاني', en: 'Pharmacist' },
  physio: { ar: 'أخصائي علاج طبيعي', en: 'Physiotherapist' },
  student: { ar: 'طالب مهن صحية', en: 'Health-professions student' },
  other: { ar: 'مهنة صحية أخرى', en: 'Other health profession' },
} as const;
