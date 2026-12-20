(function(){try{
if(window.__langfix3)return;window.__langfix3=1;
var AR=/[\u0600-\u06FF]/;
function caps(root){
  var cs=(root||document).querySelectorAll('.figcap');
  for(var i=0;i<cs.length;i++){
    var e=cs[i];
    if(!e.getAttribute('data-en')){
      var t=(e.textContent||'').replace(/\s+/g,' ').trim();
      var parts=t.split(/\s+\u2014\s+/);
      if(parts.length>=2){
        var a=parts[0], b=parts.slice(1).join(' \u2014 ');
        if(AR.test(a)&&!AR.test(b)){var tmp=a;a=b;b=tmp;}
        e.setAttribute('data-en',a);e.setAttribute('data-ar',b);
      }
    }
    var en=e.getAttribute('data-en'), ar=e.getAttribute('data-ar');
    if(en){
      var card=e.closest('.sec'); var on=!!(card&&card.classList.contains('show-ar'));
      e.textContent = on?ar:en;
      e.setAttribute('dir', on?'rtl':'ltr');
    }
  }
}
window.toggleLang=function(btn,secid){var c=btn.closest('.sec');if(!c)return;var on=!c.classList.contains('show-ar');c.classList.toggle('show-ar',on);btn.classList.toggle('on',on);btn.setAttribute('aria-checked',on?'true':'false');var k=btn.querySelector('.knob');if(k)k.textContent=on?'\u0639':'EN';caps(c);};
function scrub(){var cs=document.querySelectorAll('#app .card.sec');for(var i=0;i<cs.length;i++){var c=cs[i];if(c.classList.contains('show-ar'))c.classList.remove('show-ar');var b=c.querySelector('.langbtn');if(b){b.classList.remove('on');b.setAttribute('aria-checked','false');var k=b.querySelector('.knob');if(k)k.textContent='EN';}}caps(document);}
if(typeof window.render==='function'&&!window.render.__langfix){var r=window.render;var w=function(){var x=r.apply(this,arguments);scrub();return x;};w.__langfix=1;window.render=w;}
}catch(e){}})();
window.SEM2=window.SEM2||{subjects:{},lectures:{},data:{}};
/* Lecture 4 lives in sem2-tech-4b.js; this file is kept only so the bundled load order still works. */
