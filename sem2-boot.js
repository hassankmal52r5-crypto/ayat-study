/* Semester 2 loader. index.html references this file twice (a fixed ?v=1 tag
   plus a timestamped tag), so this file must be safe to run more than once:
   it never loads the same content file twice, it always makes the semester-2
   lecture data available to the app's DATA on demand, and it re-syncs when the
   last file has loaded. */
window.__ayatLoaded = window.__ayatLoaded || {};
window.__ayatBoot = (window.__ayatBoot || 0) + 1;
(function () {
  var files = [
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
  var v = "20261214bootS", i = 0, waiting = 0;
  window.S1V = v;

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

  /* Any lecture opened before the copy has run still works. */
  function wrapGoLec() {
    var g = window.goLec;
    if (typeof g !== "function" || g.__s2wrapped) return;
    function w(lid) {
      syncS2();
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
    s.src = f + "?v=" + v;
    s.onload = function () { waiting--; next(); };
    s.onerror = function () { waiting--; next(); };
    document.head.appendChild(s);
  }

  syncS2();
  wrapGoLec();
  next();
})();
