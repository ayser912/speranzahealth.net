/** Admin page: course portal accounts and enrolment requests (speranzahealth.net/…/course-portal/). */
import { esc } from './views.js';
import { adminLayout } from './admin-views.js';
import { countryName } from './portal-mail.js';

const fmt = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Amman', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const pick = (o) => (typeof o === 'string' ? o : (o && (o.ar || o.en)) || '');
const stAr = { new: 'جديد', coordinating: 'قيد التنسيق', confirmed: 'مؤكد', cancelled: 'ملغى' };
const stClass = { new: 'locked', coordinating: 'expired', confirmed: 'active', cancelled: 'revoked' };

function requestRow(r, cat) {
  const next = { new: ['coordinating', 'confirmed', 'cancelled'], coordinating: ['confirmed', 'cancelled'], confirmed: ['cancelled'], cancelled: ['new'] }[r.status] || [];
  const label = { coordinating: 'بدء التنسيق', confirmed: 'تأكيد التسجيل', cancelled: 'إلغاء', new: 'إعادة فتح' };
  const mailFailed = (r.emails || []).some((e) => !e.ok);
  return `<tr>
    <td><strong>${esc(pick(r.courseTitle))}</strong><br><span class="muted" dir="ltr">${esc(r.ref)}</span><br><span class="muted">${fmt(r.createdAt)}</span></td>
    <td>${esc(pick(cat?.formats?.[r.format]) || r.format)}<br><span class="muted">${esc(pick(cat?.audiences?.[r.audience]) || r.audience)}${r.audience !== 'individual' ? ` · ${esc(r.participants)} مشارك` : ''}</span>
      ${r.org ? `<br>${esc(r.org)}` : ''}${r.location ? `<br><span class="muted">${esc(r.location)}</span>` : ''}${r.timing ? `<br><span class="muted">${esc(r.timing)}</span>` : ''}</td>
    <td>${esc(r.who?.name)}<br><span class="muted" dir="ltr">${esc(r.who?.email)}</span>${r.phone ? `<br><a dir="ltr" href="https://wa.me/${esc(r.phone)}" rel="noopener">+${esc(r.phone)}</a>` : ''}<br><span class="muted">${esc(pick(cat?.professions?.[r.who?.profession]))} · ${esc(countryName(r.who?.country))}</span></td>
    <td>${r.notes ? esc(r.notes) : '<span class="muted">—</span>'}</td>
    <td><span class="st st-${stClass[r.status] || 'expired'}">${stAr[r.status] || esc(r.status)}</span>${mailFailed ? '<br><span class="error">إيميل لم يُرسل</span>' : ''}</td>
    <td>${next.map((s) => `<form method="post" action="/admin/portal/requests/${esc(r.id)}/${s}"${s === 'cancelled' ? ' data-confirm="إلغاء هذا الطلب؟ سيصل إيميل للعميل."' : ''}><button class="linkbtn${s === 'cancelled' ? ' danger' : ''}" type="submit">${label[s]}</button></form>`).join('')}</td></tr>`;
}

function userRow(u, cat, freeCount) {
  const done = Object.values(u.progress || {}).filter((p) => p.d).length;
  const started = Object.keys(u.progress || {}).length;
  return `<tr><td><strong>${esc(u.name)}</strong><br><span class="muted" dir="ltr">@${esc(u.username)}</span></td>
    <td dir="ltr">${esc(u.email)}</td>
    <td>${esc(pick(cat?.professions?.[u.profession]) || u.profession)}<br><span class="muted">${esc(countryName(u.country))}</span></td>
    <td>${fmt(u.createdAt)}<br><span class="muted">آخر دخول: ${fmt(u.lastLoginAt)}</span></td>
    <td>${done} مكتمل · ${started} بدأها${freeCount ? ` <span class="muted">من ${freeCount}</span>` : ''}<br><span class="muted">${(u.requests || []).length} طلب متقدم</span></td>
    <td><form method="post" action="/admin/portal/users/${esc(u.id)}/reset"><button class="linkbtn" type="submit">رابط كلمة سر جديدة</button></form>
      <form method="post" action="/admin/portal/users/${esc(u.id)}/delete" data-confirm="حذف هذا الحساب نهائيًا مع طلباته؟ لا يمكن التراجع."><button class="linkbtn danger" type="submit">حذف الحساب</button></form></td></tr>`;
}

export function portalPage({ users, requests, cat, mail }) {
  const open = requests.filter((r) => r.status === 'new' || r.status === 'coordinating').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const closed = requests.filter((r) => !open.includes(r)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 100);
  const freeCount = cat?.free?.length || 0;
  const reqTable = (list) => (list.length ? `<div class="tablewrap"><table><thead><tr><th>الكورس</th><th>الطريقة ولمن</th><th>مقدّم الطلب</th><th>ملاحظات</th><th>الحالة</th><th></th></tr></thead><tbody>${list.map((r) => requestRow(r, cat)).join('')}</tbody></table></div>` : '<p class="muted">لا يوجد.</p>');
  const sorted = users.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return adminLayout({ title: 'بوابة الكورسات', body: `
  <h1>بوابة الكورسات</h1>
  ${!mail ? '<p class="notice">البريد غير مفعّل (<code>SMTP_USER</code> و <code>SMTP_PASS</code>): البوابة تعمل، لكن لا تصل إيميلات استعادة كلمة السر ولا تأكيد الطلبات. لإعادة تعيين كلمة سر مستخدم استعمل «رابط كلمة سر جديدة» وأرسله له بنفسك.</p>' : ''}
  <ul class="kpis"><li><strong>${users.length}</strong><span>حساب</span></li><li><strong>${requests.filter((r) => r.status === 'new').length}</strong><span>طلب جديد</span></li>
  <li><strong>${requests.filter((r) => r.status === 'coordinating').length}</strong><span>قيد التنسيق</span></li><li><strong>${requests.filter((r) => r.status === 'confirmed').length}</strong><span>تسجيل مؤكد</span></li></ul>
  <p class="muted">الكورسات المتقدمة تُطلب من البوابة ولا يُدفع شيء على الموقع: تواصل مع مقدّم الطلب لتأكيد السعر والموعد، ثم غيّر الحالة. عند «تأكيد التسجيل» أو «إلغاء» يصله إيميل (إذا كان البريد مفعّلًا). التدريب للمجموعات والشركات والمستشفيات يحتاج تنسيقًا مسبقًا. قائمة الكورسات تُعدّل في <code>src/content/portal.ts</code> في الموقع.</p>
  <section class="card"><h2>طلبات مفتوحة (${open.length})</h2>${reqTable(open)}</section>
  <section class="card"><h2>طلبات مؤكدة وملغاة</h2>${reqTable(closed)}</section>
  <section class="card"><h2>الحسابات (${users.length})</h2>
  ${sorted.length ? `<div class="tablewrap"><table><thead><tr><th>الاسم</th><th>البريد</th><th>المهنة والبلد</th><th>التسجيل</th><th>التقدم</th><th></th></tr></thead><tbody>${sorted.map((u) => userRow(u, cat, freeCount)).join('')}</tbody></table></div>` : '<p class="muted">لا توجد حسابات بعد.</p>'}</section>` });
}

export function resetLinkPage({ user, link, hours }) {
  return adminLayout({ title: 'رابط كلمة سر جديدة', body: `
  <h1>رابط كلمة سر جديدة</h1>
  <section class="card"><p>أرسل هذا الرابط إلى <strong>${esc(user.name)}</strong> (<span dir="ltr">${esc(user.email)}</span>) بنفسك. صالح لمدة ${hours} ساعة ولمرة واحدة، ويُلغي أي رابط سابق. لا يُعرض مرة أخرى.</p>
  <p><input class="copy" dir="ltr" readonly value="${esc(link)}" style="width:100%"></p>
  <p class="actions"><a class="btn ghost" href="/admin/portal">رجوع</a></p></section>` });
}
