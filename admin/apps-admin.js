/* ===== «التطبيقات»: صفحة لكل تطبيق مسجل في «مركز إدارة التطبيقات» (جداول hub_* في مشروع mishkatapps-budget) =====
   #apps       قائمة كل التطبيقات
   #app=<id>   صفحة التطبيق. إن كان له تبويب خاص في اللوحة يُفتح التبويب نفسه.
   الصفحات تُبنى من السجل مباشرة: كل تطبيق يُضاف في المركز تظهر له صفحة هنا تلقائيًا.
   للتطبيق الجديد الذي له تبويب إدارة خاص أضف سطرًا إلى TABS. */
(function () {
  const SB_URL = 'https://uakmtakkctlkjvuityug.supabase.co', FLAG = 'mk-open-apps', HUB = '../app-hub/';
  const q = s => document.querySelector(s), body = () => q('#xBody');
  // [التبويب، نمط الرابط المسجل (التشغيل أو المستودع أو التحميل)، نمط الاسم]
  const TABS = [
    ['p', /mishkatapps(\.github\.io)?\/home-budget/i, null],
    ['d', /mishkatapps(\.github\.io)?\/building/i, /دفتر البناء/],
    ['a', /vga-games(\.github\.io)?\/animals/i, /(^|\s)وادي(\s|$)/],
    ['s', /mishkat-stickers|mishkatapps\.github\.io\/stickers/i, /ملصقات/],
    ['c', /postgraduate-control|mishkatapps\.github\.io\/control/i, /كنترول/],
    ['f', /mishkatapps\.github\.io\/fun/i, /بوابة الترفيه/],
  ];
  const KIND = { live: 'رابط التشغيل', video: 'فيديو الشرح', admin: 'لوحة الإدارة', github: 'مستودع GitHub', database: 'قاعدة البيانات', drive: 'ملفات Google Drive', sheet: 'جوجل شيت', script: 'Apps Script', download: 'رابط التحميل', store: 'متجر التطبيقات', hosting: 'الاستضافة والنشر', docs: 'توثيق' };
  const STATE = { live: ['يعمل', 'pin'], dev: ['قيد التطوير', 'occ'], maintenance: ['صيانة', 'warn'], idea: ['فكرة', 'occ'], stopped: ['متوقف', 'warn'] };
  let sb = null, D = null, busy = false, back = '';

  const has = k => { try { return !!localStorage.getItem(k); } catch (e) { return false; } };
  // جلسة المركز (على النطاق نفسه) تكفي؛ وإلا فجلسة بقية تبويبات اللوحة
  function client() {
    const store = has('app-hub') ? 'app-hub' : 'mk-admin-budget';
    if (!sb || sb.store !== store) {
      if (!window.supabase || !window.supabase.createClient) throw new Error('تعذر تحميل مكتبة Supabase. تحقق من الإنترنت ثم حدّث الصفحة.');
      const key = (document.documentElement.innerHTML.match(/sb_publishable_[A-Za-z0-9_-]+/) || [])[0];
      sb = { store, c: window.supabase.createClient(SB_URL, key, { auth: { storageKey: store, persistSession: true, detectSessionInUrl: false, flowType: 'pkce' } }) };
    }
    return sb.c;
  }
  const get = async p => { const { data, error } = await p; if (error) throw error; return data; };
  const idOf = () => (location.hash.match(/^#app=([\w-]+)$/) || [])[1] || '';
  const web = u => /^https?:\/\//i.test(u || '');
  const day = s => s ? new Date(s.length === 10 ? s + 'T12:00' : s).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const src = a => D.sources.filter(s => s.app_id === a.id);
  const tabOf = a => { const L = src(a).filter(s => ['live', 'github', 'download', 'store'].includes(s.kind)).map(s => s.url || ''); const t = TABS.find(([, u, n]) => L.some(x => u.test(x)) || (n && n.test(a.name))); return t ? t[0] : ''; };
  const tabName = k => q('.tab[data-tab="' + k + '"]').firstChild.textContent.trim();
  const ico = (a, n) => '<span class="xi" style="--s:' + n + 'px">' + (web(a.icon_url) ? '<img src="' + esc(a.icon_url) + '" alt="" referrerpolicy="no-referrer">' : esc([...a.name.trim()][0] || '؟')) + '</span>';
  const chip = a => { const s = STATE[a.status] || [a.status, 'occ']; return '<span class="chip ' + s[1] + '">' + esc(s[0]) + '</span>'; };
  const down = s => { const c = s.kind !== 'github' && D.checks.find(x => x.source_id === s.id && x.url === s.url && x.checked_at); return !!c && c.ok === false && c.fails >= 2; };

  async function load(force) {
    if (busy) return; busy = true;
    if (!D) body().innerHTML = '<div class="loading"><div class="spin"></div>جارٍ تحميل التطبيقات…</div>';
    try {
      const c = client(); let { data: { session } } = await c.auth.getSession();
      for (let i = 0; !session && i < 12 && back; i++) { await new Promise(r => setTimeout(r, 300)); ({ data: { session } } = await c.auth.getSession()); }
      back = '';
      if (!session) { D = null; gateCheck(); return login(); }
      if (!D || force) {
        if (!await get(c.rpc('is_app_owner'))) { D = null; gateCheck(); return login('الحساب ' + (session.user.email || '') + ' غير مسجّل كصاحب للتطبيقات.'); }
        const [apps, sources, tasks, changes, checks] = await Promise.all(['hub_apps', 'hub_sources', 'hub_tasks', 'hub_changes', 'hub_checks'].map(t => get(c.from(t).select('*'))));
        apps.forEach(a => { if (a.subtitle) a.name += ' - ' + a.subtitle; }); // صفحات التطبيق الواحد يميّزها السطر الثاني
        apps.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
        D = { apps, sources, tasks: tasks.filter(t => t.status !== 'done'), changes: changes.sort((a, b) => b.changed_on.localeCompare(a.changed_on)), checks };
      }
      gateCheck(); draw();
    } catch (e) { gateCheck(); body().innerHTML = '<div class="err">تعذر تحميل التطبيقات: ' + esc(e.message || e) + '</div><p><button class="btn sm" id="xAgain">إعادة المحاولة</button></p>'; q('#xAgain').onclick = () => load(true); }
    finally { busy = false; }
  }
  // صفحات التطبيقات تحميها جلسة المالك في قاعدة البيانات، فلا تحتاج إلى شاشة الدخول الأولى للوحة
  function gateCheck() { if (TOKEN) return; if (D && !q('#pX').hidden) q('#gate').hidden = true; else gate(); }
  function login(msg) {
    body().innerHTML = '<div class="box" style="max-width:560px"><h3>🧩 التطبيقات</h3>' + (msg ? '<div class="err">' + esc(msg) + '</div>' : '') + '<p>سجّل الدخول بحساب Google المسجَّل كصاحب للتطبيقات.</p><button class="btn" id="xLogin">تسجيل الدخول</button></div>';
    q('#xLogin').onclick = async () => {
      try { sessionStorage.setItem(FLAG, location.hash || '#apps'); } catch (e) {}
      const { error } = await client().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
      if (error) toast('تعذر بدء الدخول');
    };
  }
  function draw() {
    const id = idOf(), a = D.apps.find(x => x.id === id);
    if (id && !a) { body().innerHTML = '<div class="empty-st">هذا التطبيق غير موجود في السجل. <a href="#apps">كل التطبيقات</a></div>'; return; }
    if (!a) return list();
    const t = tabOf(a);
    if (t) { show(t); return; }
    page(a);
  }
  function show(t) { q('.tab[data-tab="' + t + '"]').click(); if (!TOKEN) gate(); }

  function list() {
    body().innerHTML = '<div class="xh"><h2>🧩 التطبيقات</h2><a class="btn ghost sm" href="' + HUB + '">مركز إدارة التطبيقات</a></div>' +
      (D.apps.length ? '<div class="xg">' + D.apps.map(a => { const t = tabOf(a); return '<a class="xc" href="#app=' + esc(a.id) + '">' + ico(a, 64) + '<b>' + esc(a.name) + '</b>' + chip(a) + '<small>' + (t ? 'له تبويب: ' + esc(tabName(t)) : 'صفحة التطبيق') + '</small></a>'; }).join('') + '</div>' : '<div class="empty-st">لا توجد تطبيقات مسجلة في المركز بعد.</div>');
    broken();
  }
  function page(a) {
    const S = src(a), T = D.tasks.filter(t => t.app_id === a.id), C = D.changes.filter(c => c.app_id === a.id).slice(0, 5), hub = HUB + '#/app/' + encodeURIComponent(a.id);
    const main = S.find(s => s.kind === 'live' && web(s.url)) || S.find(s => ['download', 'store'].includes(s.kind) && web(s.url));
    const V = R.filter(r => r.app && r.app.trim() === a.name.trim()), rated = V.filter(r => r.stars);
    const order = Object.keys(KIND), rank = s => (order.indexOf(s.kind) + 1) || 99;
    body().innerHTML = '<a class="xb" href="#apps">→ كل التطبيقات</a>' +
      '<div class="xp">' + ico(a, 84) + '<div><h2>' + esc(a.name) + '</h2><div class="xm">' + chip(a) + (a.category ? '<span>' + esc(a.category) + '</span>' : '') + (a.version ? '<span>الإصدار <bdi>' + esc(a.version) + '</bdi></span>' : '') + '</div>' + (a.description ? '<p>' + esc(a.description) + '</p>' : '') + '</div>' +
      '<div class="xa">' + (main ? '<a class="btn" href="' + esc(main.url) + '" target="_blank" rel="noopener">' + (main.kind === 'live' ? 'فتح التطبيق' : 'صفحة التحميل') + '</a>' : '') + '<a class="btn ghost" href="' + esc(hub) + '">تعديل البيانات</a></div></div>' +
      '<div class="grid2"><div class="box"><h3>🔗 الروابط والمصادر</h3>' + (S.length ? S.sort((x, y) => rank(x) - rank(y)).map(s => '<div class="xr"><div><small>' + esc(KIND[s.kind] || s.kind) + '</small><b>' + esc(s.title) + '</b>' + (s.account ? '<small><bdi>' + esc(s.account) + '</bdi></small>' : '') + (down(s) ? '<small style="color:#b42318;font-weight:700">الرابط متعطل</small>' : '') + '</div>' + (web(s.url) ? '<a class="btn ghost sm" href="' + esc(s.url) + '" target="_blank" rel="noopener" aria-label="فتح: ' + esc(s.title) + '">فتح</a>' : '') + '</div>').join('') : '<p>لا توجد روابط مسجلة. <a href="' + esc(hub) + '">أضفها من المركز</a></p>') + '</div>' +
      '<div><div class="box"><h3>🛠 المهام والأعطال المفتوحة</h3>' + (T.length ? T.map(t => '<div class="xr"><div><b>' + esc(t.title) + '</b><small>' + (t.kind === 'bug' ? 'عطل' : 'مهمة') + (t.priority === 'urgent' ? ' · عاجلة' : '') + (t.due_on ? ' · الموعد: ' + day(t.due_on) : '') + '</small></div></div>').join('') : '<p>لا توجد مهام أو أعطال مفتوحة.</p>') + '<a href="' + esc(hub) + '/work">إدارة المهام</a></div>' +
      '<div class="box"><h3>📝 آخر التعديلات</h3>' + (C.length ? C.map(c => '<div class="xr"><div><b>' + esc(c.title) + '</b><small>' + day(c.changed_on) + (c.version ? ' · <bdi>' + esc(c.version) + '</bdi>' : '') + '</small></div></div>').join('') : '<p>لا توجد تعديلات مسجلة.</p>') + '<a href="' + esc(hub) + '/log">سجل التعديلات</a></div>' +
      (V.length ? '<div class="box"><h3>⭐ التقييمات</h3><p>' + V.length + ' تقييم' + (rated.length ? ' · المتوسط <b>' + (rated.reduce((x, r) => x + r.stars, 0) / rated.length).toFixed(1) + '</b> من 5' : '') + '</p><button class="btn ghost sm" id="xRate">عرض تقييمات التطبيق</button></div>' : '') + '</div></div>' +
      (a.notes ? '<div class="box"><h3>ملاحظات</h3><p style="white-space:pre-wrap;margin:0">' + esc(a.notes) + '</p></div>' : '');
    if (V.length) q('#xRate').onclick = () => { F.app = V[0].app; renderRatings(); q('.tab[data-tab="r"]').click(); };
    broken();
  }
  // أيقونة لم تُحمّل: يظهر أول حرف بدلًا منها
  function broken() { body().querySelectorAll('.xi img').forEach(i => { i.onerror = () => { const n = i.closest('.xc,.xp').querySelector('b,h2').textContent.trim(); i.parentNode.textContent = [...n][0]; }; }); }

  function route() { if ((window.mkNavHold && mkNavHold()) || !/^#app(s$|=)/.test(location.hash)) return; const t = q('.tab[data-tab="x"]'); if (t.classList.contains('on')) load(); else t.click(); }
  window.mkApps = {
    open() { if (!/^#app(s$|=)/.test(location.hash)) history.replaceState(history.state, '', '#apps'); load(); },
    reload: () => load(true),
    ok: () => !TOKEN && !!D && !q('#pX').hidden,
    // عند فتح تبويب آخر: لا يبقى عنوان صفحة التطبيق، ويلزم دخول اللوحة
    leave() { if (/^#app/.test(location.hash)) history.replaceState(history.state, '', location.pathname + location.search); if (!TOKEN) gate(); },
  };
  addEventListener('hashchange', route);
  try { back = sessionStorage.getItem(FLAG) || ''; sessionStorage.removeItem(FLAG); } catch (e) {}
  if (back) history.replaceState(null, '', back);
  setTimeout(route, 60);
})();
