/* ===== بوابة الترفيه (مؤقتة) — مشكاة =====
   الدخول بحساب Google عبر Supabase، ثم يطلب الزائر الدخول، ومدير مشكاة يوافق أو يرفض أو يلغي من لوحته
   (لوحة مدير مشكاة ← تبويب «بوابة الترفيه»). قائمة الألعاب لا تُعرض إلا لمن وافق عليه المدير. */
(function () {
  'use strict';
  const SB_URL = 'https://uakmtakkctlkjvuityug.supabase.co';
  const SB_KEY = 'sb_publishable_qHWTZdtAJgTlYMmYuGq2mA_6nE8nX-J'; // مفتاح عام بطبيعته؛ الحماية في دوال القاعدة
  const EN = !!window.MK_EN, T = (a, e) => EN ? e : a;
  const VGA = 'https://vga-games.github.io/';
  /* فيديوهات تعريفية (تظهر بلغة الصفحة) */
  const VIDEOS = [
    { id: '3j1bHCnIz1Q', lang: 'ar', t: 'بوابة الترفيه من مشكاة', d: '8 ألعاب ممتعة للهاتف والحاسب في مكان واحد.' },
    { id: 't81nlTPsJI8', lang: 'ar', t: 'حيوانات فرحة', d: 'تعلّم 100 حيوان بالصور والأصوات والفيديو، مع ألعاب للأطفال.' },
    { id: '_V2fv6MDzPs', lang: 'en', t: 'Entertainment Portal by Mishkat', d: '8 fun games for phone and computer in one place.' },
    { id: 'eWzVyhmPJx4', lang: 'en', t: 'Happy Animals', d: 'Learn 100 animals with pictures, sounds and videos, plus games for kids.' },
  ];
  const GAMES = [
    { ar: 'وادي', en: 'WADI', url: VGA + 'animals/', img: VGA + 'animals/icons/icon-192.png', c: '#E8833A,#F2B544',
      d: 'حيوانات: معلومات ومسابقات. 100 حيوان بصورهم وأصواتهم، وألعاب الأسماء والأصوات والذاكرة، بالعربي والإنجليزي.', dEn: 'Animals: Facts & Quizzes. 100 animals with pictures and sounds, plus name, sound and memory games — in Arabic and English.' },
    { ar: 'خط الرمال', en: 'SANDLINE', url: VGA + 'sandline.html', img: VGA + 'icons/sandline-192.png', c: '#1E6B9C,#3FA7C9',
      d: 'ارسم خطوط في البحر واقفل مساحات عشان تكشف صور عالية الجودة للأهرامات والقاهرة وسينا. اقفل 75% وتعدّي المرحلة.', dEn: 'Draw lines across the sea and close off areas to reveal sharp photos of the Pyramids, Cairo and Sinai. Close 75% to clear the level.' },
    { ar: 'حيطة الطوب', en: 'WALLBREAKER', url: VGA + 'wallbreaker.html', img: VGA + 'icons/wallbreaker-192.png', c: '#B8432F,#E07A3E',
      d: 'اضرب الكورة بالمضرب وكسّر حيطان طوب ملوّنة، واختار الخلفية والألوان والسرعة على ذوقك.', dEn: 'Bounce the ball with your paddle to break colourful brick walls, and pick the background, colours and speed you like.' },
    { ar: 'جري الجعران', en: 'SCARAB RUN', url: VGA + 'scarab.html', img: VGA + 'icons/scarab-192.png', c: '#8A6A12,#D9B15C',
      d: 'جعران بوش أصفر بياكل حبات الدهب وبيهرب من 4 كائنات ملوّنة، والفواكه بتديه فرص جديدة.', dEn: 'A yellow-faced scarab eats golden grains and escapes four colourful creatures; fruit gives it new chances.' },
    { ar: 'ثعبان الواحة', en: 'COBRA OASIS', url: VGA + 'snake.html', img: VGA + 'icons/snake-192.png', c: '#1E6B5C,#4FA88A',
      d: 'كوبرا فيروزي بياكل البلح ويطول في خمس جناين ملوّنة، وكل مرحلة ليها شكل جديد.', dEn: 'A turquoise cobra eats dates and grows longer across five colourful gardens, each level with a new look.' },
    { ar: 'حارس السما', en: 'SKY SENTINEL', url: VGA + 'invaders.html', img: VGA + 'icons/invaders-192.png', c: '#0B1D3F,#3B4F8F',
      d: 'صقر دهبي بيدافع عن بيت من موجات كائنات فضائية، تحت سما ليل وغروب وشفق.', dEn: 'A golden falcon defends its home from waves of alien invaders, under night, sunset and dawn skies.' },
    { ar: 'نطّة الضفدع', en: 'NILE HOPPER', url: VGA + 'frog.html', img: VGA + 'icons/frog-192.png', c: '#1F7FC4,#3FB85A',
      d: 'عدّي الضفدع شارع زحمة بالميكروباصات والتكاتك، وبعده النيل على المراكب وورق اللوتس.', dEn: 'Get the frog across a busy street of minibuses and tuk-tuks, then over the Nile on boats and lotus leaves.' },
    { ar: 'كاسحة الألغام', en: 'MINESWEEPER', url: VGA + 'mines.html', img: VGA + 'icons/mines-192.png', c: '#8A5A1C,#E0A84A',
      d: 'احفر الرمل من غير ما تدوس على لغم. تلات مستويات: سهل ووسط وصعب.', dEn: 'Dig through the sand without stepping on a mine. Three levels: easy, medium and hard.' },
  ];
  const $ = s => document.querySelector(s);
  const app = $('#app');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 2400); };
  const loading = t => { app.innerHTML = '<div class="loading"><div class="spin"></div>' + esc(t || T('جارٍ التحميل…', 'Loading…')) + '</div>'; };
  const fmt = d => new Date(d).toLocaleString(EN ? 'en-GB' : 'ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const G_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

  /* ---------- الاتصال (أو محاكاة محلية: localhost + ?mock=none|pending|approved|rejected|revoked|out|closed) ---------- */
  const MOCK = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? (location.search.match(/[?&]mock=?(\w*)/) || [])[1] : undefined;
  let sb = null;
  function client() {
    if (sb) return sb;
    if (MOCK != null) return (sb = mockClient(MOCK || 'none'));
    if (!window.supabase || !window.supabase.createClient) throw new Error(T('تعذر تحميل مكتبة الاتصال. تحقق من الإنترنت ثم حدّث الصفحة.', 'Could not load the connection library. Check your internet, then refresh the page.'));
    sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { storageKey: 'mk-fun-portal', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } });
    return sb;
  }
  async function rpc(name, args) {
    const { data, error } = await client().rpc(name, args || {});
    if (error) throw new Error(error.message);
    return data;
  }
  const VISIT = 'mk-fun-visit'; // زيارة واحدة لكل جلسة متصفح

  async function boot() {
    loading(T('جارٍ فتح بوابة الترفيه…', 'Opening the Entertainment Portal…'));
    try {
      const open = await rpc('fun_portal_status');
      if (!open) return renderClosed();
      const c = client();
      const { data: { session } } = await c.auth.getSession();
      if (/[?&](code|error)=/.test(location.search)) history.replaceState(null, '', location.pathname);
      if (!session) return renderGate();
      let visit = false; try { visit = !sessionStorage.getItem(VISIT); } catch (e) {}
      const me = await rpc('fun_portal_me', { p_visit: visit });
      if (me.state === 'approved') { try { sessionStorage.setItem(VISIT, '1'); } catch (e) {} return renderHome(me); }
      if (me.state === 'closed') return renderClosed();
      if (me.state === 'none') return renderRequest(me.email || session.user.email);
      if (me.state === 'pending') return renderWait(me);
      if (me.state === 'rejected' || me.state === 'revoked') return renderNo(me);
      renderGate();
    } catch (e) {
      if (/fun_portal|schema cache|does not exist/i.test(e.message || '')) return renderClosed();
      renderError(e);
    }
  }

  function setHeader(name) {
    $('#who').hidden = !name; $('#outBtn').hidden = !name;
    if (name) $('#who').textContent = T('أهلاً، ', 'Hello, ') + name;
  }
  function renderClosed() {
    setHeader('');
    app.innerHTML = '<div class="gate"><div class="state">🔒</div><h2>' + T('بوابة الترفيه', 'Entertainment Portal') + '</h2><p>' + T('البوابة مقفولة حاليًا.', 'The portal is closed right now.') + '</p><a class="btn" href="../">' + T('الرجوع لموقع مشكاة', 'Back to Mishkat') + '</a></div>';
  }
  function renderError(e) {
    setHeader('');
    app.innerHTML = '<div class="gate"><h2>' + T('بوابة الترفيه', 'Entertainment Portal') + '</h2><div class="err">' + esc(e.message || e) + '</div><button class="btn" id="retry">' + T('إعادة المحاولة', 'Try again') + '</button></div>';
    $('#retry').onclick = () => location.reload();
  }
  function renderGate(msg) {
    setHeader('');
    app.innerHTML = '<div class="gate"><div class="state">🎮</div><h2>' + T('بوابة الترفيه', 'Entertainment Portal') + '</h2>' +
      '<p>' + T('ألعاب مشكاة. ادخل بحساب Google واطلب الدخول، وأول ما الإدارة توافق تقدر تلعب.', 'Mishkat games. Sign in with Google and request access — once the admin approves, you can play.') + '</p>' +
      (msg ? '<div class="err">' + esc(msg) + '</div>' : '') +
      '<button class="gbtn" id="gIn">' + G_ICON + T('الدخول بحساب Google', 'Sign in with Google') + '</button>' +
      '<p class="note" style="margin-top:16px">' + T('افتح الصفحة من Chrome أو Safari مباشرة، مش من متصفح جوه واتساب أو تطبيق تاني.', 'Open this page directly in Chrome or Safari, not inside WhatsApp or another app.') + '</p></div>';
    $('#gIn').onclick = signIn;
  }
  async function signIn(ev) {
    const b = ev && ev.currentTarget; if (b) b.disabled = true;
    const { error } = await client().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
    if (error) { if (b) b.disabled = false; renderGate(T('تعذر بدء الدخول: ', 'Could not start sign-in: ') + error.message); }
  }
  const switchBtn = () => '<button class="btn ghost sm" id="gSw" style="width:auto;margin-top:10px">' + T('الدخول بحساب تاني', 'Use another account') + '</button>';
  const bindSwitch = () => { const b = $('#gSw'); if (b) b.onclick = async () => { try { await client().auth.signOut(); } catch (e) {} renderGate(); }; };

  function renderRequest(email) {
    setHeader('');
    app.innerHTML = '<div class="gate"><div class="state">✋</div><h2>' + T('طلب دخول', 'Request access') + '</h2>' +
      '<p>' + T('إنت داخل بالحساب ', 'You are signed in as ') + '<span class="acct">' + esc(email) + '</span>' + T('. ابعت طلب للإدارة، ولما يتوافق عليه هتلاقي الألعاب هنا.', '. Send a request to the admin; once it is approved, the games will appear here.') + '</p>' +
      '<form id="rq"><label class="fld">' + T('اسمك', 'Your name') + '<input id="rqName" required maxlength="120" placeholder="' + T('مثال: أحمد محمد', 'e.g. Ahmed Mohamed') + '"></label>' +
      '<label class="fld">' + T('رسالة للإدارة (اختياري)', 'Message to the admin (optional)') + '<textarea id="rqMsg" maxlength="300" placeholder="' + T('مثال: أنا ابن أخت فلان', 'e.g. how you know us') + '"></textarea></label>' +
      '<button class="btn p" id="rqGo">' + T('إرسال طلب الدخول', 'Send access request') + '</button></form>' + switchBtn() + '</div>';
    bindSwitch();
    $('#rq').onsubmit = async ev => {
      ev.preventDefault(); $('#rqGo').disabled = true;
      try { await rpc('fun_portal_request', { p_name: $('#rqName').value.trim(), p_message: $('#rqMsg').value.trim() || null }); toast(T('اتبعت الطلب ✓', 'Request sent ✓')); boot(); }
      catch (e) { $('#rqGo').disabled = false; toast(T('تعذر: ', 'Failed: ') + e.message); }
    };
  }
  function renderWait(me) {
    setHeader(me.name);
    app.innerHTML = '<div class="gate"><div class="state">⏳</div><h2>' + T('طلبك مستني الموافقة', 'Waiting for approval') + '</h2>' +
      '<p>' + T('طلبك بالحساب ', 'Your request for ') + '<span class="acct">' + esc(me.email) + '</span>' + T(' وصل للإدارة. أول ما يتوافق عليه، ارجع للصفحة دي أو دوس «تحديث».', ' has reached the admin. Once it is approved, come back to this page or press “Refresh”.') + '</p>' +
      '<button class="btn" id="rf">' + T('تحديث', 'Refresh') + '</button>' + switchBtn() + '</div>';
    $('#rf').onclick = boot; bindSwitch();
  }
  function renderNo(me) {
    setHeader(me.name);
    const t = me.state === 'revoked' ? T('اتلغت موافقة الدخول', 'Your access was revoked') : T('طلبك اترفض', 'Your request was declined');
    app.innerHTML = '<div class="gate"><div class="state">🚫</div><h2>' + t + '</h2>' +
      '<p>' + T('الحساب ', 'The account ') + '<span class="acct">' + esc(me.email) + '</span>' + T(' مش مسموح له يدخل البوابة دلوقتي. لو فيه حاجة، كلّم إدارة مشكاة.', ' cannot enter the portal right now. If you have a question, contact Mishkat.') + '</p>' +
      '<a class="btn" href="../">' + T('الرجوع لموقع مشكاة', 'Back to Mishkat') + '</a>' + switchBtn() + '</div>';
    bindSwitch();
  }
  function renderHome(me) {
    setHeader(me.name);
    app.innerHTML = '<div class="hello"><h2>' + T('اختار لعبة 🎮', 'Choose a game 🎮') + '</h2></div>' +
      (me.closes_at ? '<p class="ends">' + T('البوابة مفتوحة لحد ', 'The portal is open until ') + esc(fmt(me.closes_at)) + '.</p>' : '') +
      (me.notice ? '<div class="notice">' + esc(me.notice) + '</div>' : '') +
      '<div class="games">' + GAMES.map((g, i) =>
        '<a class="game" data-i="' + i + '" href="' + esc(g.url) + '" target="_blank" rel="noopener">' +
        '<div class="hd" style="background:linear-gradient(120deg,' + g.c + ')"><img src="' + esc(g.img) + '" alt="" loading="lazy"><div><h3>' + esc(EN ? g.en : g.ar) + '</h3><div class="en" dir="' + (EN ? 'rtl' : 'ltr') + '">' + esc(EN ? g.ar : g.en) + '</div></div></div>' +
        '<p>' + esc(EN ? g.dEn : g.d) + '</p><span class="btn p sm go">' + T('العب ↗', 'Play ↗') + '</span></a>').join('') + '</div>';
    app.querySelectorAll('.game').forEach(a => a.addEventListener('click', () => { rpc('fun_portal_played').catch(() => {}); }));
  }
  $('#outBtn').onclick = async () => {
    try { await client().auth.signOut(); } catch (e) {}
    try { sessionStorage.removeItem(VISIT); } catch (e) {}
    toast(T('تم تسجيل الخروج', 'Signed out')); renderGate();
  };

  /* محاكاة محلية للاختبار فقط */
  function mockClient(mode) {
    let signed = mode !== 'out', state = mode === 'out' ? 'none' : mode;
    const api = {
      fun_portal_status: () => state !== 'closed',
      fun_portal_me: () => state === 'none' ? { state, email: 'visitor@gmail.com' }
        : { state, email: 'visitor@gmail.com', name: 'أحمد محمد', notice: state === 'approved' ? 'البوابة مفتوحة طول إجازة نص السنة.' : null,
          closes_at: state === 'approved' ? new Date(Date.now() + 9 * 864e5).toISOString() : null },
      fun_portal_request: () => { state = 'pending'; return 'pending'; },
      fun_portal_played: () => true,
    };
    window.mkFunMock = s => { state = s; boot(); }; // للاختبار: mkFunMock('approved')
    return { auth: { getSession: async () => ({ data: { session: signed ? { user: { email: 'visitor@gmail.com' } } : null } }),
        signOut: async () => { signed = false; }, signInWithOAuth: async () => { signed = true; setTimeout(boot, 300); return { error: null }; } },
      rpc: async (n, a) => ({ data: api[n](a || {}), error: null }) };
  }

  /* ---------- النصوص الثابتة وزر اللغة ---------- */
  function staticText() {
    const set = (id, v) => { const e = $('#' + id); if (e) e.textContent = v; };
    set('tH', T('بوابة الترفيه', 'Entertainment Portal'));
    set('tS', T('ألعاب مشكاة — الدخول بموافقة الإدارة', 'Mishkat games — access with admin approval'));
    set('outT', T('خروج', 'Sign out'));
    set('ft', T('مشكاة · بوابة الترفيه (مؤقتة) — الدخول بحساب Google بعد موافقة مدير مشكاة.', 'Mishkat · Entertainment Portal (temporary) — sign in with Google after Mishkat admin approval.'));
    const lb = $('#langBtn'); if (lb) { lb.href = '?lang=' + (EN ? 'ar' : 'en'); lb.textContent = EN ? 'العربية' : 'English'; lb.lang = EN ? 'ar' : 'en'; }
  }
  /* ---------- الفيديوهات التعريفية (اضغط للتشغيل) ---------- */
  function renderVideos() {
    const el = $('#vids'); if (!el) return;
    const list = VIDEOS.filter(v => v.lang === (EN ? 'en' : 'ar'));
    el.setAttribute('aria-label', T('فيديوهات', 'Videos'));
    el.innerHTML = '<div class="sec"><h3>' + T('فيديوهات تعريفية', 'Intro videos') + '</h3><p class="note">' + T('شاهد بوابة الترفيه ولعبة «حيوانات فرحة». اضغط على الفيديو لتشغيله هنا.', 'Watch the Entertainment Portal and the “Happy Animals” game. Press a video to play it here.') + '</p><div class="vids">' +
      list.map(v => '<div class="vid"><button class="vplay" data-vid="' + esc(v.id) + '" data-title="' + esc(v.t) + '" aria-label="' + T('تشغيل: ', 'Play: ') + esc(v.t) + '">' +
        '<img src="https://i.ytimg.com/vi/' + esc(v.id) + '/hqdefault.jpg" alt="" loading="lazy"><span class="pl">▶</span></button>' +
        '<div class="vt"><b>' + esc(v.t) + '</b><p>' + esc(v.d) + '</p><a class="note" href="https://youtu.be/' + esc(v.id) + '" target="_blank" rel="noopener">' + T('فتح على يوتيوب ↗', 'Open on YouTube ↗') + '</a></div></div>').join('') + '</div></div>';
    el.querySelectorAll('.vplay').forEach(b => b.onclick = () => {
      const f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(b.dataset.vid) + '?autoplay=1&rel=0&hl=' + (EN ? 'en' : 'ar');
      f.title = b.dataset.title; f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
      b.replaceWith(f);
    });
  }

  staticText();
  renderVideos();
  boot();
})();
