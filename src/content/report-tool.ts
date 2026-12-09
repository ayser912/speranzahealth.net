/**
 * Wound report tool: the form sections and the page copy, Arabic and English side by side (moved out of
 * src/pages/[lang]/wound-report-tool.astro on 9 Dec 2026 so the mobile app builds the same report through
 * /portal/app.json; the app uses the English copy). Calculations: area = length × width, % change against the
 * previous area, tissue total. Never add wording about where data is stored.
 */
export type Opt = { ar: string[]; en: string[] };
export type Field = { id: string; type: 'text' | 'number' | 'date' | 'select' | 'checks' | 'textarea' | 'file'; label: { ar: string; en: string }; hint?: { ar: string; en: string }; options?: Opt; unit?: { ar: string; en: string }; min?: number; max?: number; step?: string; span?: boolean };
export type Sec = { id: string; title: { ar: string; en: string }; calc?: 'area' | 'tissue'; fields: Field[] };
const L2 = (a: string, e: string) => ({ ar: a, en: e });

export const reportSections: Sec[] = [
  { id: 'who', title: L2('بيانات التقييم', 'Assessment details'), fields: [
    { id: 'pcode', type: 'text', label: L2('رمز المريض أو الأحرف الأولى', 'Patient code or initials'), hint: L2('استخدم رمزًا بدل الاسم الكامل.', 'Use a code instead of the full name.') },
    { id: 'age', type: 'number', label: L2('العمر', 'Age'), min: 0, max: 120 },
    { id: 'sex', type: 'select', label: L2('الجنس', 'Sex'), options: { ar: ['ذكر', 'أنثى'], en: ['Male', 'Female'] } },
    { id: 'date', type: 'date', label: L2('تاريخ التقييم', 'Assessment date') },
    { id: 'clinician', type: 'text', label: L2('اسم المُقيِّم', 'Assessed by') },
    { id: 'role', type: 'text', label: L2('المهنة', 'Profession') },
    { id: 'setting', type: 'select', label: L2('مكان التقييم', 'Setting'), options: { ar: ['مستشفى', 'عيادة أو مركز', 'زيارة منزلية', 'استشارة عن بعد', 'أخرى'], en: ['Hospital', 'Clinic or centre', 'Home visit', 'Remote consultation', 'Other'] } },
  ] },
  { id: 'wound', title: L2('الجرح والتاريخ الصحي', 'Wound and health history'), fields: [
    { id: 'location', type: 'text', label: L2('موقع الجرح', 'Wound location'), hint: L2('مثال: الكعب الأيمن', 'e.g. right heel') },
    { id: 'etiology', type: 'select', label: L2('نوع الجرح', 'Wound type'), options: { ar: ['قرحة ضغط', 'قرحة قدم سكري', 'قرحة وريدية', 'قرحة شريانية', 'قرحة مختلطة', 'جرح جراحي', 'جرح رضّي', 'حرق', 'التهاب جلد مرتبط بالرطوبة', 'أخرى'], en: ['Pressure injury', 'Diabetic foot ulcer', 'Venous leg ulcer', 'Arterial ulcer', 'Mixed ulcer', 'Surgical wound', 'Traumatic wound', 'Burn', 'Moisture-associated skin damage', 'Other'] } },
    { id: 'stage', type: 'text', label: L2('الدرجة أو التصنيف', 'Stage or classification'), hint: L2('مثال: Stage 3 أو Wagner 2', 'e.g. Stage 3 or Wagner 2') },
    { id: 'duration', type: 'text', label: L2('مدة وجود الجرح', 'Wound duration') },
    { id: 'abpi', type: 'number', label: L2('مؤشر الكاحل والعضد ABPI (إن وُجد)', 'ABPI (if measured)'), step: '0.01', min: 0, max: 2 },
    { id: 'comorb', type: 'checks', span: true, label: L2('عوامل مؤثرة', 'Contributing factors'), options: { ar: ['سكري', 'مرض الشرايين الطرفية', 'قصور وريدي', 'مرض كلوي', 'قصور القلب', 'سوء تغذية', 'تدخين', 'قلة الحركة', 'سلس'], en: ['Diabetes', 'Peripheral arterial disease', 'Venous insufficiency', 'Kidney disease', 'Heart failure', 'Malnutrition', 'Smoking', 'Reduced mobility', 'Incontinence'] } },
  ] },
  { id: 'size', title: L2('القياسات', 'Measurements'), calc: 'area', fields: [
    { id: 'length', type: 'number', label: L2('الطول', 'Length'), unit: L2('سم', 'cm'), step: '0.1', min: 0 },
    { id: 'width', type: 'number', label: L2('العرض', 'Width'), unit: L2('سم', 'cm'), step: '0.1', min: 0 },
    { id: 'depth', type: 'number', label: L2('العمق', 'Depth'), unit: L2('سم', 'cm'), step: '0.1', min: 0 },
    { id: 'prevArea', type: 'number', label: L2('المساحة في التقييم السابق', 'Area at previous assessment'), unit: L2('سم²', 'cm²'), step: '0.1', min: 0 },
    { id: 'tunnel', type: 'text', span: true, label: L2('التجويف أو النفق', 'Undermining or tunnelling'), hint: L2('مثال: 1.5 سم عند الساعة 12', 'e.g. 1.5 cm at 12 o’clock') },
  ] },
  { id: 'bed', title: L2('قاع الجرح (نسبة كل نسيج)', 'Wound bed (percentage of each tissue)'), calc: 'tissue', fields: [
    { id: 'gran', type: 'number', label: L2('نسيج حبيبي', 'Granulation'), unit: L2('%', '%'), min: 0, max: 100 },
    { id: 'epi', type: 'number', label: L2('نسيج ظهاري', 'Epithelial'), unit: L2('%', '%'), min: 0, max: 100 },
    { id: 'slough', type: 'number', label: L2('نسيج متليّف (Slough)', 'Slough'), unit: L2('%', '%'), min: 0, max: 100 },
    { id: 'necrotic', type: 'number', label: L2('نسيج نخري', 'Necrotic'), unit: L2('%', '%'), min: 0, max: 100 },
    { id: 'exposed', type: 'checks', span: true, label: L2('بُنى مكشوفة', 'Exposed structures'), options: { ar: ['عظم', 'وتر', 'لا يوجد'], en: ['Bone', 'Tendon', 'None'] } },
  ] },
  { id: 'exudate', title: L2('الإفرازات والرائحة', 'Exudate and odour'), fields: [
    { id: 'exAmount', type: 'select', label: L2('كمية الإفرازات', 'Exudate amount'), options: { ar: ['لا يوجد', 'قليلة', 'متوسطة', 'غزيرة'], en: ['None', 'Low', 'Moderate', 'High'] } },
    { id: 'exType', type: 'select', label: L2('نوع الإفرازات', 'Exudate type'), options: { ar: ['مصلية', 'مصلية مدمّاة', 'دموية', 'قيحية', 'أخرى'], en: ['Serous', 'Serosanguineous', 'Sanguineous', 'Purulent', 'Other'] } },
    { id: 'odour', type: 'select', label: L2('الرائحة', 'Odour'), options: { ar: ['لا توجد', 'خفيفة', 'واضحة'], en: ['None', 'Mild', 'Strong'] } },
  ] },
  { id: 'edge', title: L2('الحواف والجلد المحيط', 'Edges and surrounding skin'), fields: [
    { id: 'edges', type: 'checks', span: true, label: L2('الحواف', 'Edges'), options: { ar: ['ملتصقة بالقاع', 'غير ملتصقة', 'متدحرجة (Epibole)', 'متقرّنة', 'متعطّنة'], en: ['Attached', 'Not attached', 'Rolled (epibole)', 'Callused', 'Macerated'] } },
    { id: 'peri', type: 'checks', span: true, label: L2('الجلد المحيط', 'Surrounding skin'), options: { ar: ['سليم', 'احمرار', 'تعطّن', 'جفاف أو تقشّر', 'تصلّب', 'وذمة', 'التهاب جلد', 'تصبّغ'], en: ['Intact', 'Erythema', 'Maceration', 'Dry or scaly', 'Induration', 'Oedema', 'Dermatitis', 'Pigmentation'] } },
  ] },
  { id: 'infect', title: L2('علامات العدوى والألم', 'Signs of infection and pain'), fields: [
    { id: 'signs', type: 'checks', span: true, label: L2('علامات العدوى', 'Signs of infection'), options: { ar: ['احمرار ممتد', 'حرارة موضعية', 'تورّم', 'ألم متزايد', 'إفرازات قيحية', 'رائحة كريهة', 'تأخر الالتئام', 'نسيج حبيبي هش ينزف بسهولة', 'ارتفاع حرارة الجسم', 'لا توجد'], en: ['Spreading redness', 'Local warmth', 'Swelling', 'Increasing pain', 'Purulent exudate', 'Malodour', 'Delayed healing', 'Friable granulation', 'Fever', 'None'] } },
    { id: 'pain', type: 'number', label: L2('شدة الألم (0–10)', 'Pain score (0–10)'), min: 0, max: 10 },
  ] },
  { id: 'plan', title: L2('خطة العناية', 'Care plan'), fields: [
    { id: 'cleanse', type: 'text', label: L2('التنظيف', 'Cleansing') },
    { id: 'debride', type: 'select', label: L2('الإنضار', 'Debridement'), options: { ar: ['لا يلزم', 'ذاتي', 'إنزيمي', 'ميكانيكي', 'حاد محافظ', 'جراحي (بالإحالة)'], en: ['Not needed', 'Autolytic', 'Enzymatic', 'Mechanical', 'Conservative sharp', 'Surgical (referral)'] } },
    { id: 'primary', type: 'text', label: L2('الضماد الأولي', 'Primary dressing') },
    { id: 'secondary', type: 'text', label: L2('الضماد الثانوي', 'Secondary dressing') },
    { id: 'freq', type: 'text', label: L2('عدد مرات التغيير', 'Change frequency'), hint: L2('مثال: كل 3 أيام', 'e.g. every 3 days') },
    { id: 'next', type: 'date', label: L2('موعد التقييم القادم', 'Next assessment') },
    { id: 'adj', type: 'checks', span: true, label: L2('إجراءات مساندة', 'Supporting measures'), options: { ar: ['تخفيف الضغط', 'تغيير الوضعية', 'ضغط علاجي', 'علاج بالضغط السلبي', 'دعم غذائي', 'ضبط السكر', 'رفع الطرف'], en: ['Offloading', 'Repositioning', 'Compression therapy', 'Negative pressure therapy', 'Nutritional support', 'Glucose control', 'Limb elevation'] } },
    { id: 'referral', type: 'text', span: true, label: L2('الإحالات', 'Referrals') },
    { id: 'edu', type: 'text', span: true, label: L2('تثقيف المريض والأسرة', 'Patient and family education') },
    { id: 'notes', type: 'textarea', span: true, label: L2('ملاحظات', 'Notes') },
  ] },
  { id: 'photo', title: L2('صورة الجرح (اختياري)', 'Wound photo (optional)'), fields: [
    { id: 'img', type: 'file', span: true, label: L2('أضف صورة لتظهر في التقرير', 'Add a photo to show in the report'), hint: L2('صوّر الجرح فقط، دون الوجه أو أي علامة تكشف الهوية.', 'Photograph the wound only, without the face or anything identifying.') },
  ] },
];

export const reportCopy = {
  ar: {
      title: 'أداة تقارير الجروح للكوادر الصحية | سبيرانزا هيلث',
      description: 'أداة مجانية للكوادر الصحية لإنشاء تقرير تقييم جرح منظّم: القياسات والمساحة ونسب الأنسجة والإفرازات وعلامات العدوى وخطة العناية، جاهز للطباعة أو الحفظ PDF.',
      eyebrow: 'للكوادر الصحية',
      h1: 'أداة تقارير الجروح',
      lead: 'أنشئ تقرير تقييم جرح منظّمًا خلال دقائق: القياسات مع حساب المساحة ونسبة التغيّر، ونسب أنسجة قاع الجرح، والإفرازات، وعلامات العدوى، وخطة العناية. اطبع التقرير أو احفظه PDF أو انسخه نصًّا.',
      howH: 'طريقة الاستخدام',
      how: [['املأ ما يلزم', 'كل الحقول اختيارية، والفارغ منها لا يظهر في التقرير.'], ['أنشئ التقرير', 'يظهر التقرير أسفل النموذج مرتّبًا حسب الأقسام.'], ['اطبع أو احفظ', 'اختر «حفظ كملف PDF» من نافذة الطباعة، أو انسخ النص.']],
      generate: 'أنشئ التقرير', print: 'طباعة / حفظ PDF', copy: 'نسخ النص', clear: 'مسح النموذج', copied: 'تم نسخ نص التقرير.', confirmClear: 'مسح كل الحقول والتقرير؟',
      reportH: 'تقرير تقييم جرح', area: 'المساحة التقريبية (الطول × العرض)', change: 'التغيّر عن التقييم السابق', down: 'انخفاض', up: 'زيادة', same: 'دون تغيير', tissueSum: 'مجموع النسب', tissueWarn: 'يُفضّل أن يكون مجموع النسب 100%.', empty: 'املأ حقلًا واحدًا على الأقل لإنشاء التقرير.',
      signature: 'التوقيع', stamp: 'الختم / جهة العمل', foot: 'أُنشئ باستخدام أداة تقارير الجروح من سبيرانزا هيلث (speranzahealth.net). أداة مساعدة للتوثيق لا تغني عن الحكم السريري ولا عن سياسات المنشأة الصحية.',
      noteH: 'ملاحظة مهنية', note: 'الأداة مساعدة للتوثيق المنظّم، ولا تغني عن الحكم السريري ولا عن بروتوكولات منشأتك. كل قرار علاجي يبقى ضمن نطاق ممارسة مهنتك وبالتنسيق مع الفريق المعالج.',
      communityH: 'انضم إلى مجتمع العناية بالجروح', communityP: 'ناقش الحالات بعد إخفاء هويتها وتبادل الخبرة مع كوادر صحية من تخصصات مختلفة.', community: 'شروط الانتساب',
      noscript: 'تحتاج الأداة إلى تفعيل JavaScript في المتصفح.',
      privacyH: 'الخصوصية: كل شيء يبقى على جهازك',
      privacy: [
        'تُعالَج البيانات داخل متصفحك فقط: لا يُرسَل أي حقل أو صورة عبر الإنترنت، ولا يُحفظ شيء بعد إغلاق الصفحة أو تحديثها.',
        'الصورة تُعرض من جهازك مباشرة داخل التقرير ولا تُرفع إلى أي مكان.',
        'إذا وافقتَ على ملفات التحليلات يُحسب فقط أنه تم إنشاء تقرير، دون أي محتوى منه.',
        'استخدم رمزًا بدل اسم المريض، ولا تُدرج صورًا تكشف الهوية.',
      ],
      navLabel: 'أقسام النموذج',
      start: 'ابدأ تقريرًا جديدًا', startP: 'تُفتح الأداة في نافذة واحدة منظّمة خطوة بخطوة: قسمًا بعد قسم، ثم التقرير جاهزًا للطباعة.', dlgTitle: 'تقرير تقييم جرح جديد', close: 'إغلاق', prev: 'السابق', next: 'التالي', step: 'الخطوة {n} من {t}', edit: 'تعديل البيانات', closeConfirm: 'إغلاق الأداة؟ تبقى البيانات محفوظة في هذه الصفحة حتى تغلقها أو تحدّثها.',
      errRange: 'أدخل رقمًا بين {min} و{max}.', errMin: 'أدخل رقمًا لا يقل عن {min}.', errNum: 'أدخل رقمًا صحيحًا.', invalid: 'صحّح الحقول المحددة باللون الأحمر ثم أعد المحاولة.',
  },
  en: {
      title: 'Wound Report Tool for Healthcare Professionals | Speranza',
      description: 'A free tool for healthcare professionals to create a structured wound assessment report: size, tissue, exudate, infection signs and care plan, ready to print.',
      eyebrow: 'For healthcare professionals',
      h1: 'Wound report tool',
      lead: 'Create a structured wound assessment report in minutes: measurements with area and percentage change, wound-bed tissue, exudate, signs of infection and the care plan. Print it, save it as PDF or copy it as text.',
      howH: 'How to use it',
      how: [['Fill in what you need', 'Every field is optional; empty fields are left out of the report.'], ['Create the report', 'The report appears below the form, organised by section.'], ['Print or save', 'Choose “Save as PDF” in the print dialog, or copy the text.']],
      generate: 'Create report', print: 'Print / save PDF', copy: 'Copy text', clear: 'Clear form', copied: 'Report text copied.', confirmClear: 'Clear every field and the report?',
      reportH: 'Wound assessment report', area: 'Approximate area (length × width)', change: 'Change since previous assessment', down: 'decrease', up: 'increase', same: 'no change', tissueSum: 'Total', tissueWarn: 'The percentages should add up to 100%.', empty: 'Fill in at least one field to create the report.',
      signature: 'Signature', stamp: 'Stamp / facility', foot: 'Created with the Speranza Health wound report tool (speranzahealth.net). A documentation aid; it does not replace clinical judgement or your facility’s policies.',
      noteH: 'Professional note', note: 'This tool supports structured documentation. It does not replace clinical judgement or your facility’s protocols; every treatment decision stays within your scope of practice and is coordinated with the treating team.',
      communityH: 'Join the wound-care community', communityP: 'Discuss de-identified cases and share experience with healthcare professionals from different specialties.', community: 'Membership terms',
      noscript: 'This tool needs JavaScript to be enabled in your browser.',
      privacyH: 'Privacy: everything stays on your device',
      privacy: [
        'Data is processed in your browser only: no field or photo is sent over the internet, and nothing is kept after you close or refresh the page.',
        'The photo is shown from your device inside the report and is never uploaded.',
        'If you accept analytics cookies, only the fact that a report was created is counted, never its content.',
        'Use a code instead of the patient’s name, and do not add identifying photos.',
      ],
      navLabel: 'Form sections',
      start: 'Start a new report', startP: 'The tool opens in one window, organised step by step: one section at a time, then the report ready to print.', dlgTitle: 'New wound assessment report', close: 'Close', prev: 'Previous', next: 'Next', step: 'Step {n} of {t}', edit: 'Edit the details', closeConfirm: 'Close the tool? Your entries stay on this page until you close or refresh it.',
      errRange: 'Enter a number between {min} and {max}.', errMin: 'Enter a number of at least {min}.', errNum: 'Enter a valid number.', invalid: 'Correct the fields marked in red, then try again.',
  },
};
