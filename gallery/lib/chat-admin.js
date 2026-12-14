/** Admin page /admin/chat: reported messages first, then the latest messages, and the accounts blocked from the chat. */
import { esc } from './views.js';
import { adminLayout } from './admin-views.js';
import { mediaUrl } from './chat.js';

const fmt = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Amman', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');

function row(m, rooms, { reports = false } = {}) {
  const room = rooms.find((r) => r.id === m.room)?.title || m.room;
  const photo = m.photo ? `<br><a href="${esc(mediaUrl('', 'c', m.photo))}" target="_blank" rel="noopener"><img src="${esc(mediaUrl('', 'c', m.photo))}" alt="صورة الرسالة" style="max-width:160px;max-height:120px;border-radius:8px;margin-top:6px"></a>` : '';
  const why = reports ? `<td>${(m.reports || []).map((r) => `<div><strong>${esc(r.name)}</strong>: ${esc(r.reason || '—')} <span class="muted">${fmt(r.at)}</span></div>`).join('')}</td>` : '';
  return `<tr><td><strong>${esc(m.name)}</strong><br><span class="muted" dir="ltr">@${esc(m.username)}</span></td>
    <td>${esc(room)}<br><span class="muted">${fmt(m.createdAt)}</span></td>
    <td dir="auto" style="white-space:pre-wrap;max-width:420px">${esc(m.text || '')}${photo}</td>${why}
    <td><form method="post" action="/admin/chat/messages/${esc(m.id)}/delete" data-confirm="حذف هذه الرسالة (وصورتها) نهائيًا؟"><button class="linkbtn danger" type="submit">حذف</button></form>
    ${reports ? `<form method="post" action="/admin/chat/messages/${esc(m.id)}/keep"><button class="linkbtn" type="submit">إبقاء وإغلاق البلاغ</button></form>` : ''}
    <form method="post" action="/admin/chat/users/${esc(m.userId)}/block" data-confirm="منع هذا الحساب من الكتابة في غرف الدردشة؟"><button class="linkbtn" type="submit">منع الحساب من الدردشة</button></form></td></tr>`;
}

export function chatPage({ reported, recent, users, rooms, supabase }) {
  const blocked = users.filter((u) => u.chatBlocked);
  const head = (extra = '') => `<thead><tr><th>العضو</th><th>الغرفة والوقت</th><th>الرسالة</th>${extra}<th></th></tr></thead>`;
  return adminLayout({ title: 'غرف الدردشة', body: `
  <h1>غرف الدردشة (تطبيق Speranza Health)</h1>
  ${!supabase ? '<p class="notice">قاعدة Supabase غير موصولة بعد (<code>SUPABASE_URL</code> و <code>SUPABASE_SERVICE_KEY</code>): الرسائل تُحفظ مؤقتًا في التخزين الحالي، وهذا يناسب التجربة فقط.</p>' : ''}
  <p class="muted">يدخل الغرف أي حساب مسجّل في بوابة التعليم والتدريب. يستطيع أي عضو الإبلاغ عن رسالة، وتظهر البلاغات هنا أولًا. الصور تُعاد معالجتها وتُحذف منها بيانات EXIF والموقع، ويُنبَّه العضو قبل الإرسال ألّا تُظهر وجهًا أو اسمًا أو تاريخًا أو رقم ملف لمريض. احذف فورًا أي صورة أو رسالة تكشف هوية مريض.</p>
  <ul class="kpis"><li><strong>${reported.length}</strong><span>رسالة عليها بلاغ</span></li><li><strong>${blocked.length}</strong><span>حساب ممنوع</span></li><li><strong>${rooms.length}</strong><span>غرفة</span></li></ul>
  <section class="card"><h2>بلاغات (${reported.length})</h2>${reported.length ? `<div class="tablewrap"><table>${head('<th>البلاغ</th>')}<tbody>${reported.map((m) => row(m, rooms, { reports: true })).join('')}</tbody></table></div>` : '<p class="muted">لا توجد بلاغات.</p>'}</section>
  <section class="card"><h2>حسابات ممنوعة من الدردشة</h2>${blocked.length ? `<ul class="alist">${blocked.map((u) => `<li><strong>${esc(u.name)}</strong> <span class="muted" dir="ltr">@${esc(u.username)}</span>
    <form method="post" action="/admin/chat/users/${esc(u.id)}/unblock" style="display:inline"><button class="linkbtn" type="submit">إلغاء المنع</button></form></li>`).join('')}</ul>` : '<p class="muted">لا يوجد.</p>'}</section>
  <section class="card"><h2>آخر الرسائل</h2>${recent.length ? `<div class="tablewrap"><table>${head()}<tbody>${recent.map((m) => row(m, rooms)).join('')}</tbody></table></div>` : '<p class="muted">لا توجد رسائل بعد.</p>'}</section>` });
}
