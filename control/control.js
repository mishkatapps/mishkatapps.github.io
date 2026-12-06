/* ===== بوابة الكنترول — مشكاة =====
   الوضع الافتراضي «دخول مباشر»: تُحوِّل البوابة الزائر فورًا إلى صفحة دخول تطبيق الكنترول، ويتولى التطبيق نفسه التحقق.
   ويمكن من لوحة مدير مشكاة ← تبويب «بوابة الكنترول» الرجوع إلى وضع «الدخول بحساب Google المصرّح له». */
(function () {
  'use strict';
  const SB_URL = 'https://uakmtakkctlkjvuityug.supabase.co';
  const SB_KEY = 'sb_publishable_qHWTZdtAJgTlYMmYuGq2mA_6nE8nX-J'; // مفتاح عام بطبيعته؛ الحماية في دوال القاعدة
  const $ = s => document.querySelector(s);
  const app = $('#app');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 2400); };
  const loading = t => { app.innerHTML = '<div class="loading"><div class="spin"></div>' + esc(t || 'جارٍ التحميل…') + '</div>'; };
  const G_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

  /* ---------- الاتصال (أو محاكاة محلية: localhost + ?mock=ok|denied|out) ---------- */
  const MOCK = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? (location.search.match(/[?&]mock=?(\w*)/) || [])[1] : undefined;
  let sb = null;
  function client() {
    if (sb) return sb;
    if (MOCK != null) return (sb = mockClient(MOCK || 'ok'));
    if (!window.supabase || !window.supabase.createClient) throw new Error('تعذر تحميل مكتبة الاتصال. تحقق من الإنترنت ثم حدّث الصفحة.');
    sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { storageKey: 'mk-control-portal', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } });
    return sb;
  }
  async function rpc(name, args) {
    const { data, error } = await client().rpc(name, args || {});
    if (error) throw new Error(error.message);
    return data;
  }
  const DEFAULT_APP = 'https://studyplanmang2026-star.github.io/Postgraduate-Control/'; // يُستخدم فقط قبل تشغيل control_portal_direct.sql
  const FRESH = 'mk-control-fresh';   // يُضبط قبل الذهاب إلى Google ليُسجَّل «دخول» مرة واحدة عند العودة

  async function boot() {
    loading('جارٍ فتح تطبيق الكنترول…');
    try {
      let entry;
      try { entry = await rpc('control_portal_entry', { p_ua: navigator.userAgent }); }
      catch (err) {
        if (!/control_portal_entry|schema cache|does not exist|could not find/i.test(err.message || '')) throw err;
        entry = (await rpc('control_portal_status')) ? { visible: true, direct: true, app_url: DEFAULT_APP } : { visible: false };
      }
      if (!entry || !entry.visible) return renderClosed();
      if (entry.direct && entry.app_url) return goDirect(entry);
      const c = client();
      const { data: { session } } = await c.auth.getSession();
      if (/[?&](code|error)=/.test(location.search)) history.replaceState(null, '', location.pathname);
      if (!session) return renderGate();
      let fresh = false; try { fresh = sessionStorage.getItem(FRESH) === '1'; sessionStorage.removeItem(FRESH); } catch (e) {}
      const me = await rpc('control_portal_me', { p_login: fresh, p_ua: navigator.userAgent });
      if (me && me.ok) return renderHome(me);
      if (me && me.reason === 'closed') return renderClosed();
      if (me && me.reason === 'denied') return renderDenied(me.email || session.user.email);
      renderGate();
    } catch (e) {
      if (/control_portal|schema cache|does not exist/i.test(e.message || '')) return renderClosed();
      renderError(e);
    }
  }

  /* الدخول المباشر: تحويل فوري، أو بعد ثوانٍ إن كان هناك تنبيه يجب أن يُقرأ */
  function goDirect(entry) {
    setHeader('');
    const url = entry.app_url;
    if (!entry.notice) { loading('جارٍ التوجيه إلى صفحة دخول تطبيق الكنترول…'); location.replace(url); return; }
    let n = 8;
    app.innerHTML = '<div class="ccard"><div class="hd"><h2>منظومة كنترول الدراسات العليا</h2><p>ستنتقل الآن إلى صفحة الدخول في تطبيق الكنترول</p></div>' +
      '<div class="bd"><div class="notice">' + esc(entry.notice) + '</div>' +
      '<a class="btn p" id="goNow" href="' + esc(url) + '">🎓 الدخول إلى تطبيق الكنترول</a>' +
      '<p class="note" style="margin-top:12px">التحويل تلقائي بعد <b id="cd">' + n + '</b> ثوانٍ.</p></div></div>';
    const t = setInterval(() => { n--; const c = $('#cd'); if (c) c.textContent = n; if (n <= 0) { clearInterval(t); location.replace(url); } }, 1000);
    $('#goNow').onclick = ev => { ev.preventDefault(); clearInterval(t); location.replace(url); };
  }
  function setHeader(name) {
    $('#who').hidden = !name; $('#outBtn').hidden = !name;
    if (name) $('#who').textContent = 'مرحباً، ' + name;
  }
  function renderClosed() {
    setHeader('');
    app.innerHTML = '<div class="gate"><h2>بوابة الكنترول</h2><p>البوابة غير متاحة حالياً.</p><a class="btn" href="../">العودة إلى موقع مشكاة</a></div>';
  }
  function renderError(e) {
    setHeader('');
    app.innerHTML = '<div class="gate"><h2>بوابة الكنترول</h2><div class="err">' + esc(e.message || e) + '</div><button class="btn" id="retry">إعادة المحاولة</button></div>';
    $('#retry').onclick = () => location.reload();
  }
  function renderGate(msg) {
    setHeader('');
    app.innerHTML = '<div class="gate"><h2>بوابة الكنترول</h2>' +
      '<p>الدخول بحساب Google المصرّح له من إدارة مشكاة.</p>' +
      (msg ? '<div class="err">' + esc(msg) + '</div>' : '') +
      '<button class="gbtn" id="gIn">' + G_ICON + 'الدخول بحساب Google</button>' +
      '<p class="note" style="margin-top:16px">استخدم Chrome أو Safari مباشرة، لا متصفحاً داخل تطبيق آخر مثل واتساب.<br>يُسجَّل الدخول والنشاط لأغراض المتابعة.</p></div>';
    $('#gIn').onclick = signIn;
  }
  async function signIn(ev) {
    const b = ev && ev.currentTarget; if (b) b.disabled = true;
    try { sessionStorage.setItem(FRESH, '1'); } catch (e) {}
    const { error } = await client().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
    if (error) { if (b) b.disabled = false; renderGate('تعذر بدء الدخول: ' + error.message); }
  }
  function renderDenied(email) {
    setHeader('');
    app.innerHTML = '<div class="gate"><h2>غير مصرّح</h2>' +
      '<p>الحساب <span class="acct">' + esc(email) + '</span> غير مضاف إلى قائمة المصرّح لهم بدخول بوابة الكنترول.</p>' +
      '<p class="note">إن كنت من أعضاء الكنترول فأرسل هذا البريد إلى مدير مشكاة ليضيفه، ثم أعد المحاولة.</p>' +
      '<button class="gbtn" id="gSw">' + G_ICON + 'الدخول بحساب آخر</button>' +
      '<p><button class="btn ghost sm" id="gRe" style="width:auto;margin-top:10px">إعادة المحاولة</button></p></div>';
    $('#gSw').onclick = async ev => { try { await client().auth.signOut(); } catch (e) {} signIn(ev); };
    $('#gRe').onclick = boot;
  }
  function renderHome(me) {
    setHeader(me.name);
    app.innerHTML = '<div class="ccard"><div class="hd"><h2>منظومة كنترول الدراسات العليا</h2><p>مرحباً ' + esc(me.name) + ' — <span dir="ltr">' + esc(me.email) + '</span></p></div>' +
      '<div class="bd">' + (me.notice ? '<div class="notice">' + esc(me.notice) + '</div>' : '') +
      '<a class="btn p" id="openApp" href="' + esc(me.app_url) + '" target="_blank" rel="noopener">🎓 فتح تطبيق الكنترول ↗</a>' +
      '<ol><li>يفتح التطبيق في نافذة جديدة؛ ادخل فيه بالحساب نفسه <b dir="ltr">' + esc(me.email) + '</b>.</li>' +
      '<li>تظهر لك داخل التطبيق الكنترولات والصلاحيات التي عيّنها لك مدير النظام فقط.</li>' +
      '<li>أضف التطبيق إلى الشاشة الرئيسية للهاتف من قائمة المتصفح لفتحه بسرعة.</li></ol></div></div>';
    $('#openApp').onclick = () => { rpc('control_portal_log', { p_action: 'open_app', p_item: me.app_url }).catch(() => {}); };
  }
  $('#outBtn').onclick = async () => {
    try { await rpc('control_portal_log', { p_action: 'logout' }); } catch (e) {}
    try { await client().auth.signOut(); } catch (e) {}
    toast('تم تسجيل الخروج'); renderGate();
  };

  /* محاكاة محلية للاختبار فقط */
  function mockClient(mode) {
    let signed = mode !== 'out';
    const api = {
      control_portal_status: () => true,
      control_portal_entry: () => mode === 'direct' ? { visible: true, direct: true, app_url: 'https://studyplanmang2026-star.github.io/Postgraduate-Control/', notice: 'رصد درجات الفصل الأول يُغلق يوم 20 ديسمبر.' } : { visible: true, direct: false },
      control_portal_me: () => mode === 'denied' ? { ok: false, reason: 'denied', email: 'someone.else@gmail.com' }
        : { ok: true, name: 'د. أحمد محمد', email: 'ahmed.mohamed@gmail.com', app_url: 'https://studyplanmang2026-star.github.io/Postgraduate-Control/', notice: 'رصد درجات الفصل الأول يُغلق يوم 20 ديسمبر.' },
      control_portal_log: () => true,
    };
    return { auth: { getSession: async () => ({ data: { session: signed ? { user: { email: 'x@gmail.com' } } : null } }),
        signOut: async () => { signed = false; }, signInWithOAuth: async () => { signed = true; mode = 'ok'; setTimeout(boot, 300); return { error: null }; } },
      rpc: async (n, a) => ({ data: api[n](a || {}), error: null }) };
  }

  boot();
})();
