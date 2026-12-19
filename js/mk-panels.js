(function(){
  function add(p,cls){var d=document.createElement('div');d.className='fx '+cls;d.setAttribute('aria-hidden','true');p.insertBefore(d,p.firstChild);}
  var big=document.querySelector('.panel.big'),dod=document.querySelector('.panel.dod');
  if(big){['shade','sky-sil','orb','stars'].forEach(function(c){add(big,c)});}
  if(dod){['lamp','frame','girih'].forEach(function(c){add(dod,c)});dod.setAttribute('data-day',String(new Date().getDay()));}
  function sky(){
    if(!big)return;var q=(location.search.match(/[?&]sky=(\w+)/)||[])[1],p=q;
    if(!p){try{p=window.MK_BG&&MK_BG.periodNow(new Date());}catch(e){}}
    if(!p){var h=new Date().getHours();p=h<5?'isha':h<7?'fajr':h<9?'shuruq':h<14?'zuhr':h<17?'asr':h<19?'maghrib':'isha';}
    big.setAttribute('data-sky',p);
  }
  sky();setTimeout(sky,1500);setInterval(sky,60000);
})();
