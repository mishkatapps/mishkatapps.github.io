/* ===== لوحة مدير مشكاة — تبويب «بوابة الكنترول» =====
   إظهار البوابة أو إخفاؤها، طريقة الدخول (مباشر إلى التطبيق أو بحساب Google)، رابط التطبيق وتنبيه للمستخدمين،
   حسابات Google المصرّح لها (لوضع Google فقط)، وسجل النشاط. كل منطقة لها ألوانها.
   يعمل بالدخول نفسه المستخدم في تبويبي «سعر ميزانية البيت» و«بوابة البرامج» (صاحب التطبيق فقط). */
(function () {
  'use strict';
  const SB_URL = 'https://uakmtakkctlkjvuityug.supabase.co';
  const SB_KEY = 'sb_publishable_qHWTZdtAJgTlYMmYuGq2mA_6nE8nX-J';
  const FLAG = 'mk-open-control';
  const q = s => document.querySelector(s);
  const body = () => q('#cBody');
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = t => (window.toast ? window.toast(t) : alert(t));
  const MOCK = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]mock/.test(location.search);
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  let sb = null, data = null, busy = false, rows = [];

  function client() {
    if (sb) return sb;
    if (MOCK) return (sb = mockClient());
    if (!window.supabase || !window.supabase.createClient) throw new Error('تعذر تحميل مكتبة Supabase.');
    sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { storageKey: 'mk-admin-budget', persistSession: true, detectSessionInUrl: false, flowType: 'pkce' } });
    return sb;
  }
  async function rpc(n, a) { const { data, error } = await client().rpc(n, a || {}); if (error) throw new Error(error.message); return data; }
  const loading = t => { body().innerHTML = '<div class="loading"><div class="spin"></div>' + e(t) + '</div>'; };
  const fmt = d => d ? new Date(d).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
  const ACTIONS = { visit: 'زيارة مباشرة (تحويل إلى التطبيق)', login: 'تسجيل دخول بحساب Google', denied: 'محاولة من حساب غير مصرّح', open_app: 'فتح التطبيق', logout: 'خروج' };
  /* ألوان مناطق التبويب: لكل منطقة خلفية ولون كتابة وحدود خاصة بها */
  const ZONES_CSS = '<style id="cZones">' +
    '#pC .cz{border:2px solid var(--zb);background:var(--zbg);color:var(--zt);border-radius:18px;padding:16px 18px;margin-bottom:16px;box-shadow:0 6px 18px -12px var(--zb)}' +
    '#pC .cz>h3{color:var(--zt);margin:0 0 10px;padding-bottom:8px;border-bottom:2px dashed var(--zb);display:flex;align-items:center;gap:8px}' +
    '#pC .cz p,#pC .cz label{color:var(--zt)}#pC .cz input,#pC .cz textarea,#pC .cz select{background:#fff;color:#1d2433;border:1px solid var(--zb)}' +
    '#pC .cz .tw-m{background:#fff;border:1px solid var(--zb);border-radius:12px}#pC .cz .gt th{background:var(--zbg);color:var(--zt)}' +
    '#pC .cz .btn.ghost{background:#fff;border-color:var(--zb);color:var(--zt)}#pC .cz .btn:not(.ghost){background:var(--zt);color:#fff;border-color:var(--zt)}' +
    '#pC .cz0{--zbg:#ecfeff;--zt:#155e75;--zb:#67e8f9}#pC .cz1{--zbg:#eff6ff;--zt:#1e3a8a;--zb:#93c5fd}#pC .cz2{--zbg:#fefce8;--zt:#713f12;--zb:#fcd34d}' +
    '#pC .cz3{--zbg:#ecfdf5;--zt:#065f46;--zb:#6ee7b7}#pC .cz4{--zbg:#faf5ff;--zt:#581c87;--zb:#d8b4fe}#pC .cz5{--zbg:#fff1f2;--zt:#881337;--zb:#fda4af}#pC .cz6{--zbg:#f8fafc;--zt:#334155;--zb:#cbd5e1}' +
    '#pC .cz .kpis{margin:0}#pC .mode{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin:6px 0 12px}' +
    '#pC .mode label{display:flex;gap:10px;align-items:flex-start;background:#fff;border:2px solid var(--zb);border-radius:14px;padding:12px;cursor:pointer}' +
    '#pC .mode label.on{border-color:var(--zt);box-shadow:0 0 0 3px var(--zbg) inset,0 0 0 1px var(--zt)}#pC .mode b{display:block;font-size:15.5px}#pC .mode small{color:#475569}' +
    '#pC .grid2 .cz{margin-bottom:0}#pC .grid2{margin-bottom:16px}</style>';
  const portalUrl = () => location.origin + location.pathname.replace(/admin\/?(index\.html)?$/, '') + 'control/';
  const nice = m => /duplicate|unique/i.test(m) ? 'هذا البريد مضاف من قبل' : /check constraint/i.test(m) ? 'البريد غير صالح' : m;

  async function open() {
    if (busy) return; busy = true;
    loading('جارٍ تحميل بوابة الكنترول…');
    try {
      const c = client();
      const { data: { session } } = await c.auth.getSession();
      if (!session) return renderLogin();
      const owner = await rpc('is_app_owner');
      if (!owner) { body().innerHTML = '<div class="err">الحساب ' + e(session.user.email) + ' غير مسجّل صاحباً للتطبيق.</div>'; return; }
      try { data = await rpc('control_portal_admin_get'); }
      catch (err) {
        body().innerHTML = '<div class="err">تعذر تحميل بيانات بوابة الكنترول: ' + e(err.message) + '</div><div class="box"><h3>الإعداد لأول مرة</h3>' +
          '<p>في Supabase افتح مشروع <b>mishkatapps-budget</b> ← SQL Editor، والصق محتوى الملف <b dir="ltr">supabase/control_portal.sql</b> من مستودع الموقع، ثم Run.</p>' +
          '<p>ومن Authentication ← URL Configuration ← Redirect URLs أضف <b dir="ltr">' + e(portalUrl()) + '</b> و<b dir="ltr">' + e(portalUrl()) + '**</b>.</p>' +
          '<button class="btn sm" id="cRetry">إعادة المحاولة</button></div>';
        q('#cRetry').onclick = open; return;
      }
      render(session.user.email || '');
    } catch (err) { body().innerHTML = '<div class="err">' + e(err.message || err) + '</div>'; }
    finally { busy = false; }
  }

  function renderLogin() {
    body().innerHTML = '<div class="box" style="max-width:560px"><h3>🎓 بوابة الكنترول</h3><p>لإدارة البوابة سجّل الدخول بحساب Google المسجَّل صاحباً للتطبيق (الدخول نفسه المستخدم في تبويب السعر وبوابة البرامج).</p>' +
      '<button class="btn" id="cLogin">تسجيل الدخول</button></div>';
    q('#cLogin').onclick = async () => {
      try { sessionStorage.setItem(FLAG, '1'); } catch (x) {}
      const { error } = await client().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
      if (error) say('تعذر بدء الدخول: ' + error.message);
    };
  }

  function render(email) {
    const st = data.stats || {}, users = data.users || [];
    const hasDirect = typeof data.direct === 'boolean', direct = hasDirect ? data.direct : true;
    body().innerHTML = ZONES_CSS +
      '<div class="cz cz0"><h3>📈 نظرة سريعة</h3><div class="kpis">' + (direct
        ? '<div class="kpi k1"><b>' + (st.visits_today || 0) + '</b><span>زيارات مباشرة اليوم</span></div>' +
          '<div class="kpi k2"><b>' + (st.visits_total || 0) + '</b><span>زيارات مباشرة (الإجمالي)</span></div>'
        : '<div class="kpi k1"><b>' + users.length + '</b><span>الحسابات المصرّح لها</span></div>' +
          '<div class="kpi k3"><b>' + (st.logins_today || 0) + '</b><span>دخول اليوم</span></div>' +
          '<div class="kpi k2"><b>' + (st.opens_total || 0) + '</b><span>فتح التطبيق (الإجمالي)</span></div>' +
          '<div class="kpi k4"><b>' + (st.denied_today || 0) + '</b><span>محاولات غير مصرّح بها اليوم</span></div>') + '</div></div>' +

      '<div class="cz cz3"><h3>🚪 طريقة الدخول إلى تطبيق الكنترول</h3>' +
      (hasDirect ? '' : '<div class="err" style="margin-bottom:10px">لتفعيل التحكم في هذا الإعداد وتسجيل الزيارات: في Supabase افتح مشروع <b>mishkatapps-budget</b> ← SQL Editor، والصق محتوى الملف <b dir="ltr">supabase/control_portal_direct.sql</b> من مستودع الموقع ثم Run. وإلى أن يتم ذلك تعمل البوابة بالدخول المباشر على الرابط الافتراضي.</div>') +
      '<div class="mode">' +
      '<label class="' + (direct ? 'on' : '') + '"><input type="radio" name="cMode" value="1"' + (direct ? ' checked' : '') + (hasDirect ? '' : ' disabled') + '><span><b>⚡ مباشر (موصى به)</b><small>من يختار «بوابة الكنترول» في موقع مشكاة ينتقل فورًا إلى صفحة دخول تطبيق الكنترول، دون حساب Google.</small></span></label>' +
      '<label class="' + (direct ? '' : 'on') + '"><input type="radio" name="cMode" value="0"' + (direct ? '' : ' checked') + (hasDirect ? '' : ' disabled') + '><span><b>🔐 بحساب Google المصرّح له</b><small>الطريقة السابقة: لا يظهر رابط التطبيق إلا لمن أُضيف بريده في قائمة الحسابات أدناه.</small></span></label></div>' +
      '<div class="ra"><button class="btn sm" id="cMode"' + (hasDirect ? '' : ' disabled') + '>حفظ طريقة الدخول</button></div></div>' +

      '<div class="grid2"><div class="cz cz1"><h3>👁️ ظهور بوابة الكنترول</h3>' +
      '<p>الحالة الآن: <b style="color:' + (data.visible ? '#15803d' : '#b42626') + '">' + (data.visible ? '✅ ظاهرة — يظهر رابطها في الموقع' + (direct ? ' وتنقل الزائر مباشرة إلى التطبيق' : ' ويدخلها المصرّح لهم') : '⛔ مخفية — لا يظهر الرابط ولا يمكن الدخول') + '</b></p>' +
      '<div class="ra"><button class="btn sm" id="cVis">' + (data.visible ? 'إخفاء البوابة' : 'إظهار البوابة') + '</button>' +
      '<a class="btn ghost sm" href="' + e(portalUrl()) + '" target="_blank">فتح البوابة ↗</a>' +
      '<button class="btn ghost sm" id="cCopyUrl">نسخ رابط البوابة</button></div></div>' +
      '<div class="cz cz2"><h3>⚙️ إعدادات البوابة</h3><form id="cSet" class="pf">' +
      '<label class="wide">رابط صفحة دخول تطبيق الكنترول<input id="cUrl" required dir="ltr" value="' + e(data.app_url) + '"></label>' +
      '<label class="wide">تنبيه يظهر للمستخدمين قبل التحويل (اختياري — مع وجوده تُعرض البوابة ثوانٍ قبل الانتقال)<textarea id="cNotice" rows="2" maxlength="500" placeholder="مثال: رصد درجات الفصل الأول يُغلق يوم 20 ديسمبر.">' + e(data.notice || '') + '</textarea></label>' +
      '<div class="ra wide"><button class="btn sm">حفظ الإعدادات</button></div></form></div></div>' +

      '<div class="cz cz4"><h3>👥 الحسابات المصرّح لها (لوضع الدخول بحساب Google)</h3>' +
      '<p style="font-size:13.5px;margin:0 0 10px">' + (direct ? '<b>الوضع الحالي مباشر، فهذه القائمة لا تُستخدم الآن.</b> تبقى محفوظة إن رجعت إلى وضع Google. ' : '') + 'صلاحيات كل عضو داخل تطبيق الكنترول نفسه يحددها مدير النظام من تبويب «المستخدمون والكنترولات» في التطبيق.</p>' +
      '<form id="cAdd" class="pf"><label>الاسم<input id="cName" required maxlength="120" placeholder="مثال: د. أحمد محمد"></label>' +
      '<label>بريد Google<input id="cEmail" required type="email" dir="ltr" placeholder="name@gmail.com"></label>' +
      '<label>ملاحظة (اختياري)<input id="cNote" maxlength="200" placeholder="الكنترول أو الصفة"></label>' +
      '<div class="ra"><button class="btn sm">إضافة</button></div></form>' +
      '<div class="tw-m" style="margin-top:12px"><table class="gt rcm"><thead><tr><th>الاسم</th><th>البريد</th><th>الحالة</th><th>آخر دخول</th><th>دخول</th><th>فتح التطبيق</th><th></th></tr></thead><tbody>' +
      users.map(u => '<tr data-id="' + e(u.id) + '"><td class="rcm-t"><b>' + e(u.name) + '</b>' + (u.note ? '<div style="font-size:12.5px;color:var(--mut)">' + e(u.note) + '</div>' : '') + '</td>' +
        '<td data-l="البريد"><span dir="ltr" style="word-break:break-all">' + e(u.email) + '</span></td>' +
        '<td data-l="الحالة">' + (u.active ? '<span style="color:#15803d">مفعّل</span>' : '<span style="color:#b42626">موقوف</span>') + '</td>' +
        '<td data-l="آخر دخول">' + fmt(u.last_login) + '</td><td data-l="دخول">' + (u.logins || 0) + '</td><td data-l="فتح التطبيق">' + (u.opens || 0) + '</td>' +
        '<td class="rcm-a"><button class="btn ghost sm" data-a="copy">نسخ الدعوة</button> <button class="btn ghost sm" data-a="edit">تعديل</button> ' +
        '<button class="btn ghost sm" data-a="toggle">' + (u.active ? 'إيقاف' : 'تفعيل') + '</button> <button class="btn ghost sm" data-a="log">النشاط</button> <button class="btn ghost sm" data-a="del">حذف</button></td></tr>').join('') +
      (users.length ? '' : '<tr><td colspan="7" style="text-align:center;color:var(--mut)">لا توجد حسابات بعد — أضف اسماً وبريداً أعلاه.</td></tr>') +
      '</tbody></table></div></div>' +

      '<div class="cz cz5"><h3>🗂️ سجل الزيارات والنشاط</h3>' +
      '<div class="ra" style="flex-wrap:wrap;gap:8px;margin-bottom:10px">' +
      '<select id="cfU"><option value="">كل المستخدمين</option>' + users.map(u => '<option value="' + e(u.id) + '">' + e(u.name) + '</option>').join('') + '</select>' +
      '<select id="cfA"><option value="">كل الأنشطة</option>' + Object.entries(ACTIONS).map(([k, v]) => '<option value="' + k + '">' + v + '</option>').join('') + '</select>' +
      '<button class="btn sm" id="cfGo">عرض</button><button class="btn ghost sm" id="cfCsv">⬇ تصدير CSV</button></div>' +
      '<div id="cLog"><div class="loading"><div class="spin"></div>جارٍ تحميل السجل…</div></div></div>' +
      '<div class="cz cz6" style="padding:10px 16px;font-size:13px">🔑 متصل باسم <span dir="ltr">' + e(email) + '</span></div>';

    q('#cVis').onclick = async () => { try { await rpc('control_portal_set', { p_visible: !data.visible, p_app_url: data.app_url, p_notice: data.notice }); say(data.visible ? 'أُخفيت البوابة' : 'أصبحت البوابة ظاهرة'); open(); } catch (x) { say('تعذر: ' + x.message); } };
    body().querySelectorAll('input[name=cMode]').forEach(r => r.onchange = () => body().querySelectorAll('.mode label').forEach(l => l.classList.toggle('on', l.querySelector('input').checked)));
    if (hasDirect) q('#cMode').onclick = async () => {
      const v = (body().querySelector('input[name=cMode]:checked') || {}).value === '1';
      try { await rpc('control_portal_set_direct', { p_direct: v }); say(v ? 'الدخول الآن مباشر إلى تطبيق الكنترول ✓' : 'رجع الدخول بحساب Google ✓'); open(); } catch (x) { say('تعذر: ' + x.message); }
    };
    q('#cCopyUrl').onclick = () => navigator.clipboard.writeText(portalUrl()).then(() => say('نُسخ الرابط'));
    q('#cSet').onsubmit = async ev => {
      ev.preventDefault();
      try { await rpc('control_portal_set', { p_visible: data.visible, p_app_url: q('#cUrl').value.trim(), p_notice: q('#cNotice').value }); say('حُفظت الإعدادات ✓'); open(); }
      catch (x) { say('تعذر: ' + x.message); }
    };
    q('#cAdd').onsubmit = async ev => {
      ev.preventDefault();
      const em = q('#cEmail').value.trim().toLowerCase();
      if (!EMAIL_RE.test(em)) return say('البريد غير صالح');
      try { await rpc('control_portal_user_save', { p_id: null, p_name: q('#cName').value, p_email: em, p_active: true, p_note: q('#cNote').value || null }); say('أُضيف ✓'); open(); }
      catch (x) { say(nice(x.message)); }
    };
    body().querySelectorAll('tr[data-id] button').forEach(b => b.onclick = () => userAction(b.dataset.a, users.find(u => u.id === b.closest('tr').dataset.id)));
    q('#cfGo').onclick = loadLog; q('#cfCsv').onclick = csv;
    loadLog();
  }

  async function userAction(a, u) {
    if (!u) return;
    try {
      if (a === 'copy') {
        await navigator.clipboard.writeText('السلام عليكم ' + u.name + '،\nيمكنك الدخول إلى «بوابة الكنترول» من الرابط:\n' + portalUrl() + (data.direct === false ? '\nادخل بحساب Google: ' + u.email : '\nستنتقل مباشرة إلى صفحة دخول تطبيق الكنترول.'));
        say('نُسخت رسالة الدعوة');
      } else if (a === 'edit') {
        const name = prompt('الاسم:', u.name); if (name == null) return;
        const email = prompt('بريد Google:', u.email); if (email == null) return;
        if (!EMAIL_RE.test(email.trim())) return say('البريد غير صالح');
        const note = prompt('ملاحظة:', u.note || ''); if (note == null) return;
        await rpc('control_portal_user_save', { p_id: u.id, p_name: name, p_email: email.trim().toLowerCase(), p_active: u.active, p_note: note || null }); say('حُفظ ✓'); open();
      } else if (a === 'toggle') {
        await rpc('control_portal_user_save', { p_id: u.id, p_name: u.name, p_email: u.email, p_active: !u.active, p_note: u.note }); say(u.active ? 'أُوقف' : 'فُعّل'); open();
      } else if (a === 'del') {
        if (!confirm('حذف «' + u.name + '» نهائياً من الحسابات المصرّح لها؟ يبقى نشاطه السابق في السجل.')) return;
        await rpc('control_portal_user_delete', { p_id: u.id }); say('حُذف'); open();
      } else if (a === 'log') { q('#cfU').value = u.id; loadLog(); q('#cLog').scrollIntoView({ behavior: 'smooth' }); }
    } catch (x) { say('تعذر: ' + nice(x.message)); }
  }

  const device = ua => !ua ? '' : /iPhone|Android/i.test(ua) ? 'هاتف' : /iPad|Tablet/i.test(ua) ? 'جهاز لوحي' : 'حاسب';
  async function loadLog() {
    const el = q('#cLog'); el.innerHTML = '<div class="loading"><div class="spin"></div>جارٍ تحميل السجل…</div>';
    try {
      rows = await rpc('control_portal_events_list', { p_from: null, p_to: null, p_user: q('#cfU').value || null, p_action: q('#cfA').value || null, p_limit: 2000 }) || [];
      el.innerHTML = rows.length ? '<div class="tw-m" style="max-height:520px;overflow-y:auto"><table class="gt rcm"><thead><tr><th>الوقت</th><th>المستخدم</th><th>النشاط</th><th>الجهاز</th></tr></thead><tbody>' +
        rows.map(r => '<tr' + (r.action === 'denied' ? ' style="color:#b42626"' : r.action === 'login' ? ' style="font-weight:700"' : '') + '>' +
          '<td class="rcm-t" style="white-space:nowrap">' + fmt(r.at) + '</td><td data-l="المستخدم">' + e(r.user_name || '') + ' <span dir="ltr" style="font-size:12.5px;color:var(--mut)">' + e(r.email || '') + '</span></td>' +
          '<td data-l="النشاط">' + e(ACTIONS[r.action] || r.action) + '</td><td data-l="الجهاز" style="font-size:12px;color:var(--mut)">' + e(device(r.user_agent)) + '</td></tr>').join('') +
        '</tbody></table></div><p style="font-size:13px;color:var(--mut)">' + rows.length + ' سجلاً</p>' : '<div class="empty-st">لا يوجد نشاط بعد</div>';
    } catch (x) { el.innerHTML = '<div class="err">' + e(x.message) + '</div>'; }
  }
  function csv() {
    if (!rows.length) return say('لا توجد سجلات');
    const line = a => a.map(v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(',');
    const txt = '﻿' + [line(['الوقت', 'المستخدم', 'البريد', 'النشاط', 'المتصفح'])].concat(rows.map(r => line([new Date(r.at).toISOString(), r.user_name, r.email, ACTIONS[r.action] || r.action, r.user_agent]))).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv' })); a.download = 'control-portal-activity-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
  }

  /* محاكاة محلية للاختبار (localhost + ?mock فقط) */
  function mockClient() {
    const users = [{ id: 'c1', name: 'د. أحمد محمد', email: 'ahmed.mohamed.control@gmail.com', active: true, note: 'كنترول الماجستير', created_at: new Date().toISOString(), last_login: new Date().toISOString(), logins: 4, opens: 3 },
      { id: 'c2', name: 'أ. منى السيد', email: 'mona.elsayed@gmail.com', active: false, note: null, created_at: new Date().toISOString(), last_login: null, logins: 0, opens: 0 }];
    const S = { visible: true, direct: true, app_url: 'https://studyplanmang2026-star.github.io/Postgraduate-Control/', notice: '' };
    const t = m => new Date(Date.now() - m * 60e3).toISOString();
    const ev = [{ at: t(2), user_id: 'c1', user_name: 'د. أحمد محمد', email: 'ahmed.mohamed.control@gmail.com', action: 'open_app', user_agent: 'Mozilla Android' },
      { at: t(3), user_id: 'c1', user_name: 'د. أحمد محمد', email: 'ahmed.mohamed.control@gmail.com', action: 'login', user_agent: 'Mozilla Android' },
      { at: t(40), user_id: null, user_name: null, email: 'stranger@gmail.com', action: 'denied', user_agent: 'Mozilla Windows' }];
    const api = {
      is_app_owner: () => true,
      control_portal_admin_get: () => Object.assign({}, S, { users, stats: { logins_today: 1, opens_total: 3, denied_today: 1, visits_today: 5, visits_total: 42 } }),
      control_portal_set_direct: a => { S.direct = a.p_direct; return true; },
      control_portal_set: a => { S.visible = a.p_visible; S.app_url = a.p_app_url; S.notice = a.p_notice; return true; },
      control_portal_user_save: a => { if (a.p_id) Object.assign(users.find(u => u.id === a.p_id), { name: a.p_name, email: a.p_email, active: a.p_active, note: a.p_note }); else users.unshift({ id: 'c' + Date.now(), name: a.p_name, email: a.p_email, active: true, note: a.p_note, created_at: new Date().toISOString(), logins: 0, opens: 0 }); return 'ok'; },
      control_portal_user_delete: a => { users.splice(users.findIndex(u => u.id === a.p_id), 1); return true; },
      control_portal_events_list: () => ev,
    };
    return { auth: { getSession: async () => ({ data: { session: { user: { email: 'mishkatapps@gmail.com' } } } }) },
      rpc: async (n, a) => ({ data: api[n](a || {}), error: null }) };
  }

  window.mkControl = { open, reload: open };
  if (!q('#pC').hidden) setTimeout(open, 0);
  let back = false; try { back = sessionStorage.getItem(FLAG) === '1'; sessionStorage.removeItem(FLAG); } catch (x) {}
  if (back) { const t = document.querySelector('.tab[data-tab="c"]'); if (t) setTimeout(() => t.click(), 1500); }
})();
