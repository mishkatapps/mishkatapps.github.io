/* ===== «دفتر البناء»: السعر السنوي وأكواد التفعيل والمشتركون (الدوال bld_admin_* في مشروع mishkatapps-budget) ===== */
(function () {
  const SB_URL = 'https://uakmtakkctlkjvuityug.supabase.co', FLAG = 'mk-open-building';
  const q = s => document.querySelector(s), body = () => q('#dBody');
  let sb = null, busy = false, D = null, fresh = [], fil = '';
  // مفتاح التخزين نفسه لتبويبي «ميزانية البيت» و«وادي»: دخول واحد يكفي
  function client() {
    if (!sb) {
      if (!window.supabase || !window.supabase.createClient) throw new Error('تعذر تحميل مكتبة Supabase. تحقق من الإنترنت ثم حدّث الصفحة.');
      const key = (document.documentElement.innerHTML.match(/sb_publishable_[A-Za-z0-9_-]+/) || [])[0];
      sb = window.supabase.createClient(SB_URL, key, { auth: { storageKey: 'mk-admin-budget', persistSession: true, detectSessionInUrl: false, flowType: 'pkce' } });
    }
    return sb;
  }
  const day = s => s ? new Date(s).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  const ymd = s => { if (!s) return ''; const d = new Date(s); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const endOf = v => v ? new Date(v + 'T23:59:00').toISOString() : null;
  const val = x => esc(x == null ? '' : x);
  const fail = m => { body().innerHTML = '<div class="err">' + esc(m) + '</div><p><button class="btn ghost sm" id="dSwitch">تبديل الحساب</button></p>'; q('#dSwitch').onclick = async () => { await client().auth.signOut(); open(); }; };
  async function rpc(name, args) { const { data, error } = await client().rpc(name, args); if (error) throw error; return data; }
  const run = async (btn, f, ok) => { btn.disabled = true; try { await f(); if (ok) toast(ok); await open(); } catch (e) { alert('لم يتم: ' + (e.message || e)); btn.disabled = false; } };

  async function open() {
    if (busy) return; busy = true;
    if (!D) body().innerHTML = '<div class="loading"><div class="spin"></div>جارٍ الاتصال بقاعدة «دفتر البناء»…</div>';
    try {
      const c = client(); let { data: { session } } = await c.auth.getSession();
      for (let i = 0; !session && i < 12 && back; i++) { await new Promise(r => setTimeout(r, 300)); ({ data: { session } } = await c.auth.getSession()); }
      back = false; if (!session) return login();
      if (!await rpc('is_app_owner')) return fail('الحساب ' + (session.user.email || '') + ' غير مسجّل كصاحب للتطبيق (جدول app_owners).');
      D = await rpc('bld_admin_get'); render();
    } catch (e) { fail(e.message || String(e)); } finally { busy = false; }
  }
  function login() {
    body().innerHTML = '<div class="box" style="max-width:560px"><h3>🏗 دفتر البناء</h3><p>سجّل الدخول بحساب Google المسجَّل كصاحب للتطبيق.</p><button class="btn" id="dLogin">تسجيل الدخول</button></div>';
    q('#dLogin').onclick = async () => { try { sessionStorage.setItem(FLAG, '1'); } catch (e) {} const { error } = await client().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } }); if (error) fail('تعذر بدء الدخول: ' + error.message); };
  }
  const state = a => { const n = Date.now(); if (a.owner) return ['صاحب التطبيق', 'pin', 9]; if (a.blocked) return ['موقوف', 'warn', 3]; if (a.paid_until && Date.parse(a.paid_until) > n) return ['مشترك', 'pin', 1]; if (Date.parse(a.trial_ends_at) > n) return ['تجربة', 'occ', 2]; return ['منتهٍ', 'warn', 4]; };
  const PN = { basic: 'الأساسية', plus: 'المتقدمة', pro: 'المقاولون والمكاتب' }, popt = v => Object.entries(PN).map(([k, t]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + t + '</option>').join('');
  const plan = k => ((D.pricing || {}).plans || []).find(x => x.k === k) || {};
  const codePlan = c => { const x = (D.codes || []).find(y => y.code === c); return x ? x.plan : 'basic'; };
  const msg = c => 'كود تفعيل «دفتر البناء» لمدة سنة (الباقة ' + PN[codePlan(c)] + '):\n' + c + '\n\nالتفعيل: افتح https://mishkatapps.github.io/Building/ وسجّل الدخول بحسابك، ثم الإعدادات ← الاشتراك، واكتب الكود.';
  async function copy(t) { try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } toast('نُسخ ✓'); }

  function render() {
    const p = D.pricing || {}, A = D.accounts || [], C = D.codes || [], cnt = k => A.filter(a => state(a)[2] === k).length;
    const box = 'border:1px solid var(--line);border-radius:12px;padding:8px 12px;font:15px Tajawal';
    body().innerHTML = '<div class="box"><h3>🏗 دفتر البناء</h3><p style="margin:0">مشتركون: <b>' + cnt(1) + '</b> · في التجربة: <b>' + cnt(2) + '</b> · انتهت مدتهم: <b>' + cnt(4) + '</b> · أكواد متاحة: <b>' + C.filter(c => !c.used_at && !c.cancelled).length + '</b> · <a href="../../Building/" target="_blank">↗ فتح التطبيق</a></p></div>' +
      '<div class="box"><h3>🔑 أكواد التفعيل (سنة لكل كود)</h3><form id="dGen" class="pf"><label>اسم المشتري أو ملاحظة<input id="dNote" maxlength="200" placeholder="مثال: أحمد، حوّل يوم 25 ديسمبر"></label><label>الباقة<select id="dPlan" style="' + box + '">' + popt('basic') + '</select></label><label>عدد الأكواد<input id="dCount" type="number" min="1" max="100" value="1"></label><div class="ra"><button class="btn">إنشاء كود</button></div></form>' +
      (fresh.length ? '<div style="background:#eef7ec;border:1px solid #cfe5c9;border-radius:12px;padding:12px;margin:12px 0"><b>أكواد جديدة:</b>' + fresh.map(c => '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px"><b dir="ltr" style="font-size:18px">' + esc(c) + '</b><button class="btn sm" data-msg="' + esc(c) + '">نسخ رسالة للمشتري</button><button class="btn ghost sm" data-cp="' + esc(c) + '">نسخ الكود</button></div>').join('') + '</div>' : '') +
      '<div style="overflow-x:auto;margin-top:12px"><table style="width:100%;border-collapse:collapse"><thead><tr style="text-align:start"><th>الكود</th><th>الباقة</th><th>الملاحظة</th><th>أُنشئ</th><th>الحالة</th><th></th></tr></thead><tbody>' +
      (C.map(c => '<tr style="border-top:1px solid var(--line)"><td style="padding:8px 4px"><b dir="ltr">' + esc(c.code) + '</b></td><td>' + PN[c.plan || 'basic'] + '</td><td>' + esc(c.note) + '</td><td>' + day(c.created_at) + '</td><td>' + (c.used_at ? '<span class="chip pin">استُخدم</span> <small dir="ltr">' + esc(c.used_email || '') + '</small> <small>' + day(c.used_at) + '</small>' : c.cancelled ? '<span class="chip warn">ملغى</span>' : '<span class="chip occ">متاح</span>') + '</td><td style="white-space:nowrap">' + (!c.used_at && !c.cancelled ? '<button class="btn ghost sm" data-msg="' + esc(c.code) + '">نسخ الرسالة</button> <button class="btn ghost sm" data-cancel="' + esc(c.code) + '">إلغاء</button>' : '') + '</td></tr>').join('') || '<tr><td colspan="6" style="color:var(--mut);padding:10px 4px">لم تُنشأ أكواد بعد.</td></tr>') + '</tbody></table></div></div>' +
      '<div class="box"><h3>💰 السعر وطريقة الدفع</h3>' + (p.year_price == null ? '<div class="err">لم يُحدَّد السعر بعد، فلا يظهر للمستخدمين.</div>' : '') + '<form id="dPrice" class="pf"><label>الباقة الأساسية سنويًا<input type="number" id="dYear" min="0" step="1" required value="' + val(p.year_price) + '"></label><label>العملة<input id="dCur" maxlength="20" value="' + val(p.currency || 'جنيه') + '"></label><label>أيام التجربة (للحسابات الجديدة)<input type="number" id="dTrial" min="0" max="365" value="' + val(p.trial_days) + '"></label><label>نسبة الخصم %<input type="number" id="dPct" min="0" max="100" value="' + val(p.discount_percent || 0) + '"></label><label>يبدأ الخصم<input type="date" id="dFrom" value="' + val(p.discount_from) + '"></label><label>ينتهي الخصم<input type="date" id="dTo" value="' + val(p.discount_to) + '"></label><label class="wide">طريقة الدفع (تظهر في صفحة الاشتراك)<textarea id="dPay" rows="4" maxlength="1000">' + val(p.payment_info) + '</textarea></label><div class="ra wide"><button class="btn">حفظ السعر</button></div></form></div>' +
      '<div class="box"><h3>📦 الباقات</h3><p>عدد المشروعات المسموح به في كل باقة. اترك العدد فارغًا ليكون بلا حد، واترك السعر فارغًا ليظهر «تواصل مع مشكاة». الخصم المحدد أعلاه يسري على كل الباقات.</p><form id="dPlans" class="pf"><label>مشروعات الأساسية<input type="number" min="1" id="pnB" value="' + val(plan('basic').n) + '"></label><label>مشروعات المتقدمة<input type="number" min="1" id="pnP" value="' + val(plan('plus').n) + '"></label><label>سعر المتقدمة سنويًا<input type="number" min="0" id="ppP" value="' + val(plan('plus').price) + '"></label><label>مشروعات المقاولين<input type="number" min="1" id="pnR" placeholder="بلا حد" value="' + val(plan('pro').n) + '"></label><label>سعر المقاولين سنويًا<input type="number" min="0" id="ppR" value="' + val(plan('pro').price) + '"></label><div class="ra wide"><button class="btn">حفظ الباقات</button></div></form></div>' +
      '<div class="box"><h3>👥 المستخدمون</h3><input type="search" id="dQ" placeholder="ابحث بالبريد أو الاسم" value="' + esc(fil) + '" style="' + box + ';width:min(100%,360px)"><div id="dList" style="overflow-x:auto;margin-top:10px"></div></div>';
    q('#dGen').onsubmit = e => { e.preventDefault(); run(e.submitter || q('#dGen button'), async () => { fresh = await rpc('bld_admin_codes', { p_count: +q('#dCount').value || 1, p_note: q('#dNote').value.trim(), p_plan: q('#dPlan').value }); }, 'أُنشئ الكود ✓'); };
    q('#dPrice').onsubmit = e => { e.preventDefault(); run(q('#dPrice button'), () => rpc('bld_admin_pricing', { p_year: q('#dYear').value === '' ? null : +q('#dYear').value, p_currency: q('#dCur').value, p_discount: +q('#dPct').value || 0, p_from: q('#dFrom').value || null, p_to: q('#dTo').value || null, p_payment: q('#dPay').value, p_trial: +q('#dTrial').value }), 'حُفظ السعر ✓'); };
    const nv = i => q(i).value === '' ? null : +q(i).value;
    q('#dPlans').onsubmit = e => { e.preventDefault(); run(q('#dPlans button'), () => rpc('bld_admin_plans', { p_basic: nv('#pnB'), p_plus: nv('#pnP'), p_pro: nv('#pnR'), p_plus_price: nv('#ppP'), p_pro_price: nv('#ppR') }), 'حُفظت الباقات ✓'); };
    body().querySelectorAll('[data-msg]').forEach(b => { b.onclick = () => copy(msg(b.dataset.msg)); });
    body().querySelectorAll('[data-cp]').forEach(b => { b.onclick = () => copy(b.dataset.cp); });
    body().querySelectorAll('[data-cancel]').forEach(b => { b.onclick = () => { if (confirm('إلغاء الكود ' + b.dataset.cancel + '؟ لن يعمل بعد ذلك.')) run(b, () => rpc('bld_admin_cancel_code', { p_code: b.dataset.cancel }), 'أُلغي الكود ✓'); }; });
    q('#dQ').oninput = e => { fil = e.target.value; list(); }; list();
  }
  function list() {
    const L = D.accounts.filter(a => !fil || ((a.email || '') + ' ' + (a.name || '') + ' ' + a.note).toLowerCase().includes(fil.toLowerCase()));
    q('#dList').innerHTML = L.length ? '<table style="width:100%;border-collapse:collapse"><thead><tr><th>الحساب</th><th>الحالة</th><th>الباقة</th><th>نهاية المدة</th><th>آخر دخول</th><th></th></tr></thead><tbody>' + L.map((a, i) => { const s = state(a), e = Math.max(Date.parse(a.trial_ends_at) || 0, Date.parse(a.paid_until) || 0); return '<tr style="border-top:1px solid var(--line)"><td style="padding:8px 4px"><b dir="ltr">' + esc(a.email) + '</b>' + (a.name ? '<br><small>' + esc(a.name) + '</small>' : '') + (a.note ? '<br><small style="color:var(--mut)">' + esc(a.note) + '</small>' : '') + '</td><td><span class="chip ' + s[1] + '">' + s[0] + '</span></td><td>' + (a.owner ? '—' : PN[a.plan || 'basic'] + (a.max_projects != null ? '<br><small>سماح: ' + a.max_projects + ' مشروع</small>' : '')) + '</td><td>' + (a.owner ? 'دائم' : day(e)) + '</td><td>' + day(a.last_seen) + '</td><td>' + (a.owner ? '' : '<button class="btn ghost sm" data-ed="' + i + '">تعديل</button>') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p style="color:var(--mut)">لا يوجد مستخدمون بهذا البحث.</p>';
    q('#dList').querySelectorAll('[data-ed]').forEach(b => { b.onclick = () => edit(L[+b.dataset.ed]); });
  }
  function edit(a) {
    let d = q('#dDlg'); if (!d) { d = document.createElement('dialog'); d.id = 'dDlg'; d.style.cssText = 'border:0;border-radius:18px;padding:22px;width:min(520px,94vw);font-family:Tajawal'; document.body.append(d); }
    d.innerHTML = '<h3 style="margin-top:0">تعديل الحساب</h3><p dir="ltr" style="text-align:end"><b>' + esc(a.email) + '</b></p><form class="pf"><label>نهاية التجربة<input type="date" name="t" value="' + ymd(a.trial_ends_at) + '"></label><label>نهاية الاشتراك<input type="date" name="p" value="' + ymd(a.paid_until) + '"></label><label>الباقة<select name="k" style="border:1px solid var(--line);border-radius:12px;padding:8px 12px;font:15px Tajawal">' + popt(a.plan || 'basic') + '</select></label><label>سماح بعدد مشروعات (اختياري)<input type="number" name="m" min="0" max="1000" placeholder="حسب الباقة" value="' + val(a.max_projects) + '"></label><label class="wide">ملاحظة<input name="n" maxlength="300" value="' + esc(a.note) + '"></label><label class="wide" style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="b" style="width:auto" ' + (a.blocked ? 'checked' : '') + '> إيقاف الحساب (يبقى له العرض والتصدير)</label><div class="ra wide"><button class="btn">حفظ</button><button type="button" class="btn ghost" id="dX">إلغاء</button></div></form>';
    q('#dX').onclick = () => d.close();
    d.querySelector('form').onsubmit = e => { e.preventDefault(); const f = e.target.elements; run(e.target.querySelector('.btn'), async () => { await rpc('bld_admin_account', { p_user: a.user_id, p_trial: f.t.value === ymd(a.trial_ends_at) ? null : endOf(f.t.value), p_paid: f.p.value === ymd(a.paid_until) ? a.paid_until : endOf(f.p.value), p_blocked: f.b.checked, p_note: f.n.value.trim() }); await rpc('bld_admin_plan', { p_user: a.user_id, p_plan: f.k.value, p_max: f.m.value === '' ? null : +f.m.value }); d.close(); }, 'حُفظ ✓'); };
    d.showModal();
  }
  window.mkBuilding = { open };
  let back = false; try { back = sessionStorage.getItem(FLAG) === '1'; sessionStorage.removeItem(FLAG); } catch (e) {}
  if (back) { const t = document.querySelector('.tab[data-tab="d"]'); if (t) setTimeout(() => t.click(), 50); }
})();
