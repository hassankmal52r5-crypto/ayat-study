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
window.__bkHooks={
 key:function(){return cur===null?"null|":String(cur)+"|"+tab},
 ok:function(k){var c=k.split("|")[0];return c==="null"||c==="lab"||c==="plan"||c.indexOf("subj:")===0||(c.indexOf(":")<0)},
 apply:function(k){var p=k.split("|");cur=p[0]==="null"?null:p[0];tab=p[1]||"learn";DR=null;ER=null;qi=0;qscore=0;qmiss=[];qlock=false;fi=0;flipped=false;deck=null;ri=0;rshown=false;rdeck=null;render();window.scrollTo(0,0)},
 isHome:function(){return cur===null},
 goHome:function(){cur=null;render();window.scrollTo(0,0)},
 overlays:[
  function(){var t=document.getElementById("tourcard");if(t&&getComputedStyle(t).display!=="none"){tourEnd();return true}},
  function(){var e=document.querySelector(".fov,.shov");if(e){e.remove();return true}},
  function(){if(typeof fullV!=="undefined"&&fullV){killFull();return true}}
 ],
 wrap:function(sync){var _r=render;render=function(){var r=_r.apply(this,arguments);sync();return r}}
};
/* phone back button: step back inside the app */
(function(){
if(window.__bk)return;
var H=window.__bkHooks;if(!H)return;
window.__bk=1;var stack=[],last=null,pop=0;
function closeTop(){var o=H.overlays||[];for(var i=0;i<o.length;i++){try{if(o[i]())return true}catch(e){}}return false}
function stepBack(){
 if(!H.key)return false;var now=H.key();
 while(stack.length){var k=stack.pop();if(k!==now&&H.ok(k)){
  var cn=String(now).split("|")[0], ck=String(k).split("|")[0];
  /* opened straight into a lecture (deep link or a fresh open): one back goes to that subject's
     list, not all the way home */
  if(ck==="null"&&cn&&cn.indexOf("subj:")!==0&&!/^sem[12]$/.test(cn)&&cn!=="plan"&&cn!=="lab"){
   var sj=cn.replace(/[0-9]+$/,"");
   if(sj&&typeof goSubj==="function"){pop=1;try{goSubj(sj)}finally{pop=0}last=H.key();return true}}
  pop=1;try{H.apply(k)}finally{pop=0}last=H.key();return true}}
 if(!stack.length){/* a deep link or a fresh open: a lecture steps up to its own subject list */
  var c=(typeof cur!=="undefined")?cur:null;
  if(c&&String(c).indexOf("subj:")!==0&&!/^sem[12]$/.test(String(c))&&c!=="plan"&&c!=="lab"){
   var sj=String(c).replace(/[0-9]+$/,"");
   if(sj&&typeof goSubj==="function"){pop=1;try{goSubj(sj)}finally{pop=0}last=H.key();return true}}}
 if(H.isHome&&!H.isHome()&&H.goHome){pop=1;try{H.goHome()}finally{pop=0}last=H.key();return true}
 return false}
window.__bkSync=function(){var n=H.key();if(n!==last){if(!pop&&last!==null){if(stack[stack.length-1]===n)stack.pop();else{stack.push(last);if(stack.length>60)stack.shift()}}last=n}};
function guard(){try{history.pushState({g:1},"")}catch(e){}}
try{history.replaceState({b:1},"")}catch(e){}
var armed=0,EV=["pointerup","touchend","click","keydown"];
function arm(){if(armed)return;armed=1;EV.forEach(function(t){removeEventListener(t,arm,true)});guard()}
EV.forEach(function(t){addEventListener(t,arm,true)});
addEventListener("popstate",function(){
 var s=history.state;if(s&&s.g)return;
 if(closeTop()||(H.step?H.step():stepBack())){guard();return}
 history.back()});
last=H.key?H.key():null;
if(H.wrap)H.wrap(window.__bkSync);
})();
