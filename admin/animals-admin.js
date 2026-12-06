/* ===== «حيوانات فرحة»: السعر والاشتراكات (شهري أو سنوي، وأطول مدة سنة) والسماح لحسابات Google (الجداول في animals/supabase/animals.sql بمشروع اللعبة) ===== */
(function () {
  const SB_URL = 'https://uakmtakkctlkjvuityug.supabase.co';
  const FLAG = 'mk-open-animals';
  const q = s => document.querySelector(s);
  const body = () => q('#aBody');
  let sb = null, busy = false, rows = [], filter = '', msgs = [], msgErr = '', showAll = false;

  // مفتاح التخزين نفسه الذي يستخدمه تبويب «سعر ميزانية البيت»: دخول واحد يكفي للتبويبين
  function client() {
    if (!sb) {
      if (!window.supabase || !window.supabase.createClient) throw new Error('تعذر تحميل مكتبة Supabase. تحقق من الإنترنت ثم حدّث الصفحة.');
      const key = (document.documentElement.innerHTML.match(/sb_publishable_[A-Za-z0-9_-]+/) || [])[0];
      sb = window.supabase.createClient(SB_URL, key, { auth: { storageKey: 'mk-admin-budget', persistSession: true, detectSessionInUrl: false, flowType: 'pkce' } });
    }
    return sb;
  }
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
  const today = () => ymd(new Date());
  const fmt = s => s ? new Date(s).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  const loading = t => { body().innerHTML = '<div class="loading"><div class="spin"></div>' + esc(t) + '</div>'; };
  const fail = (m, extra) => { body().innerHTML = '<div class="err">' + esc(m) + '</div>' + (extra || '') + '<p><button class="btn ghost sm" id="aSwitch">تبديل الحساب</button></p>'; const b = q('#aSwitch'); if (b) b.onclick = async () => { await client().auth.signOut(); open(); }; };

  async function open() {
    if (busy) return; busy = true;
    loading('جارٍ الاتصال بقاعدة «حيوانات فرحة»…');
    try {
      const c = client();
      let { data: { session } } = await c.auth.getSession();
      // بعد العودة من Google يُكمل تبويب ميزانية البيت تبادل الرمز؛ ننتظره قليلاً
      for (let i = 0; !session && i < 12 && back; i++) { await new Promise(r => setTimeout(r, 300)); ({ data: { session } } = await c.auth.getSession()); }
      back = false;
      if (!session) return renderLogin();
      const { data: owner, error } = await c.rpc('is_app_owner');
      if (error) return fail('تعذر التحقق من الصلاحية: ' + error.message);
      if (!owner) return fail('الحساب ' + (session.user.email || '') + ' غير مسجّل كصاحب للتطبيق (جدول app_owners).');
      const [{ data: info, error: e1 }, { data: list, error: e2 }] = await Promise.all([
        c.from('animals_pricing').select('*').maybeSingle(), c.rpc('animals_list_accounts')]);
      if (e1 || e2) return fail('تعذرت القراءة: ' + (e1 || e2).message, '<p>إن كانت الرسالة عن جدول أو دالة غير موجودة فشغّل الملف animals/supabase/animals.sql في SQL Editor لهذا المشروع أولاً.</p>');
      rows = list || [];
      // الرسائل وإيصالات الدفع (supabase/animals-messages.sql)؛ إن لم يُشغَّل الملف بعدُ يظهر تنبيه ويعمل الباقي
      const { data: ms, error: e3 } = await c.rpc('animals_list_messages');
      msgs = ms || []; msgErr = e3 ? e3.message : '';
      badge();
      render(info || {}, session.user.email || '');
    } catch (e) { fail(e.message || String(e)); }
    finally { busy = false; }
  }

  function renderLogin() {
    body().innerHTML = '<div class="box" style="max-width:560px"><h3>🐾 حيوانات فرحة</h3>' +
      '<p>سجّل الدخول بحساب Google المسجَّل كصاحب للتطبيق لإدارة السعر والاشتراكات.</p>' +
      '<button class="btn" id="aLogin">تسجيل الدخول</button></div>';
    q('#aLogin').onclick = async () => {
      try { sessionStorage.setItem(FLAG, '1'); } catch (e) {}
      const { error } = await client().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
      if (error) fail('تعذر بدء الدخول: ' + error.message);
    };
  }

  const stateOf = r => {
    const now = Date.now();
    if (r.blocked) return ['موقوف', 'warn'];
    if (r.paid_until && Date.parse(r.paid_until) > now) return ['مشترك', 'pin'];
    if (r.trial_ends_at && Date.parse(r.trial_ends_at) > now) return ['تجربة', 'occ'];
    if (!r.trial_ends_at && !r.paid_until) return ['مضاف (لم يدخل بعد)', ''];
    return ['انتهت التجربة', 'warn'];
  };
  const PLAN = { month: 'شهري', year: 'سنوي' };
  // عدد الشهور (من شهر إلى سنة، وأطول مدة سنة)
  const mWord = n => n >= 12 ? 'سنة' : n === 1 ? 'شهر' : n === 2 ? 'شهران' : n <= 10 ? n + ' شهور' : n + ' شهرًا';
  const mSel = (attr, v) => '<select ' + attr + ' class="aSel">' + Array.from({ length: 12 }, (_, i) => '<option value="' + (i + 1) + '"' + (i + 1 === v ? ' selected' : '') + '>' + mWord(i + 1) + '</option>').join('') + '</select>';
  // ما كتبه اللاعب في الرسالة («3 شهور» أو «سنة» أو «شهريًا»…) → عدد الشهور
  const monthsOf = s => { s = String(s || ''); const d = s.replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).match(/\d+/);
    if (d) return Math.min(12, Math.max(1, +d[0])); if (/سن|year/i.test(s)) return 12; return 1; };
  const ymdOf = s => s ? ymd(new Date(s)) : '';
  const endOf = v => v ? new Date(v + 'T23:59:00').toISOString() : null;
  function css() {
    if (q('#aCss')) return;
    const st = document.createElement('style'); st.id = 'aCss';
    st.textContent = '.aSel{border:1px solid var(--line);border-radius:10px;padding:5px 8px;font:14px Tajawal;background:#fff;color:var(--ink)}' +
      '.pf select{border:1px solid var(--line);border-radius:12px;padding:8px 12px;font:15px Tajawal;background:#fff;color:var(--ink);width:100%}' +
      '#aDlg{border:0;border-radius:18px;padding:22px;width:min(560px,94vw);box-shadow:0 20px 60px rgba(0,0,0,.25);font-family:Tajawal}' +
      '#aDlg::backdrop{background:rgba(20,30,40,.45)}#aDlg h3{margin-top:0}' +
      // كل جزء من التبويب بلون خلفية مختلف: السعر، المعاينة، الرسائل، الحسابات
      '#aBody .grid2>.box:first-child{background:#eef7ec;border-color:#cfe5c9}' +
      '#aBody .grid2>.box:last-child{background:#ecf3fb;border-color:#cbdcef}' +
      '#aBody #aMsgs{background:#fdf3e6;border-color:#f0d9b8}' +
      '#aBody>.box:last-child{background:#f3effa;border-color:#dcd2ee}' +
      '.btn.red{background:#b42626;color:#fff;border-color:#b42626}.aDel{border-top:1px dashed var(--line);margin-top:16px;padding-top:12px}';
    document.head.append(st);
  }

  function render(info, email) {
    css();
    const v = x => esc(x == null ? '' : x);
    body().innerHTML =
      '<div class="grid2"><div class="box"><h3>💰 السعر والاشتراك — حيوانات فرحة</h3>' +
      '<form id="aForm" class="pf">' +
      '<label>الاشتراك الشهري<input type="number" id="aMonth" min="0" step="1" value="' + v(info.month_price) + '" placeholder="فارغ = غير معروض"></label>' +
      '<label>الاشتراك السنوي (أطول مدة)<input type="number" id="aYear" min="0" step="1" value="' + v(info.year_price) + '" placeholder="فارغ = غير معروض"></label>' +
      '<label>العملة<input id="aCur" maxlength="20" value="' + v(info.currency || 'جنيه') + '"></label>' +
      '<label>أيام التجربة المجانية<input type="number" id="aTrial" min="0" max="90" step="1" value="' + v(info.trial_days == null ? 7 : info.trial_days) + '"></label>' +
      '<label>نسبة الخصم %<input type="number" id="aPct" min="0" max="100" step="1" value="' + v(info.discount_percent || 0) + '"></label>' +
      '<label>يبدأ الخصم يوم<input type="date" id="aFrom" value="' + v(info.discount_from) + '"></label>' +
      '<label>وينتهي يوم (شاملاً)<input type="date" id="aTo" value="' + v(info.discount_to) + '"></label>' +
      '<div class="pq wide"><span>اختصارات:</span><button type="button" class="btn ghost sm" data-apct="20">20%</button><button type="button" class="btn ghost sm" data-apct="30">30%</button><button type="button" class="btn ghost sm" data-apct="50">50%</button>' +
      '<button type="button" class="btn ghost sm" id="aWeek">أسبوع يبدأ غداً</button><button type="button" class="btn ghost sm" id="aNone">بلا خصم</button></div>' +
      '<label class="wide">طريقة الدفع (تظهر في اللعبة بعد انتهاء التجربة)<textarea id="aPay" rows="4" maxlength="800" placeholder="حوّل المبلغ عبر InstaPay إلى …، ثم أرسل صورة التحويل وإيميل حسابك إلى mishkatapps@gmail.com.">' + v(info.payment_info) + '</textarea></label>' +
      '<div class="ra wide"><button class="btn" id="aSave">حفظ السعر</button><button type="button" class="btn ghost sm" id="aReload">↻ إعادة التحميل</button></div>' +
      '</form></div>' +
      '<div class="box"><h3>كما يظهر في اللعبة</h3><div id="aPrev"></div><p style="color:var(--mut);font-size:13px;margin-top:14px">' +
      (info.updated_at ? 'آخر تعديل: ' + esc(new Date(info.updated_at).toLocaleString('ar-EG-u-nu-latn')) : '') + '<br>متصل باسم <span dir="ltr">' + esc(email) + '</span></p></div></div>' +

      '<div class="box" id="aMsgs"></div>' +
      '<div class="box"><h3>👥 حسابات Google المسموح لها</h3>' +
      '<form id="aAdd" class="pf"><label>إيميل Google<input id="aEmail" type="email" dir="ltr" required placeholder="name@gmail.com"></label>' +
      '<label>مدة الاشتراك' + mSel('id="aPlan"', 1) + '</label>' +
      '<label>ملاحظة<input id="aNote" maxlength="200" placeholder="مثال: حوّل 50 جنيه يوم …"></label>' +
      '<div class="ra"><button class="btn">السماح بالدخول</button></div></form>' +
      '<div style="margin:12px 0"><input type="search" id="aQ" placeholder="ابحث بالإيميل أو الاسم" style="border:1px solid var(--line);border-radius:12px;padding:8px 12px;font:15px Tajawal;width:min(100%,360px)"> <span id="aCount" style="color:var(--mut)"></span></div>' +
      '<div id="aList" style="overflow-x:auto"></div></div>';

    const f = { month: q('#aMonth'), year: q('#aYear'), cur: q('#aCur'), trial: q('#aTrial'), pct: q('#aPct'), from: q('#aFrom'), to: q('#aTo'), pay: q('#aPay') };
    const num = i => i.value === '' ? null : +i.value;
    const preview = () => {
      const pct = +f.pct.value || 0, from = f.from.value, to = f.to.value, now = today(), cur = esc(f.cur.value.trim() || 'جنيه');
      const on = pct > 0 && from && to && now >= from && now <= to;
      const line = (val, lbl) => val == null ? '' : '<div style="display:flex;justify-content:space-between;border:1px solid var(--line);border-radius:12px;padding:6px 12px;margin:6px 0"><span>' + lbl + '</span><b>' +
        (on ? '<s style="color:var(--mut)">' + val.toLocaleString('en') + '</s> ' : '') + Math.round(on ? val * (1 - pct / 100) : val).toLocaleString('en') + ' ' + cur + '</b></div>';
      const any = num(f.month) != null || num(f.year) != null;
      q('#aPrev').innerHTML = '<p>التجربة المجانية: <b>' + (+f.trial.value || 0) + '</b> أيام من أول دخول.</p>' +
        (on ? '<span class="chip" style="background:#b42626;color:#fff">خصم ' + pct + '% حتى ' + fmt(to + 'T12:00:00') + '</span>' : pct > 0 && from && now < from ? '<span class="chip app">خصم ' + pct + '% يبدأ ' + fmt(from + 'T12:00:00') + '</span>' : '') +
        (any ? line(num(f.month), 'شهرياً') + line(num(f.year), 'سنوياً') : '<p style="color:var(--mut)">لم يُحدَّد سعر بعد.</p>') +
        (f.pay.value.trim() ? '<p style="white-space:pre-line;font-size:14px;border-top:1px dashed var(--line);padding-top:8px">' + esc(f.pay.value.trim()) + '</p>' : '');
    };
    Object.values(f).forEach(i => { i.oninput = preview; });
    const tomorrow = addDays(today(), 1);
    document.querySelectorAll('[data-apct]').forEach(b => { b.onclick = () => { f.pct.value = b.dataset.apct; if (!f.from.value) { f.from.value = tomorrow; f.to.value = addDays(tomorrow, 6); } preview(); }; });
    q('#aWeek').onclick = () => { f.from.value = tomorrow; f.to.value = addDays(tomorrow, 6); preview(); };
    q('#aNone').onclick = () => { f.pct.value = 0; f.from.value = ''; f.to.value = ''; preview(); };
    q('#aReload').onclick = open;
    q('#aForm').onsubmit = async e => {
      e.preventDefault(); const btn = q('#aSave'); btn.disabled = true;
      const { error } = await client().rpc('animals_set_pricing', {
        p_month: num(f.month), p_year: num(f.year), p_currency: f.cur.value,
        p_discount: +f.pct.value || 0, p_from: f.from.value || null, p_to: f.to.value || null, p_payment: f.pay.value, p_trial: +f.trial.value || 0 });
      btn.disabled = false;
      if (error) { alert('لم يُحفظ: ' + error.message); return; }
      toast('حُفظ السعر ✓'); open();
    };
    preview();

    q('#aAdd').onsubmit = async e => {
      e.preventDefault();
      const em = q('#aEmail').value.trim().toLowerCase(), old = rows.find(r => r.email === em) || {};
      await setAcc(old.email ? old : { email: em }, { ...grant(old, +q('#aPlan').value), note: q('#aNote').value || old.note || '' });
    };
    q('#aQ').oninput = e => { filter = e.target.value.trim().toLowerCase(); list(); };
    list();
    messages();
  }

  // اشتراك جديد يبدأ من نهاية الاشتراك الحالي إن كان سارياً، على ألا يتجاوز سنة من اليوم
  function grant(r, months) {
    const base = r.paid_until && Date.parse(r.paid_until) > Date.now() ? new Date(r.paid_until) : new Date();
    base.setMonth(base.getMonth() + months);
    const max = new Date(); max.setFullYear(max.getFullYear() + 1);
    return { plan: months >= 12 ? 'year' : 'month', paid_until: (base > max ? max : base).toISOString() };
  }

  // نافذة تعديل الحساب وحذفه (بتأكيد)
  function edit(r) {
    let d = q('#aDlg'); if (!d) { d = document.createElement('dialog'); d.id = 'aDlg'; document.body.append(d); }
    const max = new Date(); max.setFullYear(max.getFullYear() + 1);
    const nMsg = msgs.filter(m => m.email === r.email).length;
    d.innerHTML = '<h3>✏️ تعديل الحساب</h3><p dir="ltr" style="text-align:end;margin:0 0 12px"><b>' + esc(r.email) + '</b></p>' +
      '<form class="pf" id="eForm">' +
      '<label class="wide">الاسم<input id="eName" maxlength="80" value="' + esc(r.name || '') + '"></label>' +
      '<label>نوع الاشتراك<select id="ePlan"><option value="month"' + (r.plan !== 'year' ? ' selected' : '') + '>شهري</option><option value="year"' + (r.plan === 'year' ? ' selected' : '') + '>سنوي</option></select></label>' +
      '<label>الاشتراك حتى (فارغ = غير مشترك)<input type="date" id="ePaid" max="' + ymd(max) + '" value="' + ymdOf(r.paid_until) + '"></label>' +
      '<label>نهاية التجربة<input type="date" id="eTrial" value="' + ymdOf(r.trial_ends_at) + '"></label>' +
      '<label>خصم خاص بالحساب %<input type="number" id="eDisc" min="0" max="100" step="1" value="' + (+r.discount_percent || 0) + '" placeholder="0 = بلا خصم خاص"></label>' +
      '<label style="display:flex;align-items:center;gap:8px"><input type="checkbox" id="eBlock" style="width:auto"' + (r.blocked ? ' checked' : '') + '> موقوف</label>' +
      '<label class="wide">ملاحظة<input id="eNote" maxlength="200" value="' + esc(r.note || '') + '"></label>' +
      '<div class="ra wide"><button class="btn">حفظ التعديلات</button><button type="button" class="btn ghost sm" id="eCancel">إلغاء</button></div></form>' +
      '<div class="aDel"><b>حذف الحساب</b><p style="color:var(--mut);font-size:13px;margin:4px 0 8px">لو دخل بنفس الإيميل تاني هيبدأ تجربة مجانية جديدة. لمنعه من اللعب استخدم «موقوف» بدل الحذف.</p>' +
      (nMsg ? '<label style="display:flex;gap:6px;align-items:center;font-size:14px"><input type="checkbox" id="eMsgs"> احذف كمان رسائله (' + nMsg + ') وصور إيصالاته</label>' : '') +
      '<button type="button" class="btn red sm" id="eDel" style="margin-top:8px">🗑️ حذف الحساب</button></div>';
    // تاريخ لم يتغير يبقى بساعته كما هو
    const keep = (old, v) => old && ymdOf(old) === v ? old : endOf(v);
    q('#eCancel').onclick = () => d.close();
    q('#eForm').onsubmit = async e => {
      e.preventDefault();
      const paid = q('#ePaid').value, trial = q('#eTrial').value, disc = Math.max(0, Math.min(100, +q('#eDisc').value || 0));
      if (!confirm('حفظ التعديلات على ' + r.email + '؟\n\nالاشتراك حتى: ' + (paid || 'غير مشترك') + '\nنهاية التجربة: ' + (trial || '—') + '\nالخصم الخاص: ' + (disc ? disc + '%' : 'بلا') + (q('#eBlock').checked ? '\nالحساب موقوف' : ''))) return;
      if (disc !== (+r.discount_percent || 0)) {
        const { error } = await client().rpc('animals_set_discount', { p_email: r.email, p_discount: disc });
        if (error) return alert('لم يُحفظ الخصم: ' + error.message + (/function|دالة/i.test(error.message) ? '\n\nشغّل الملف animals/supabase/animals-discount.sql في SQL Editor.' : ''));
      }
      const { error } = await client().rpc('animals_edit_account', {
        p_email: r.email, p_name: q('#eName').value, p_plan: paid ? q('#ePlan').value : null, p_paid_until: keep(r.paid_until, paid),
        p_trial_ends: keep(r.trial_ends_at, trial), p_blocked: q('#eBlock').checked, p_note: q('#eNote').value });
      if (error) return alert('لم يُحفظ: ' + error.message + (/function|دالة/i.test(error.message) ? '\n\nشغّل الملف animals/supabase/animals-accounts-edit.sql في SQL Editor.' : ''));
      d.close(); toast('حُفظ ✓'); open();
    };
    q('#eDel').onclick = async () => {
      const withMsgs = !!(q('#eMsgs') && q('#eMsgs').checked);
      if (!confirm('متأكد إنك عايز تحذف حساب ' + r.email + '؟' + (withMsgs ? '\nوكمان كل رسائله وصور إيصالاته.' : '') + '\n\nالحذف نهائي ومفيش رجوع فيه.')) return;
      const c = client();
      if (withMsgs) {
        const files = msgs.filter(m => m.email === r.email && m.receipt).map(m => m.receipt);
        if (files.length) { const { error } = await c.storage.from('animals-receipts').remove(files); if (error) return alert('تعذر حذف صور الإيصالات: ' + error.message); }
      }
      const { error } = await c.rpc('animals_delete_account', { p_email: r.email, p_messages: withMsgs });
      if (error) return alert('لم يُحذف: ' + error.message + (/function|دالة/i.test(error.message) ? '\n\nشغّل الملف animals/supabase/animals-accounts-edit.sql في SQL Editor.' : ''));
      d.close(); toast('حُذف الحساب ✓'); open();
    };
    d.showModal();
  }
  async function setAcc(r, ch) {
    const n = { plan: r.plan || null, paid_until: r.paid_until || null, trial_ends_at: null, blocked: !!r.blocked, note: r.note || '', ...ch };
    const { error } = await client().rpc('animals_set_account', {
      p_email: r.email, p_plan: n.plan, p_paid_until: n.paid_until, p_trial_ends: n.trial_ends_at, p_blocked: n.blocked, p_note: n.note });
    if (error) { alert('لم يُحفظ: ' + error.message); return; }
    toast('حُفظ ✓'); open();
  }

  function list() {
    const shown = rows.filter(r => !filter || r.email.includes(filter) || (r.name || '').toLowerCase().includes(filter));
    q('#aCount').textContent = shown.length + ' من ' + rows.length + ' حساب';
    if (!shown.length) { q('#aList').innerHTML = '<div class="empty-st">لا توجد حسابات بعد. تظهر الحسابات هنا بعد أول دخول بجوجل في اللعبة.</div>'; return; }
    q('#aList').innerHTML = '<table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr style="text-align:start;color:var(--mut)">' +
      '<th>الحساب</th><th>الحالة</th><th>نهاية التجربة</th><th>الاشتراك حتى</th><th>آخر دخول</th><th>إجراءات</th></tr></thead><tbody>' +
      shown.map((r, i) => { const [st, cls] = stateOf(r);
        return '<tr style="border-top:1px solid var(--line)"><td><b dir="ltr">' + esc(r.email) + '</b>' + (r.name ? '<br><small>' + esc(r.name) + '</small>' : '') + (r.note ? '<br><small style="color:var(--mut)">' + esc(r.note) + '</small>' : '') + '</td>' +
          '<td><span class="chip ' + cls + '">' + st + '</span>' + (r.plan ? '<br><small>' + PLAN[r.plan] + '</small>' : '') + (+r.discount_percent ? '<br><span class="chip app">خصم ' + (+r.discount_percent) + '%</span>' : '') + '</td>' +
          '<td>' + fmt(r.trial_ends_at) + '</td><td>' + fmt(r.paid_until) + '</td><td>' + fmt(r.last_seen) + '</td>' +
          '<td style="white-space:nowrap">' + mSel('data-n="' + i + '"', 1) + ' <button class="btn ghost sm" data-a="add" data-i="' + i + '">+ تفعيل</button> ' +
          '<button class="btn ghost sm" data-a="trial" data-i="' + i + '">+7 أيام تجربة</button> ' +
          (r.paid_until ? '<button class="btn ghost sm" data-a="unpay" data-i="' + i + '">إلغاء الاشتراك</button> ' : '') +
          '<button class="btn ghost sm" data-a="block" data-i="' + i + '">' + (r.blocked ? 'إلغاء الإيقاف' : 'إيقاف') + '</button> <button class="btn ghost sm" data-a="edit" data-i="' + i + '">✏️ تعديل / حذف</button></td></tr>'; }).join('') + '</tbody></table>';
    q('#aList').querySelectorAll('[data-a]').forEach(b => {
      b.onclick = () => { const r = shown[+b.dataset.i], a = b.dataset.a;
        if (a === 'edit') return edit(r);
        if (a === 'add') { const n = +q('#aList').querySelector('[data-n="' + b.dataset.i + '"]').value;
          if (confirm('تفعيل ' + mWord(n) + ' لـ ' + r.email + '؟')) setAcc(r, grant(r, n)); return; }
        if (a === 'trial') { const base = r.trial_ends_at && Date.parse(r.trial_ends_at) > Date.now() ? new Date(r.trial_ends_at) : new Date(); base.setDate(base.getDate() + 7); return setAcc(r, { trial_ends_at: base.toISOString() }); }
        if (a === 'unpay') { if (confirm('إلغاء اشتراك ' + r.email + '؟')) setAcc(r, { plan: null, paid_until: null }); return; }
        if (a === 'block') setAcc(r, { blocked: !r.blocked });
      };
    });
  }

  // عدد الرسائل غير المقروءة على زر التبويب
  function badge() {
    const tab = document.querySelector('.tab[data-tab="a"]'); if (!tab) return;
    let b = tab.querySelector('.badge'); const n = msgs.filter(m => !m.seen).length;
    if (!b) { b = document.createElement('span'); b.className = 'badge'; tab.append(' ', b); }
    b.textContent = n; b.hidden = !n;
  }
  async function messages() {
    const box = q('#aMsgs'); if (!box) return;
    if (msgErr) { box.innerHTML = '<h3>📨 الرسائل وإيصالات الدفع</h3><div class="err">' + esc(msgErr) + '</div><p>شغّل الملف animals/supabase/animals-messages.sql في SQL Editor لهذا المشروع.</p>'; return; }
    const unread = msgs.filter(m => !m.seen), shown = showAll ? msgs : unread;
    // روابط مؤقتة لصور الإيصالات (المخزن خاص)
    const paths = shown.filter(m => m.receipt).map(m => m.receipt), urls = {};
    if (paths.length) { const { data } = await client().storage.from('animals-receipts').createSignedUrls(paths, 3600); (data || []).forEach(d => { if (d.signedUrl) urls[d.path] = d.signedUrl; }); }
    box.innerHTML = '<h3>📨 الرسائل وإيصالات الدفع <span class="chip ' + (unread.length ? 'warn' : '') + '">' + unread.length + ' غير مقروءة</span></h3>' +
      '<p><label><input type="checkbox" id="aAll"' + (showAll ? ' checked' : '') + '> عرض كل الرسائل (' + msgs.length + ')</label></p>' +
      (shown.length ? shown.map((m, i) => { const acc = rows.find(r => r.email === m.email); const [st, cls] = acc ? stateOf(acc) : ['لا يوجد حساب بعد', ''];
        return '<div style="display:flex;gap:14px;flex-wrap:wrap;border-top:1px solid var(--line);padding:12px 0">' +
          (m.receipt ? '<a href="' + esc(urls[m.receipt] || '#') + '" target="_blank" rel="noopener"><img src="' + esc(urls[m.receipt] || '') + '" alt="إيصال" style="width:140px;height:140px;object-fit:cover;border-radius:10px;border:1px solid var(--line)"></a>' : '') +
          '<div style="flex:1;min-width:240px"><b dir="ltr">' + esc(m.email) + '</b> <span class="chip ' + cls + '">' + st + '</span> ' + (m.seen ? '<span class="chip">مقروءة</span>' : '<span class="chip warn">جديدة</span>') +
          '<br><small style="color:var(--mut)">' + esc(new Date(m.created_at).toLocaleString('ar-EG-u-nu-latn')) + (m.plan ? ' · الاشتراك: ' + esc(m.plan) : '') + (m.receipt ? ' · 📎 إيصال' : '') + '</small>' +
          (m.body ? '<p style="white-space:pre-line;margin:6px 0">' + esc(m.body) + '</p>' : '') +
          '<div class="ra" style="flex-wrap:wrap;gap:6px;align-items:center">' + mSel('data-mn="' + i + '"', monthsOf(m.plan)) + '<button class="btn sm" data-m="add" data-i="' + i + '">تفعيل</button>' +
          '<button class="btn ghost sm" data-m="seen" data-i="' + i + '">' + (m.seen ? 'غير مقروءة' : 'تمت القراءة') + '</button></div>' +
          '<div style="display:flex;gap:6px;margin-top:6px"><input data-r="' + i + '" placeholder="رد يظهر للاعب في اللعبة" value="' + esc(m.reply || '') + '" style="flex:1;border:1px solid var(--line);border-radius:10px;padding:6px 10px;font:14px Tajawal"><button class="btn ghost sm" data-m="reply" data-i="' + i + '">إرسال الرد</button></div>' +
          '</div></div>'; }).join('') : '<div class="empty-st">لا توجد رسائل جديدة.</div>');
    q('#aAll').onchange = e => { showAll = e.target.checked; messages(); };
    box.querySelectorAll('[data-m]').forEach(b => { b.onclick = async () => {
      const m = shown[+b.dataset.i], a = b.dataset.m; b.disabled = true;
      if (a === 'add') {
        const n = +box.querySelector('[data-mn="' + b.dataset.i + '"]').value;
        if (!confirm('تفعيل ' + mWord(n) + ' لـ ' + m.email + '؟')) { b.disabled = false; return; }
        const acc = rows.find(r => r.email === m.email) || { email: m.email };
        await client().rpc('animals_answer_message', { p_id: m.id, p_seen: true, p_reply: null });
        return setAcc(acc, grant(acc, n));
      }
      const { error } = await client().rpc('animals_answer_message', { p_id: m.id, p_seen: a === 'seen' ? !m.seen : true, p_reply: a === 'reply' ? box.querySelector('[data-r="' + b.dataset.i + '"]').value : null });
      if (error) { alert('لم يُحفظ: ' + error.message); b.disabled = false; return; }
      toast('حُفظ ✓'); open();
    }; });
  }

  window.mkAnimals = { open };
  let back = false; try { back = sessionStorage.getItem(FLAG) === '1'; sessionStorage.removeItem(FLAG); } catch (e) {}
  if (back) { const t = document.querySelector('.tab[data-tab="a"]'); if (t) setTimeout(() => t.click(), 50); }
})();
