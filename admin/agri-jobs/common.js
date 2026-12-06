/* مشترك بين صفحات التقرير: الترويسة، التنقل، المكبّر، والرسوم */
(function(){
const PAGES=[['index.html','🏠 الملخص'],['dashboard.html','📊 لوحة البيانات'],['private.html','🏭 إعلانات الشركات'],['phrases.html','🔍 تفكيك العبارات'],['gov.html','🏛️ الجهات الحكومية'],['foe.html','🌾 جهاز مستقبل مصر'],['gallery.html','🖼️ صور الإعلانات'],['sources.html','📚 المصادر والمنهج']];
const here=(location.pathname.split('/').pop()||'index.html');
const h=document.createElement('header');h.className='top';
h.innerHTML='<div class="row"><img src="../../img/mishkat.svg" alt=""><div><h1>وظائف خريجي الزراعة — رصد وتحليل</h1><small>مشكاة · بحث مُحدَّث في '+(window.AGRI?AGRI.updated:'')+' · إعلانات 2025–2026</small></div></div>'+
 '<nav class="sub">'+PAGES.map(p=>'<a href="'+p[0]+'"'+(p[0]===here?' class="on"':'')+'>'+p[1]+'</a>').join('')+'</nav>';
document.body.prepend(h);
const f=document.createElement('footer');f.innerHTML='مشكاة · برمجيات نافعة للهاتف والحاسب — هذا التقرير تجميع لإعلانات منشورة علنًا، وكل رقم مربوط بمصدره. صور الإعلانات لقطات شاشة للتوثيق والمرجعية.';
document.body.append(f);
// مكبّر الصور
const lb=document.createElement('div');lb.id='lb';lb.innerHTML='<img alt=""><div class="cap"></div><button class="btn">إغلاق ✕</button>';document.body.append(lb);
lb.onclick=()=>lb.classList.remove('on');
document.addEventListener('click',e=>{const t=e.target.closest('img[data-zoom]');if(!t)return;lb.querySelector('img').src=t.dataset.zoom||t.src;lb.querySelector('.cap').textContent=t.alt||'';lb.classList.add('on')});
document.addEventListener('keydown',e=>{if(e.key==='Escape')lb.classList.remove('on')});
})();

window.esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
window.fmt=n=>n==null?'—':Number(n).toLocaleString('ar-EG');
window.expTxt=e=>{if(!e||(e[0]==null&&e[1]==null))return 'غير مذكورة';if(e[1]==null)return '≥ '+fmt(e[0]);return fmt(e[0])+'–'+fmt(e[1])};
window.expBucket=e=>{const m=e&&e[0];if(m==null)return 'غير مذكورة';if(m<=1)return '0–1 سنة';if(m<=4)return '2–4 سنوات';if(m<=9)return '5–9 سنوات';return '10 سنوات فأكثر'};
window.countBy=(arr,fn)=>{const m=new Map();arr.forEach(x=>{[].concat(fn(x)).forEach(k=>{if(k==null)return;m.set(k,(m.get(k)||0)+1)})});return [...m.entries()].map(([k,v])=>({k,v}))};

/* رسم أعمدة أفقية — سلسلة واحدة، القيمة مكتوبة بجوار كل عمود، تلميح عند المرور، وجدول بديل */
window.hbar=function(el,data,{title,unit='',sort=true,alt=null,note=''}={}){
  if(sort)data=[...data].sort((a,b)=>b.v-a.v);
  const max=Math.max(1,...data.map(d=>d.v));
  const id='t'+Math.random().toString(36).slice(2,7);
  el.innerHTML='<div class="chead"><h3>'+esc(title)+'</h3><button class="btn ghost" style="font-size:12.5px;padding:4px 10px" onclick="document.getElementById(\''+id+'\').classList.toggle(\'on\')">جدول</button></div>'+(note?'<div class="lead" style="font-size:13px">'+note+'</div>':'')+
   '<div class="bars">'+data.map(d=>'<div class="br" data-tip="'+esc(d.k)+': '+fmt(d.v)+unit+'"><div class="bl">'+esc(d.k)+'</div><div class="bt"><div class="bf'+(alt&&alt(d)?' alt':'')+'" style="width:'+Math.max(1.5,100*d.v/max)+'%"></div><span class="bv">'+fmt(d.v)+unit+'</span></div></div>').join('')+'<div class="tip"></div></div>'+
   '<div class="ctable" id="'+id+'"><table><tr><th>البند</th><th>العدد</th></tr>'+data.map(d=>'<tr><td>'+esc(d.k)+'</td><td class="num">'+fmt(d.v)+unit+'</td></tr>').join('')+'</table></div>';
  const ch=el.querySelector('.bars'),tip=ch.querySelector('.tip');
  ch.querySelectorAll('.br').forEach(r=>{r.addEventListener('mousemove',e=>{const b=ch.getBoundingClientRect();tip.textContent=r.dataset.tip;tip.style.left=(e.clientX-b.left+12)+'px';tip.style.top=(e.clientY-b.top-36)+'px';tip.style.opacity=1});r.addEventListener('mouseleave',()=>tip.style.opacity=0)});
};
