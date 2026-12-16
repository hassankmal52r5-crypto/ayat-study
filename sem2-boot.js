/* Semester 2 + Semester 1 notes loader. index.html references this file twice (a fixed ?v=1 tag
   plus a timestamped tag), so it must be safe to run more than once: it never loads the same
   content file twice, it always makes the lecture data available to the app's DATA on demand, and
   it re-syncs when the last file has loaded.

   The file list now comes from content/manifest.json, which content-sync.js fetches network-first
   on every open, and each file is requested at its own hash (file?h=<hash>). A lecture that was
   added or edited in the repo therefore gets a URL the device has never seen, so it is fetched
   once and kept; an unchanged lecture keeps its URL and is served from the cache. The lists below
   are the copy bundled with the app: they are always loaded as well, so a lecture can never go
   missing when the manifest cannot be read. */
window.__ayatLoaded = window.__ayatLoaded || {};
window.__ayatBoot = (window.__ayatBoot || 0) + 1;
(function () {
  var bundled2 = [
    "16-sem2-path2-1.js",
    "17-sem2-path2-2.js",
    "sem2-path2-3.js",
    "sem2-path2-4.js",
    "sem2-instr-1.js",
    "sem2-instr-2.js",
    "sem2-tech-1.js",
    "sem2-tech-2.js",
    "sem2-tech-3.js",
    "sem2-tech-4.js",
    "sem2-tech-4b.js",
    "sem2-comm-1.js",
    "sem2-comm-2.js",
    "sem2-comm-3.js",
    "sem2-phys-1.js",
    "sem2-phys-2.js",
    "sem2-phys-3.js",
    "sem2-phys-4.js",
    "sem2-phys-5.js",
    "sem2-phys-7.js",
    "sem2-phys-8.js",
    "sem2-phys-9.js",
    "sem2-phys-10.js",
    "sem2-phys-11.js",
    "sem2-phys-12.js",
    "sem2-phys-13.js",
    "sem2-phys-6.js",
    "sem2-prot-1.js",
    "sem2-prot-2.js",
    "sem2-prot-3.js",
    "sem2-prot-4.js",
    "sem2-prot-5.js",
    "sem2-prot-6.js",
    "sem2-sect-1.js",
    "sem2-sect-2.js",
    "sem2-sect-3.js",
    "sem2-sect-4.js",
    "sem2-sect-5.js",
    "15-sem2-core.js"
  ];
  var bundled1 = [
    "s1-fund.js",
    "s1-fund-b.js",
    "s1-elec.js",
    "s1-anat.js",
    "s1-anat-b.js",
    "s1-path.js",
    "s1-physio.js",
    "s1-physio-b.js",
    "s1-physics.js",
    "s1-physics-b.js",
    "s1-physics-c.js",
    "s1-care.js",
    "s1-care-b.js"
  ];
  var v = "20261214bootS", s1v = "20261214s1e";
  window.S1V = s1v;

  function fac() { return window.__FAC || null; }

  /* the URL the loader asks for: the manifest hash when it knows the file */
  function urlOf(f, fallback) {
    var F = fac();
    try { if (F && F.url) return F.url(f); } catch (e) {}
    return f + "?v=" + fallback;
  }

  /* bundled list first (guaranteed), then anything the manifest adds */
  function merge(bundled, test) {
    var out = bundled.slice(), seen = {};
    for (var i = 0; i < out.length; i++) seen[out[i]] = 1;
    var F = fac(), extra = [];
    try { extra = (F && F.files && F.files()) || []; } catch (e) { extra = []; }
    for (var j = 0; j < extra.length; j++) {
      var f = extra[j];
      if (seen[f] || !test(f)) continue;
      seen[f] = 1;
      out.push(f);
    }
    return out;
  }

  function isSem1(f) { return /^s1-/.test(f); }
  function isSem2(f) { return !isSem1(f) && /(^sem2-|^1[567]-sem2-)/.test(f); }

  /* Copy every semester-2 lecture that is loaded into the app's DATA.
     DATA is a top-level const in index.html, so it is reachable here as a
     bare identifier even though it is not a property of window. */
  function syncS2() {
    var n = 0;
    try {
      if (typeof SEM2 === "undefined" || !SEM2.data) return 0;
      for (var k in SEM2.data) {
        try { DATA[k] = SEM2.data[k]; n++; } catch (e) {}
      }
    } catch (e) {}
    return n;
  }
  window.__s2sync = syncS2;

  function syncS1() {
    var n = 0;
    try {
      if (typeof S1NOTES === "undefined" || !S1NOTES) return 0;
      for (var k in S1NOTES) {
        var arr = S1NOTES[k];
        if (!arr || !arr.length) continue;
        try {
          if (typeof DATA === "undefined" || !DATA[k]) continue;
          DATA[k].sections = arr;
          for (var i = 0; i < arr.length; i++) {
            try { if (S.lang[arr[i].id] === undefined) S.lang[arr[i].id] = 1; } catch (e) {}
          }
          n++;
        } catch (e) {}
      }
    } catch (e) {}
    return n;
  }
  window.__s1sync = syncS1;

  /* Any lecture opened before the copy has run still works. */
  function wrapGoLec() {
    var g = window.goLec;
    if (typeof g !== "function" || g.__s2wrapped) return;
    function w(lid) {
      syncS2();
      syncS1();
      try {
        if (typeof DATA !== "undefined" && !DATA[lid] && window.SEM2 && SEM2.data && SEM2.data[lid]) {
          DATA[lid] = SEM2.data[lid];
        }
      } catch (e) {}
      return g.apply(this, arguments);
    }
    w.__s2wrapped = 1;
    window.goLec = w;
  }

  function run() {
    var files = merge(bundled2, isSem2);
    var s1files = merge(bundled1, isSem1);
    var i = 0, j = 0, waiting = 0, s1waiting = 0;

    function finish() {
      if (waiting > 0) return;
      window.__ayatBootDone = 1;
      syncS2();
      wrapGoLec();
      try { if (typeof window.render === "function") window.render(); } catch (e) {}
    }

    function next() {
      if (i >= files.length) { finish(); return; }
      var f = files[i++];
      if (window.__ayatLoaded[f]) { next(); return; }
      window.__ayatLoaded[f] = 1;
      waiting++;
      var s = document.createElement("script");
      s.src = urlOf(f, v);
      s.onload = function () { waiting--; next(); };
      s.onerror = function () { waiting--; next(); };
      document.head.appendChild(s);
    }

    function s1finish() {
      if (s1waiting > 0) return;
      syncS1();
      try { if (typeof window.render === "function") window.render(); } catch (e) {}
    }

    function s1next() {
      if (j >= s1files.length) { s1finish(); return; }
      var f = s1files[j++];
      if (window.__ayatLoaded[f]) { s1next(); return; }
      window.__ayatLoaded[f] = 1;
      s1waiting++;
      var s = document.createElement("script");
      s.src = urlOf(f, s1v);
      s.onload = function () { s1waiting--; s1next(); };
      s.onerror = function () { s1waiting--; s1next(); };
      document.head.appendChild(s);
    }

    syncS2();
    syncS1();
    wrapGoLec();
    next();
    s1next();
  }

  /* Wait for the manifest and the config, but never longer than a moment: with no network the
     bundled lists load exactly as before, and the config falls back to the bundled copy. */
  var F = fac(), started = 0;
  function go() {
    if (started) return;
    started = 1;
    run();
    try { if (F && F.warm) setTimeout(function () { F.warm(); }, 1500); } catch (e) {}
  }
  if (F && F.ready && F.ready.then) {
    F.ready.then(go, go);
    setTimeout(go, 2500);
  } else {
    go();
  }
})();
