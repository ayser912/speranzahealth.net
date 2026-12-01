/**
 * COURSE PORTAL — every course of the portal for healthcare professionals lives in this one file
 * (Aissar, 1 Dec 2026: «إعادة هيكلة قسم التدريب والتعليم»).
 *
 * LANGUAGE RULE (Aissar, 1 Dec 2026): «الكورسات كلها فقط في الإنجليزي ولا كلمة عربي، واللغة العربية تكون
 * إضافة في بورتال التسجيل أو الدخول». So every course text here is ENGLISH ONLY (titles, descriptions,
 * learning points, syllabus), on the Arabic pages too, and the course areas render left-to-right.
 * Arabic appears only on the portal's sign-in / sign-up / password screens of the Arabic site.
 * The small option lists at the bottom (formats, audiences, professions) keep an Arabic name because the
 * sign-up form and the team emails use it.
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

/** Reading on the site that goes with a free course (always the English version): a page or an article slug. */
export type Reading = { page: PageKey } | { article: string };

export interface FreeCourse {
  id: string;
  /** line icon on the course card (a name from src/components/TopicIcon.astro) */
  icon: string;
  title: string;
  desc: string;
  /** what the learner will be able to do (3 points) */
  learn: string[];
  read: Reading[];
  /** lesson video once recorded (YouTube, loads only after a click) */
  video: { youtubeId: string } | null;
}

export const freeCourses: FreeCourse[] = [
  {
    id: 'wound-assessment',
    icon: 'ruler',
    title: 'Wound assessment',
    desc: 'Assessing a wound step by step: health history, measurement, and describing the wound bed, exudate, edges and surrounding skin.',
    learn: ['Measure length, width, depth and tunnelling consistently.', 'Describe wound-bed tissue and the amount and type of exudate.', 'Document the assessment so that progress is visible over time.'],
    read: [{ article: 'how-to-measure-a-wound' }, { page: 'reportTool' }],
    video: null,
  },
  {
    id: 'types-of-wounds',
    icon: 'layers',
    title: 'Types of wounds',
    desc: 'Acute versus chronic wounds, the main types of chronic wound and their causes, and why the cause drives the care plan.',
    learn: ['Tell an acute wound from a chronic one.', 'Recognise pressure injuries, diabetic foot ulcers, venous and arterial ulcers and surgical wounds.', 'Link the wound type to its cause and to the right referral.'],
    read: [{ page: 'articles' }, { article: 'venous-vs-arterial-leg-ulcers' }],
    video: null,
  },
  {
    id: 'dressing-change-technique',
    icon: 'bandage',
    title: 'Dressing change technique',
    desc: 'Changing a dressing safely: preparation, infection prevention, cleansing the wound, and securing the new dressing while protecting the skin.',
    learn: ['Prepare the equipment, the workspace and hand hygiene.', 'Remove the old dressing and cleanse the wound without harming tissue.', 'Secure the new dressing and protect the surrounding skin.'],
    read: [{ page: 'dressings' }, { article: 'home-wound-care-mistakes' }],
    video: null,
  },
  {
    id: 'choosing-your-dressing',
    icon: 'layers',
    title: 'How to choose your dressing',
    desc: 'Choosing a dressing by tissue type, exudate level and surrounding skin, without bias towards any brand.',
    learn: ['Understand the families of advanced dressings and what each one does.', 'Match the dressing to the tissue and the exudate level.', 'Know when a dressing does not suit the wound and must be changed.'],
    read: [{ page: 'dressings' }],
    video: null,
  },
  {
    id: 'best-time-for-dressing',
    icon: 'clock',
    title: 'Best time to do wound dressing',
    desc: 'When to change a dressing and when to leave it: how timing depends on the dressing, the exudate and warning signs.',
    learn: ['Set the change interval by dressing type and exudate level.', 'Avoid the harm of changing dressings more often than needed.', 'Recognise the signs that call for an earlier change or review.'],
    read: [{ page: 'dressings' }, { article: 'wound-infection-warning-signs' }],
    video: null,
  },
  {
    id: 'types-of-debridement',
    icon: 'scalpel',
    title: 'Types of debridement',
    desc: 'Why non-viable tissue is removed, the different methods of debridement, and when each one is or is not appropriate.',
    learn: ['Understand the role of debridement in wound-bed preparation.', 'Compare autolytic, enzymatic, mechanical, sharp and biological methods.', 'Know the contraindications and each profession’s scope of practice.'],
    read: [{ page: 'chronic' }, { article: 'inflammation-and-infection-in-chronic-wounds' }],
    video: null,
  },
  {
    id: 'wound-care-specialist-traits',
    icon: 'team',
    title: 'Characteristics of a wound care specialist',
    desc: 'The knowledge, skills and professional behaviour of a wound care specialist, and their role in the multidisciplinary team.',
    learn: ['The clinical knowledge a wound specialist needs.', 'Communication, documentation and teamwork skills.', 'When the specialist refers, and to whom.'],
    read: [{ article: 'when-to-see-a-wound-care-specialist' }],
    video: null,
  },
  {
    id: 'npwt-principles',
    icon: 'pump',
    title: 'NPWT principles',
    desc: 'How negative pressure wound therapy works, its indications and contraindications, and the basics of applying and monitoring it.',
    learn: ['Understand how negative pressure therapy works.', 'Know the indications and contraindications.', 'Basics of applying and sealing the dressing and handling alarms.'],
    read: [{ page: 'npwt' }],
    video: null,
  },
  {
    id: 'why-stoma',
    icon: 'stoma',
    title: 'Why stoma?',
    desc: 'Why a stoma is created and its types, care of the skin around it, and the healthcare team’s role in preparing the patient.',
    learn: ['The reasons for a stoma and its types.', 'Peristomal skin care and preventing its problems.', 'Supporting the patient and family in living with a stoma.'],
    read: [{ article: 'colostomy-types-and-peristomal-skin' }, { article: 'stoma-complications' }, { article: 'living-with-a-colostomy' }],
    video: null,
  },
  {
    id: 'skin-dermatitis-fundamentals',
    icon: 'skin',
    title: 'Fundamentals of skin dermatitis',
    desc: 'The basics of dermatitis in wound care, such as incontinence-associated dermatitis and irritation around wounds and stomas, and how to prevent it.',
    learn: ['Tell apart the common types of dermatitis seen in wound care.', 'Distinguish dermatitis from pressure injury.', 'A daily skin protection and care plan.'],
    read: [{ article: 'incontinence-associated-dermatitis' }],
    video: null,
  },
  {
    id: 'lab-tests-in-wound-assessment',
    icon: 'doc',
    title: 'Most important lab tests in wound assessment',
    desc: 'Which laboratory tests help in assessing a wound, and what their results mean for the care plan.',
    learn: ['The core tests related to healing and infection.', 'What nutrition, diabetes and kidney markers mean for healing.', 'When to request tests and when to repeat them.'],
    read: [{ article: 'lab-tests-and-imaging-for-wounds' }, { article: 'nutrition-and-vitamins-for-wound-healing' }],
    video: null,
  },
  {
    id: 'how-to-educate-family',
    icon: 'chat',
    title: 'How to educate the family',
    desc: 'Explaining the home-care plan to the patient and family clearly and safely, and checking that it has been understood.',
    learn: ['Simplify the care plan without losing accuracy.', 'Check understanding with the teach-back method.', 'The warning signs every family should know.'],
    read: [{ article: 'home-wound-care-mistakes' }, { article: 'wound-infection-warning-signs' }],
    video: null,
  },
  {
    id: 'who-is-cws',
    icon: 'award',
    title: 'Who is a CWS®?',
    desc: 'What the Certified Wound Specialist (CWS®) credential is, and what it means for patients and the healthcare team.',
    learn: ['What the CWS® credential means and who awards it.', 'The knowledge and skills it covers.', 'The credential holder’s role in the multidisciplinary team.'],
    read: [{ page: 'abwm' }],
    video: null,
  },
  {
    id: 'why-get-certified',
    icon: 'shield',
    title: 'Why should you be certified in wound management?',
    desc: 'The value of a recognised wound-management certification for the professional, patients and the facility, and the path to it.',
    learn: ['What certification adds to your practice.', 'Its effect on the quality of patient care.', 'The steps to prepare and apply.'],
    read: [{ page: 'abwm' }],
    video: null,
  },
];

/* ------------------------------------------------------------------ advanced (paid) */

export interface Module { code: string; title: string; items?: string[] }
export interface AdvancedCourse {
  id: string;
  title: string;
  desc: string;
  modules: Module[];
  /** the all-in-one course lists the courses it includes instead of modules */
  includes?: string[];
}

const m = (code: string, title: string, items?: string[]): Module => ({ code, title, ...(items ? { items } : {}) });

export const advancedCourses: AdvancedCourse[] = [
  {
    id: 'wound-healing-environment',
    title: 'Wound healing environment',
    desc: 'The anatomy and physiology behind wounds, the phases of healing and cell function, and acute versus chronic wounds.',
    modules: [
      m('A', 'Anatomy and physiology', ['Integumentary', 'Musculoskeletal', 'Vascular', 'Neurological', 'Lymphatic', 'Other systems (e.g., endocrine, renal, respiratory, immunologic)']),
      m('B', 'Wound healing', ['Phases', 'Cell function (e.g., signaling proteins, cellular mediators)', 'Acute vs. chronic']),
    ],
  },
  {
    id: 'assessment-and-diagnosis',
    title: 'Assessment & diagnosis',
    desc: 'A complete patient and wound assessment: history, physical examination, pain, risk and functional assessment, laboratory tests, imaging and biopsy, and nutrition.',
    modules: [
      m('A', 'History'),
      m('B', 'Physical examination'),
      m('C', 'Wound and skin assessment'),
      m('D', 'Pain assessment'),
      m('E', 'Risk assessment'),
      m('F', 'Functional assessment'),
      m('G', 'Laboratory / imaging / biopsy'),
      m('H', 'Nutrition'),
    ],
  },
  {
    id: 'patient-management',
    title: 'Patient management',
    desc: 'From wound-bed preparation and dressings to biophysical technologies, compression, negative pressure, hyperbaric oxygen and surgical closure, with case review and ostomy care.',
    modules: [
      m('A', 'Wound bed preparation / debridement'),
      m('B', 'Dressings'),
      m('C', 'Cellular and/or tissue products for wounds'),
      m('D', 'Topical agents'),
      m('E', 'Complications in healing (e.g., biofilm management, infection, systemic factors, bariatrics, pharmacological)'),
      m('F', 'Nutrition'),
      m('G', 'Biophysical technologies', ['Electrical stimulation', 'Ultrasound']),
      m('H', 'Compression therapy'),
      m('I', 'Negative pressure wound therapy'),
      m('J', 'Hyperbaric oxygen therapy'),
      m('K', 'Pressure redistribution (i.e., offloading)'),
      m('L', 'Surgical closure or tissue transfer'),
      m('M', 'Case review (e.g., analyzing labs/imaging, outliers, prognosis, synthesis of data)'),
      m('N', 'Ostomy'),
    ],
  },
  {
    id: 'etiologic-considerations',
    title: 'Etiologic considerations',
    desc: 'Wound care by cause: neuropathy, diabetes, venous insufficiency, ischemia, pressure, lymphedema, trauma, surgery, atypical causes, burns, pediatrics and more.',
    modules: [
      m('A', 'Neuropathy'),
      m('B', 'Diabetes'),
      m('C', 'Venous insufficiency'),
      m('D', 'Ischemia'),
      m('E', 'Pressure related wounds'),
      m('F', 'Lymphedema'),
      m('G', 'Trauma'),
      m('H', 'Surgical / surgical procedure'),
      m('I', 'Atypical etiologies (e.g., malignancy, medication-induced)'),
      m('J', 'Dermatological'),
      m('K', 'Infectious'),
      m('L', 'Burns'),
      m('M', 'Edema (i.e., systemic vs. local)'),
      m('N', 'Pediatric issues'),
      m('O', 'Inflammatory'),
    ],
  },
  {
    id: 'professional-issues',
    title: 'Professional issues',
    desc: 'Documentation and legal concepts, patient adherence, healthcare economics, medical ethics, multidisciplinary teamwork, epidemiology and evidence-based practice.',
    modules: [
      m('A', 'Documentation / legal concepts'),
      m('B', 'Patient adherence (e.g., socioeconomic factors, ability to comply)'),
      m('C', 'Reimbursement and medical economics'),
      m('D', 'Medical ethics (e.g., palliative care, reasonable expectation of outcomes)'),
      m('E', 'Multidisciplinary teams'),
      m('F', 'Epidemiology'),
      m('G', 'Evidence-based practice and research'),
    ],
  },
  {
    id: 'all-in-one',
    title: 'All-in-one course',
    desc: 'All five advanced courses in one complete programme, from the wound healing environment to professional issues.',
    modules: [],
    includes: ['wound-healing-environment', 'assessment-and-diagnosis', 'patient-management', 'etiologic-considerations', 'professional-issues'],
  },
];

/* ------------------------------------------------------------------ how advanced courses are taken */
/* Shown in English in the course areas; the Arabic name is used only by the team emails. */

/** Ways to take an advanced course. `onRequest` formats are arranged with the team. */
export const formats = {
  recorded: { title: { ar: 'أونلاين مسجّل', en: 'Online, recorded' }, desc: 'Recorded lectures you follow at your own pace.', onRequest: false },
  live: { title: { ar: 'أونلاين مباشر (حسب الطلب)', en: 'Live online (on request)' }, desc: 'Live online sessions at agreed times.', onRequest: true },
  onsite: { title: { ar: 'وجاهي (حسب الطلب)', en: 'In person (on request)' }, desc: 'Face-to-face training at an agreed venue, or at your facility.', onRequest: true },
} as const;
export type FormatKey = keyof typeof formats;

/** Who the request is for. Everything except `individual` needs prior coordination with the team. */
export const audiences = {
  individual: { ar: 'فرد (مقدم رعاية صحية)', en: 'An individual healthcare professional' },
  group: { ar: 'مجموعة من مقدمي الرعاية الصحية', en: 'A group of healthcare professionals' },
  company: { ar: 'شركة', en: 'A company' },
  hospital: { ar: 'مستشفى أو منشأة صحية', en: 'A hospital or healthcare facility' },
} as const satisfies Record<string, T>;
export type AudienceKey = keyof typeof audiences;

/** Professions offered at sign-up (the sign-up form is in Arabic on the Arabic site). */
export const professions = {
  physician: { ar: 'طبيب', en: 'Physician' },
  nurse: { ar: 'ممرض أو ممرضة', en: 'Nurse' },
  pharmacist: { ar: 'صيدلاني', en: 'Pharmacist' },
  physio: { ar: 'أخصائي علاج طبيعي', en: 'Physiotherapist' },
  student: { ar: 'طالب مهن صحية', en: 'Health-professions student' },
  other: { ar: 'مهنة صحية أخرى', en: 'Other health profession' },
} as const satisfies Record<string, T>;
