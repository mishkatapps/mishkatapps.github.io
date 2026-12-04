/* ===== لوحة مدير مشكاة — تبويب «بوابة الترفيه» (مؤقتة) =====
   فتح البوابة أو قفلها، موعد قفل تلقائي، تنبيه للزوار، وطلبات الدخول مع موافقة ورفض وإلغاء موافقة.
   يعمل بالدخول نفسه المستخدم في تبويبي «بوابة البرامج» و«بوابة الكنترول» (صاحب التطبيق فقط). */
(function () {
  'use strict';
  const SB_URL = 'https://uakmtakkctlkjvuityug.supabase.co';
  const SB_KEY = 'sb_publishable_qHWTZdtAJgTlYMmYuGq2mA_6nE8nX-J';
  const FLAG = 'mk-open-fun';
  const q = s => document.querySelector(s);
  const body = () => q('#fBody');
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = t => (window.toast ? window.toast(t) : alert(t));
  const MOCK = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]mock/.test(location.search);
  let sb = null, data = null, busy = false, filter = 'pending';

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
  const portalUrl = () => location.origin + location.pathname.replace(/admin\/?(index\.html)?$/, '') + 'fun/';
  const STATUS = { pending: ['⏳ مستني', '#b45309'], approved: ['✅ موافَق عليه', '#15803d'], rejected: ['⛔ مرفوض', '#b42626'], revoked: ['🚫 اتلغت موافقته', '#6b7280'] };
  const FILTERS = { pending: 'المستنيين', approved: 'الموافَق عليهم', rejected: 'المرفوضين', revoked: 'الملغية موافقتهم', all: 'الكل' };
  // قيمة datetime-local بتوقيت الجهاز
  const toLocal = d => { if (!d) return ''; const t = new Date(d); t.setMinutes(t.getMinutes() - t.getTimezoneOffset()); return t.toISOString().slice(0, 16); };

  async function open() {
    if (busy) return; busy = true;
    loading('جارٍ تحميل بوابة الترفيه…');
    try {
      const c = client();
      const { data: { session } } = await c.auth.getSession();
      if (!session) return renderLogin();
      const owner = await rpc('is_app_owner');
      if (!owner) { body().innerHTML = '<div class="err">الحساب ' + e(session.user.email) + ' غير مسجّل صاحباً للتطبيق.</div>'; return; }
      try { data = await rpc('fun_portal_admin_get'); }
      catch (err) {
        body().innerHTML = '<div class="err">تعذر تحميل بيانات بوابة الترفيه: ' + e(err.message) + '</div><div class="box"><h3>الإعداد لأول مرة</h3>' +
          '<p>في Supabase افتح مشروع <b>mishkatapps-budget</b> ← SQL Editor، والصق محتوى الملف <b dir="ltr">supabase/fun_portal.sql</b> من مستودع الموقع، ثم Run.</p>' +
          '<p>ومن Authentication ← URL Configuration ← Redirect URLs أضف <b dir="ltr">' + e(portalUrl()) + '</b> و<b dir="ltr">' + e(portalUrl()) + '**</b>.</p>' +
          '<button class="btn sm" id="fRetry">إعادة المحاولة</button></div>';
        q('#fRetry').onclick = open; return;
      }
      render(session.user.email || '');
      badge();
    } catch (err) { body().innerHTML = '<div class="err">' + e(err.message || err) + '</div>'; }
    finally { busy = false; }
  }
  function badge() {
    const b = q('#bF'); if (!b || !data) return;
    const n = (data.requests || []).filter(r => r.status === 'pending').length;
    b.textContent = n; b.hidden = !n;
  }

  function renderLogin() {
    body().innerHTML = '<div class="box" style="max-width:560px"><h3>🎮 بوابة الترفيه</h3><p>لإدارة البوابة سجّل الدخول بحساب Google المسجَّل صاحباً للتطبيق (الدخول نفسه المستخدم في بوابة البرامج والكنترول).</p>' +
      '<button class="btn" id="fLogin">تسجيل الدخول</button></div>';
    q('#fLogin').onclick = async () => {
      try { sessionStorage.setItem(FLAG, '1'); } catch (x) {}
      const { error } = await client().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
      if (error) say('تعذر بدء الدخول: ' + error.message);
    };
  }

  function render(email) {
    const all = data.requests || [];
    const count = s => all.filter(r => r.status === s).length;
    const list = filter === 'all' ? all : all.filter(r => r.status === filter);
    const expired = data.visible && !data.open;
    body().innerHTML =
      '<div class="kpis"><div class="kpi k4"><b>' + count('pending') + '</b><span>طلبات مستنية</span></div>' +
      '<div class="kpi k3"><b>' + count('approved') + '</b><span>موافَق عليهم</span></div>' +
      '<div class="kpi k1"><b>' + (count('rejected') + count('revoked')) + '</b><span>مرفوض أو ملغي</span></div>' +
      '<div class="kpi k2"><b>' + all.reduce((s, r) => s + (r.plays || 0), 0) + '</b><span>مرات فتح الألعاب</span></div></div>' +

      '<div class="grid2"><div class="box"><h3>حالة البوابة</h3>' +
      '<p>الحالة الآن: <b style="color:' + (data.open ? '#15803d' : '#b42626') + '">' +
        (data.open ? '✅ مفتوحة — رابطها ظاهر في الموقع، والموافَق عليهم يلعبوا' : expired ? '⌛ اتقفلت لوحدها لأن موعد القفل عدّى' : '⛔ مقفولة — الرابط مخفي ومحدش يقدر يدخل') + '</b></p>' +
      (data.closes_at ? '<p style="font-size:14px;color:var(--mut)">موعد القفل التلقائي: ' + fmt(data.closes_at) + '</p>' : '') +
      '<div class="ra"><button class="btn sm" id="fVis">' + (data.visible ? 'اقفل البوابة' : 'افتح البوابة') + '</button>' +
      '<a class="btn ghost sm" href="' + e(portalUrl()) + '" target="_blank">فتح البوابة ↗</a>' +
      '<button class="btn ghost sm" id="fCopy">نسخ رابط البوابة</button></div></div>' +
      '<div class="box"><h3>إعدادات البوابة</h3><form id="fSet" class="pf">' +
      '<label class="wide">موعد القفل التلقائي (اختياري — بعده البوابة تتقفل لوحدها)<input id="fEnd" type="datetime-local" value="' + e(toLocal(data.closes_at)) + '"></label>' +
      '<label class="wide">تنبيه يظهر للموافَق عليهم (اختياري)<textarea id="fNotice" rows="2" maxlength="500" placeholder="مثال: البوابة مفتوحة طول إجازة نص السنة.">' + e(data.notice || '') + '</textarea></label>' +
      '<div class="ra wide"><button class="btn sm">حفظ الإعدادات</button><button type="button" class="btn ghost sm" id="fNoEnd">من غير موعد قفل</button></div></form></div></div>' +

      '<div class="box"><h3>طلبات الدخول</h3>' +
      '<div class="ra" style="flex-wrap:wrap;gap:6px;margin-bottom:10px">' + Object.entries(FILTERS).map(([k, v]) =>
        '<button class="btn ' + (k === filter ? '' : 'ghost ') + 'sm" data-f="' + k + '">' + v + ' (' + (k === 'all' ? all.length : count(k)) + ')</button>').join('') + '</div>' +
      '<div class="tw-m"><table class="gt rcm"><thead><tr><th>الاسم</th><th>البريد</th><th>الحالة</th><th>وقت الطلب</th><th>آخر زيارة</th><th>زيارات / ألعاب</th><th></th></tr></thead><tbody>' +
      list.map(r => '<tr data-id="' + e(r.id) + '"><td class="rcm-t"><b>' + e(r.name) + '</b>' + (r.message ? '<div style="font-size:12.5px;color:var(--mut)">«' + e(r.message) + '»</div>' : '') + '</td>' +
        '<td data-l="البريد"><span dir="ltr" style="word-break:break-all">' + e(r.email) + '</span></td>' +
        '<td data-l="الحالة"><span style="color:' + STATUS[r.status][1] + ';font-weight:700">' + STATUS[r.status][0] + '</span></td>' +
        '<td data-l="وقت الطلب">' + fmt(r.created_at) + '</td><td data-l="آخر زيارة">' + fmt(r.last_seen) + '</td>' +
        '<td data-l="زيارات / ألعاب">' + (r.visits || 0) + ' / ' + (r.plays || 0) + '</td>' +
        '<td class="rcm-a">' + actions(r) + '</td></tr>').join('') +
      (list.length ? '' : '<tr><td colspan="7" style="text-align:center;color:var(--mut)">مفيش طلبات هنا.</td></tr>') +
      '</tbody></table></div></div>' +
      '<p style="color:var(--mut);font-size:13px;margin-top:10px">متصل باسم <span dir="ltr">' + e(email) + '</span> · لما الفترة المؤقتة تخلص: اقفل البوابة من هنا، أو شيلها خالص بالخطوات المكتوبة في آخر ملف <span dir="ltr">supabase/fun_portal.sql</span>.</p>';

    q('#fVis').onclick = () => save(!data.visible, data.closes_at, data.notice, data.visible ? 'اتقفلت البوابة' : 'البوابة اتفتحت');
    q('#fCopy').onclick = () => navigator.clipboard.writeText(portalUrl()).then(() => say('نُسخ الرابط'));
    q('#fNoEnd').onclick = () => save(data.visible, null, q('#fNotice').value, 'اتشال موعد القفل');
    q('#fSet').onsubmit = ev => {
      ev.preventDefault();
      const v = q('#fEnd').value, end = v ? new Date(v) : null;
      if (end && end <= new Date()) return say('موعد القفل لازم يكون في المستقبل');
      save(data.visible, end ? end.toISOString() : null, q('#fNotice').value, 'اتحفظت الإعدادات ✓');
    };
    body().querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filter = b.dataset.f; render(email); });
    body().querySelectorAll('tr[data-id] button').forEach(b => b.onclick = () => act(b.dataset.a, all.find(r => r.id === b.closest('tr').dataset.id)));
  }
  function actions(r) {
    const b = (a, t, ghost) => '<button class="btn ' + (ghost ? 'ghost ' : '') + 'sm" data-a="' + a + '">' + t + '</button> ';
    if (r.status === 'pending') return b('approved', '✅ موافقة') + b('rejected', '⛔ رفض', 1);
    if (r.status === 'approved') return b('revoked', '🚫 إلغاء الموافقة', 1);
    return b('approved', '✅ موافقة', 1) + b('del', 'حذف الطلب', 1);
  }
  async function save(visible, closes, notice, msg) {
    try { await rpc('fun_portal_set', { p_visible: visible, p_closes_at: closes || null, p_notice: notice || null }); say(msg); open(); }
    catch (x) { say('تعذر: ' + x.message); }
  }
  async function act(a, r) {
    if (!r) return;
    try {
      if (a === 'del') {
        if (!confirm('حذف طلب «' + r.name + '»؟ بعد الحذف يقدر صاحبه يطلب الدخول من جديد.')) return;
        await rpc('fun_portal_delete', { p_id: r.id }); say('اتحذف الطلب');
      } else {
        if (a === 'revoked' && !confirm('إلغاء موافقة «' + r.name + '»؟ مش هيقدر يدخل البوابة تاني.')) return;
        await rpc('fun_portal_decide', { p_id: r.id, p_status: a });
        say(a === 'approved' ? 'اتوافق على ' + r.name + ' ✓' : a === 'rejected' ? 'اترفض الطلب' : 'اتلغت الموافقة');
      }
      open();
    } catch (x) { say('تعذر: ' + x.message); }
  }

  /* محاكاة محلية للاختبار (localhost + ?mock فقط) */
  function mockClient() {
    const t = m => new Date(Date.now() - m * 60e3).toISOString();
    const reqs = [
      { id: 'f1', name: 'أحمد محمد', email: 'ahmed.m@gmail.com', message: 'أنا ابن أخت أستاذ محمود', status: 'pending', created_at: t(5), last_seen: null, visits: 0, plays: 0 },
      { id: 'f2', name: 'سارة علي', email: 'sara.ali@gmail.com', message: null, status: 'approved', created_at: t(900), decided_at: t(800), last_seen: t(30), visits: 3, plays: 7 },
      { id: 'f3', name: 'زائر مجهول', email: 'unknown.guest@gmail.com', message: null, status: 'rejected', created_at: t(2000), decided_at: t(1900), last_seen: null, visits: 0, plays: 0 }];
    const S = { visible: true, closes_at: new Date(Date.now() + 9 * 864e5).toISOString(), notice: '' };
    const isOpen = () => S.visible && (!S.closes_at || new Date(S.closes_at) > new Date());
    const api = {
      is_app_owner: () => true,
      fun_portal_admin_get: () => Object.assign({}, S, { open: isOpen(), requests: reqs.slice() }),
      fun_portal_set: a => { S.visible = a.p_visible; S.closes_at = a.p_closes_at; S.notice = a.p_notice; return true; },
      fun_portal_decide: a => { Object.assign(reqs.find(r => r.id === a.p_id), { status: a.p_status, decided_at: new Date().toISOString() }); return true; },
      fun_portal_delete: a => { reqs.splice(reqs.findIndex(r => r.id === a.p_id), 1); return true; },
    };
    return { auth: { getSession: async () => ({ data: { session: { user: { email: 'mishkatapps@gmail.com' } } } }) },
      rpc: async (n, a) => ({ data: api[n](a || {}), error: null }) };
  }

  window.mkFun = { open, reload: open };
  if (!q('#pF').hidden) setTimeout(open, 0);
  else setTimeout(async () => { // عدد الطلبات المستنية على التبويب من غير ما يتفتح
    try { const { data: { session } } = await client().auth.getSession(); if (session && await rpc('is_app_owner')) { data = await rpc('fun_portal_admin_get'); badge(); } } catch (x) {}
  }, 2500);
  let back = false; try { back = sessionStorage.getItem(FLAG) === '1'; sessionStorage.removeItem(FLAG); } catch (x) {}
  if (back) { const tb = document.querySelector('.tab[data-tab="f"]'); if (tb) setTimeout(() => tb.click(), 1500); }
})();
