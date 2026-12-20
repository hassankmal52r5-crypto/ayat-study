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
/* content-sync.js - the app's link to the repo.
 *
 * Every open asks the repo for content-manifest.json and content-config.json with the network
 * first and a short timeout, keeps the last good answer on the device, and gives the loader a URL
 * with the file's own hash on it: <file>?h=<hash>. A lecture whose file changed gets a new URL, so
 * it has to be fetched again; an unchanged lecture keeps its old URL and comes from the cache
 * without a request. That is how a lecture added or edited in the repo reaches the app on the next
 * open with no new APK, and how the Semester 2 flag is read on every open.
 *
 * Nothing here is required for the app to work. With no network and no stored answer the bundled
 * copy is used exactly as before, and the semester flag falls back to the copy in the bundle.
 */
(function () {
  var MAN = "content-manifest.json";
  var CFG = "content-config.json";
  var LS_MAN = "fac.manifest.v1";
  var LS_CFG = "fac.config.v1";
  var TIMEOUT = 6000;
  var VER = "20261216a";

  var fac = window.__FAC = {
    manifest: null, config: null, ready: false, version: VER,
    from: { manifest: "none", config: "none" }
  };

  function lsGet(k) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* one JSON file, network first, never longer than TIMEOUT, never a thrown error */
  function getJSON(url) {
    return new Promise(function (resolve) {
      var done = false, ctl = null, t = null;
      function fin(v) {
        if (done) return;
        done = true;
        if (t) clearTimeout(t);
        resolve(v);
      }
      t = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) {} fin(null); }, TIMEOUT);
      try { ctl = new AbortController(); } catch (e) {}
      var sep = url.indexOf("?") < 0 ? "?" : "&";
      fetch(url + sep + "t=" + Date.now(), { cache: "no-store", signal: ctl ? ctl.signal : undefined })
        .then(function (r) {
          if (!r || !r.ok) throw new Error("http " + (r && r.status));
          return r.json();
        })
        .then(function (j) { fin(j); })
        .catch(function () { fin(null); });
    });
  }

  fac.hash = function (file) {
    var m = fac.manifest;
    if (m && m.files) {
      for (var i = 0; i < m.files.length; i++) if (m.files[i].f === file) return m.files[i].h;
    }
    return "";
  };

  /* the URL for one content file: hash-keyed when the manifest knows the file */
  fac.url = function (file) {
    var h = fac.hash(file);
    return file + (h ? "?h=" + h : "?v=" + VER);
  };

  fac.files = function () {
    var out = [], m = fac.manifest;
    if (m && m.files) for (var i = 0; i < m.files.length; i++) out.push(m.files[i].f);
    return out;
  };

  fac.sem2Open = function () {
    var c = fac.config;
    return !!(c && c.sem2 && c.sem2.open === true);
  };
  fac.sem2Message = function () {
    var c = fac.config;
    if (!c || !c.sem2) return "";
    return c.sem2.message_ar || c.sem2.message_en || "";
  };
  fac.sem2Title = function () {
    var c = fac.config;
    return (c && c.sem2 && c.sem2.title) || "Semester 2";
  };

  /* the last good answers on this device, used when the network says nothing */
  fac.manifest = lsGet(LS_MAN);
  fac.config = lsGet(LS_CFG);
  if (fac.manifest) fac.from.manifest = "stored";
  if (fac.config) fac.from.config = "stored";

  fac.ready = Promise.all([getJSON(MAN), getJSON(CFG)]).then(function (both) {
    var man = both[0], cfg = both[1];
    if (man && man.files && man.files.length) {
      fac.manifest = man;
      fac.from.manifest = "network";
      lsSet(LS_MAN, man);
    }
    if (cfg && cfg.sem2) {
      fac.config = cfg;
      fac.from.config = "network";
      lsSet(LS_CFG, cfg);
    }
    fac.ready = true;
    return fac;
  }).catch(function () { fac.ready = true; return fac; });

  /* content files the manifest lists but this device has never stored are pulled in now, a few at
     a time, so the first open after an edit already has the new lecture on disk */
  fac.warm = function () {
    if (!("caches" in window) || !fac.manifest || !fac.manifest.files) return Promise.resolve();
    var list = fac.manifest.files, i = 0, lanes = [];
    function one() {
      if (i >= list.length) return Promise.resolve();
      var e = list[i++], url = e.f + "?h=" + e.h;
      return caches.open("fac-content").then(function (c) {
        return c.match(url).then(function (hit) {
          if (hit) return null;
          return fetch(url, { cache: "no-cache" }).then(function (r) {
            return r && r.ok ? c.put(url, r.clone()).catch(function () {}) : null;
          }).catch(function () { return null; });
        });
      }).catch(function () { return null; }).then(one);
    }
    for (var n = 0; n < 4; n++) lanes.push(one());
    return Promise.all(lanes).catch(function () {});
  };
})();
