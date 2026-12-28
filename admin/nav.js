/* ===== زر الرجوع في الهاتف =====
   السجل درجات: حارس ← الرئيسية (التبويب الافتراضي) ← تبويب ← صفحة تطبيق.
   الرجوع من صفحة تطبيق يفتح قائمة التطبيقات، ومن أي تبويب يفتح الرئيسية، ومن الرئيسية لا يخفي اللوحة. */
(function () {
  const GUARD = 0, HOME = 1, INNER = 2, DEEP = 3, MAIN = 'g', DLG = '.smod,.hdlg';
  const q = s => document.querySelector(s), tab = k => q('.tab[data-tab="' + k + '"]');
  const depth = () => (history.state || {}).adm, now = () => (q('.tab.on') || {}).dataset?.tab;
  const base = () => location.pathname + location.search;
  const clean = () => location.pathname + location.search.replace(/[?&]code=[^&]*/, '').replace(/^&/, '?');   // رمز الدخول لا يبقى في السجل
  const isApp = h => /^#app=/.test(h), isList = h => h === '#apps';
  let quiet = false, direct = false, last = null, restoring = false;
  const push = (adm, url, t) => { history.pushState({ adm, tab: t }, '', url || base()); last = adm; };
  const mark = (adm, t) => { history.replaceState({ adm, tab: t }, ''); last = adm; };
  const select = k => { if (now() === k) return; quiet = true; try { tab(k).click(); } finally { quiet = false; } };
  const openHash = () => { quiet = true; try { dispatchEvent(new HashChangeEvent('hashchange')); } finally { quiet = false; } };

  // قبل تنفيذ التبويب نفسه، ليكتب كل تبويب عنوانه في مكانه من السجل
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.tab[data-tab]');
    if (b && !quiet) {
      const k = b.dataset.tab, d = depth();
      if (k === MAIN) { if (d > HOME) setTimeout(() => history.go(HOME - d), 0); }
      else if (d === DEEP) { if (e.isTrusted) direct = true; }
      else if (d === INNER) mark(INNER, k);
      else push(INNER, '', k);
      return;
    }
    const a = e.target.closest && e.target.closest('a[href^="#app"]');
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const to = a.getAttribute('href'), d = depth();
    if (isList(to) && d === DEEP && !direct) { e.preventDefault(); history.back(); return; }
    if (!isApp(to)) return;
    e.preventDefault(); direct = false;
    if (d === DEEP) history.replaceState({ adm: DEEP }, '', to); else push(DEEP, to);
    openHash();
  }, true);

  addEventListener('popstate', () => {
    if (restoring) { restoring = false; last = depth(); return; }
    if (depth() == null) { mark(isApp(location.hash) ? DEEP : isList(location.hash) ? INNER : HOME, isList(location.hash) ? 'x' : undefined); return; }   // رابط جديد فُتح من مركز التطبيقات
    const d = depth(), box = document.querySelectorAll(DLG);
    if (box.length && last > d) { box.forEach(n => n.click()); restoring = true; history.go(last - d); return; }   // نافذة مفتوحة: تُغلق وحدها
    last = d;
    if (d === GUARD) {
      if (!q('#gate').hidden) { history.back(); return; }
      const home = now() === MAIN;
      push(HOME); select(MAIN); direct = false;
      if (home) toast('أنت في الصفحة الرئيسية');
    } else if (d === HOME) { direct = false; select(MAIN); scrollTo(0, 0); }
    else if (d === INNER) {
      if (direct) { direct = false; history.back(); return; }
      if (isList(location.hash)) openHash(); else select(history.state.tab || 'x');
    } else if (isApp(location.hash)) openHash();
  });

  // بداية الصفحة
  if (depth() == null) {
    const h = location.hash, t = now();
    const u = base();
    history.replaceState({ adm: GUARD }, '', clean());
    push(HOME);
    if (isApp(h)) { push(INNER, '#apps', 'x'); push(DEEP, h); } else if (isList(h)) push(INNER, h, 'x'); else if (t !== MAIN) push(INNER, u, t);
  } else {
    last = depth();
    if (last > HOME && !/^#app/.test(location.hash)) history.go(HOME - last);   // بعد إعادة التحميل تبدأ اللوحة من الرئيسية
  }
})();
