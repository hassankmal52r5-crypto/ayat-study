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
  window.SEM2 = window.SEM2 || { data: {}, subjects: {}, lectures: {} };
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
  window.goSem = function (n) { cur = "sem" + n; render(); window.scrollTo(0, 0); try{window.__bkSync&&window.__bkSync()}catch(e){} };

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
  /* Pathology 1 lecture 3 used to count a 26-slide review deck that repeated the lecture and is now
     dropped, so the badge said 78 slides. The lecture is 52. The other five Pathology 1 counts match
     their sources, so only this one is corrected. */
  try { if (typeof DATA !== "undefined" && DATA.path3) DATA.path3.slides = 52; } catch (e) {}
  /* Lectures rebuilt in the new shape carry their own figures inside their cards. index.html still
     carries the old per-position picture list (PICS) and picsFor() injects it by section index, so in
     a rebuilt lecture it puts the wrong picture under a card or repeats one that is already there.
     Every lecture listed here has its PICS entry cleared. Add a subject to this table when it is
     integrated, and only the lectures that were actually rebuilt. */
  var REBUILT = {
    fund: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26],
    path: [1, 2, 3, 4, 5, 6],
    care: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
    physio: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
    elec: [1, 2, 3, 4, 5, 6, 7, 8],
    anat: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    physics: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]
  };
  function clearRebuiltPics() {
    try {
      if (typeof PICS === "undefined" || !PICS) return false;
      Object.keys(REBUILT).forEach(function (sub) {
        REBUILT[sub].forEach(function (n) {
          var k = sub + n;
          if (PICS[k]) PICS[k] = [];
        });
      });
      return true;
    } catch (e) { return false; }
  }
  if (!clearRebuiltPics()) {
    try { document.addEventListener("DOMContentLoaded", clearRebuiltPics); } catch (e) {}
    setTimeout(clearRebuiltPics, 600);
  }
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
  /* Only ask for files the app actually has. The four fixed names below are the
     old shape; a subject now carries any number of parts (s1-physics-01.js ...
     s1-physics-17.js, s1-anat.js and s1-anat-b.js). The manifest knows which
     files exist, so build the list from it and never request a missing one. */
  function chunkList(subj) {
    var base = ["s1-" + subj + ".js", "s1-" + subj + "-b.js", "s1-" + subj + "-c.js", "s1-" + subj + "-d.js"];
    var F = window.__FAC, m = F && F.manifest;
    if (m && m.files && m.files.length) {
      var re = new RegExp("^s1-" + subj + "(-b|-c|-d|-\\d+)?\\.js$");
      var out = [];
      for (var i = 0; i < m.files.length; i++) { if (re.test(m.files[i].f)) out.push(m.files[i].f); }
      if (out.length) {
        out.sort(function (a, b) { return a.localeCompare(b, undefined, { numeric: true }); });
        return out;
      }
    }
    return base;
  }
  function loadSubject(subj, cb) {
    if (LOADED[subj]) return cb();
    if (TRYING[subj]) { WAIT[subj].push(cb); return; }
    TRYING[subj] = 1; WAIT[subj] = [cb];
    var chunks = chunkList(subj);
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

/* ---------------------------------------------------------------------------
   The look: one treatment for every tab and button in the app. Each item keeps
   its own shape and its own words; what it gains is its own colour and an icon
   drawn here, as paths, so nothing comes from an icon set and no emoji is used
   as an icon. Colour, tint and icon travel together, so a tab or a button reads
   as one thing. This lives in the content file, not in index.html, so it reaches
   installs that already have the app without a new APK.
   --------------------------------------------------------------------------- */
(function () {
  try {
    if (document.getElementById("fac-look")) return;
    var I = {
      learn: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"black\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 5.5A2.5 2.5 0 0 1 5.5 3H11v18H5.5A2.5 2.5 0 0 1 3 18.5z\"/><path d=\"M21 5.5A2.5 2.5 0 0 0 18.5 3H13v18h5.5A2.5 2.5 0 0 0 21 18.5z\"/></svg>",
      notes: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"black\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"3.5\" width=\"16\" height=\"17\" rx=\"2.5\"/><path d=\"M8 8.5h8M8 12.5h8M8 16.5h5\"/></svg>",
      quiz: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"black\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M9.2 9.3a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.3-2.8 4\"/><path d=\"M12 17.4h.01\"/></svg>",
      recall: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"black\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M13.2 2.5 4.6 13.4h5.6l-.9 8.1 8.6-10.9h-5.6z\"/></svg>",
      prog: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"black\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20V10M10 20V4M16 20v-7M22 20H2\"/></svg>",
      arrow: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"black\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 18l-6-6 6-6\"/></svg>",
      compass: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"black\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M15.5 8.5l-2 5-5 2 2-5z\"/></svg>",
      expand: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"black\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3\"/></svg>",
      close: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"black\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 6l12 12M18 6 6 18\"/></svg>",
      stack: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"black\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3 3 7.5l9 4.5 9-4.5z\"/><path d=\"M3 12.5 12 17l9-4.5M3 17 12 21.5 21 17\"/></svg>",
      lock: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"black\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"11\" width=\"16\" height=\"10\" rx=\"2.5\"/><path d=\"M8 11V7.5a4 4 0 0 1 8 0V11\"/></svg>",
      check: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"black\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 12.5 9.5 18 20 6.5\"/></svg>",
      cross: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"black\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 6l12 12M18 6 6 18\"/></svg>",
      tag: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"black\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20.6 13.4 12 22l-9-9V3h10z\"/><circle cx=\"7.5\" cy=\"7.5\" r=\"1.4\"/></svg>"
    };
    function u(svg) { return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'; }
    function mask(svg) { return u(svg) + " center/contain no-repeat"; }
    var css =
      ".tabs{gap:7px!important}" +
      ".tabs button{display:flex!important;flex-direction:column!important;align-items:center;gap:4px;" +
        "background:#fff!important;color:#6b7280!important;border-radius:14px!important;" +
        "box-shadow:inset 0 0 0 1px #eee7fb,0 1px 3px rgba(46,16,101,.06)!important}" +
      ".tabs button::before{content:\"\";width:18px;height:18px;background:currentColor;display:block}" +
      ".tabs button.on{background:var(--tt)!important;color:var(--tc)!important;" +
        "box-shadow:inset 0 0 0 1.5px var(--tc),0 2px 8px rgba(46,16,101,.10)!important}" +
      ".tabs button:nth-child(1){--tc:#7c3aed;--tt:#f5f3ff}" +
      ".tabs button:nth-child(2){--tc:#0d9488;--tt:#ecfdf5}" +
      ".tabs button:nth-child(3){--tc:#c2740a;--tt:#fffbeb}" +
      ".tabs button:nth-child(4){--tc:#e11d48;--tt:#fff1f2}" +
      ".tabs button:nth-child(5){--tc:#2563eb;--tt:#eff6ff}" +
      ".tabs button:nth-child(1)::before{-webkit-mask:" + mask(I.learn) + ";mask:" + mask(I.learn) + "}" +
      ".tabs button:nth-child(2)::before{-webkit-mask:" + mask(I.notes) + ";mask:" + mask(I.notes) + "}" +
      ".tabs button:nth-child(3)::before{-webkit-mask:" + mask(I.quiz) + ";mask:" + mask(I.quiz) + "}" +
      ".tabs button:nth-child(4)::before{-webkit-mask:" + mask(I.recall) + ";mask:" + mask(I.recall) + "}" +
      ".tabs button:nth-child(5)::before{-webkit-mask:" + mask(I.prog) + ";mask:" + mask(I.prog) + "}" +
      ".back{display:inline-flex!important;align-items:center;gap:5px;background:rgba(255,255,255,.16)!important;" +
        "border:1px solid rgba(255,255,255,.38)!important;border-radius:99px!important;padding:5px 13px 5px 9px!important;" +
        "font-size:12.5px!important;margin:0 0 9px!important}" +
      ".back::before{content:\"\";width:15px;height:15px;background:currentColor;-webkit-mask:" + mask(I.arrow) + ";mask:" + mask(I.arrow) + "}" +
      ".tourbtn{display:inline-flex!important;align-items:center;gap:6px}" +
      ".tourbtn::before{content:\"\";width:15px;height:15px;background:currentColor;-webkit-mask:" + mask(I.compass) + ";mask:" + mask(I.compass) + "}" +
      ".chip{display:inline-flex!important;align-items:center;gap:6px}" +
      ".chip::before{content:\"\";width:13px;height:13px;background:currentColor;opacity:.75;-webkit-mask:" + mask(I.tag) + ";mask:" + mask(I.tag) + "}" +
      ".vexp{display:inline-flex!important;align-items:center;gap:5px}" +
      ".vexp::before{content:\"\";width:14px;height:14px;background:currentColor;-webkit-mask:" + mask(I.expand) + ";mask:" + mask(I.expand) + "}" +
      ".vfx{display:inline-flex!important;align-items:center;gap:6px;background:#fff1f2!important;color:#be123c!important;" +
        "border:1px solid #fecdd3!important;border-radius:99px!important;padding:7px 14px!important}" +
      ".vfx::before{content:\"\";width:14px;height:14px;background:currentColor;-webkit-mask:" + mask(I.close) + ";mask:" + mask(I.close) + "}" +
      ".btn.ghost{background:#f5f3ff!important;color:#6d28d9!important;border:1.5px solid #ddd6fe!important}" +
      ".opt.ok::after{content:\"\";float:right;width:17px;height:17px;background:#16a34a;-webkit-mask:" + mask(I.check) + ";mask:" + mask(I.check) + "}" +
      ".opt.bad::after{content:\"\";float:right;width:17px;height:17px;background:#dc2626;-webkit-mask:" + mask(I.cross) + ";mask:" + mask(I.cross) + "}" +
      ".card.subj[onclick*=\"goSem(1)\"],.card.subj[onclick*=\"homeS1()\"]{background:linear-gradient(135deg,#faf7ff,#f1ebff)!important;" +
        "box-shadow:inset 0 0 0 1.5px #e2d9fb,0 2px 10px rgba(46,16,101,.07)!important;position:relative;padding-left:66px!important}" +
      ".card.subj[onclick*=\"goSem(2)\"],.card.subj[onclick*=\"homeS2Locked()\"]{background:linear-gradient(135deg,#f8fafc,#eef2f7)!important;" +
        "box-shadow:inset 0 0 0 1.5px #e2e8f0,0 2px 10px rgba(46,16,101,.06)!important;position:relative;padding-left:66px!important}" +
      ".card.subj[onclick*=\"goSem(1)\"]::before,.card.subj[onclick*=\"homeS1()\"]::before," +
      ".card.subj[onclick*=\"goSem(2)\"]::before,.card.subj[onclick*=\"homeS2Locked()\"]::before{content:\"\";position:absolute;left:16px;top:50%;" +
        "transform:translateY(-50%);width:38px;height:38px;border-radius:13px;background:#ede9fe}" +
      ".card.subj[onclick*=\"goSem(2)\"]::before,.card.subj[onclick*=\"homeS2Locked()\"]::before{background:#e2e8f0}" +
      ".card.subj[onclick*=\"goSem(1)\"]::after,.card.subj[onclick*=\"homeS1()\"]::after," +
      ".card.subj[onclick*=\"goSem(2)\"]::after,.card.subj[onclick*=\"homeS2Locked()\"]::after{content:\"\";position:absolute;left:25px;top:50%;" +
        "transform:translateY(-50%);width:20px;height:20px;background:#5b3fa8}" +
      ".card.subj[onclick*=\"goSem(1)\"]::after,.card.subj[onclick*=\"homeS1()\"]::after{-webkit-mask:" + mask(I.stack) + ";mask:" + mask(I.stack) + "}" +
      ".card.subj[onclick*=\"goSem(2)\"]::after,.card.subj[onclick*=\"homeS2Locked()\"]::after{background:#64748b;-webkit-mask:" + mask(I.lock) + ";mask:" + mask(I.lock) + "}";
    var st = document.createElement("style");
    st.id = "fac-look";
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);

    /* The words stay; the glyph that used to stand in for an icon goes, because the
       drawn icon now carries it. */
    function strip(el, re) {
      if (!el || el.dataset.lk) return;
      el.dataset.lk = "1";
      /* Only the leading text node changes: a button can hold a child span (the quiz verdict
         carries the Arabic explanation) and rewriting textContent would throw it away. */
      var n = el.firstChild;
      if (n && n.nodeType === 3) {
        var t = n.nodeValue.replace(re, "").replace(/^\s+/, "");
        if (t) n.nodeValue = t;
      }
    }
    function sweep() {
      document.querySelectorAll(".tourbtn").forEach(function (b) { strip(b, /^\s*[؟?]\s*/); });
      document.querySelectorAll(".vexp").forEach(function (b) { strip(b, /^\s*⤢\s*/); });
      document.querySelectorAll(".vfx").forEach(function (b) { strip(b, /^\s*✕\s*/); });
      document.querySelectorAll(".back").forEach(function (b) { strip(b, /^\s*←\s*/); });
    }
    sweep();
    try {
      new MutationObserver(function () { sweep(); }).observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
  } catch (e) {}
})();

/* The subject cards are buttons too, so each subject gets its own ink, its own tint and its own
   drawn mark, on top of the tab bar and the header. Shapes and words stay as they were. */
(function () {
  try {
    if (document.getElementById("fac-look-subs")) return;
    var css = ".card.subj[onclick*=\"goSubj('elec')\"]{background:linear-gradient(135deg,#fff,#f5f3ff)!important;box-shadow:inset 0 0 0 1.5px #ede9fe,0 2px 10px rgba(46,16,101,.06)!important;position:relative;padding-left:66px!important}.card.subj[onclick*=\"goSubj('elec')\"]::before{content:\"\";position:absolute;left:16px;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:13px;background:#ede9fe}.card.subj[onclick*=\"goSubj('elec')\"]::after{content:\"\";position:absolute;left:25px;top:50%;transform:translateY(-50%);width:20px;height:20px;background:#6d28d9;-webkit-mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M13.2%202.5%204.6%2013.4h5.6l-.9%208.1%208.6-10.9h-5.6z%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M13.2%202.5%204.6%2013.4h5.6l-.9%208.1%208.6-10.9h-5.6z%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat}.card.subj[onclick*=\"goSubj('anat')\"]{background:linear-gradient(135deg,#fff,#ecfeff)!important;box-shadow:inset 0 0 0 1.5px #cffafe,0 2px 10px rgba(46,16,101,.06)!important;position:relative;padding-left:66px!important}.card.subj[onclick*=\"goSubj('anat')\"]::before{content:\"\";position:absolute;left:16px;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:13px;background:#cffafe}.card.subj[onclick*=\"goSubj('anat')\"]::after{content:\"\";position:absolute;left:25px;top:50%;transform:translateY(-50%);width:20px;height:20px;background:#0e7490;-webkit-mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%225.5%22%20r%3D%222.5%22%2F%3E%3Cpath%20d%3D%22M12%208v7M12%2015l-3%205M12%2015l3%205M7%2010.5h10%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%225.5%22%20r%3D%222.5%22%2F%3E%3Cpath%20d%3D%22M12%208v7M12%2015l-3%205M12%2015l3%205M7%2010.5h10%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat}.card.subj[onclick*=\"goSubj('path')\"]{background:linear-gradient(135deg,#fff,#fff1f2)!important;box-shadow:inset 0 0 0 1.5px #ffe4e6,0 2px 10px rgba(46,16,101,.06)!important;position:relative;padding-left:66px!important}.card.subj[onclick*=\"goSubj('path')\"]::before{content:\"\";position:absolute;left:16px;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:13px;background:#ffe4e6}.card.subj[onclick*=\"goSubj('path')\"]::after{content:\"\";position:absolute;left:25px;top:50%;transform:translateY(-50%);width:20px;height:20px;background:#be123c;-webkit-mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%228%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%223%22%2F%3E%3Cpath%20d%3D%22M12%204v3M12%2017v3M4%2012h3M17%2012h3%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%228%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%223%22%2F%3E%3Cpath%20d%3D%22M12%204v3M12%2017v3M4%2012h3M17%2012h3%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat}.card.subj[onclick*=\"goSubj('physio')\"]{background:linear-gradient(135deg,#fff,#fffbeb)!important;box-shadow:inset 0 0 0 1.5px #fef3c7,0 2px 10px rgba(46,16,101,.06)!important;position:relative;padding-left:66px!important}.card.subj[onclick*=\"goSubj('physio')\"]::before{content:\"\";position:absolute;left:16px;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:13px;background:#fef3c7}.card.subj[onclick*=\"goSubj('physio')\"]::after{content:\"\";position:absolute;left:25px;top:50%;transform:translateY(-50%);width:20px;height:20px;background:#b45309;-webkit-mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M2%2013h4l2-5%203%2010%202.5-6%201.5%203h5%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M2%2013h4l2-5%203%2010%202.5-6%201.5%203h5%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat}.card.subj[onclick*=\"goSubj('physics')\"]{background:linear-gradient(135deg,#fff,#eff6ff)!important;box-shadow:inset 0 0 0 1.5px #dbeafe,0 2px 10px rgba(46,16,101,.06)!important;position:relative;padding-left:66px!important}.card.subj[onclick*=\"goSubj('physics')\"]::before{content:\"\";position:absolute;left:16px;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:13px;background:#dbeafe}.card.subj[onclick*=\"goSubj('physics')\"]::after{content:\"\";position:absolute;left:25px;top:50%;transform:translateY(-50%);width:20px;height:20px;background:#1d4ed8;-webkit-mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%222.2%22%2F%3E%3Cellipse%20cx%3D%2212%22%20cy%3D%2212%22%20rx%3D%229%22%20ry%3D%224%22%2F%3E%3Cellipse%20cx%3D%2212%22%20cy%3D%2212%22%20rx%3D%229%22%20ry%3D%224%22%20transform%3D%22rotate%2860%2012%2012%29%22%2F%3E%3Cellipse%20cx%3D%2212%22%20cy%3D%2212%22%20rx%3D%229%22%20ry%3D%224%22%20transform%3D%22rotate%28120%2012%2012%29%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%222.2%22%2F%3E%3Cellipse%20cx%3D%2212%22%20cy%3D%2212%22%20rx%3D%229%22%20ry%3D%224%22%2F%3E%3Cellipse%20cx%3D%2212%22%20cy%3D%2212%22%20rx%3D%229%22%20ry%3D%224%22%20transform%3D%22rotate%2860%2012%2012%29%22%2F%3E%3Cellipse%20cx%3D%2212%22%20cy%3D%2212%22%20rx%3D%229%22%20ry%3D%224%22%20transform%3D%22rotate%28120%2012%2012%29%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat}.card.subj[onclick*=\"goSubj('fund')\"]{background:linear-gradient(135deg,#fff,#ecfdf5)!important;box-shadow:inset 0 0 0 1.5px #d1fae5,0 2px 10px rgba(46,16,101,.06)!important;position:relative;padding-left:66px!important}.card.subj[onclick*=\"goSubj('fund')\"]::before{content:\"\";position:absolute;left:16px;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:13px;background:#d1fae5}.card.subj[onclick*=\"goSubj('fund')\"]::after{content:\"\";position:absolute;left:25px;top:50%;transform:translateY(-50%);width:20px;height:20px;background:#0f766e;-webkit-mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%224%22%20y%3D%224%22%20width%3D%2216%22%20height%3D%2216%22%20rx%3D%223%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%223.2%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%224%22%20y%3D%224%22%20width%3D%2216%22%20height%3D%2216%22%20rx%3D%223%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%223.2%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat}.card.subj[onclick*=\"goSubj('care')\"]{background:linear-gradient(135deg,#fff,#fdf4ff)!important;box-shadow:inset 0 0 0 1.5px #fae8ff,0 2px 10px rgba(46,16,101,.06)!important;position:relative;padding-left:66px!important}.card.subj[onclick*=\"goSubj('care')\"]::before{content:\"\";position:absolute;left:16px;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:13px;background:#fae8ff}.card.subj[onclick*=\"goSubj('care')\"]::after{content:\"\";position:absolute;left:25px;top:50%;transform:translateY(-50%);width:20px;height:20px;background:#a21caf;-webkit-mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M12%2020s-7-4.4-7-9a4%204%200%200%201%207-2.6A4%204%200%200%201%2019%2011c0%204.6-7%209-7%209z%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M12%2020s-7-4.4-7-9a4%204%200%200%201%207-2.6A4%204%200%200%201%2019%2011c0%204.6-7%209-7%209z%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat}.opt{background:#faf8ff!important}.opt.ok{background:#f0fdf4!important}.opt.bad{background:#fef2f2!important}";
    var st = document.createElement("style");
    st.id = "fac-look-subs";
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
})();

/* The quiz verdict and the recall buttons used emoji as their tick and cross. The words stay and the
   mark is drawn here instead. */
(function () {
  try {
    if (document.getElementById("fac-look-marks")) return;
    var st = document.createElement("style");
    st.id = "fac-look-marks";
    st.textContent = ".fb.ok::before{content:\"\";display:inline-block;width:16px;height:16px;margin-right:6px;vertical-align:-3px;background:#16a34a;-webkit-mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M4%2012.5%209.5%2018%2020%206.5%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M4%2012.5%209.5%2018%2020%206.5%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat}.fb.bad::before{content:\"\";display:inline-block;width:16px;height:16px;margin-right:6px;vertical-align:-3px;background:#dc2626;-webkit-mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M6%206l12%2012M18%206%206%2018%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M6%206l12%2012M18%206%206%2018%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat}.fnav .yes::before{content:\"\";display:inline-block;width:14px;height:14px;margin-right:5px;vertical-align:-2px;background:currentColor;-webkit-mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M4%2012.5%209.5%2018%2020%206.5%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M4%2012.5%209.5%2018%2020%206.5%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat}.fnav .no::before{content:\"\";display:inline-block;width:14px;height:14px;margin-right:5px;vertical-align:-2px;background:currentColor;-webkit-mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M6%206l12%2012M18%206%206%2018%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M6%206l12%2012M18%206%206%2018%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat}";
    (document.head || document.documentElement).appendChild(st);
    function strip(el, re) {
      if (!el || el.dataset.lk2) return;
      el.dataset.lk2 = "1";
      var n = el.firstChild;
      if (n && n.nodeType === 3) {
        var t = n.nodeValue.replace(re, "").replace(/^\s+/, "");
        if (t) n.nodeValue = t;
      }
    }
    function sweep() {
      document.querySelectorAll(".fb.ok").forEach(function (b) { strip(b, /^\s*✅\s*/); });
      document.querySelectorAll(".fb.bad").forEach(function (b) { strip(b, /^\s*❌\s*/); });
      document.querySelectorAll(".fnav .yes").forEach(function (b) { strip(b, /\s*✓\s*$/); });
    }
    sweep();
    new MutationObserver(function () { sweep(); }).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
})();

/* The quiz verdict under an answer used to print the bare "why" fragment, so a numeric answer showed
   up as ".1895" - the full stop jumps to the front in a right-to-left line. The verdict now reads as
   a sentence: the fragment stays when it is already Arabic prose, and a fragment with no Arabic in it
   (a number, a symbol, a name) is wrapped in "الإجابة الصحيحة: ..." with the full stop at the end and
   the value isolated so it can never be reordered. The reveal behaviour is untouched: all options
   still show. */
(function () {
  try {
    if (document.getElementById("fac-verdict")) return;
    var st = document.createElement("style");
    st.id = "fac-verdict";
    st.textContent = ".fb .ar{unicode-bidi:isolate}";
    (document.head || document.documentElement).appendChild(st);
    function fix() {
      document.querySelectorAll(".fb .ar").forEach(function (el) {
        if (el.dataset.fxv) return;
        var t = (el.textContent || "").trim();
        if (!t) return;
        el.dataset.fxv = "1";
        var v = t.replace(/[.\s]+$/, "").trim();
        if (!v) return;
        var words = v.split(/\s+/).filter(Boolean);
        /* Two words or fewer is a fragment, not a sentence - a number, a name, a symbol - so it
           gets the sentence around it. Longer Arabic prose is left as the author wrote it. */
        if (/[\u0600-\u06FF]/.test(v) && words.length > 2) {
          if (!/[.!\u061F?\u060C:]$/.test(t)) el.textContent = t + ".";
          return;
        }
        el.textContent = "\u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u0627\u0644\u0635\u062D\u064A\u062D\u0629: " + "\u2066" + v + ".\u2069";
      });
    }
    fix();
    new MutationObserver(fix).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
})();

/* Semester 2 subjects get the same treatment as Semester 1: their own tint, their own rounded
   tile and their own drawn mark. The Semester 2 card on the home screen keeps its own padlock
   exactly as the app draws it; this block leaves that card alone. */
(function () {
  try {
    if (document.getElementById("fac-look-subs2")) return;
    function u(svg) { return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'; }
    function mk(svg) { return u(svg) + " center/contain no-repeat"; }
    var S = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
    var E = '</svg>';
    var STACK = S + '<path d="M12 3 3 7.5l9 4.5 9-4.5z"/><path d="M3 12.5 12 17l9-4.5M3 17 12 21.5 21 17"/>' + E;
    var P = {
      path2: S + '<circle cx="9" cy="9" r="3.2"/><circle cx="16.5" cy="10" r="2.3"/><circle cx="12" cy="16.5" r="3"/>' + E,
      instr: S + '<circle cx="12" cy="12" r="8"/><path d="M12 12l4.5-3"/><path d="M12 20v1.5M4 12H2.5M12 4V2.5"/>' + E,
      tech:  S + '<rect x="3" y="7" width="18" height="12" rx="2.5"/><circle cx="12" cy="13" r="3.2"/><path d="M8.5 7 10 4.5h4L15.5 7"/>' + E,
      comm:  S + '<circle cx="9" cy="8.5" r="2.6"/><circle cx="16.5" cy="9.5" r="2"/><path d="M4 19c0-2.8 2.2-4.6 5-4.6s5 1.8 5 4.6"/><path d="M15 14.6c2.6 0 4.5 1.6 4.5 4.4"/>' + E,
      phys2: S + '<circle cx="12" cy="12" r="2.6"/><circle cx="6.5" cy="7" r="1.6"/><circle cx="18" cy="8" r="1.6"/><circle cx="15" cy="18.5" r="1.6"/><path d="M8 8.2 10 10.5M16.6 9 13.9 10.9M13.7 15.6 12.7 14"/>' + E,
      prot:  S + '<path d="M12 3l7.5 3v6.2c0 4.2-3.2 7.2-7.5 8.8-4.3-1.6-7.5-4.6-7.5-8.8V6z"/><path d="M9.2 12.2 11.3 14.3 15 10.2"/>' + E,
      sect:  S + '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.4"/>' + E
    };
    var C = {
      path2: ["#9d174d", "#fce7f3"],
      instr: ["#0369a1", "#e0f2fe"],
      tech:  ["#c2410c", "#ffedd5"],
      comm:  ["#4d7c0f", "#ecfccb"],
      phys2: ["#3730a3", "#e0e7ff"],
      prot:  ["#b91c1c", "#fee2e2"],
      sect:  ["#475569", "#f1f5f9"]
    };
    var css = "";
    Object.keys(C).forEach(function (k) {
      var ink = C[k][0], tint = C[k][1], sel = '.card.subj[onclick*="goSubj(\'' + k + '\')"]';
      css += sel + "{background:linear-gradient(135deg,#fff," + tint + ")!important;" +
               "box-shadow:inset 0 0 0 1.5px " + tint + ",0 2px 10px rgba(46,16,101,.06)!important;" +
               "position:relative;padding-left:66px!important}" +
             sel + '::before{content:"";position:absolute;left:16px;top:50%;transform:translateY(-50%);' +
               "width:38px;height:38px;border-radius:13px;background:" + tint + "}" +
             sel + '::after{content:"";position:absolute;left:25px;top:50%;transform:translateY(-50%);' +
               "width:20px;height:20px;background:" + ink + ";-webkit-mask:" + mk(P[k]) + ";mask:" + mk(P[k]) + "}";
    });
    var st = document.createElement("style");
    st.id = "fac-look-subs2";
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
    function sync() {
      try {
        var F = window.__FAC;
        var isOpen = !!(F && F.sem2Open && F.sem2Open());
        document.documentElement.classList.toggle("s2open", isOpen);
      } catch (e) {}
    }
    sync();
    setInterval(sync, 600);
  } catch (e) {}
})();
