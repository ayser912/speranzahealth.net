/** Email texts for the course portal (Arabic and English). */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SITE = (process.env.SITE_URL || 'https://speranzahealth.net').replace(/\/$/, '');
/** Course titles are plain English strings; option names (formats, audiences…) are { ar, en }. */
/** Country code → name ("JO" → «الأردن»); older free-text values are returned as they are. */
const COUNTRY_OVERRIDES = { PS: { ar: 'فلسطين', en: 'Palestine' } };
export function countryName(c, lang = 'ar') {
  const t = String(c ?? '');
  if (!/^[A-Z]{2}$/.test(t)) return t;
  try { return COUNTRY_OVERRIDES[t]?.[lang] || new Intl.DisplayNames([lang], { type: 'region' }).of(t) || t; } catch { return t; }
}
const pick = (o, lang) => (typeof o === 'string' ? o : (o && (o[lang] || o.ar || o.en)) || '');

const L = {
  ar: {
    dir: 'rtl', brand: 'سبيرانزا هيلث', hello: (n) => `مرحبًا ${n}،`,
    footer: 'سبيرانزا هيلث · منصة عربية للعناية بالجروح · speranzahealth.net',
    resetSubject: 'إعادة تعيين كلمة السر في بوابة كورسات سبيرانزا',
    resetIntro: 'وصلنا طلب لإعادة تعيين كلمة السر لحسابك في بوابة الكورسات. اضغط الزر لاختيار كلمة سر جديدة:',
    resetBtn: 'اختيار كلمة سر جديدة',
    resetNote: (m) => `الرابط صالح لمدة ${m} دقيقة ولمرة واحدة. إذا لم تطلب ذلك فتجاهل هذه الرسالة، وكلمة السر الحالية تبقى كما هي.`,
    reqSubject: (r) => `وصل طلب التسجيل: ${r} | سبيرانزا هيلث`,
    reqTitle: 'وصل طلب التسجيل في الكورس المتقدم',
    reqIntro: 'شكرًا لك. هذه تفاصيل طلبك:',
    reqNext: 'سيتواصل معك فريق سبيرانزا لتأكيد السعر والموعد وطريقة الدفع. لا يتم أي دفع على الموقع.',
    reqGroup: 'التدريب للمجموعات والشركات والمستشفيات يحتاج تنسيقًا مسبقًا مع الفريق، وسنتواصل معك لترتيب التفاصيل.',
    ref: 'رقم الطلب', course: 'الكورس', format: 'طريقة الحضور', audience: 'لمن', participants: 'عدد المشاركين', org: 'الجهة', location: 'المكان', timing: 'الموعد المفضل', status: 'الحالة',
    portal: 'افتح بوابة الكورسات',
    stSubject: (r, s) => `${s === 'confirmed' ? 'تم تأكيد تسجيلك' : 'تم إلغاء طلبك'}: ${r} | سبيرانزا هيلث`,
    stTitle: { confirmed: 'تم تأكيد تسجيلك في الكورس', cancelled: 'تم إلغاء طلب التسجيل' },
    stIntro: { confirmed: 'يسعدنا تأكيد تسجيلك. سيرسل لك الفريق تفاصيل الوصول أو المواعيد.', cancelled: 'نُعلمك بأن طلب التسجيل التالي أُلغي. يمكنك إرسال طلب جديد في أي وقت من البوابة.' },
  },
  en: {
    dir: 'ltr', brand: 'Speranza Health', hello: (n) => `Hello ${n},`,
    footer: 'Speranza Health · Arabic wound-care platform · speranzahealth.net',
    resetSubject: 'Reset your Speranza course portal password',
    resetIntro: 'We received a request to reset the password of your course portal account. Press the button to choose a new password:',
    resetBtn: 'Choose a new password',
    resetNote: (m) => `The link works once and for ${m} minutes. If you did not ask for this, ignore this email and your password stays the same.`,
    reqSubject: (r) => `Enrolment request received: ${r} | Speranza Health`,
    reqTitle: 'Your advanced course request has arrived',
    reqIntro: 'Thank you. Here are the details of your request:',
    reqNext: 'The Speranza team will contact you to confirm the price, the dates and how to pay. Nothing is paid on the website.',
    reqGroup: 'Training for groups, companies and hospitals is arranged in advance with the team; we will contact you to agree the details.',
    ref: 'Request reference', course: 'Course', format: 'Format', audience: 'For', participants: 'Participants', org: 'Organisation', location: 'Location', timing: 'Preferred timing', status: 'Status',
    portal: 'Open the course portal',
    stSubject: (r, s) => `${s === 'confirmed' ? 'Your enrolment is confirmed' : 'Your request was cancelled'}: ${r} | Speranza Health`,
    stTitle: { confirmed: 'Your course enrolment is confirmed', cancelled: 'Your enrolment request was cancelled' },
    stIntro: { confirmed: 'We are glad to confirm your enrolment. The team will send you the access details or the schedule.', cancelled: 'The following enrolment request has been cancelled. You can send a new request at any time from the portal.' },
  },
};

function wrap(lang, title, inner) {
  const t = L[lang];
  return `<!doctype html><html lang="${lang}" dir="${t.dir}"><body style="margin:0;background:#f8f8f4;font-family:Tahoma,Arial,sans-serif;color:#10302a">
<div style="max-width:560px;margin:0 auto;padding:24px 16px" dir="${t.dir}">
<p style="margin:0 0 16px;font-weight:700;color:#064f3d">${t.brand}</p>
<div style="background:#fff;border:1px solid #d3dcd6;border-radius:14px;padding:22px">
<h1 style="font-size:20px;margin:0 0 14px;color:#064f3d">${esc(title)}</h1>${inner}</div>
<p style="font-size:12px;color:#3a514b;margin:16px 0 0">${t.footer}</p></div></body></html>`;
}
const btn = (href, label) => `<p style="margin:20px 0"><a href="${esc(href)}" style="display:inline-block;background:#0a5c47;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:6px">${esc(label)}</a></p>`;
const rows = (pairs) => `<table style="width:100%;border-collapse:collapse;font-size:15px">${pairs.filter(([, v]) => v !== '' && v != null).map(([k, v]) => `<tr><td style="padding:6px 0;color:#3a514b;width:38%;vertical-align:top">${esc(k)}</td><td style="padding:6px 0;font-weight:700">${esc(v)}</td></tr>`).join('')}</table>`;

function details(lang, r, cat) {
  const t = L[lang];
  return [
    [t.ref, r.ref],
    [t.course, pick(r.courseTitle, lang)],
    [t.format, pick(cat?.formats?.[r.format], lang) || r.format],
    [t.audience, pick(cat?.audiences?.[r.audience], lang) || r.audience],
    [t.org, r.org],
    [t.participants, r.audience !== 'individual' ? String(r.participants) : ''],
    [t.location, r.location],
    [t.timing, r.timing],
  ];
}

/** Welcome email sent right after sign-up (Aissar, 1 Dec 2026). Never contains the password. */
const W = {
  ar: {
    subject: 'تم إنشاء حسابك في بوابة كورسات سبيرانزا هيلث',
    title: 'أهلًا بك في بوابة الكورسات',
    intro: 'تم إنشاء حسابك في بوابة كورسات سبيرانزا هيلث بنجاح. هذه بيانات حسابك:',
    user: 'اسم المستخدم', email: 'البريد الإلكتروني',
    how: 'تستطيع الدخول بالبريد الإلكتروني أو اسم المستخدم مع كلمة السر التي اخترتها.',
    next: (n) => `ابدأ الآن بالكورسات المجانية (${n} كورسًا)، واطلب الكورسات المتقدمة المدفوعة من البوابة متى شئت. جميع الكورسات باللغة الإنجليزية.`,
    btn: 'افتح بوابة الكورسات',
    notYou: 'إذا لم تنشئ هذا الحساب، تجاهل هذه الرسالة أو راسلنا بالرد عليها.',
  },
  en: {
    subject: 'Your Speranza Health course portal account is ready',
    title: 'Welcome to the course portal',
    intro: 'Your account on the Speranza Health course portal has been created. Your account details:',
    user: 'Username', email: 'Email',
    how: 'Sign in with your email or username and the password you chose.',
    next: (n) => `Start now with the free courses (${n} courses), and request the advanced paid courses from the portal whenever you like. All courses are taught in English.`,
    btn: 'Open the course portal',
    notYou: 'If you did not create this account, ignore this email or reply to let us know.',
  },
};
export function welcomeEmail({ lang, name, username, email, freeCount }) {
  const t = L[lang], w = W[lang];
  const portal = `${SITE}/${lang}/course-portal/`;
  const html = wrap(lang, w.title, `<p>${esc(t.hello(name))}</p><p>${w.intro}</p>${rows([[w.user, username], [w.email, email]])}<p>${w.how}</p><p>${w.next(freeCount)}</p>${btn(portal, w.btn)}<p style="font-size:13px;color:#3a514b">${w.notYou}</p>`);
  const text = `${t.hello(name)}\n\n${w.intro}\n${w.user}: ${username}\n${w.email}: ${email}\n\n${w.how}\n${w.next(freeCount)}\n${portal}\n\n${w.notYou}`;
  return { subject: w.subject, html, text };
}

export function resetEmail({ lang, name, link, minutes }) {
  const t = L[lang];
  const html = wrap(lang, t.resetSubject, `<p>${esc(t.hello(name))}</p><p>${t.resetIntro}</p>${btn(link, t.resetBtn)}<p style="font-size:13px;color:#3a514b">${t.resetNote(minutes)}</p>`);
  return { subject: t.resetSubject, html, text: `${t.hello(name)}\n\n${t.resetIntro}\n${link}\n\n${t.resetNote(minutes)}` };
}

export function requestEmail({ lang, r, cat }) {
  const t = L[lang];
  const portal = `${SITE}/${lang}/course-portal/`;
  const group = r.audience !== 'individual' || r.format !== 'recorded';
  const html = wrap(lang, t.reqTitle, `<p>${esc(t.hello(r.who.name))}</p><p>${t.reqIntro}</p>${rows(details(lang, r, cat))}<p>${t.reqNext}</p>${group ? `<p>${t.reqGroup}</p>` : ''}${btn(portal, t.portal)}`);
  const text = `${t.hello(r.who.name)}\n\n${t.reqIntro}\n${details(lang, r, cat).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${t.reqNext}\n${portal}`;
  return { subject: t.reqSubject(r.ref), html, text };
}

/** Team copy (always Arabic, with the client's contact details). */
export function teamEmail({ r, cat }) {
  const t = L.ar;
  const wa = r.phone ? `https://wa.me/${r.phone}` : '';
  const who = [['الاسم', r.who.name], ['البريد', r.who.email], ['اسم المستخدم', r.who.username], ['المهنة', pick(cat?.professions?.[r.who.profession], 'ar') || r.who.profession], ['البلد', countryName(r.who.country, 'ar')], ['واتساب', r.phone ? `+${r.phone}` : '']];
  const html = wrap('ar', `طلب تسجيل جديد: ${pick(r.courseTitle, 'ar')}`, `${rows(details('ar', r, cat))}${r.notes ? `<p><strong>ملاحظات:</strong> ${esc(r.notes)}</p>` : ''}<h2 style="font-size:16px;margin:18px 0 6px">مقدّم الطلب</h2>${rows(who)}${wa ? btn(wa, 'مراسلة على واتساب') : ''}<p style="font-size:13px;color:#3a514b">غيّر حالة الطلب من لوحة الإدارة ← بوابة الكورسات.</p>`);
  return { subject: `طلب تسجيل جديد ${r.ref}: ${pick(r.courseTitle, 'ar')}`, html, text: `${t.reqTitle}\n${r.ref} · ${pick(r.courseTitle, 'ar')}\n${r.who.name} · ${r.who.email}${r.phone ? ` · +${r.phone}` : ''}` };
}

export function statusEmail({ lang, r, cat }) {
  const t = L[lang];
  const s = r.status === 'confirmed' ? 'confirmed' : 'cancelled';
  const portal = `${SITE}/${lang}/course-portal/`;
  const html = wrap(lang, t.stTitle[s], `<p>${esc(t.hello(r.who.name))}</p><p>${t.stIntro[s]}</p>${rows(details(lang, r, cat))}${btn(portal, t.portal)}`);
  return { subject: t.stSubject(r.ref, s), html, text: `${t.hello(r.who.name)}\n\n${t.stIntro[s]}\n${r.ref} · ${pick(r.courseTitle, lang)}\n${portal}` };
}
