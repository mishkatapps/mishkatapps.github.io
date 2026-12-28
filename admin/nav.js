/* ===== زر الرجوع في الهاتف =====
   السجل ثلاث درجات: حارس ← قائمة «التطبيقات» ← أي تبويب أو صفحة تطبيق.
   فالرجوع من أي مكان يفتح قائمة التطبيقات بضغطة واحدة، ومن القائمة لا يخفي اللوحة. */
(function () {
  const GUARD = 0, HOME = 1, INNER = 2, MAIN = 'x', LIST = '#apps', DLG = '.smod,.hdlg';
  const q = s => document.querySelector(s), tab = k => q('.tab[data-tab="' + k + '"]');
  const depth = () => (history.state || {}).adm, now = () => (q('.tab.on') || {}).dataset?.tab;
  const base = () => location.pathname + location.search;
  const clean = () => location.pathname + location.search.replace(/[?&]code=[^&]*/, '').replace(/^&/, '?');   // رمز الدخول لا يبقى في السجل
  const isApp = h => /^#app=/.test(h);
  let quiet = false, last = null, restoring = false;
  const push = (adm, url, t) => { history.pushState({ adm, tab: t }, '', url || base()); last = adm; };
  const mark = (adm, t) => { history.replaceState({ adm, tab: t }, ''); last = adm; };
  const quietly = f => { quiet = true; try { f(); } finally { quiet = false; } };
  const select = k => { if (now() !== k) quietly(() => tab(k).click()); };
  const openHash = () => quietly(() => dispatchEvent(new HashChangeEvent('hashchange')));   // يتولاها apps-admin.js

  // قبل تنفيذ التبويب نفسه، ليكتب كل تبويب عنوانه في مكانه من السجل
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.tab[data-tab]');
    if (b && !quiet) {
      const k = b.dataset.tab;
      if (k === MAIN) { if (depth() === INNER && e.isTrusted) setTimeout(() => history.back(), 0); }
      else if (depth() === INNER) mark(INNER, k);
      else push(INNER, '', k);
      return;
    }
    const a = e.target.closest && e.target.closest('a[href^="#app"]');
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const to = a.getAttribute('href'), inner = depth() === INNER;
    if (to === LIST && inner) { e.preventDefault(); history.back(); return; }
    if (!isApp(to)) return;
    e.preventDefault();
    if (inner) history.replaceState({ adm: INNER }, '', to); else push(INNER, to);
    openHash();
  }, true);

  // عند إغلاق نافذة بزر الرجوع نعود إلى المكان نفسه، فلا يُفتح ما تحته
  addEventListener('hashchange', e => { if (restoring) e.stopImmediatePropagation(); }, true);
  addEventListener('popstate', () => {
    if (restoring) { restoring = false; last = depth(); return; }
    if (depth() == null) { mark(isApp(location.hash) ? INNER : HOME); return; }   // رابط جديد فُتح من مركز التطبيقات
    const d = depth(), box = document.querySelectorAll(DLG);
    if (box.length && last > d) { box.forEach(n => n.click()); restoring = true; history.go(last - d); return; }   // نافذة مفتوحة: تُغلق وحدها
    last = d;
    if (d === GUARD) {
      if (!q('#gate').hidden) { history.back(); return; }
      push(HOME, LIST);
      if (now() === MAIN) toast('أنت في الصفحة الرئيسية'); else select(MAIN);
    } else if (d === HOME) {
      if (now() === MAIN) openHash(); else select(MAIN);
      scrollTo(0, 0);
    } else if (isApp(location.hash)) openHash(); else select(history.state.tab || 'g');
  });

  // بداية الصفحة: تفتح على التبويب المعتاد، وتحته قائمة التطبيقات
  if (depth() == null) {
    const h = location.hash, u = base();
    history.replaceState({ adm: GUARD }, '', clean());
    push(HOME, clean() + LIST);
    if (isApp(h)) push(INNER, h); else if (h !== LIST) push(INNER, u, now());
  } else if (depth() === INNER && !isApp(location.hash)) mark(INNER, now());
  else last = depth();
})();
