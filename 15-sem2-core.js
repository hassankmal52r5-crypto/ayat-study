/* The footer is one block, never a stack of lines that can land on top of each other. This lives
   here rather than in index.html so it reaches the app through the content update path instead of
   needing a new APK. */
(function () {
  try {
    if (document.getElementById("fac-footer-fix")) return;
    var st = document.createElement("style");
    st.id = "fac-footer-fix";
    st.textContent = ".footer-note{display:block;position:static;clear:both;text-align:center;" +
      "font-size:11.5px;color:var(--muted);margin:22px auto 12px;padding:0 6px;line-height:1.65;" +
      "max-width:100%;overflow-wrap:anywhere}" +
      ".figcaprow{display:flex;align-items:center;gap:10px;margin:8px 2px 0}" +
      ".figcaprow .figcap{flex:1;margin:0;text-align:left}" +
      "#hdr{padding-top:calc(14px + env(safe-area-inset-top,0px))!important}" +
      "#hdr .hrow h1{font-size:19px!important;line-height:1.15!important;letter-spacing:-.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100% - 84px)}" +
      "@media (max-width:389px){#hdr .hrow h1{font-size:17px!important}}" +
      "#tourcard{position:fixed;left:10px;right:10px;bottom:14px;top:auto!important;max-height:46vh;overflow:auto}" +
      ".figzoom{position:static;flex:none;width:34px;height:34px;display:flex;align-items:center;" +
      "justify-content:center;border:0;border-radius:99px;background:#ede9fe;color:#5b3fa8;cursor:pointer}";
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
})();

/* The zoom control belongs in the caption row, never on the picture: a button over a figure's own
   label hides the very words the figure is there to show. Overrides the shell's frame so this
   reaches the app through the content path instead of needing a new APK. */
(function () {
  try {
    if (!window.figFrame) return;
    var ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.6 15.6 L21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M10.5 7.5v6M7.5 10.5h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    window.figFrame = function (f) {
      if (!f) return "";
      var cap = f.cap || "", src = f.src || f.img || "";
      var img = f.src ? 'src="' + src + '"' : 'data-f="' + src + '"';
      return '<div class="figwrap"><img class="figimg" alt="' + cap.replace(/"/g, "") + '" ' + img + '></div>' +
        '<div class="figcaprow"><div class="figcap">' + cap + '</div>' +
        '<button class="figzoom" type="button" aria-label="تكبير الشكل" onclick="openPic(\'' + src + '\',\'' + (f.src ? "src" : "") + '\')">' + ICON + '</button></div>';
    };
  } catch (e) {}
})();

/* Semester 2 overlay: adds a semester picker and Semester 2 subjects.
   Semester 1 code, data and the study plan are left untouched. */
(function () {
  /* The picker must exist even when no Semester 2 lecture is loaded (the lock is shut and those
     files are no longer fetched at boot). An empty skeleton is enough for the locked card. */
  window.SEM2 = window.SEM2 || { data: {}, subjects: {} };
  var S2 = window.SEM2;

  /* lecture content goes into DATA so the existing lecture pages work */
  for (var k in S2.data) { DATA[k] = S2.data[k]; }

  var SEM1 = ["elec", "anat", "path", "physio", "physics", "fund", "care"];

  function subs2() { return Object.keys(S2.subjects); }
  function built2(subj) {
    var r = [], d = S2.subjects[subj];
    (d.titles || []).forEach(function (t, i) { var lid = subj + (i + 1); if (DATA[lid]) r.push(lid); });
    return r;
  }
  function semSubs(n) {
    if (n === 1) return SEM1.filter(function (k) { return builtLecs(k).length > 0; });
    return subs2().filter(function (k) { return built2(k).length > 0; });
  }
  function semCount(n) {
    var t = 0;
    semSubs(n).forEach(function (k) { t += (n === 1 ? builtLecs(k).length : built2(k).length); });
    return t;
  }
  function defOf(subj) { return S2.subjects[subj] || SUBJECTS[subj]; }
  function lecsOf(subj) { return S2.subjects[subj] ? built2(subj) : builtLecs(subj); }

  /* Semester 2 lock: content-config.json in the repo carries sem2.open. content-sync.js reads it
     network-first on every open and keeps the last good answer on the device, so flipping the flag
     in the repo opens or closes Semester 2 on the next open with no new APK. With no config at all
     the bundled copy decides, which ships closed. */
  function facCfg() { return window.__FAC || null; }
  function s2Open() {
    var F = facCfg();
    if (F && typeof F.sem2Open === "function") return F.sem2Open();
    return true;
  }
  function s2Msg() {
    var F = facCfg();
    if (F && typeof F.sem2Message === "function") return F.sem2Message();
    return "";
  }
  window.__facSem2Open = s2Open;

  window.semSubs = semSubs;
  window.semCount = semCount;
  window.goSem = function (n) { cur = "sem" + n; render(); window.scrollTo(0, 0); };

  window.headerHome = function () {
    hdr.innerHTML = '<div class="hrow"><h1>Faculty of Radiology Level 2</h1><button class="tourbtn" onclick="tourStart()">؟ جولة</button></div><p>Semester 1 · Semester 2 · offline</p>';
  };

  var LOCK = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#4c1d95" stroke-width="2.4" stroke-linecap="round" style="vertical-align:-2px;margin-left:4px"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>';
  var BIGLOCK = '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#5b3fa8" stroke-width="1.9" stroke-linecap="round" style="display:block;margin:0 auto"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>';
  window.home = function () {
    headerHome();
    var h = "";
    [1, 2].forEach(function (n) {
      var subs = semSubs(n), nl = semCount(n);
      var locked = n === 2 && !s2Open();
      h += '<button class="card subj" onclick="goSem(' + n + ')">' +
        '<h2>Semester ' + n + (locked ? LOCK : '') + '</h2>' +
        '<div class="lec">' + (locked ? 'مقفول مؤقتاً · locked' : subs.length + ' subjects · ' + nl + ' lectures in the app') + '</div>' +
        '</button>';
    });
    app.innerHTML = h;
  };

  window.semView = function (n) {
    if (n === 2 && !s2Open()) {
      var msg = s2Msg();
      hdr.innerHTML = '<button class="back" onclick="goHome()">&#8592; Semesters</button>' +
        '<div class="hrow"><h1>Semester 2</h1></div><p>locked</p>';
      app.innerHTML = '<div class="card" style="text-align:center;padding:26px 18px">' +
        BIGLOCK +
        '<h2 style="margin:12px 0 8px">Semester 2</h2>' +
        '<div dir="rtl" style="font-size:15.5px;line-height:1.8;color:#4c1d95">' + (msg || 'الترم التاني مقفول مؤقتاً.') + '</div>' +
        '</div>';
      return;
    }
    var subs = semSubs(n);
    hdr.innerHTML = '<button class="back" onclick="goHome()">&#8592; Semesters</button><div class="hrow"><h1>Semester ' + n + '</h1><button class="tourbtn" onclick="tourStart()">؟ جولة</button></div><p>' + subs.length + ' subjects · offline</p>';
    var h = "";
    subs.forEach(function (subj) {
      var d = defOf(subj), nB = lecsOf(subj).length, nT = (d.titles || []).length;
      h += '<button class="card subj" onclick="goSubj(\'' + subj + '\')">' +
        '<h2>' + d.name + '</h2><div class="lec">' + (nB === nT ? nT + ' lectures' : nB + ' of ' + nT + ' lectures in the app') + '</div>' +
        '</button>';
    });
    /* No study plan card: the plan belongs to the other app. */
    h += '<div class="footer-note">Content from your lecture slides only · Tap any English word for its Arabic translation · Progress is saved on this device.</div>';
    app.innerHTML = h;
  };

  window.picker = function (subj) {
    var d = defOf(subj);
    var sem = S2.subjects[subj] ? 2 : 1;
    hdr.innerHTML = '<button class="back" onclick="goSem(' + sem + ')">&#8592; Subjects</button><div class="hrow"><h1>' + d.name + '</h1><button class="tourbtn" onclick="tourStart()">؟ جولة</button></div><p>اختار/ي المحاضرة · pick a lecture</p>';
    var h = "";
    (d.titles || []).forEach(function (t, i) {
      var lid = subj + (i + 1), built = !!DATA[lid];
      if (built) {
        /* every count here is optional: a lecture that carries no quiz, no recall or no sections
           still gets its card. Before this, one such lecture threw inside the loop and the whole
           subject screen failed to paint, which is why Fundamentals of Radiography looked dead. */
        var dd = DATA[lid] || {};
        var nq = (dd.quiz || []).length, nr = (dd.recall || []).length, ns = (dd.sections || []).length;
        h += '<button class="card subj" onclick="goLec(\'' + lid + '\')">' +
          '<h2>Lecture ' + (i + 1) + '</h2><div class="lec">' + t + '</div>' +
          '<div class="pct">' + (dd.slides ? dd.slides + " slides · " : "") + (ns ? ns + ' sections · ' : '') + nq + ' quiz Qs · ' + nr + ' recall Qs</div>' +
          '</button>';
      } else {
        h += '<div class="card subj" style="opacity:.55;cursor:default">' +
          '<h2>Lecture ' + (i + 1) + '</h2><div class="lec">' + t + '</div>' +
          '<div class="pct">not in the app yet</div></div>';
      }
    });
    app.innerHTML = h;
  };

  var R = window.render;
  window.render = function () {
    if (!cur || cur === "plan") { home(); return; }
    if (cur === "sem1" || cur === "sem2") { semView(+cur.slice(3)); return; }
    return R.apply(this, arguments);
  };

  render();
})();

/* Arabic visible by default: every section opens with its translation shown under each part,
   the same as the other app. Tapping a section's ع/EN switch still hides or shows it per section. */
(function () {
  try {
    if (typeof S === "undefined" || typeof DATA === "undefined") return;
    var changed = 0;
    for (var k in DATA) {
      var d = DATA[k];
      if (!d || !d.sections) continue;
      for (var i = 0; i < d.sections.length; i++) {
        var id = d.sections[i].id;
        if (id && S.lang[id] === undefined) { S.lang[id] = 1; changed++; }
      }
    }
    if (changed) save();
  } catch (e) {}
})();

/* Semester 1 notes override, loaded on demand.
   A subject's rebuilt notes live in s1-<subject>.js as
   Object.assign(window.S1NOTES, {"<lecture id>": [sections...]});
   the file is fetched the first time one of that subject's lectures is opened. */
window.S1NOTES = window.S1NOTES || {};
(function () {
  var LOADED = {}, TRYING = {}, WAIT = {};
  /* fund18 exists in the Drive folder but was never in the app data. */
  function ensureFund18() {
    try {
      if (typeof DATA === "undefined" || typeof SUBJECTS === "undefined" || !SUBJECTS.fund) return;
      var title = "Contrast studies and contrast media";
      if (!DATA.fund18) {
        DATA.fund18 = {slides: 30, name: "Fundamentals of Radiography", short: "Fund",
          lec: "Lecture 18 - " + title, sections: [], quiz: [], recall: []};
      }
      var t = SUBJECTS.fund.titles;
      if (t && t.indexOf(title) < 0) t.splice(17, 0, title);
    } catch (e) {}
  }
  ensureFund18();
  function applySubject(subj) {
    ensureFund18();
    for (var lid in S1NOTES) {
      if (String(lid).replace(/\d+$/, "") !== subj) continue;
      if (!DATA[lid]) continue;
      DATA[lid].sections = S1NOTES[lid];
      for (var i = 0; i < S1NOTES[lid].length; i++) {
        var id = S1NOTES[lid][i].id;
        if (id && S.lang[id] === undefined) S.lang[id] = 1;
      }
    }
    try { save(); } catch (e) {}
  }
  function done(subj) {
    var q = WAIT[subj] || [];
    delete WAIT[subj]; delete TRYING[subj];
    q.forEach(function (f) { try { f(); } catch (e) {} });
  }
  function loadSubject(subj, cb) {
    if (LOADED[subj]) return cb();
    if (TRYING[subj]) { WAIT[subj].push(cb); return; }
    TRYING[subj] = 1; WAIT[subj] = [cb];
    var chunks = ["s1-" + subj + ".js", "s1-" + subj + "-b.js", "s1-" + subj + "-c.js", "s1-" + subj + "-d.js"];
    var ci = 0;
    function nextChunk() {
      if (ci >= chunks.length) { LOADED[subj] = 1; applySubject(subj); done(subj); return; }
      var s = document.createElement("script");
      s.src = (window.__FAC && window.__FAC.url) ? window.__FAC.url(chunks[ci]) : chunks[ci] + "?v=" + (window.S1V || "1");
      ci++;
      s.onload = function () { nextChunk(); };
      s.onerror = function () { nextChunk(); };
      document.head.appendChild(s);
    }
    nextChunk();
  }
  var orig = window.goLec;
  if (typeof orig === "function") {
    window.goLec = function (lid, t) {
      var subj = String(lid || "").replace(/\d+$/, "");
      var isSem2 = window.SEM2 && SEM2.subjects && SEM2.subjects[subj];
      if (isSem2 || LOADED[subj]) return orig(lid, t);
      if (typeof SUBJECTS === "undefined" || !SUBJECTS[subj]) return orig(lid, t);
      loadSubject(subj, function () { orig(lid, t); });
    };
  }
})();

/* The home card counts are computed by index.html before this file registers
   fund18, so refresh the current screen once everything is registered. */
try { if (typeof window.render === "function") window.render(); } catch (e) {}
