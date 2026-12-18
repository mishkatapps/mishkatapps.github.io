/* ===== مشكاة — نظام خلفيات الموقع (الموقع التجريبي) =====
   يختار خلفية الصفحة حسب وقت اليوم (بمواقيت الصلاة) أو حسب المناسبة (بالتقويم الهجري)،
   أو صورة ثابتة يحددها المدير، ويضع فوقها طبقة لونية ونقش مشكاة الزخرفي.
   الإعدادات تُقرأ من Supabase (site_bg_get) وتُعدَّل من صفحة «خلفيات الموقع» في لوحة المدير.
   للتجربة: ?bg=<رقم الصورة أو اسم الفترة/المناسبة>  مثل ?bg=ramadan أو ?bg=fajr أو ?bg=p-zuhr-2 */
(function () {
  'use strict';
  var SB = 'https://uakmtakkctlkjvuityug.supabase.co/rest/v1/rpc/site_bg_get';
  var KEY = 'sb_publishable_qHWTZdtAJgTlYMmYuGq2mA_6nE8nX-J';
  var EN = !!window.MK_EN;
  var T = function (a, e) { return EN ? e : a; };
  var BASE = (document.querySelector('base') ? '' : '../') + 'preview/bg/';
  if (/\/admin\//.test(location.pathname)) BASE = '../preview/bg/';

  // ---------- الفترات والمناسبات ----------
  var GROUPS = {
    fajr:      { ar: 'الفجر', en: 'Dawn (Fajr)', kind: 'time' },
    shuruq:    { ar: 'الشروق والضحى', en: 'Sunrise & morning', kind: 'time' },
    zuhr:      { ar: 'الظهر', en: 'Noon (Dhuhr)', kind: 'time' },
    asr:       { ar: 'العصر', en: 'Afternoon (Asr)', kind: 'time' },
    maghrib:   { ar: 'المغرب', en: 'Sunset (Maghrib)', kind: 'time' },
    isha:      { ar: 'العشاء والليل', en: 'Evening & night', kind: 'time' },
    eid_fitr:  { ar: 'عيد الفطر', en: 'Eid al-Fitr', kind: 'occ', h: [10, 1, 10, 3], g: ['عيد فطر مبارك', 'Eid Mubarak'] },
    eid_adha:  { ar: 'عيد الأضحى', en: 'Eid al-Adha', kind: 'occ', h: [12, 10, 12, 13], g: ['عيد أضحى مبارك', 'Eid al-Adha Mubarak'] },
    arafah:    { ar: 'يوم عرفة', en: 'Day of Arafah', kind: 'occ', h: [12, 9, 12, 9], g: ['يوم عرفة — خير الدعاء دعاء يوم عرفة', 'The Day of Arafah'] },
    ramadan10: { ar: 'العشر الأواخر', en: 'Last ten nights of Ramadan', kind: 'occ', h: [9, 21, 9, 30], g: ['العشر الأواخر من رمضان', 'The last ten nights of Ramadan'] },
    ramadan:   { ar: 'رمضان', en: 'Ramadan', kind: 'occ', h: [9, 1, 9, 20], g: ['رمضان كريم', 'Ramadan Kareem'] },
    dhulhijja: { ar: 'العشر من ذي الحجة', en: 'First ten days of Dhul-Hijjah', kind: 'occ', h: [12, 1, 12, 8], g: ['العشر الأوائل من ذي الحجة', 'The first ten days of Dhul-Hijjah'] },
    hijri:     { ar: 'رأس السنة الهجرية', en: 'Hijri New Year', kind: 'occ', h: [1, 1, 1, 3], g: ['سنة هجرية مباركة', 'Happy Hijri New Year'] },
    muharram:  { ar: 'عاشوراء', en: 'Ashura', kind: 'occ', h: [1, 9, 1, 10], g: ['صيام عاشوراء', 'Fasting of Ashura'] },
    jumuah:    { ar: 'يوم الجمعة', en: 'Friday', kind: 'occ', fri: true, g: ['جمعة مباركة', 'Jumu‘ah Mubarak'] },
    shaban:    { ar: 'شهر شعبان', en: 'Sha‘ban', kind: 'occ', h: [8, 1, 8, 30], g: ['شعبان — استعدادًا لرمضان', 'Sha‘ban — preparing for Ramadan'] },
    rajab:     { ar: 'شهر رجب', en: 'Rajab', kind: 'occ', h: [7, 1, 7, 30], g: ['رجب — من الأشهر الحُرُم', 'Rajab — a sacred month'] }
  };
  // ترتيب الأولوية: الأعلى أولًا
  var OCC_ORDER = ['eid_fitr', 'eid_adha', 'arafah', 'ramadan10', 'ramadan', 'dhulhijja', 'hijri', 'muharram', 'jumuah', 'shaban', 'rajab'];
  var TIME_ORDER = ['fajr', 'shuruq', 'zuhr', 'asr', 'maghrib', 'isha'];

  // ---------- مكتبة الصور ----------
  // صور طبيعية حقيقية من ويكيميديا كومنز بتراخيص حرة (يلزم ذكر المصوّر)، ولوحات المناسبات من رسم مشكاة
  function C(g, f, a, l) { return { g: g, f: f, a: a, l: l }; }
  var IMGS = {
    'p-fajr-1': C('fajr', 'A Misty Dawn, Dandenong Ranges.jpg', 'Uzman Naleer', 'CC BY-SA 4.0'),
    'p-fajr-2': C('fajr', 'Amanecer en el lago Titicaca, Puno, Perú, 2015-08-01, DD 01.JPG', 'Diego Delso', 'CC BY-SA 4.0'),
    'p-shuruq-1': C('shuruq', 'Laanemaa järv Orkjärve looduskaitsealal.jpg', 'Heino Ruiso', 'CC BY-SA 3.0'),
    'p-shuruq-2': C('shuruq', 'Guaratiba morning.jpg', 'Jonathan Wilkins (edited by Poco a poco)', 'CC BY-SA 3.0'),
    'p-shuruq-3': C('shuruq', 'Cuernos del Paine in Torres del Paine National Park.jpg', 'Pedro Szekely', 'CC BY-SA 2.0'),
    'p-zuhr-1': C('zuhr', 'Krishansar Lake, Sonmarg, Kashmir valley, India 01.jpg', 'Rohit Sharma', 'CC BY-SA 4.0'),
    'p-zuhr-2': C('zuhr', 'Zagedan Lakes, Mountain cirque, Caucasus Mountains.jpg', 'Vyacheslav Argenberg', 'CC BY 4.0'),
    'p-zuhr-3': C('zuhr', 'Maroon Bells (11553)a.jpg', 'Rhododendrites', 'CC BY-SA 4.0'),
    'p-asr-1': C('asr', 'Grand Canyon Powell Point Evening Light 02 2013.jpg', 'Tuxyso', 'CC BY-SA 3.0'),
    'p-asr-2': C('asr', 'Olkhon Island, Capes, cliffs at sunset, Lake Baikal, Russia.jpg', 'Vyacheslav Argenberg', 'CC BY 4.0'),
    'p-maghrib-1': C('maghrib', 'View from Volcano Pacaya, Guatemala.jpg', 'Christopher Crouzet', 'CC BY-SA 4.0'),
    'p-maghrib-2': C('maghrib', 'Zoutelande (NL), Strand, Blick auf die Nordsee -- 2022 -- 4984.jpg', 'Dietmar Rabich', 'CC BY-SA 4.0'),
    'p-isha-1': C('isha', 'Silence In the trees.jpg', 'Surya Edy Gautama', 'CC BY-SA 4.0'),
    'p-isha-2': C('isha', 'Stars 01 (MK).jpg', 'Mathias Krumbholz', 'CC BY-SA 3.0')
  };
  ['rajab', 'shaban', 'ramadan', 'ramadan10', 'eid_fitr', 'dhulhijja', 'arafah', 'eid_adha', 'hijri', 'muharram', 'jumuah']
    .forEach(function (k) { IMGS['o-' + k] = { g: k, local: k }; });

  function imgList() { // المكتبة + الصور المضافة من المدير
    var all = {}; for (var k in IMGS) all[k] = IMGS[k];
    (CFG.custom || []).forEach(function (c) { if (c && c.id && c.url) all[c.id] = { g: c.g, url: c.url, a: c.credit || '', l: c.lic || '', title: c.title || '' }; });
    return all;
  }
  function src(im, tall) {
    if (!im) return '';
    if (im.local) return BASE + im.local + (tall ? '-tall' : '-wide') + '.webp';
    if (im.f) return 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(im.f) + '?width=1920';
    return im.url;
  }
  function pageOf(im) { return im && im.f ? 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(im.f.replace(/ /g, '_')) : (im && im.url) || ''; }

  // ---------- الإعدادات الافتراضية ----------
  function defaults() {
    var periods = {}, occ = {};
    TIME_ORDER.forEach(function (g) { periods[g] = Object.keys(IMGS).filter(function (k) { return IMGS[k].g === g; }); });
    OCC_ORDER.forEach(function (g) { occ[g] = { on: true, imgs: ['o-' + g] }; });
    return { mode: 'auto', overlay: 0.55, pattern: true, rotate: 'day', hijriAdjust: 0, greeting: true, periods: periods, occ: occ, fixed: { img: '', until: '' }, custom: [] };
  }
  function merge(c) {
    var d = defaults(); if (!c || typeof c !== 'object') return d;
    for (var k in c) if (k !== 'periods' && k !== 'occ' && k !== 'updated_at') d[k] = c[k];
    if (c.periods) for (var p in c.periods) if (Array.isArray(c.periods[p])) d.periods[p] = c.periods[p];
    if (c.occ) for (var o in c.occ) if (c.occ[o]) d.occ[o] = { on: c.occ[o].on !== false, imgs: Array.isArray(c.occ[o].imgs) ? c.occ[o].imgs : d.occ[o] ? d.occ[o].imgs : [] };
    return d;
  }
  var CFG = defaults();
  try { var cached = JSON.parse(localStorage.getItem('mk-bg-cfg') || 'null'); if (cached) CFG = merge(cached); } catch (e) {}

  // ---------- التقويم الهجري والوقت ----------
  function hijri(d) {
    try {
      var x = new Date(d.getTime() + (+CFG.hijriAdjust || 0) * 864e5);
      var p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric' }).formatToParts(x);
      var m = 0, dd = 0; p.forEach(function (q) { if (q.type === 'month') m = +q.value; if (q.type === 'day') dd = +q.value; });
      return { m: m, d: dd };
    } catch (e) { return null; }
  }
  function inRange(h, r) { var v = h.m * 100 + h.d; return v >= r[0] * 100 + r[1] && v <= r[2] * 100 + r[3]; }
  function occasionNow(d) {
    var h = hijri(d);
    for (var i = 0; i < OCC_ORDER.length; i++) {
      var k = OCC_ORDER[i], G = GROUPS[k], o = CFG.occ[k];
      if (!o || !o.on) continue;
      if (G.fri ? d.getDay() === 5 : (h && inRange(h, G.h))) return k;
    }
    return null;
  }
  var DEF_PT = { fajr: 285, sunrise: 375, dhuhr: 720, asr: 915, maghrib: 1065, isha: 1155 };
  function prayerMinutes() {
    try {
      if (window.MK_PRAY && window.MK_PRAY.now) {
        var r = window.MK_PRAY.now(), out = {};
        ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (k) { var t = r.T[k]; out[k] = t.getHours() * 60 + t.getMinutes(); });
        localStorage.setItem('mk-bg-pt', JSON.stringify(out)); return out;
      }
      var c = JSON.parse(localStorage.getItem('mk-bg-pt') || 'null'); if (c && c.fajr) return c;
    } catch (e) {}
    return DEF_PT;
  }
  function periodNow(d) {
    var m = d.getHours() * 60 + d.getMinutes(), p = prayerMinutes();
    if (m < p.fajr || m >= p.isha) return 'isha';
    if (m < p.sunrise) return 'fajr';
    if (m < p.dhuhr) return 'shuruq';
    if (m < p.asr) return 'zuhr';
    if (m < p.maghrib) return 'asr';
    return 'maghrib';
  }
  function pick(list, salt) {
    var all = imgList(); list = (list || []).filter(function (k) { return all[k]; });
    if (!list.length) return null;
    var n;
    if (CFG.rotate === 'visit') {
      var key = 'mk-bg-r-' + salt; n = +sessionStorage.getItem(key);
      if (!sessionStorage.getItem(key)) { n = Math.floor(Math.random() * 1e6); try { sessionStorage.setItem(key, n); } catch (e) {} }
    } else n = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
    return list[n % list.length];
  }

  // يحدد الخلفية الحالية: { id, group, greeting }
  function resolve(d) {
    var all = imgList(), q = new URLSearchParams(location.search).get('bg');
    if (q) {
      if (all[q]) return { id: q, group: all[q].g };
      if (GROUPS[q]) return { id: pick(GROUPS[q].kind === 'time' ? CFG.periods[q] : (CFG.occ[q] || {}).imgs, q), group: q };
    }
    if (CFG.mode === 'off') return null;
    if (CFG.mode === 'fixed' && CFG.fixed && all[CFG.fixed.img] && (!CFG.fixed.until || new Date(CFG.fixed.until) > d))
      return { id: CFG.fixed.img, group: all[CFG.fixed.img].g };
    if (CFG.mode !== 'time') {
      var o = occasionNow(d);
      if (o) { var id = pick(CFG.occ[o].imgs, o); if (id) return { id: id, group: o }; }
    }
    var per = periodNow(d);
    return { id: pick(CFG.periods[per], per), group: per };
  }

  // ---------- الرسم ----------
  var css = document.createElement('style');
  css.textContent =
    '#mkbg{position:fixed;inset:0;z-index:-2;pointer-events:none;background:#042328}' +
    '#mkbg .ph{position:absolute;inset:0;background-size:cover;background-position:center;opacity:0;transition:opacity 1.6s ease}' +
    '#mkbg .ph.on{opacity:1}' +
    '#mkbg .tint{position:absolute;inset:0;background:linear-gradient(180deg,rgba(3,27,31,var(--mkbg-a1)) 0%,rgba(4,35,40,var(--mkbg-a2)) 45%,rgba(3,22,26,var(--mkbg-a3)) 100%)}' +
    '#mkbg .pat{position:absolute;inset:0;background:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'88\' height=\'88\' viewBox=\'0 0 88 88\'%3E%3Cg fill=\'none\' stroke=\'%23f3d595\' stroke-width=\'1\'%3E%3Cpath d=\'M44 6 54 34 82 44 54 54 44 82 34 54 6 44 34 34Z\' stroke-opacity=\'.16\'/%3E%3Crect x=\'29\' y=\'29\' width=\'30\' height=\'30\' stroke-opacity=\'.12\'/%3E%3Crect x=\'29\' y=\'29\' width=\'30\' height=\'30\' transform=\'rotate(45 44 44)\' stroke-opacity=\'.12\'/%3E%3Ccircle cx=\'44\' cy=\'44\' r=\'6\' stroke-opacity=\'.18\'/%3E%3Cpath d=\'M0 0 10 10M88 0 78 10M0 88 10 78M88 88 78 78\' stroke-opacity=\'.12\'/%3E%3C/g%3E%3C/svg%3E") 0 0/88px 88px}' +
    'body.mkbg-on{background:transparent!important}' +
    '#mkbgInfo{position:fixed;inset-inline-start:12px;bottom:12px;z-index:40;font:12px Tajawal,sans-serif;color:#f3ead3}' +
    '#mkbgInfo button{border:1px solid rgba(233,207,140,.45);background:rgba(3,30,34,.7);color:#e9cf8c;border-radius:999px;width:30px;height:30px;cursor:pointer;font:700 14px serif;backdrop-filter:blur(6px)}' +
    '#mkbgInfo .box{display:none;position:absolute;bottom:38px;inset-inline-start:0;width:max-content;max-width:min(320px,80vw);background:rgba(3,30,34,.92);border:1px solid rgba(233,207,140,.4);border-radius:12px;padding:8px 12px;line-height:1.6}' +
    '#mkbgInfo.open .box{display:block}#mkbgInfo a{color:#e9cf8c}' +
    '.mkbg-greet{display:block;margin:12px auto 10px;width:max-content;max-width:92%;text-align:center;font:700 15px Tajawal,sans-serif;color:#14202a;background:linear-gradient(135deg,#f6e08f,#c99a45);border-radius:999px;padding:4px 18px;box-shadow:0 6px 20px rgba(0,0,0,.25)}';
  document.head.appendChild(css);

  var root, cur = null, layers = [], info, greetEl;
  function build() {
    root = document.createElement('div'); root.id = 'mkbg'; root.setAttribute('aria-hidden', 'true');
    layers = [document.createElement('div'), document.createElement('div')];
    layers.forEach(function (l) { l.className = 'ph'; root.appendChild(l); });
    var tint = document.createElement('div'); tint.className = 'tint'; root.appendChild(tint);
    var pat = document.createElement('div'); pat.className = 'pat'; root.appendChild(pat);
    document.body.insertBefore(root, document.body.firstChild);
    info = document.createElement('div'); info.id = 'mkbgInfo';
    info.innerHTML = '<button type="button" aria-label="' + T('عن صورة الخلفية', 'About the background') + '">i</button><div class="box"></div>';
    info.firstChild.onclick = function () { info.classList.toggle('open'); };
    document.body.appendChild(info);
  }
  function setVars() {
    var a = Math.max(0, Math.min(0.95, +CFG.overlay || 0));
    root.style.setProperty('--mkbg-a1', (a * 0.85).toFixed(2));
    root.style.setProperty('--mkbg-a2', a.toFixed(2));
    root.style.setProperty('--mkbg-a3', Math.min(0.97, a + 0.15).toFixed(2));
    root.querySelector('.pat').style.display = CFG.pattern === false ? 'none' : '';
  }
  function credit(im, group) {
    var G = GROUPS[group] || {}, name = T(G.ar || '', G.en || '');
    if (im.local) return name + ' · ' + T('لوحة من رسم مشكاة', 'Illustration by Mishkat');
    var who = im.a ? T('تصوير: ', 'Photo: ') + im.a : '';
    var lic = im.l ? ' · ' + im.l : '';
    var pg = pageOf(im);
    return name + (who ? '<br>' + who + lic : '') + (pg ? '<br><a href="' + pg + '" target="_blank" rel="noopener">' + T('المصدر', 'Source') + (im.f ? ' — Wikimedia Commons' : '') + '</a>' : '');
  }
  function greet(group) {
    if (greetEl) { greetEl.remove(); greetEl = null; }
    var G = GROUPS[group]; if (!G || !G.g || CFG.greeting === false) return;
    var host = document.querySelector('header.hero2 .wrap') || document.querySelector('header.hero .wrap') || [].filter.call(document.querySelectorAll('.wrap'), function (w) { return !w.closest('nav,footer'); })[0]; if (!host) return;
    greetEl = document.createElement('div'); greetEl.className = 'mkbg-greet'; greetEl.setAttribute('data-noi18n', '');
    greetEl.textContent = '✦ ' + T(G.g[0], G.g[1]) + ' ✦';
    host.insertBefore(greetEl, host.firstChild);
  }
  function apply() {
    var r = resolve(new Date());
    if (!r || !r.id) { if (root) root.style.display = 'none'; document.body.classList.remove('mkbg-on'); if (info) info.style.display = 'none'; greet(null); cur = null; return; }
    if (!root) build();
    root.style.display = ''; info.style.display = ''; document.body.classList.add('mkbg-on'); setVars();
    var tall = window.innerHeight > window.innerWidth * 1.1;
    var key = r.id + (tall ? ':t' : ':w');
    if (key === cur) return;
    var im = imgList()[r.id], url = src(im, tall), next = layers[0].classList.contains('on') ? layers[1] : layers[0], prev = next === layers[0] ? layers[1] : layers[0];
    var pre = new Image();
    pre.onload = function () { next.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")'; next.classList.add('on'); prev.classList.remove('on'); };
    pre.onerror = function () { // لو تعذّر تحميل الصورة: نرجع للخلفية الأصلية بدل صفحة فارغة
      if (!cur) { root.style.display = 'none'; document.body.classList.remove('mkbg-on'); info.style.display = 'none'; }
    };
    pre.src = url; cur = key;
    info.querySelector('.box').innerHTML = credit(im, r.group);
    greet(r.group);
  }

  // واجهة للوحة المدير والمعاينة
  window.MK_BG = { GROUPS: GROUPS, OCC_ORDER: OCC_ORDER, TIME_ORDER: TIME_ORDER, IMGS: IMGS, src: src, pageOf: pageOf, defaults: defaults, merge: merge,
    list: function () { return imgList(); }, hijri: hijri, occasionNow: occasionNow, periodNow: periodNow,
    use: function (c) { CFG = merge(c); cur = null; if (window.MK_BG_NOAPPLY) return; apply(); }, cfg: function () { return CFG; } };
  if (window.MK_BG_NOAPPLY) return; // صفحة الإدارة تستخدم المكتبة فقط

  function start() {
    apply();
    setInterval(apply, 60000);
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(apply, 400); });
    try {
      fetch(SB, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: '{}' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (c) {
          if (!c || typeof c !== 'object' || !Object.keys(c).length) return;
          try { localStorage.setItem('mk-bg-cfg', JSON.stringify(c)); } catch (e) {}
          CFG = merge(c); cur = null; apply();
        }).catch(function () {});
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
