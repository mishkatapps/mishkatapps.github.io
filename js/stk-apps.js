/* مشكاة — تطبيقات الملصقات في قسم «تطبيقاتنا»
   تُبنى البطاقات من img/stickers/catalog.json (الذي تحرره لوحة المدير)، فتبقى مطابقة للحزم دائمًا.
   لكل تطبيق: زر التحميل، ومعاينة الحزم مع صورة JPG مجمّعة لكل حزمة تُرسم في المتصفح، وطريقة الاستخدام. */
(function () {
  var box = document.getElementById('stkApps'); if (!box) return;
  var EN = !!window.MK_EN, T = function (a, e) { return EN ? e : a; };
  var REL = 'https://github.com/mohammadelshennawy-bit/mishkat-stickers/releases/latest/download/';
  var DESC0 = { a: [T('تواصل ومناسبات', 'Greetings & occasions'), '💬'], b: [T('أذكار وأدعية', 'Adhkar & duas'), '📿'], c: [T('أحاديث نبوية', 'Prophetic hadith'), '📜'] };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var apk = function (a) { return a.appId === 'com.mishkat.stickers' ? 'mishkat-stickers.apk' : 'mishkat-stickers-' + a.id + '.apk'; };
  var CAT, BY = {};
  var src = function (id) { var it = BY[id]; return 'img/stickers/' + (it && it.src ? it.src : id + '.png'); };
  var pname = function (p) { return EN && p.nameEn ? p.nameEn : p.name; };
  var aname = function (a) { return EN && a.nameEn ? a.nameEn : a.name; };

  Promise.all([fetch('img/stickers/catalog.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }),
               fetch('img/stickers/index.json', { cache: 'no-cache' }).then(function (r) { return r.json(); })])
    .then(function (r) { CAT = r[0]; r[1].forEach(function (i) { BY[i.id] = i; }); draw(); })
    .catch(function () { box.innerHTML = '<p class="sub">' + T('تعذّر تحميل قائمة الحزم — جرّب لاحقًا.', 'Could not load the packs — try again later.') + '</p>'; });

  function packsOf(a) { return a.packs.map(function (id) { return CAT.packs.filter(function (p) { return p.id === id; })[0]; }).filter(function (p) { return p && p.ids.length >= 3; }); }

  function draw() {
    var apps = (CAT.apps || []).filter(function (a) { return packsOf(a).length; });
    var NUM = ['', 'تطبيق واحد', 'تطبيقان', 'ثلاثة تطبيقات', 'أربعة تطبيقات', 'خمسة تطبيقات', 'ستة تطبيقات', 'سبعة تطبيقات', 'ثمانية تطبيقات'], tt = document.getElementById('stkTitle'), sv = document.getElementById('stkSum');
    var np = apps.reduce(function (s, a) { return s + packsOf(a).length; }, 0), ns = apps.reduce(function (s, a) { return s + packsOf(a).reduce(function (t, p) { return t + p.ids.length; }, 0); }, 0);
    if (tt) tt.textContent = EN ? 'Mishkat Stickers — ' + apps.length + ' WhatsApp apps' : 'ملصقات مشكاة — ' + (NUM[apps.length] || apps.length + ' تطبيقات') + ' لواتساب';
    if (sv) sv.textContent = EN ? ns + ' stickers in ' + np + ' themed packs' : ns + ' ملصقًا في ' + np + ' حزمة، كل حزمة موضوع واحد';
    box.innerHTML = apps.map(function (a) {
      var ps = packsOf(a), n = ps.reduce(function (s, p) { return s + p.ids.length; }, 0), d = a.desc ? [EN ? (a.descEn || a.desc) : a.desc, a.icon || '🎨'] : (DESC0[a.id] || ['', '🎨']);
      return '<article class="app stk" data-app="' + esc(a.id) + '"><div class="h"><span class="stkL">' + esc(EN ? String(a.id).toUpperCase() : (a.letter || '')) + '</span><div><h3>' + esc(aname(a)) + '</h3><small>' + d[1] + ' ' + esc(d[0]) + '</small>' +
        '<span class="ver">' + ps.length + T(' حزم · ', ' packs · ') + n + T(' ملصقًا', ' stickers') + '</span></div></div>' +
        '<div class="stkStrip">' + ps.map(function (p, i) { return '<img src="' + esc(src(p.tray || p.ids[0])) + '" alt="" title="' + esc(pname(p)) + '" data-i="' + i + '" loading="lazy">'; }).join('') + '</div>' +
        '<ul class="stkPk">' + ps.map(function (p) { return '<li>' + esc(pname(p)) + ' <small>(' + p.ids.length + ')</small></li>'; }).join('') + '</ul>' +
        '<div class="btns"><a class="btn gold" href="' + REL + apk(a) + '" data-ev="dl-stk-' + esc(a.id) + '">' + T('⬇ تحميل لأندرويد', '⬇ Download for Android') + '</a>' +
        '<a class="btn" href="' + REL + 'mishkat-stickers-windows.zip" data-ev="dl-stk-win" title="' + T('برنامج لواتساب على الكمبيوتر يضم كل ملصقات مشكاة', 'Windows app for WhatsApp Desktop with all Mishkat stickers') + '">' + T('💻 نسخة ويندوز', '💻 Windows') + '</a>' +
        '<button class="btn" data-prev="' + esc(a.id) + '">' + T('🖼 استعرض الملصقات', '🖼 Browse stickers') + '</button></div></article>';
    }).join('');
    box.onclick = function (e) {
      var b = e.target.closest('[data-prev]'), im = e.target.closest('.stkStrip img'), ar = e.target.closest('article.stk');
      if (b) return preview(apps.filter(function (a) { return a.id === b.dataset.prev; })[0]);
      if (im && ar) return preview(apps.filter(function (a) { return a.id === ar.dataset.app; })[0], +im.dataset.i);
    };
  }

  /* ---------- صورة JPG مجمّعة للحزمة ---------- */
  var loadImg = function (u) { return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = u; }); };
  function collage(p, a) {
    var C = 6, S = 170, G = 8, P = 24, HDR = 150, FT = 56, rows = Math.ceil(p.ids.length / C);
    var W = P * 2 + C * S + (C - 1) * G, H = HDR + P + rows * S + (rows - 1) * G + P + FT;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
    x.fillStyle = '#ece5dd'; x.fillRect(0, 0, W, H);   // لون خلفية محادثة واتساب
    var g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#0b1d3f'); g.addColorStop(1, '#16306a'); x.fillStyle = g; x.fillRect(0, 0, W, HDR);
    x.fillStyle = '#c9a227'; x.fillRect(0, HDR - 5, W, 5);
    x.direction = EN ? 'ltr' : 'rtl'; x.textAlign = 'center';
    x.fillStyle = '#f3d77a'; x.font = '700 50px Amiri, serif'; x.fillText(pname(p), W / 2, 66);
    x.fillStyle = '#ffffff'; x.font = '500 27px Tajawal, sans-serif'; x.fillText(aname(a) + ' · ' + p.ids.length + T(' ملصقًا', ' stickers'), W / 2, 115);
    return document.fonts.ready.then(function () { return Promise.all(p.ids.map(function (id) { return loadImg(src(id)); })); }).then(function (ims) {
      // إعادة كتابة العنوان بعد تحميل الخطوط
      x.fillStyle = g; x.fillRect(0, 0, W, HDR - 5);
      x.fillStyle = '#f3d77a'; x.font = '700 50px Amiri, serif'; x.fillText(pname(p), W / 2, 66);
      x.fillStyle = '#ffffff'; x.font = '500 27px Tajawal, sans-serif'; x.fillText(aname(a) + ' · ' + p.ids.length + T(' ملصقًا', ' stickers'), W / 2, 115);
      ims.forEach(function (im, i) {
        if (!im) return; var c = i % C, r = Math.floor(i / C);
        var cx = EN ? P + c * (S + G) : W - P - S - c * (S + G);   // من اليمين في العربية
        x.drawImage(im, cx, HDR + P + r * (S + G), S, S);
      });
      x.fillStyle = '#0b1d3f'; x.fillRect(0, H - FT, W, FT);
      x.fillStyle = '#f3d77a'; x.font = '700 24px Tajawal, sans-serif'; x.fillText(T('مشكاة — برمجيات نافعة · mishkatapps.github.io', 'Mishkat — beneficial software · mishkatapps.github.io'), W / 2, H - 20);
      return new Promise(function (res) { cv.toBlob(function (b) { res(b); }, 'image/jpeg', 0.9); });
    });
  }
  function save(blob, name) { var u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }

  /* ---------- استعراض حزم التطبيق: شبكة ملصقات حيّة، وصورة JPG عند الطلب ---------- */
  function preview(a, open) {
    var ps = packsOf(a), w = document.createElement('div'); w.className = 'stkMod';
    w.innerHTML = '<div class="in"><button class="x" aria-label="' + T('إغلاق', 'Close') + '">✕</button><h3>' + esc(aname(a)) + '</h3>' +
      '<div class="row"><a class="btn gold sm" href="' + REL + apk(a) + '">' + T('⬇ تحميل التطبيق', '⬇ Download app') + '</a><button class="btn sm" data-all>' + T('⬇ صور كل الحزم (JPG)', '⬇ All pack images (JPG)') + '</button><button class="btn sm" data-how>' + T('📖 طريقة الاستخدام', '📖 How to use') + '</button></div>' +
      '<div class="stkHow" hidden>' + how() + '</div>' +
      '<nav class="stkTabs">' + ps.map(function (p, i) { return '<button data-go="' + i + '"><img src="' + esc(src(p.tray || p.ids[0])) + '" alt="">' + esc(pname(p)) + '</button>'; }).join('') + '</nav>' +
      ps.map(function (p, i) {
        return '<section class="stkPack" id="stkP' + i + '"><header><b>' + esc(pname(p)) + '</b><small>' + p.ids.length + T(' ملصقًا', ' stickers') + '</small><button class="btn sm" data-dl="' + i + '">⬇ JPG</button></header>' +
          '<div class="stkGrid">' + p.ids.map(function (id) { var it = BY[id] || {}; return '<button data-s="' + esc(id) + '" title="' + esc(it.ar || '') + '"><img src="' + esc(src(id)) + '" alt="' + esc(it.ar || '') + '" loading="lazy"></button>'; }).join('') + '</div></section>';
      }).join('') + '</div>';
    document.body.appendChild(w); document.body.style.overflow = 'hidden';
    var blobs = [], k = function (e) { if (e.key === 'Escape' && !document.querySelector('.stkZoom')) close(); };
    var close = function () { w.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', k); };
    document.addEventListener('keydown', k);
    var jpg = function (i) { return blobs[i] ? Promise.resolve(blobs[i]) : collage(ps[i], a).then(function (b) { return (blobs[i] = b); }); };
    w.addEventListener('click', function (e) {
      if (e.target === w || e.target.closest('.in > .x')) return close();
      if (e.target.closest('[data-how]')) { var h = w.querySelector('.stkHow'); h.hidden = !h.hidden; return; }
      var g = e.target.closest('[data-go]'); if (g) return w.querySelector('#stkP' + g.dataset.go).scrollIntoView({ behavior: 'smooth', block: 'start' });
      var s = e.target.closest('[data-s]'); if (s) return zoom(s.dataset.s, a);
      var d = e.target.closest('[data-dl]');
      if (d) { var i = +d.dataset.dl; d.disabled = true; d.textContent = '…'; return jpg(i).then(function (b) { save(b, fname(a, ps[i], i)); d.disabled = false; d.textContent = '⬇ JPG'; }); }
      var all = e.target.closest('[data-all]');
      if (all) { all.disabled = true; ps.reduce(function (c, p, i) { return c.then(function () { return jpg(i).then(function (b) { save(b, fname(a, p, i)); return new Promise(function (r) { setTimeout(r, 600); }); }); }); }, Promise.resolve()).then(function () { all.disabled = false; }); }
    });
    if (open >= 0) setTimeout(function () { var t = w.querySelector('#stkP' + open); if (t) t.scrollIntoView({ block: 'start' }); }, 80);
  }

  /* ---------- ملصق مكبّر: النص والمشاركة والتنزيل ---------- */
  function zoom(id, a) {
    var it = BY[id] || {}, z = document.createElement('div'); z.className = 'stkZoom';
    z.innerHTML = '<div class="zin"><button class="x" aria-label="' + T('إغلاق', 'Close') + '">✕</button><div class="zimg"><img src="' + esc(src(id)) + '" alt=""></div>' +
      (it.ar ? '<p>' + esc(EN && it.en ? it.en : it.ar) + '</p>' : '') +
      '<div class="row"><button class="btn gold sm" data-share>' + T('↗ مشاركة', '↗ Share') + '</button><a class="btn sm" download="mishkat-' + esc(id) + '.webp" href="' + esc(src(id)) + '">' + T('⬇ تنزيل', '⬇ Download') + '</a></div>' +
      '<small>' + T('لإرساله كملصق في واتساب: ثبّت تطبيق «', 'To send it as a WhatsApp sticker, install “') + esc(aname(a)) + T('» وأضف الحزمة.', '” and add the pack.') + '</small></div>';
    document.body.appendChild(z);
    var k = function (e) { if (e.key === 'Escape') shut(); }, shut = function () { z.remove(); document.removeEventListener('keydown', k); };
    document.addEventListener('keydown', k);
    z.addEventListener('click', function (e) {
      if (e.target === z || e.target.closest('.x')) return shut();
      if (e.target.closest('[data-share]')) fetch(src(id)).then(function (r) { return r.blob(); }).then(function (b) {
        var f = new File([b], 'mishkat-' + id + '.webp', { type: 'image/webp' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] });
        save(b, f.name);
      }).catch(function () {});
    });
  }
  function fname(a, p, i) { return 'mishkat-stickers-' + a.id + '-' + String(i + 1).padStart(2, '0') + '.jpg'; }
  function how() {
    return EN
      ? '<ol><li><b>Download</b> the app file (APK) on your Android phone and open it. If asked, allow “Install unknown apps” for your browser.</li><li><b>Open</b> the app: you will see its packs.</li><li>Tap <b>“➕ Add to WhatsApp”</b> under a pack, then <b>“Add”</b> in WhatsApp’s window. Each pack is added on its own.</li><li>In any WhatsApp chat tap 😊 ← <b>Stickers</b> ← the pack icon, and send.</li></ol><p>Why several apps? WhatsApp allows at most 10 packs per app, so the stickers are split by theme into separate apps that install side by side. <b>iPhone:</b> the app is for Android; on iPhone save a pack image or a sticker and use WhatsApp’s “Create sticker”.</p>'
      : '<ol><li><b>حمّل</b> ملف التطبيق (APK) على هاتف أندرويد وافتحه. إن طُلب منك فاسمح بـ«تثبيت التطبيقات غير المعروفة» للمتصفح.</li><li><b>افتح</b> التطبيق: تظهر حزمه.</li><li>اضغط <b>«➕ أضف إلى واتساب»</b> تحت الحزمة، ثم <b>«إضافة»</b> في نافذة واتساب. كل حزمة تُضاف وحدها.</li><li>في أي محادثة واتساب اضغط 😊 ← <b>الملصقات</b> ← أيقونة الحزمة، وأرسل.</li></ol><p>لماذا عدة تطبيقات؟ واتساب يسمح بعشر حزم على الأكثر لكل تطبيق، فقُسمت الملصقات حسب الموضوع على تطبيقات مستقلة تُثبَّت جنبًا إلى جنب. <b>آيفون:</b> التطبيق لأندرويد؛ وعلى آيفون احفظ صورة الحزمة أو الملصق واستخدم «إنشاء ملصق» في واتساب.</p>';
  }
})();
