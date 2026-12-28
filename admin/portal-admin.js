/* ===== لوحة مدير مشكاة — تبويب «بوابة البرامج» =====
   إظهار البوابة أو إخفاؤها، قائمة المسموح لهم بالدخول (الاسم والرمز)، سجل الدخول والنشاط، ورفع ملفات البرامج.
   يعمل بالدخول نفسه المستخدم في تبويب «سعر ميزانية البيت» (حساب Google المسجّل صاحباً للتطبيق). */
(function () {
  'use strict';
  const SB_URL = 'https://uakmtakkctlkjvuityug.supabase.co';
  const SB_KEY = 'sb_publishable_qHWTZdtAJgTlYMmYuGq2mA_6nE8nX-J';
  const BUCKET = 'programs';
  const FLAG = 'mk-open-portal';
  const q = s => document.querySelector(s);
  const body = () => q('#gBody');
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = t => (window.toast ? window.toast(t) : alert(t));
  const MOCK = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]mock/.test(location.search);
  let sb = null, data = null, titles = {}, busy = false;

  function client() {
    if (sb) return sb;
    if (MOCK) return (sb = mockClient());
    if (!window.supabase || !window.supabase.createClient) throw new Error('تعذر تحميل مكتبة Supabase.');
    // نفس مفتاح التخزين المستخدم في تبويب السعر حتى يكفي تسجيل دخول واحد
    sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { storageKey: 'mk-admin-budget', persistSession: true, detectSessionInUrl: false, flowType: 'pkce' } });
    return sb;
  }
  async function rpc(n, a) { const { data, error } = await client().rpc(n, a || {}); if (error) throw new Error(error.message); return data; }
  const loading = t => { body().innerHTML = '<div class="loading"><div class="spin"></div>' + e(t) + '</div>'; };
  const fmt = d => d ? new Date(d).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
  const ACTIONS = { login: 'تسجيل دخول', login_failed: 'محاولة دخول فاشلة', view: 'مشاهدة قسم', open_course: 'فتح مقرر', view_presentation: 'مشاهدة العرض',
    download: 'تنزيل ملف', open_file: 'فتح ملف', search: 'بحث', logout: 'خروج' };

  async function open() {
    if (busy) return; busy = true;
    loading('جارٍ تحميل بوابة البرامج…');
    try {
      const c = client();
      const { data: { session } } = await c.auth.getSession();
      if (location.search.includes('code=')) history.replaceState(history.state, '', location.pathname);
      if (!session) return renderLogin();
      const owner = await rpc('is_app_owner');
      if (!owner) { body().innerHTML = '<div class="err">الحساب ' + e(session.user.email) + ' غير مسجّل صاحباً للتطبيق.</div>'; return; }
      try { data = await rpc('portal_admin_get'); }
      catch (err) {
        body().innerHTML = '<div class="err">تعذر تحميل بيانات البوابة: ' + e(err.message) + '</div><div class="box"><h3>الإعداد لأول مرة</h3>' +
          '<p>في Supabase افتح مشروع <b>mishkatapps-budget</b> ← SQL Editor، والصق محتوى الملف <b dir="ltr">supabase/programs_portal.sql</b> من مستودع الموقع، ثم Run.</p>' +
          '<p>ثم من Authentication ← Sign In / Providers فعّل <b dir="ltr">Allow anonymous sign-ins</b>، وارجع هنا واضغط «إعادة المحاولة».</p>' +
          '<button class="btn sm" id="gRetry">إعادة المحاولة</button></div>';
        q('#gRetry').onclick = open; return;
      }
      await loadTitles();
      render(session.user.email || '');
    } catch (err) { body().innerHTML = '<div class="err">' + e(err.message || err) + '</div>'; }
    finally { busy = false; }
  }

  function renderLogin() {
    body().innerHTML = '<div class="box" style="max-width:560px"><h3>📚 بوابة البرامج</h3><p>لإدارة البوابة سجّل الدخول بحساب Google المسجَّل صاحباً للتطبيق (الدخول نفسه المستخدم في تبويب السعر).</p>' +
      '<button class="btn" id="gLogin">تسجيل الدخول</button></div>';
    q('#gLogin').onclick = async () => {
      try { sessionStorage.setItem(FLAG, '1'); } catch (x) {}
      const { error } = await client().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
      if (error) say('تعذر بدء الدخول: ' + error.message);
    };
  }

  async function loadTitles() {
    if (Object.keys(titles).length) return;
    try {
      const { data: d } = await client().storage.from(BUCKET).createSignedUrl('content.json', 120);
      const c = await (await fetch(d.signedUrl, { cache: 'no-store' })).json();
      c.programs.forEach(p => {
        titles[p.id] = p.name;
        p.library.forEach(x => ['pdf', 'docx', 'pptx'].forEach(k => { if (x[k]) titles[x[k]] = x.title + ' (' + k.toUpperCase() + ')'; }));
        Object.entries(p.degrees).forEach(([dk, d]) => d.core.concat(d.elec, [d.capstone]).forEach(cc => { titles[p.id + '/' + cc.code] = cc.code + ' – ' + cc.ar; }));
      });
    } catch (x) { /* لم تُرفع الملفات بعد */ }
  }
  const itemName = it => {
    if (!it) return '';
    if (titles[it]) return titles[it];
    const rp = /^report\/(.+)$/.exec(it), rr = rp && cfg && cfg.reports.find(r => r.id === rp[1]);
    if (rp) return 'تقرير: ' + (rr ? rr.title : rp[1]);
    const m = it.match(/^(agri|proj)\/(.+)$/);
    const sec = { overview: 'نظرة عامة', courses: 'الخطط والمقررات', outcomes: 'مخرجات التعلم', feasibility: 'الجدوى والتوظيف', research: 'الموضوعات البحثية', presentation: 'العرض التقديمي', library: 'مكتبة الملفات' };
    if (m && titles[m[1]]) return titles[m[1]] + ' › ' + (sec[m[2]] || m[2]);
    return it === 'home' ? 'الصفحة الرئيسية للبوابة' : it;
  };

  function genCode() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; const r = crypto.getRandomValues(new Uint32Array(8)); r.forEach((v, i) => { s += a[v % a.length]; if (i === 3) s += '-'; }); return s; }

  function render(email) {
    const st = data.stats || {};
    const portalUrl = location.origin + location.pathname.replace(/admin\/?(index\.html)?$/, '') + 'programs/';
    body().innerHTML =
      '<div class="kpis"><div class="kpi k1"><b>' + (data.users || []).length + '</b><span>المسموح لهم</span></div>' +
      '<div class="kpi k3"><b>' + (st.logins_today || 0) + '</b><span>دخول اليوم</span></div>' +
      '<div class="kpi k2"><b>' + (st.downloads_total || 0) + '</b><span>تنزيلات (الإجمالي)</span></div>' +
      '<div class="kpi k4"><b>' + (st.failed_today || 0) + '</b><span>محاولات فاشلة اليوم</span></div>' +
      '<div class="kpi k5"><b>' + (st.active_sessions || 0) + '</b><span>جلسات نشطة</span></div></div>' +
      '<div class="grid2"><div class="box"><h3>ظهور بوابة البرامج</h3>' +
      '<p>الحالة الآن: <b style="color:' + (data.visible ? '#15803d' : '#b42626') + '">' + (data.visible ? '✅ ظاهرة — يظهر رابطها في الموقع ويمكن الدخول بالرموز' : '⛔ مخفية — لا يظهر الرابط ولا يمكن الدخول') + '</b></p>' +
      '<div class="ra"><button class="btn sm" id="gVis">' + (data.visible ? 'إخفاء البوابة' : 'إظهار البوابة') + '</button>' +
      '<a class="btn ghost sm" href="' + e(portalUrl) + '" target="_blank">فتح البوابة ↗</a></div></div>' +
      '<div class="box"><h3>ملفات البرامج</h3><p style="font-size:14px">اختر مجلد <b>«بوابة البرامج - ملفات الرفع»</b> كاملاً من جهازك لرفعه أو تحديثه (يستبدل الملفات الموجودة بالأسماء نفسها).</p>' +
      '<input type="file" id="gDir" webkitdirectory directory multiple hidden><div class="ra"><button class="btn sm" id="gPick">📁 اختيار المجلد ورفعه</button><span id="gUp" style="font-size:13px;color:var(--mut)"></span></div>' +
      '<div id="gBar" hidden style="height:10px;background:#f1ead8;border-radius:8px;overflow:hidden;margin-top:8px"><i style="display:block;height:100%;width:0;background:linear-gradient(90deg,var(--gold),var(--gold2))"></i></div></div></div>' +
      '<div class="box" id="gPR" style="margin-bottom:16px"></div>' +

      '<div class="box" style="margin-bottom:16px"><h3>المسموح لهم بالدخول</h3>' +
      '<form id="gAdd" class="pf"><label>الاسم<input id="gName" required maxlength="120" placeholder="مثال: د. أحمد محمد"></label>' +
      '<label>رمز الدخول<input id="gCode" required minlength="4" maxlength="40" dir="ltr" placeholder="اكتب الرمز (4 أحرف على الأقل)"></label>' +
      '<label>ملاحظة (اختياري)<input id="gNote" maxlength="200" placeholder="الجهة أو الصفة"></label>' +
      '<div class="ra"><button type="button" class="btn ghost sm" id="gGen" title="يملأ خانة الرمز برمز عشوائي يمكنك تعديله">اقتراح رمز</button><button class="btn sm">إضافة</button></div></form>' +
      '<div class="box" style="margin:12px 0;background:#fff"><h3>📥 استيراد من ملف Excel</h3>' +
      '<p style="font-size:14px;margin:0 0 8px">ملف فيه ثلاثة أعمدة بعناوين: <b>الاسم</b> · <b>رمز الدخول</b> · <b>ملاحظة</b> (اختيارية). الاسم الموجود مسبقاً يُحدَّث رمزه وملاحظته، والجديد يُضاف. تُعرض معاينة قبل الحفظ.</p>' +
      '<input type="file" id="gXls" accept=".xlsx,.xls,.csv" hidden><div class="ra"><button type="button" class="btn sm" id="gXlsPick">📂 اختيار ملف Excel</button>' +
      '<button type="button" class="btn ghost sm" id="gXlsTpl">⬇ نموذج فارغ</button><button type="button" class="btn ghost sm" id="gXlsOut">⬇ تصدير القائمة الحالية</button></div>' +
      '<div id="gImp"></div></div>' +
      '<div class="tw-m"><table class="gt rcm"><thead><tr><th>الاسم</th><th>الرمز</th><th>الحالة</th><th>آخر دخول</th><th>دخول</th><th>تنزيلات</th><th></th></tr></thead><tbody>' +
      (data.users || []).map(u => '<tr data-id="' + e(u.id) + '"><td class="rcm-t"><b>' + e(u.name) + '</b>' + (u.note ? '<div style="font-size:12.5px;color:var(--mut)">' + e(u.note) + '</div>' : '') + '</td>' +
        '<td data-l="الرمز"><span dir="ltr" style="font-family:monospace;font-weight:700">' + e(u.code) + '</span></td>' +
        '<td data-l="الحالة">' + (u.active ? '<span style="color:#15803d">مفعّل</span>' : '<span style="color:#b42626">موقوف</span>') + '</td>' +
        '<td data-l="آخر دخول">' + fmt(u.last_login) + '</td><td data-l="دخول">' + (u.logins || 0) + '</td><td data-l="تنزيلات">' + (u.downloads || 0) + '</td>' +
        '<td class="rcm-a"><button class="btn ghost sm" data-a="copy">نسخ الدعوة</button> <button class="btn ghost sm" data-a="edit">تعديل</button> ' +
        '<button class="btn ghost sm" data-a="toggle">' + (u.active ? 'إيقاف' : 'تفعيل') + '</button> <button class="btn ghost sm" data-a="log">النشاط</button> <button class="btn ghost sm" data-a="del">حذف</button></td></tr>').join('') +
      ((data.users || []).length ? '' : '<tr><td colspan="7" style="text-align:center;color:var(--mut)">لا يوجد مستخدمون بعد — أضف اسماً ورمزاً أعلاه أو استورد ملف Excel.</td></tr>') +
      '</tbody></table></div></div>' +

      '<div class="box"><h3>سجل الدخول والنشاط</h3>' +
      '<div class="ra" style="flex-wrap:wrap;gap:8px;margin-bottom:10px">' +
      '<select id="fU"><option value="">كل المستخدمين</option>' + (data.users || []).map(u => '<option value="' + e(u.id) + '">' + e(u.name) + '</option>').join('') + '</select>' +
      '<select id="fA"><option value="">كل الأنشطة</option>' + Object.entries(ACTIONS).map(([k, v]) => '<option value="' + k + '">' + v + '</option>').join('') + '</select>' +
      '<label style="font-size:13px">من <input type="date" id="fF"></label><label style="font-size:13px">إلى <input type="date" id="fT"></label>' +
      '<button class="btn sm" id="fGo">عرض</button><button class="btn ghost sm" id="fCsv">⬇ تصدير CSV</button>' +
      '<span style="flex:1"></span><button class="btn ghost sm" id="fMode"></button><button class="btn ghost sm" id="fOpen">⊞ فرد الكل</button><button class="btn ghost sm" id="fClose">⊟ دمج الكل</button></div><div id="gLog"><div class="loading"><div class="spin"></div>جارٍ تحميل السجل…</div></div></div>' +
      '<p style="color:var(--mut);font-size:13px;margin-top:10px">متصل باسم <span dir="ltr">' + e(email) + '</span></p>';

    q('#gGen').onclick = () => { q('#gCode').value = genCode(); };
    q('#gVis').onclick = async () => { try { await rpc('portal_set_visible', { p_visible: !data.visible }); say(data.visible ? 'أُخفيت البوابة' : 'أصبحت البوابة ظاهرة'); open(); } catch (x) { say('تعذر: ' + x.message); } };
    q('#gAdd').onsubmit = async ev => {
      ev.preventDefault();
      try { await rpc('portal_user_save', { p_id: null, p_name: q('#gName').value, p_code: q('#gCode').value, p_active: true, p_note: q('#gNote').value || null }); say('أُضيف ✓'); open(); }
      catch (x) { say(/duplicate|unique/i.test(x.message) ? 'هذا الرمز مستخدم لشخص آخر — اختر رمزاً مختلفاً' : 'تعذر: ' + x.message); }
    };
    body().querySelectorAll('tr[data-id] button').forEach(b => b.onclick = () => userAction(b.dataset.a, (data.users || []).find(u => u.id === b.closest('tr').dataset.id)));
    q('#gPick').onclick = () => q('#gDir').click();
    q('#gDir').onchange = ev => upload([...ev.target.files]);
    q('#gXlsPick').onclick = () => q('#gXls').click();
    q('#gXls').onchange = ev => { const f = ev.target.files[0]; ev.target.value = ''; if (f) importFile(f); };
    q('#gXlsTpl').onclick = () => writeXlsx([['الاسم', 'رمز الدخول', 'ملاحظة']], 'نموذج المسموح لهم بالدخول.xlsx');
    q('#gXlsOut').onclick = () => writeXlsx([['الاسم', 'رمز الدخول', 'ملاحظة', 'الحالة', 'آخر دخول']].concat((data.users || []).map(u => [u.name, u.code, u.note || '', u.active ? 'مفعّل' : 'موقوف', u.last_login ? fmt(u.last_login) : ''])), 'المسموح لهم بالدخول.xlsx');
    q('#fGo').onclick = loadLog; q('#fCsv').onclick = csv;
    q('#fMode').onclick = () => { logMode = logMode === 'group' ? 'flat' : 'group'; try { localStorage.setItem('mk-portal-logmode', logMode); } catch (x) {} drawLog(); };
    q('#fOpen').onclick = () => { rows.forEach(r => openGroups.add(gid(r))); drawLog(); };
    q('#fClose').onclick = () => { openGroups.clear(); drawLog(); };
    loadLog();
    portalItems();
  }

  /* ---------- البرامج والتقارير المعروضة في البوابة ----------
     تُحفظ في portal-settings.json بالمخزن نفسه، فلا تتأثر بإعادة رفع مجلد البرامج (الذي يستبدل content.json). */
  let cfg = null;
  async function readJson(key) {
    const { data: d, error } = await client().storage.from(BUCKET).createSignedUrl(key, 120);
    if (error) return null;
    const r = await fetch(d.signedUrl, { cache: 'no-store' }); return r.ok ? r.json() : null;
  }
  async function saveCfg() {
    const { error } = await client().storage.from(BUCKET).upload('portal-settings.json', new Blob([JSON.stringify(cfg, null, 1)], { type: 'application/json' }), { upsert: true, contentType: 'application/json', cacheControl: '0' });
    if (error) throw new Error(error.message);
  }
  const putHtml = (key, file) => client().storage.from(BUCKET).upload(key, file, { upsert: true, contentType: 'text/html;charset=utf-8', cacheControl: '0' });
  async function portalItems() {
    const box = q('#gPR'); if (!box) return;
    box.innerHTML = '<h3>📚 البرامج والتقارير في البوابة</h3><div class="loading"><div class="spin"></div>جارٍ التحميل…</div>';
    let content = null;
    try { content = await readJson('content.json'); } catch (x) {}
    try { cfg = await readJson('portal-settings.json'); } catch (x) { cfg = null; }
    cfg = Object.assign({ hidden: [], reports: [] }, cfg || {});
    const progs = (content && content.programs) || [];
    const row = '<div class="ra" style="justify-content:space-between;border-top:1px solid var(--line);padding:8px 0;gap:8px;flex-wrap:wrap">';
    box.innerHTML = '<h3>📚 البرامج والتقارير في البوابة</h3>' +
      '<p style="font-size:14px;color:var(--mut);margin-top:0">الحذف من البوابة يخفي البرنامج عن الزوار ولا يمسح ملفاته، ويمكن إرجاعه. إعادة رفع مجلد البرامج لا تُرجع ما حذفته ولا تمسح التقارير.</p>' +
      '<h4 style="margin:10px 0 6px">البرامج</h4>' + (progs.length ? progs.map(p => { const off = cfg.hidden.includes(p.id);
        return row + '<span><b' + (off ? ' style="text-decoration:line-through;color:var(--mut)"' : '') + '>' + e(p.name) + '</b> ' +
          (off ? '<span class="chip" style="background:#fde5e1;color:#8a2e22">محذوف من البوابة</span>' : '<span class="chip" style="background:#d9f0ec;color:#17747C">ظاهر</span>') + '</span>' +
          '<button class="btn ghost sm" data-pp="' + e(p.id) + '">' + (off ? '↩ إرجاعه للبوابة' : '🗑️ حذف من البوابة') + '</button></div>'; }).join('') : '<p style="color:var(--mut)">لم يُرفع محتوى البرامج بعد.</p>') +
      '<h4 style="margin:16px 0 6px">التقارير</h4>' + (cfg.reports.length ? cfg.reports.map((r, i) =>
        row + '<span><b>' + e(r.title) + '</b> <small style="color:var(--mut)">· آخر تحديث ' + fmt(r.updated) + '</small></span>' +
        '<span class="ra" style="gap:6px"><button class="btn ghost sm" data-re="' + i + '">🎨 الاسم والشكل</button><button class="btn ghost sm" data-rv="' + i + '">فتح</button><button class="btn ghost sm" data-ru="' + i + '">استبدال الملف</button><button class="btn ghost sm" data-rd="' + i + '">حذف</button></span></div>').join('') : '<p style="color:var(--mut)">لا توجد تقارير بعد.</p>') +
      '<div class="ra" style="margin-top:12px;gap:8px;flex-wrap:wrap"><button class="btn sm" id="gMirsad">🌾 نشر / تحديث «مرصد الخريج الزراعي» في البوابة</button><small style="color:var(--mut)">يأخذ أحدث نسخة من الموقع (admin/agri-jobs) ويضعها في البوابة باسمها وألوانها.</small></div><div id="gRE"></div>' +
      '<form id="gRep" class="pf" style="margin-top:12px"><label>عنوان التقرير<input id="gRT" required maxlength="120" placeholder="مثال: وظائف خريجي كليات الزراعة في مصر"></label>' +
      '<label>ملف التقرير (HTML)<input type="file" id="gRF" accept=".html,.htm" required></label><div class="ra"><button class="btn sm">➕ إضافة التقرير</button></div></form>' +
      '<input type="file" id="gRU" accept=".html,.htm" hidden>';
    const save = async (msg) => { try { await saveCfg(); say(msg); } catch (x) { say('تعذر الحفظ: ' + x.message); } portalItems(); };
    box.querySelectorAll('[data-pp]').forEach(b => b.onclick = () => {
      const id = b.dataset.pp, p = progs.find(x => x.id === id), off = cfg.hidden.includes(id);
      if (!confirm(off ? 'إرجاع «' + p.name + '» للبوابة؟' : 'حذف «' + p.name + '» من البوابة؟\n\nمش هيظهر للزوار، وملفاته هتفضل محفوظة ويمكن إرجاعه من هنا.')) return;
      cfg.hidden = off ? cfg.hidden.filter(x => x !== id) : cfg.hidden.concat(id);
      save(off ? 'رجع البرنامج للبوابة ✓' : 'اتحذف البرنامج من البوابة ✓');
    });
    q('#gRep').onsubmit = async ev => {
      ev.preventDefault();
      const f = q('#gRF').files[0], title = q('#gRT').value.trim(); if (!f || !title) return;
      const id = 'r' + Date.now().toString(36), key = 'reports/' + id + '.html';
      const { error } = await putHtml(key, f); if (error) return say('تعذر رفع التقرير: ' + error.message);
      cfg.reports.push({ id, title, file: key, updated: new Date().toISOString() });
      save('أُضيف التقرير ✓');
    };
    box.querySelectorAll('[data-rv]').forEach(b => b.onclick = async () => {
      const r = cfg.reports[+b.dataset.rv], w = window.open('', '_blank');
      try { const { data: d } = await client().storage.from(BUCKET).createSignedUrl(r.file, 120); const t = await (await fetch(d.signedUrl, { cache: 'no-store' })).text();
        w.location = URL.createObjectURL(new Blob([t], { type: 'text/html' })); } catch (x) { if (w) w.close(); say('تعذر فتح التقرير: ' + x.message); }
    });
    /* مرصد الخريج الزراعي: نشر أو تحديث بضغطة */
    const MIRSAD = { key: 'mirsad', title: 'مرصد الخريج الزراعي', subtitle: 'من المدرّج إلى سوق العمل — الكليات والخريجون والوظائف', icon: '🌾',
      colors: ['#0f766e', '#84cc16'], chips: ['📊 تقرير تفاعلي', '🎓 31 كلية ومعهدًا', '🏭 48 إعلانًا', '🏛️ 7 جهات حكومية', '🖼️ 15 صورة'] };
    q('#gMirsad').onclick = async () => {
      let ex = cfg.reports.find(r => r.key === 'mirsad') || cfg.reports.find(r => /خريج/.test(r.title));
      if (!confirm(ex ? 'تحديث التقرير «' + ex.title + '» بأحدث نسخة من «مرصد الخريج الزراعي» وتغيير اسمه وشكله؟' : 'إضافة «مرصد الخريج الزراعي» إلى البوابة؟')) return;
      try {
        const res = await fetch('agri-jobs/index.html?v=' + Date.now(), { cache: 'no-store' });
        if (!res.ok) throw new Error('تعذر جلب الملف من الموقع (' + res.status + ')');
        const blob = new Blob([await res.text()], { type: 'text/html' });
        if (!ex) { const id = 'r' + Date.now().toString(36); ex = { id, file: 'reports/' + id + '.html' }; cfg.reports.push(ex); }
        const { error } = await putHtml(ex.file, blob); if (error) throw new Error(error.message);
        Object.assign(ex, MIRSAD, { updated: new Date().toISOString() });
        save('اتنشر «مرصد الخريج الزراعي» في البوابة ✓');
      } catch (x) { say('تعذر النشر: ' + x.message); }
    };
    /* تعديل الاسم والوصف والأيقونة والألوان لأي تقرير */
    const PAL = [['#0f766e', '#84cc16', 'أخضر'], ['#7c3aed', '#db2777', 'بنفسجي'], ['#1d4ed8', '#06b6d4', 'أزرق'], ['#c2410c', '#f59e0b', 'برتقالي'], ['#be123c', '#fb7185', 'وردي'], ['#123e35', '#14836d', 'الافتراضي']];
    box.querySelectorAll('[data-re]').forEach(b => b.onclick = () => {
      const r = cfg.reports[+b.dataset.re], cur = (r.colors || []).join();
      q('#gRE').innerHTML = '<form class="pf" id="gREf" style="margin-top:10px;border:1px solid var(--line);border-radius:14px;padding:12px">' +
        '<label>اسم التقرير<input id="eT" required maxlength="120" value="' + e(r.title) + '"></label>' +
        '<label>سطر وصفي تحت الاسم<input id="eS" maxlength="140" value="' + e(r.subtitle || '') + '" placeholder="مثال: من المدرّج إلى سوق العمل"></label>' +
        '<label>أيقونة (رمز تعبيري)<input id="eI" maxlength="4" value="' + e(r.icon || '📊') + '"></label>' +
        '<label>الألوان<span class="ra" style="gap:6px;flex-wrap:wrap">' + PAL.map((c, k) => '<label style="display:inline-flex;gap:4px;align-items:center"><input type="radio" name="eC" value="' + k + '"' + (cur === c[0] + ',' + c[1] ? ' checked' : '') + '><span style="display:inline-block;width:46px;height:18px;border-radius:9px;background:linear-gradient(90deg,' + c[0] + ',' + c[1] + ')"></span>' + c[2] + '</label>').join('') + '</span></label>' +
        '<div class="ra"><button class="btn sm">💾 حفظ</button><button type="button" class="btn ghost sm" id="eX">إلغاء</button></div></form>';
      q('#eX').onclick = () => { q('#gRE').innerHTML = ''; };
      q('#gREf').onsubmit = ev => { ev.preventDefault();
        r.title = q('#eT').value.trim() || r.title; r.subtitle = q('#eS').value.trim(); r.icon = q('#eI').value.trim() || '📊';
        const k = (q('input[name=eC]:checked') || {}).value; if (k != null) r.colors = PAL[+k].slice(0, 2);
        save('اتحفظ شكل التقرير ✓'); };
      q('#gRE').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    let repl = -1;
    box.querySelectorAll('[data-ru]').forEach(b => b.onclick = () => { repl = +b.dataset.ru; q('#gRU').click(); });
    q('#gRU').onchange = async ev => {
      const f = ev.target.files[0]; ev.target.value = ''; const r = cfg.reports[repl]; if (!f || !r) return;
      if (!confirm('استبدال ملف «' + r.title + '» بالملف ' + f.name + '؟')) return;
      const { error } = await putHtml(r.file, f); if (error) return say('تعذر الرفع: ' + error.message);
      r.updated = new Date().toISOString(); save('اتحدّث التقرير ✓');
    };
    box.querySelectorAll('[data-rd]').forEach(b => b.onclick = async () => {
      const i = +b.dataset.rd, r = cfg.reports[i];
      if (!confirm('حذف التقرير «' + r.title + '» نهائياً؟\n\nالملف هيتمسح من المخزن ومفيش رجوع فيه.')) return;
      await client().storage.from(BUCKET).remove([r.file]);
      cfg.reports.splice(i, 1); save('اتحذف التقرير ✓');
    });
  }

  /* ---------- الاستيراد من Excel ---------- */
  let xlsxLib = null;
  function loadXlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (xlsxLib) return xlsxLib;
    xlsxLib = new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      s.onload = () => ok(window.XLSX); s.onerror = () => { xlsxLib = null; no(new Error('تعذر تحميل قارئ ملفات Excel. تحقق من الإنترنت.')); };
      document.head.appendChild(s);
    });
    return xlsxLib;
  }
  async function writeXlsx(rows, name) {
    try {
      const X = await loadXlsx();
      const ws = X.utils.aoa_to_sheet(rows); ws['!cols'] = rows[0].map((h, i) => ({ wch: i === 0 ? 30 : i === 2 ? 30 : 18 }));
      ws['!views'] = [{ RTL: true }];
      const wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
      X.utils.book_append_sheet(wb, ws, 'المسموح لهم');
      X.writeFile(wb, name);
    } catch (x) { say(x.message); }
  }
  const norm = s => String(s == null ? '' : s).replace(/[‏‎ ]/g, ' ').replace(/\s+/g, ' ').trim();
  const nkey = s => norm(s).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
  async function importFile(file) {
    const box = q('#gImp');
    box.innerHTML = '<div class="loading"><div class="spin"></div>جارٍ قراءة الملف…</div>';
    try {
      const X = await loadXlsx();
      const wb = X.read(await file.arrayBuffer(), { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const grid = X.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' }).filter(r => r.some(c => norm(c)));
      if (!grid.length) throw new Error('الملف فارغ.');
      // تحديد الأعمدة من صف العناوين (أو أ=الاسم، ب=الرمز، ج=ملاحظة إن لم توجد عناوين)
      const head = grid[0].map(nkey);
      const find = re => head.findIndex(h => re.test(h));
      let cN = find(/^(الاسم|اسم|الاسم الكامل|name)$/), cC = find(/(رمز|الرمز|كود|code)/), cT = find(/(ملاحظ|note|الجهه|الصفه)/);
      let rows = grid;
      if (cN >= 0 && cC >= 0) rows = grid.slice(1); else { cN = 0; cC = 1; cT = 2; }
      const existing = data.users || [];
      const byName = new Map(existing.map(u => [nkey(u.name), u]));
      const byCode = new Map(existing.map(u => [norm(u.code), u]));
      const seenCode = new Map(), seenName = new Set();
      const plan = rows.map((r, i) => {
        const name = norm(r[cN]), code = norm(r[cC]), note = cT >= 0 ? norm(r[cT]) : '';
        const it = { line: i + (rows === grid ? 1 : 2), name, code, note };
        if (!name) return Object.assign(it, { st: 'err', msg: 'الاسم فارغ' });
        if (name.length > 120) return Object.assign(it, { st: 'err', msg: 'الاسم أطول من 120 حرفاً' });
        if (!code) return Object.assign(it, { st: 'err', msg: 'رمز الدخول فارغ' });
        if (code.length < 4 || code.length > 40) return Object.assign(it, { st: 'err', msg: 'الرمز يجب أن يكون من 4 إلى 40 حرفاً' });
        if (seenName.has(nkey(name))) return Object.assign(it, { st: 'err', msg: 'الاسم مكرر في الملف' });
        if (seenCode.has(code)) return Object.assign(it, { st: 'err', msg: 'الرمز مكرر في الملف (السطر ' + seenCode.get(code) + ')' });
        seenName.add(nkey(name)); seenCode.set(code, it.line);
        const old = byName.get(nkey(name)), owner = byCode.get(code);
        if (owner && (!old || owner.id !== old.id)) return Object.assign(it, { st: 'err', msg: 'الرمز مستخدم لـ «' + owner.name + '»' });
        if (old) {
          if (norm(old.code) === code && norm(old.note) === note) return Object.assign(it, { st: 'same', msg: 'بدون تغيير', user: old });
          return Object.assign(it, { st: 'upd', msg: 'تحديث' + (norm(old.code) !== code ? ' الرمز' : '') + (norm(old.note) !== note ? ' والملاحظة' : ''), user: old });
        }
        return Object.assign(it, { st: 'new', msg: 'إضافة' });
      });
      showPlan(plan, file.name);
    } catch (x) { box.innerHTML = '<div class="err">تعذرت قراءة الملف: ' + e(x.message) + '</div>'; }
  }
  function showPlan(plan, fname) {
    const n = k => plan.filter(p => p.st === k).length, todo = plan.filter(p => p.st === 'new' || p.st === 'upd');
    const col = { new: '#15803d', upd: '#a16207', same: '#64748b', err: '#b42626' };
    q('#gImp').innerHTML = '<p style="margin:10px 0 6px"><b>' + e(fname) + '</b>: ' + plan.length + ' سطراً — ' +
      '<span style="color:' + col.new + '">إضافة ' + n('new') + '</span> · <span style="color:' + col.upd + '">تحديث ' + n('upd') + '</span> · ' +
      '<span style="color:' + col.same + '">بدون تغيير ' + n('same') + '</span> · <span style="color:' + col.err + '">أخطاء ' + n('err') + '</span></p>' +
      '<div style="overflow-x:auto;max-height:340px"><table class="gt"><thead><tr><th>السطر</th><th>الاسم</th><th>رمز الدخول</th><th>ملاحظة</th><th>الإجراء</th></tr></thead><tbody>' +
      plan.map(p => '<tr><td>' + p.line + '</td><td>' + e(p.name) + '</td><td dir="ltr" style="font-family:monospace">' + e(p.code) + '</td><td>' + e(p.note) + '</td>' +
        '<td style="color:' + col[p.st] + ';font-weight:700">' + e(p.msg) + '</td></tr>').join('') + '</tbody></table></div>' +
      (n('err') ? '<p style="font-size:13px;color:#b42626">السطور التي بها أخطاء لن تُحفظ. صحّحها في الملف ثم اختره مرة أخرى، أو نفّذ الباقي.</p>' : '') +
      '<div class="ra" style="margin-top:8px"><button class="btn sm" id="gImpGo"' + (todo.length ? '' : ' disabled') + '>حفظ (' + todo.length + ')</button>' +
      '<button class="btn ghost sm" id="gImpNo">إلغاء</button><span id="gImpSt" style="font-size:13px;color:var(--mut)"></span></div>';
    q('#gImpNo').onclick = () => { q('#gImp').innerHTML = ''; };
    q('#gImpGo').onclick = async () => {
      const b = q('#gImpGo'); b.disabled = true; let ok = 0; const bad = [];
      for (const p of todo) {
        try {
          await rpc('portal_user_save', { p_id: p.user ? p.user.id : null, p_name: p.name, p_code: p.code, p_active: p.user ? p.user.active : true, p_note: p.note || null });
          ok++; q('#gImpSt').textContent = ok + ' / ' + todo.length;
        } catch (x) { bad.push('السطر ' + p.line + ': ' + (/duplicate|unique/i.test(x.message) ? 'الرمز مستخدم لشخص آخر' : x.message)); }
      }
      say('حُفظ ' + ok + ' من ' + todo.length);
      if (bad.length) alert('لم تُحفظ هذه السطور:\n' + bad.join('\n'));
      open();
    };
  }

  async function userAction(a, u) {
    if (!u) return;
    try {
      if (a === 'copy') {
        const url = location.origin + location.pathname.replace(/admin\/?(index\.html)?$/, '') + 'programs/';
        await navigator.clipboard.writeText('السلام عليكم ' + u.name + '،\nيمكنك الاطلاع على برامج الدراسات العليا من «بوابة البرامج»:\n' + url + '\nرمز الدخول: ' + u.code);
        say('نُسخت رسالة الدعوة');
      } else if (a === 'edit') {
        const name = prompt('الاسم:', u.name); if (name == null) return;
        const code = prompt('رمز الدخول:', u.code); if (code == null) return;
        const note = prompt('ملاحظة:', u.note || ''); if (note == null) return;
        await rpc('portal_user_save', { p_id: u.id, p_name: name, p_code: code, p_active: u.active, p_note: note || null }); say('حُفظ ✓'); open();
      } else if (a === 'toggle') {
        await rpc('portal_user_save', { p_id: u.id, p_name: u.name, p_code: u.code, p_active: !u.active, p_note: u.note }); say(u.active ? 'أُوقف' : 'فُعّل'); open();
      } else if (a === 'del') {
        if (!confirm('حذف «' + u.name + '» نهائياً من قائمة المسموح لهم؟ يبقى نشاطه السابق في السجل.')) return;
        await rpc('portal_user_delete', { p_id: u.id }); say('حُذف'); open();
      } else if (a === 'log') { q('#fU').value = u.id; loadLog(); q('#gLog').scrollIntoView({ behavior: 'smooth' }); }
    } catch (x) { say('تعذر: ' + x.message); }
  }

  let rows = [];
  // عرض السجل: مجمّع لكل مستخدم (قابل للفرد والدمج) أو زمني
  let logMode = 'group'; try { logMode = localStorage.getItem('mk-portal-logmode') || 'group'; } catch (x) {}
  const openGroups = new Set();
  const gid = r => r.user_id || ('anon:' + (r.user_name || ''));
  async function loadLog() {
    const el = q('#gLog'); el.innerHTML = '<div class="loading"><div class="spin"></div>جارٍ تحميل السجل…</div>';
    try {
      const f = q('#fF').value, t = q('#fT').value;
      rows = await rpc('portal_events_list', { p_from: f ? f + 'T00:00:00' : null, p_to: t ? t + 'T23:59:59' : null, p_user: q('#fU').value || null, p_action: q('#fA').value || null, p_limit: 5000 }) || [];
      if (q('#fU').value) openGroups.add(q('#fU').value);
      drawLog();
    } catch (x) { el.innerHTML = '<div class="err">' + e(x.message) + '</div>'; }
  }
  const evRow = (r, withUser) => '<tr' + (r.action === 'login' ? ' style="font-weight:700"' : r.action === 'login_failed' ? ' style="color:#b42626"' : '') + '><td style="white-space:nowrap">' + fmt(r.at) + '</td>' +
    (withUser ? '<td>' + e(r.user_name || '—') + '</td>' : '') + '<td>' + e(ACTIONS[r.action] || r.action) + '</td>' +
    '<td>' + e(itemName(r.item)) + '</td><td style="font-size:12px;color:var(--mut)">' + e(device(r.user_agent)) + '</td></tr>';
  function drawLog() {
    const el = q('#gLog'), mb = q('#fMode');
    if (mb) mb.textContent = logMode === 'group' ? '☰ عرض زمني' : '👤 عرض لكل مستخدم';
    if (q('#fOpen')) { q('#fOpen').hidden = logMode !== 'group'; q('#fClose').hidden = logMode !== 'group'; }
    if (!rows.length) { el.innerHTML = '<div class="empty-st">لا يوجد نشاط بعد</div>'; return; }
    const foot = '<p style="font-size:13px;color:var(--mut)">' + rows.length + ' سجلاً</p>';
    if (logMode === 'flat') {
      el.innerHTML = '<div style="overflow-x:auto;max-height:560px"><table class="gt"><thead><tr><th>الوقت</th><th>المستخدم</th><th>النشاط</th><th>العنصر</th><th>الجهاز</th></tr></thead><tbody>' +
        rows.map(r => evRow(r, true)).join('') + '</tbody></table></div>' + foot;
      return;
    }
    const groups = new Map();
    rows.forEach(r => { const k = gid(r); if (!groups.has(k)) groups.set(k, { name: r.user_name || 'محاولات دخول بدون اسم', anon: !r.user_id, list: [] }); groups.get(k).list.push(r); });
    const cnt = (l, a) => l.filter(r => r.action === a).length;
    el.innerHTML = '<div style="overflow-x:auto"><table class="gt"><thead><tr><th style="width:34px"></th><th>المستخدم</th><th>آخر نشاط</th><th>دخول</th><th>مشاهدات</th><th>مقررات</th><th>تنزيلات</th><th>كل الأنشطة</th></tr></thead><tbody>' +
      [...groups.entries()].map(([k, g]) => {
        const op = openGroups.has(k), l = g.list;
        return '<tr class="lgH" data-g="' + e(k) + '" style="cursor:pointer;background:' + (op ? '#f6efd9' : '') + '"><td style="font-size:18px;color:var(--navy)">' + (op ? '▾' : '▸') + '</td>' +
          '<td><b' + (g.anon ? ' style="color:#b42626"' : '') + '>' + e(g.name) + '</b></td><td style="white-space:nowrap">' + fmt(l[0].at) + '</td>' +
          '<td>' + (g.anon ? cnt(l, 'login_failed') + ' فاشلة' : cnt(l, 'login')) + '</td><td>' + (cnt(l, 'view') + cnt(l, 'view_presentation')) + '</td><td>' + cnt(l, 'open_course') + '</td>' +
          '<td>' + (cnt(l, 'download') + cnt(l, 'open_file')) + '</td><td>' + l.length + '</td></tr>' +
          (op ? '<tr><td></td><td colspan="7" style="padding:4px 0 12px"><table class="gt" style="font-size:13.5px"><thead><tr><th>الوقت</th><th>النشاط</th><th>العنصر</th><th>الجهاز</th></tr></thead><tbody>' +
            l.map(r => evRow(r, false)).join('') + '</tbody></table></td></tr>' : '');
      }).join('') + '</tbody></table></div>' + foot + '<p style="font-size:12.5px;color:var(--mut)">اضغط على اسم المستخدم لفرد نشاطه أو دمجه.</p>';
    el.querySelectorAll('tr.lgH').forEach(tr => tr.onclick = () => { const k = tr.dataset.g; openGroups.has(k) ? openGroups.delete(k) : openGroups.add(k); drawLog(); });
  }
  const device = ua => !ua ? '' : /iPhone|Android/i.test(ua) ? 'هاتف' : /iPad|Tablet/i.test(ua) ? 'جهاز لوحي' : 'حاسب';
  function csv() {
    if (!rows.length) return say('لا توجد سجلات');
    const line = a => a.map(v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(',');
    const txt = '﻿' + [line(['الوقت', 'المستخدم', 'النشاط', 'العنصر', 'التفاصيل', 'المتصفح'])].concat(rows.map(r => line([new Date(r.at).toISOString(), r.user_name, ACTIONS[r.action] || r.action, itemName(r.item), r.detail ? JSON.stringify(r.detail) : '', r.user_agent]))).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv' })); a.download = 'portal-activity-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
  }

  async function upload(files) {
    files = files.filter(f => !/(^|\/)\./.test(f.webkitRelativePath || f.name));
    if (!files.length) return;
    const keyOf = f => (f.webkitRelativePath || f.name).split('/').slice(1).join('/');
    if (!files.some(f => keyOf(f) === 'content.json')) return say('هذا ليس مجلد «بوابة البرامج - ملفات الرفع» (لا يحتوي content.json)');
    if (!confirm('رفع ' + files.length + ' ملفاً إلى المخزن الخاص؟ تُستبدل الملفات الموجودة بالأسماء نفسها.')) return;
    const bar = q('#gBar'), fill = bar.querySelector('i'), lab = q('#gUp'); bar.hidden = false;
    const type = k => ({ pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', json: 'application/json' }[k.split('.').pop()] || 'application/octet-stream');
    let done = 0, failed = [];
    const queue = files.slice(); const worker = async () => {
      while (queue.length) {
        const f = queue.shift(), key = keyOf(f);
        const { error } = await client().storage.from(BUCKET).upload(key, f, { upsert: true, contentType: type(key), cacheControl: '300' });
        if (error) failed.push(key + ': ' + error.message);
        done++; fill.style.width = (done / files.length * 100) + '%'; lab.textContent = done + ' / ' + files.length;
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    lab.textContent = failed.length ? ('اكتمل مع ' + failed.length + ' خطأ') : ('✓ رُفعت ' + done + ' ملفاً');
    if (failed.length) alert('لم تُرفع هذه الملفات:\n' + failed.slice(0, 15).join('\n'));
    titles = {}; await loadTitles(); portalItems();
  }

  /* محاكاة محلية للاختبار (localhost + ?mock فقط) */
  function mockClient() {
    const users = [{ id: 'u1', name: 'د. أحمد محمد', code: 'AB7K-Q2XM', active: true, note: 'عضو لجنة', created_at: new Date().toISOString(), last_login: new Date().toISOString(), logins: 3, downloads: 5 }];
    let visible = false;
    const t = m => new Date(Date.now() - m * 60e3).toISOString();
    const ev = [{ at: t(1), user_id: 'u1', user_name: 'د. أحمد محمد', action: 'download', item: 'agri/courses/master/MC01.pdf' },
                { at: t(3), user_id: 'u2', user_name: 'م. سارة علي', action: 'view_presentation', item: 'proj/deck.pdf' },
                { at: t(4), user_id: 'u2', user_name: 'م. سارة علي', action: 'login', item: null, user_agent: 'Mozilla Android' },
                { at: t(9), user_id: 'u1', user_name: 'د. أحمد محمد', action: 'open_course', item: 'agri/MC01' },
                { at: t(10), user_id: 'u1', user_name: 'د. أحمد محمد', action: 'view', item: 'agri/courses' },
                { at: t(11), user_id: 'u1', user_name: 'د. أحمد محمد', action: 'login', item: null, user_agent: 'Mozilla Windows' },
                { at: t(30), user_id: null, user_name: null, action: 'login_failed', item: null, user_agent: 'Mozilla iPhone' }];
    const api = {
      is_app_owner: () => true,
      portal_admin_get: () => ({ visible, users, stats: { logins_today: 1, downloads_total: 5, failed_today: 1, active_sessions: 1 } }),
      portal_set_visible: a => (visible = a.p_visible),
      portal_user_save: a => { if (a.p_id) Object.assign(users.find(u => u.id === a.p_id), { name: a.p_name, code: a.p_code, active: a.p_active, note: a.p_note }); else users.unshift({ id: 'u' + Date.now(), name: a.p_name, code: a.p_code, active: true, note: a.p_note, created_at: new Date().toISOString(), logins: 0, downloads: 0 }); return 'ok'; },
      portal_user_delete: a => { users.splice(users.findIndex(u => u.id === a.p_id), 1); return true; },
      portal_events_list: () => ev,
    };
    return { auth: { getSession: async () => ({ data: { session: { user: { email: 'mishkatapps@gmail.com' } } } }) },
      rpc: async (n, a) => ({ data: api[n](a || {}), error: null }),
      storage: { from: () => ({ createSignedUrl: async k => ({ data: { signedUrl: '../programs/mock/files/' + k } }), upload: async () => ({ error: null }) }) } };
  }

  window.mkPortal = { open, reload: open };
  // التبويب الافتراضي للوحة هو «بوابة البرامج»
  if (!q('#pG').hidden) setTimeout(open, 0);
  let back = false; try { back = sessionStorage.getItem(FLAG) === '1'; sessionStorage.removeItem(FLAG); } catch (x) {}
  // بعد العودة من Google يتولى تبويب السعر استلام الجلسة أولاً، ثم نفتح تبويب البوابة
  if (back) { const t = document.querySelector('.tab[data-tab="g"]'); if (t) setTimeout(() => t.click(), 1500); }
})();
