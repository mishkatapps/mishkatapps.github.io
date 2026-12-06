(function(){
const A=window.AGRI, IM=window.AGRI_IMGS||{};
try{if(window.frameElement&&window.frameElement.dataset.fit)document.documentElement.classList.add('inframe')}catch(e){}
const img=p=>IM[p]||p;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>n==null?'—':Number(n).toLocaleString('ar-EG');
const expTxt=e=>{if(!e||(e[0]==null&&e[1]==null))return 'غير مذكورة';if(e[1]==null)return '≥ '+fmt(e[0]);return fmt(e[0])+'–'+fmt(e[1])};
const expBucket=e=>{const m=e&&e[0];if(m==null)return 'غير مذكورة';if(m<=1)return '0–1 سنة';if(m<=4)return '2–4 سنوات';if(m<=9)return '5–9 سنوات';return '10 سنوات فأكثر'};
const countBy=(arr,fn)=>{const m=new Map();arr.forEach(x=>[].concat(fn(x)).forEach(k=>{if(k!=null)m.set(k,(m.get(k)||0)+1)}));return [...m.entries()].map(([k,v])=>({k,v}))};
const ext=u=>'<a href="'+esc(u)+'" target="_blank" rel="noopener">';
document.getElementById('upd').textContent=new Date(A.updated).toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'});

function hbar(el,data,{title,unit='',sort=true,alt=null,note='',color='var(--c1)'}={}){
  if(sort)data=[...data].sort((a,b)=>b.v-a.v);
  const max=Math.max(1,...data.map(d=>d.v)),id='t'+Math.random().toString(36).slice(2,7);
  el.style.setProperty('--bc',color);
  el.innerHTML='<div class="chead"><h3>'+esc(title)+'</h3><button class="btn" onclick="document.getElementById(\''+id+'\').classList.toggle(\'on\')">جدول</button></div>'+(note?'<div class="lead" style="font-size:13px">'+note+'</div>':'')+
   '<div class="bars">'+data.map(d=>'<div class="br" data-tip="'+esc(d.k)+': '+fmt(d.v)+unit+'"><div class="bl">'+esc(d.k)+'</div><div class="bt"><div class="bf'+(alt&&alt(d)?' alt':'')+'" style="width:'+Math.max(1.5,100*d.v/max)+'%"></div><span class="bv">'+fmt(d.v)+unit+'</span></div></div>').join('')+'<div class="tip"></div></div>'+
   '<div class="ctable" id="'+id+'"><div class="tbl"><table><tr><th>البند</th><th>القيمة</th></tr>'+data.map(d=>'<tr><td>'+esc(d.k)+'</td><td class="num">'+fmt(d.v)+unit+'</td></tr>').join('')+'</table></div></div>';
  const ch=el.querySelector('.bars'),tip=ch.querySelector('.tip');
  ch.querySelectorAll('.br').forEach(r=>{r.onmousemove=e=>{const b=ch.getBoundingClientRect();tip.textContent=r.dataset.tip;tip.style.left=(e.clientX-b.left+12)+'px';tip.style.top=(e.clientY-b.top-36)+'px';tip.style.opacity=1};r.onmouseleave=()=>tip.style.opacity=0});
}
const kpis=list=>'<div class="grid g4">'+list.map(([v,t,ic,k1,k2])=>'<div class="kpi" style="--k1:'+k1+';--k2:'+k2+'"><div class="ic">'+ic+'</div><b>'+(typeof v==='number'?fmt(v):v)+'</b><span>'+t+'</span></div>').join('')+'</div>';

const ads=A.ads, C=A.colleges;
const PAGES=[
 ['home','🏠 الرئيسية','#0f766e'],['col','🎓 الكليات والخريجون','#7c3aed'],['dash','📊 لوحة البيانات','#2563eb'],['ads','🏭 إعلانات الشركات','#059669'],
 ['phr','🔍 تفكيك العبارات','#db2777'],['gov','🏛️ الجهات الحكومية','#d97706'],['foe','🌾 جهاز مستقبل مصر','#65a30d'],['gal','🖼️ صور الإعلانات','#e0533d'],['src','📚 المصادر والمنهج','#475569']];
const main=document.getElementById('main'),tabs=document.getElementById('tabs');
PAGES.forEach(([id,t,c])=>{tabs.insertAdjacentHTML('beforeend','<button data-p="'+id+'" style="--tc:'+c+'">'+t+'</button>');main.insertAdjacentHTML('beforeend','<section class="pg" id="p_'+id+'" style="--tc:'+c+'"></section>')});
const built={};
function go(id){document.querySelectorAll('nav.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.p===id));document.querySelectorAll('section.pg').forEach(s=>s.classList.toggle('on',s.id==='p_'+id));if(!built[id]){built[id]=1;R[id](document.getElementById('p_'+id))}if(window.frameElement){try{window.frameElement.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}}else window.scrollTo({top:0,behavior:'smooth'})}
tabs.onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.p)};
main.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){e.preventDefault();go(g.dataset.go)}});
const H=(t,lead)=>'<h2><span class="dot"></span>'+t+'</h2>'+(lead?'<p class="lead">'+lead+'</p>':'');

const R={};
R.home=el=>{
  const withExp=ads.filter(a=>a.exp&&a.exp[0]!=null),ge2=withExp.filter(a=>a.exp[0]>=2).length,pg=ads.filter(a=>/ماجستير|دكتوراه/.test(a.deg)).length,sadat=ads.filter(a=>/السادات/.test(a.loc)).length;
  const nImgs=ads.filter(a=>a.img).length+A.gov.reduce((s,g)=>s+(g.imgs||[]).length,0)+A.foe.timeline.filter(t=>t.img).length+A.foe.channels.filter(c=>c.img).length;
  el.innerHTML=H('ماذا يقول المرصد؟','صورة واحدة تجمع: من أين يتخرج المهندس الزراعي، وكم عددهم، وماذا تطلب منه الشركات والحكومة وجهاز مستقبل مصر.')+
  kpis([[C.list.filter(c=>c.type==='حكومية'||c.type==='أزهرية').length,'كلية زراعة حكومية وأزهرية مرصودة','🎓','#7c3aed','#a855f7'],['≈ 13.6 ألف','خريج زراعة سنويًا (تقرير مجلس الوزراء)','👩‍🌾','#0f766e','#14b8a6'],[ads.length,'إعلان وظيفة محلَّل من الشركات','🏭','#059669','#84cc16'],[5500,'مهندس إرشاد تطلبهم وزارة الزراعة','🏛️','#d97706','#f59e0b'],[nImgs,'صورة إعلان موثّقة','🖼️','#e0533d','#fb7185']])+
  '<div class="card"><h3 style="margin-top:0">أهم النتائج</h3><ol style="margin:0;padding-inline-start:22px">'+[
   'في مصر 23 كلية زراعة حكومية و4 كليات أزهرية (منها كليتان مستحدثتان: زراعة بنات بالقاهرة، وزراعة بنين <b>بمدينة السادات</b>)، تخرّج معًا نحو <b>13.6 ألف</b> خريج سنويًا — أي أقل من 2% من خريجي التعليم العالي.',
   'السوق الخاص يطلب الخبرة قبل الشهادة: من '+fmt(withExp.length)+' إعلانًا حدّدت الخبرة، يشترط '+fmt(ge2)+' منها سنتين فأكثر. الباب الأوسع لحديث التخرج هو <b>الجودة وسلامة الغذاء</b>.',
   'ثلاث عائلات وظيفية تتصدر: <b>المبيعات والدعم الفني</b> للأسمدة والمبيدات والبذور، و<b>الجودة وسلامة الغذاء</b>، و<b>تسجيل المبيدات</b>.',
   'الدراسات العليا: «مفضّلة» في '+fmt(pg)+' إعلانات خاصة، و«مطلوبة» في المنظمات الدولية، وإعلان سلامة الغذاء 2/2026 نصّ صراحة على تفضيل حملة الدبلومة أو الماجستير أو الدكتوراه.',
   'أكبر فرصة حكومية مرتقبة: <b>5,500 مهندس إرشاد</b> (طلب رسمي للتنظيم والإدارة، لم تُعلن المسابقة). الخبراء بوزارة العدل: «جيد جدًا» وسن ≤30.',
   'الموانئ والمطارات: الوظائف الزراعية فيها تأتي عبر الحجر الزراعي وسلامة الغذاء والرقابة على الصادرات، لا هيئات الموانئ.',
   'جهاز مستقبل مصر: إعلانات متقطعة بخبرة من سنة إلى 7 سنوات؛ مسابقة إلكترونية في يوليو 2026، ولا إعلانات مفتوحة حتى نوفمبر 2026.',
   'مدينة السادات سوق محلي مباشر: '+fmt(sadat)+' إعلانات جودة وتصدير في العيّنة مقرها السادات، إضافة إلى كلية الأزهر الجديدة ومعهدَي الجامعة.'
  ].map(x=>'<li style="margin-bottom:6px">'+x+'</li>').join('')+'</ol></div>'+
  '<div class="grid g3">'+PAGES.slice(1).map(([id,t,c])=>'<a href="#" data-go="'+id+'" class="card" style="margin:0;text-decoration:none;color:inherit;border-top:5px solid '+c+'"><b style="font-size:17px;color:'+c+'">'+t+'</b></a>').join('')+'</div>'+
  '<div class="note">⚠️ العيّنة هي ما أمكن الوصول إليه علنًا، فهي توصيف للسوق لا إحصاء رسمي شامل. التفاصيل في «المصادر والمنهج».</div>';
};

R.col=el=>{
  const L=C.list, types=countBy(L,c=>c.type), sc=L.filter(c=>c.s25).sort((a,b)=>b.s25-a.s25);
  const tc={'حكومية':'#7c3aed','أزهرية':'#059669','خاصة':'#d97706','معهد دراسات عليا':'#2563eb'};
  el.innerHTML=H('كليات الزراعة في مصر وخريجوها','بيان بالكليات، وما توافر من أعداد الخريجين والحاصلين على الدراسات العليا، مع بيان صريح لما لم يُنشر.')+
  kpis([[L.filter(c=>c.type==='حكومية').length,'كلية زراعة بجامعات حكومية','🏛️','#7c3aed','#a855f7'],[L.filter(c=>c.type==='أزهرية').length,'كليات زراعة بجامعة الأزهر','🕌','#059669','#34d399'],[13643,'خريج زراعة عام 2020 (التعبئة والإحصاء)','🎓','#2563eb','#60a5fa'],['232.3 ألف','مقيد بالدراسات العليا 2024 — كل التخصصات','📜','#d97706','#fbbf24']])+
  '<div class="filters"><input id="cq" type="search" placeholder="بحث: جامعة أو محافظة…"><select id="ct"><option value="">كل الأنواع</option>'+types.map(t=>'<option>'+t.k+'</option>').join('')+'</select><span class="count" id="ccnt"></span></div>'+
  '<div class="grid g3" id="cl"></div>'+
  '<div class="grid g2" style="margin-top:6px"><div class="card" id="cc1"></div><div class="card" id="cc2"></div></div>'+
  '<h3>أعداد الخريجين — آخر خمس سنوات</h3>'+
  '<div class="tbl"><table><tr><th>السنة</th><th>خريجو كليات الزراعة</th><th>إجمالي خريجي التعليم العالي</th><th>الحالة</th></tr>'+
  [2020,2021,2022,2023,2024].map(y=>{const h=C.he.find(x=>x.y===y);const g=y===2020?C.grads[0]:null;return '<tr><td class="num"><b>'+y+'</b></td><td class="num">'+(g?'<b>'+fmt(g.v)+'</b> '+ext(g.src)+'↗</a>':'≈ 13.6 ألف <span class="pill g">تقدير بالمتوسط السنوي</span>')+'</td><td class="num">'+(h?fmt(h.grads)+' ألف':'—')+'</td><td>'+(g?'<span class="pill">رقم رسمي</span>':'<span class="pill r">الرقم الدقيق في نشرة الإحصاء — لم يُتح آليًا</span>')+'</td></tr>'}).join('')+
  '<tr><td><b>الإجمالي</b></td><td class="num"><b>≈ 68 ألف</b> <span class="pill g">تقدير</span></td><td class="num">'+fmt(667.4+738.1+752.8+743.1)+' ألف (2021–2024)</td><td>تقدير = 5 × 13.6 ألف</td></tr></table></div>'+
  '<h3>الدراسات العليا (دبلوم · ماجستير · دكتوراه)</h3>'+
  '<div class="grid g2"><div class="card" id="cc3"></div><div class="card" id="cc4"></div></div>'+
  '<div class="warn"><b>ما لم نصل إليه:</b> نصيب <b>العلوم الزراعية</b> من الدرجات العليا، وأعداد الخريجين لكل كلية على حدة، وأرقام 2021–2024 لخريجي الزراعة. كلها منشورة في نشرة الجهاز المركزي للتعبئة العامة والإحصاء «خريجو التعليم العالي والدرجات العلمية العليا» (جداول المجموعات التعليمية وجهات التخرج)، لكن تحميلها يتم بزر من الموقع لم نتمكن من استخدامه آليًا. '+ext(C.capmas)+'صفحة النشرة ↗</a> — بتنزيل ملفات Excel للسنوات 2020–2024 تُستكمل هذه الجداول بدقة.</div>'+
  '<div class="ok">💡 <b>دلالة لمعهد الدراسات والبحوث البيئية:</b> الطلب على حملة الدراسات العليا الزراعية يتركز في التسجيل والرقابة وسلامة الغذاء والبيئة — وهي مجالات قريبة من برامج المعهد، مع وجود كلية زراعة أزهرية جديدة ومصانع تصدير في المدينة نفسها.</div>';
  const draw=()=>{const q=cq.value.trim(),t=ct.value;const F=L.filter(c=>(!t||c.type===t)&&(!q||JSON.stringify(c).includes(q)));
    cl.innerHTML=F.map(c=>'<div class="fcard" style="--fc:'+(tc[c.type]||'#888')+'"><div><div class="n">'+esc(c.n)+'</div><small>📍 '+esc(c.gov)+' · <span class="pill" style="background:'+(tc[c.type]||'#888')+'1a;color:'+(tc[c.type]||'#444')+'">'+esc(c.type)+'</span>'+(c.s25?' · الحد الأدنى 2025: <b>'+c.s25+'</b>/320':'')+'</small>'+(c.note?'<div style="font-size:13px;color:#475569">'+esc(c.note)+'</div>':'')+'</div></div>').join('');
    ccnt.textContent=fmt(F.length)+' من '+fmt(L.length)};
  cq.oninput=ct.onchange=draw;draw();
  hbar(cc1,types,{title:'الكليات والمعاهد حسب النوع',color:'#7c3aed'});
  hbar(cc2,sc.map(c=>({k:c.n.replace('كلية ','').replace(/ — جامعة /,' · '),v:c.s25})),{title:'الحد الأدنى للقبول 2025 (نظام حديث، من 320)',sort:false,color:'#2563eb',note:'المرحلة الأولى لأعلى ست كليات، والثالثة لباقيها — يوضح تفاوت الإقبال بين الكليات.'});
  hbar(cc3,C.he.filter(h=>h.deg).map(h=>({k:String(h.y),v:h.deg})),{title:'الدرجات العليا الممنوحة للمصريين — كل التخصصات (ألف درجة)',sort:false,color:'#d97706'});
  hbar(cc4,[{k:'دبلوم',v:C.pg2024.diploma},{k:'ماجستير',v:C.pg2024.master},{k:'دكتوراه',v:C.pg2024.phd}],{title:'توزيع المقيدين بالدراسات العليا 2024 (٪)',sort:false,unit:'٪',color:'#db2777',note:'إجمالي '+C.pg2024.enrolled+' ألف مقيد في كل التخصصات'});
};

R.dash=el=>{
  const seats=ads.reduce((s,a)=>s+(a.n||1),0),fresh=ads.filter(a=>a.exp&&a.exp[0]!=null&&a.exp[0]<=1).length,sal=ads.filter(a=>/[0-9]/.test(a.sal)).length;
  el.innerHTML=H('لوحة البيانات','مرّر المؤشر على أي عمود لرؤية القيمة، أو اضغط «جدول».')+
  kpis([[ads.length,'إعلانًا محلَّلًا','📋','#2563eb','#60a5fa'],[seats,'مقعدًا وظيفيًا (تقديري)','💺','#059669','#34d399'],[fresh,'تقبل خبرة ≤ سنة','🌱','#d97706','#fbbf24'],[sal,'أعلنت الراتب','💰','#e0533d','#fb7185']])+
  '<div class="grid g2">'+[1,2,3,4,5,6,7,8].map(i=>'<div class="card" id="d'+i+'"></div>').join('')+'</div><div class="card" id="d9"></div>';
  hbar(d1,countBy(ads,a=>a.fn),{title:'الإعلانات حسب الوظيفة الأساسية',color:'#2563eb'});
  hbar(d2,countBy(ads,a=>a.sector),{title:'الإعلانات حسب القطاع',color:'#059669'});
  hbar(d3,['0–1 سنة','2–4 سنوات','5–9 سنوات','10 سنوات فأكثر','غير مذكورة'].map(k=>({k,v:ads.filter(a=>expBucket(a.exp)===k).length})),{title:'الحد الأدنى للخبرة',sort:false,color:'#d97706'});
  const degMap=a=>/مطلوبة/.test(a.deg)?'دراسات عليا مطلوبة':/ماجستير|دكتوراه/.test(a.deg)?'دراسات عليا مفضّلة/مقبولة':a.deg==='بكالوريوس'?'بكالوريوس':'غير محدد';
  hbar(d4,countBy(ads,degMap),{title:'المؤهل المطلوب',color:'#7c3aed'});
  hbar(d5,countBy(ads,a=>a.gender==='غير مذكور'?'لا يحدد الجنس':a.gender==='ذكر'?'ذكور فقط':'إناث فقط'),{title:'شرط الجنس',color:'#db2777'});
  hbar(d6,countBy(ads,a=>a.tags).filter(d=>d.v>=2),{title:'العبارات/الشروط الأكثر تكرارًا',color:'#0891b2'});
  hbar(d7,A.gov.filter(g=>g.count).map(g=>({k:g.ent.split('—')[0].trim()+' — '+g.title,v:g.count,kind:g.kind})),{title:'أعداد الوظائف الحكومية المرصودة',alt:d=>d.kind==='planned',color:'#475569',note:'البرتقالي = مخطط لم يُعلن. رقم «الخبراء» لكل التخصصات.'});
  hbar(d8,countBy(A.foe.timeline,t=>t.agri),{title:'مستقبل مصر: التخصصات الزراعية المطلوبة',color:'#65a30d'});
  hbar(d9,A.foe.timeline.filter(t=>t.exp!=null).map(t=>({k:t.d,v:t.exp})),{title:'مستقبل مصر: الحد الأدنى للخبرة في كل إعلان (سنوات)',sort:false,unit:' س',color:'#e0533d'});
};

R.ads=el=>{
  el.innerHTML=H('إعلانات الشركات والجهات الدولية','اضغط عنوان العمود للفرز، والصورة المصغرة لتكبير لقطة الإعلان.')+
  '<div class="filters"><input id="q" type="search" placeholder="بحث: شركة، وظيفة، مكان…"><select id="fs"><option value="">كل القطاعات</option></select><select id="ff"><option value="">كل الوظائف</option></select><select id="fd"><option value="">كل المؤهلات</option><option value="pg">دراسات عليا</option><option value="ba">بكالوريوس</option></select><select id="fe"><option value="">كل مستويات الخبرة</option></select><span class="count" id="cnt"></span></div>'+
  '<div class="tbl"><table id="T"><thead><tr><th>لقطة</th><th data-k="co">الجهة</th><th data-k="title">الوظيفة</th><th data-k="sector">القطاع</th><th data-k="fn">الوظيفة الأساسية</th><th data-k="loc">المكان</th><th data-k="exp">الخبرة</th><th data-k="deg">المؤهل</th><th data-k="gender">الجنس</th><th data-k="age">السن</th><th data-k="sal">الراتب</th><th data-k="date">التاريخ</th><th>عبارات مفتاحية</th><th>المصدر</th></tr></thead><tbody></tbody></table></div>';
  [...new Set(ads.map(a=>a.sector))].forEach(s=>fs.add(new Option(s,s)));[...new Set(ads.map(a=>a.fn))].forEach(s=>ff.add(new Option(s,s)));['0–1 سنة','2–4 سنوات','5–9 سنوات','10 سنوات فأكثر','غير مذكورة'].forEach(s=>fe.add(new Option(s,s)));
  let sk=null,dir=1;
  const row=a=>'<tr><td>'+(a.img?'<img class="thumb" data-zoom src="'+img(a.img)+'" alt="'+esc(a.co+' — '+a.title)+'" loading="lazy">':'')+'</td><td><b>'+esc(a.co)+'</b></td><td>'+esc(a.title)+(a.note?'<div class="lead" style="font-size:12.5px;margin:0">'+esc(a.note)+'</div>':'')+(a.apps?'<span class="pill g">'+esc(a.apps)+'</span>':'')+'</td><td>'+esc(a.sector)+'</td><td>'+esc(a.fn)+'</td><td>'+esc(a.loc)+'</td><td class="num">'+expTxt(a.exp)+'</td><td>'+esc(a.deg)+'</td><td>'+esc(a.gender)+'</td><td>'+esc(a.age)+'</td><td>'+esc(a.sal)+'</td><td class="num">'+esc(a.date)+(a.status==='مغلقة'?'<br><span class="pill r">مغلقة</span>':'')+'</td><td>'+a.tags.map(t=>'<span class="pill">'+esc(t)+'</span>').join('')+'</td><td>'+ext(a.src)+esc(a.site)+' ↗</a></td></tr>';
  const draw=()=>{const s=q.value.trim();let L=ads.filter(a=>(!fs.value||a.sector===fs.value)&&(!ff.value||a.fn===ff.value)&&(!fd.value||(fd.value==='pg'?/ماجستير|دكتوراه/.test(a.deg):a.deg==='بكالوريوس'))&&(!fe.value||expBucket(a.exp)===fe.value)&&(!s||JSON.stringify(a).includes(s)));
   if(sk)L.sort((x,y)=>{let a=x[sk],b=y[sk];if(sk==='exp'){a=a[0]??99;b=b[0]??99}else{a=String(a||'');b=String(b||'')}return(a>b?1:a<b?-1:0)*dir});
   T.tBodies[0].innerHTML=L.map(row).join('');cnt.textContent=fmt(L.length)+' من '+fmt(ads.length)+' إعلانًا'};
  [q,fs,ff,fd,fe].forEach(e=>e.oninput=draw);T.querySelectorAll('th[data-k]').forEach(th=>th.onclick=()=>{const k=th.dataset.k;dir=(sk===k)?-dir:1;sk=k;draw()});draw();
};

R.phr=el=>{
  el.innerHTML=H('تفكيك عبارات الإعلانات','نص العبارة كما يرد، وما تعنيه فعلًا للخريج، وما يمكن فعله حيالها. اضغط العدد لعرض الإعلانات.')+
  '<div class="grid g2">'+A.phrases.map((p,i)=>{const L=ads.filter(a=>a.tags.includes(p.tag));const cols=['#0f766e','#7c3aed','#d97706','#db2777','#2563eb','#059669','#e0533d','#0891b2'];const c=cols[i%cols.length];
   return '<div class="card" style="margin:0;border-top:5px solid '+c+'"><div style="display:flex;gap:8px;align-items:center"><b style="font-size:17px;color:'+c+';flex:1">'+esc(p.tag)+'</b><button class="btn" onclick="this.closest(\'.card\').querySelector(\'.lst\').toggleAttribute(\'hidden\')">'+fmt(L.length)+' إعلان</button></div><div class="pill b" style="white-space:normal">'+esc(p.ar)+'</div><p style="margin:6px 0">'+esc(p.means)+'</p>'+(p.act?'<div class="ok" style="margin:4px 0">✅ '+esc(p.act)+'</div>':'')+'<div class="lst" hidden style="font-size:13px;color:#475569">'+L.map(a=>'• '+esc(a.co)+' — '+esc(a.title)).join('<br>')+'</div></div>'}).join('')+'</div>';
};

R.gov=el=>{
  const cols={planned:'#d97706',done:'#0f766e',none:'#94a3b8'};
  el.innerHTML=H('التوصيف الوظيفي في الجهات الحكومية','الزراعة (الإرشاد والحجر)، والعدل (الخبراء)، والبيئة، وسلامة الغذاء، والرقابة على الصادرات، والموانئ.')+
  '<div class="tbl" style="margin-bottom:12px"><table><tr><th>الجهة</th><th>الوظيفة</th><th>العدد</th><th>التوقيت</th><th>المرحلة</th></tr>'+A.gov.map(g=>'<tr><td>'+esc(g.ent)+'</td><td>'+esc(g.title)+'</td><td class="num">'+(g.count?fmt(g.count):'—')+'</td><td>'+esc(g.when)+'</td><td><span class="pill" style="background:'+cols[g.kind]+'22;color:'+cols[g.kind]+'">'+esc(g.stage)+'</span></td></tr>').join('')+'</table></div>'+
  A.gov.map(g=>'<div class="card" style="border-inline-start:6px solid '+cols[g.kind]+'"><h3 style="margin-top:0">'+esc(g.ent)+'</h3><div><b>الوظيفة:</b> '+esc(g.title)+' · <b>العدد:</b> '+(g.count?fmt(g.count):'—')+' <span class="lead">('+esc(g.countNote)+')</span></div><div><b>التوقيت:</b> '+esc(g.when)+'</div><div><b>المؤهل المستهدف:</b> '+esc(g.who)+'</div>'+
   '<div class="grid g2" style="margin-top:8px"><div><b>المهام والمسؤوليات</b><ul class="cl">'+g.duties.map(d=>'<li>'+esc(d)+'</li>').join('')+'</ul></div><div><b>الشروط</b><ul class="cl">'+(g.reqs.length?g.reqs.map(d=>'<li>'+esc(d)+'</li>').join(''):'<li>—</li>')+'</ul></div></div>'+
   ((g.imgs||[]).length?'<div class="grid g3" style="margin-top:8px">'+g.imgs.map(i=>'<img class="shot" data-zoom src="'+img(i)+'" alt="'+esc(g.ent)+'" loading="lazy">').join('')+'</div>':'')+
   '<div style="margin-top:8px;font-size:13px"><b>المصادر:</b> '+g.src.map((s,i)=>ext(s)+'['+(i+1)+']</a>').join(' ')+'</div></div>').join('')+
  '<div class="note">بطاقات الوصف الوظيفي التفصيلية لا تُنشر للعامة؛ ما هنا من نصوص الإعلانات والتصريحات الرسمية.</div>';
};

R.foe=el=>{
  const F=A.foe;
  el.innerHTML=H('جهاز مستقبل مصر للتنمية المستدامة','أُنشئ عام 2022 وأُعيد تنظيمه بالقانون 147 لسنة 2026 تابعًا لرئاسة الجمهورية، ويقود مشروع الدلتا الجديدة.')+
  '<h3>قنوات المتابعة الرسمية</h3><div class="grid g3">'+F.channels.map(c=>'<div class="card" style="margin:0;border-top:5px solid #65a30d"><b>'+ext(c.url)+esc(c.name)+' ↗</a></b><div class="lead" style="font-size:13.5px">'+esc(c.note)+'</div>'+(c.img?'<img class="shot" data-zoom src="'+img(c.img)+'" alt="'+esc(c.name)+'">':'')+'</div>').join('')+'</div>'+
  '<div class="warn">⚠️ صفحات غير رسمية كثيرة تعيد نشر إعلانات منسوبة للجهاز بأرقام واتساب مختلفة. اعتمد الصفحة الموثّقة وحدها، ولا تدفع أي رسوم.</div>'+
  '<h3>الخط الزمني للإعلانات (2024–2026)</h3><div class="tl">'+F.timeline.map(t=>'<div class="ev"><div class="d">'+esc(t.d)+' <span class="pill'+(/غير موثّق/.test(t.verified)?' r':'')+'">'+esc(t.verified)+'</span></div><div>'+esc(t.what)+'</div>'+(t.agri.length?'<div>'+t.agri.map(a=>'<span class="pill g">'+esc(a)+'</span>').join('')+(t.exp!=null?' <span class="pill v">خبرة ≥ '+fmt(t.exp)+' س</span>':'')+'</div>':'')+(t.img?'<img class="shot" style="max-width:420px;margin-top:6px" data-zoom src="'+img(t.img)+'" alt="'+esc(t.d)+'" loading="lazy">':'')+'<div style="font-size:13px">'+ext(t.src)+'المصدر ↗</a></div></div>').join('')+'</div>'+
  '<h3>حجم التشغيل كما صرّح به المسؤولون</h3><div class="tbl"><table><tr><th>التاريخ</th><th>التصريح</th><th>المصدر</th></tr>'+F.scale.map(s=>'<tr><td class="num">'+esc(s.d)+'</td><td>'+esc(s.v)+'</td><td>'+ext(s.src)+'↗</a></td></tr>').join('')+'</table></div>'+
  '<p class="lead" style="font-size:13.5px">الأرقام غير متسقة لأنها تقيس أشياء مختلفة (عمالة المشروع، عمالة الإنشاء، فرص الشركات المستثمرة).</p>';
};

R.gal=el=>{
  const it=[];ads.filter(a=>a.img).forEach(a=>it.push({i:a.img,c:a.co+' — '+a.title,s:a.date,u:a.src,g:'شركات',col:'#059669'}));
  A.gov.forEach(g=>(g.imgs||[]).forEach(i=>it.push({i,c:g.ent,s:g.when,u:g.src[0],g:'حكومي',col:'#d97706'})));
  A.foe.channels.filter(c=>c.img).forEach(c=>it.push({i:c.img,c:c.name,s:'الصفحة الرسمية',u:c.url,g:'مستقبل مصر',col:'#65a30d'}));
  A.foe.timeline.filter(t=>t.img).forEach(t=>it.push({i:t.img,c:'جهاز مستقبل مصر — '+t.d,s:t.verified,u:t.src,g:'مستقبل مصر',col:'#65a30d'}));
  el.innerHTML=H('صور الإعلانات','لقطات شاشة التُقطت في 6 ديسمبر 2026 من صفحات الإعلانات نفسها (أغلبها مغلق الآن). اضغط أي صورة لتكبيرها.')+
  '<div class="gal">'+it.map(x=>'<figure style="border-top:5px solid '+x.col+'"><img data-zoom src="'+img(x.i)+'" alt="'+esc(x.c)+'" loading="lazy"><figcaption><span class="pill" style="background:'+x.col+'22;color:'+x.col+'">'+x.g+'</span> <b>'+esc(x.c)+'</b><br><span class="lead">'+esc(x.s)+'</span> · '+ext(x.u)+'المصدر ↗</a></figcaption></figure>').join('')+'</div>';
};

R.src=el=>{
  const S=[];ads.forEach(a=>S.push(['شركات',a.co+' — '+a.title,a.src]));A.gov.forEach(g=>g.src.forEach(s=>S.push(['حكومي',g.ent,s])));
  A.foe.channels.forEach(c=>S.push(['مستقبل مصر',c.name,c.url]));A.foe.timeline.forEach(t=>S.push(['مستقبل مصر',t.d,t.src]));A.foe.scale.forEach(t=>S.push(['مستقبل مصر','حجم التشغيل '+t.d,t.src]));
  C.listSrc.forEach(u=>S.push(['الكليات','بيان الكليات والقبول',u]));C.grads.forEach(g=>S.push(['الخريجون',g.note,g.src]));C.heSrc.forEach(u=>S.push(['الخريجون','نشرات خريجي التعليم العالي',u]));S.push(['الخريجون','نشرة «خريجو التعليم العالي والدرجات العلمية العليا» — الإحصاء',C.capmas]);
  const dec=u=>{try{return decodeURI(u)}catch(e){return u}};
  el.innerHTML=H('المنهج والمصادر')+
  '<div class="card"><h3 style="margin-top:0">كيف جُمعت البيانات</h3><ul class="cl"><li>بحث في الويب (عربي وإنجليزي) في منصات التوظيف (وظّف، فرصنا، بيت.كوم، Workable…) وبوابات توظيف الشركات العالمية، والصحف المصرية، وبوابة الوظائف الحكومية، والجهاز المركزي للتعبئة العامة والإحصاء.</li><li>تصفح مباشر لصفحات الإعلانات ولقطات شاشة لها، وبحث في فيسبوك عن منشورات جهاز مستقبل مصر.</li><li>التواريخ النسبية («منذ شهرين») حُوّلت إلى تاريخ تقريبي بالنسبة ليوم الرصد 6 ديسمبر 2026.</li></ul></div>'+
  '<div class="card"><h3 style="margin-top:0">حدود يجب مراعاتها</h3><ul class="cl"><li>العيّنة ليست حصرًا لكل إعلانات السوق.</li><li>أرقام خريجي الزراعة لكل كلية ولكل سنة من 2021 إلى 2024، ونصيب الزراعة من الدرجات العليا، موجودة في جداول نشرة الإحصاء ولم تُتح آليًا.</li><li>عدد مقاعد «معاون خبير زراعي» داخل مسابقة الخبراء 2026 غير منشور منفصلًا.</li><li>موقع جهاز مستقبل مصر الرسمي تعذّر فتحه وقت البحث.</li></ul></div>'+
  '<div class="tbl"><table><tr><th>#</th><th>القسم</th><th>البند</th><th>الرابط</th></tr>'+S.map((r,i)=>'<tr><td class="num">'+(i+1)+'</td><td>'+r[0]+'</td><td>'+esc(r[1])+'</td><td style="max-width:420px;overflow-wrap:anywhere">'+ext(r[2])+esc(dec(r[2]).slice(0,90))+'</a></td></tr>').join('')+'</table></div>';
};

const lb=document.getElementById('lb');lb.onclick=()=>lb.classList.remove('on');
document.addEventListener('click',e=>{const t=e.target.closest('img[data-zoom]');if(!t)return;lb.querySelector('img').src=t.src;lb.querySelector('.cap').textContent=t.alt||'';lb.classList.add('on')});
document.addEventListener('keydown',e=>{if(e.key==='Escape')lb.classList.remove('on')});
const start=(location.hash||'').replace('#','');go(PAGES.some(p=>p[0]===start)?start:'home');
})();
