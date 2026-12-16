/* Ayat Study service worker - the app opens offline, cold, with no online-first step.

   Why this version exists: the old worker cached a fixed list with addAll(), which is all or
   nothing (one failed file killed the whole install, so a flaky connection left the app with no
   cache at all), and it never cached sem2-boot.js, back.js or any of the s1-*.js lecture files
   that sem2-boot.js asks for with a ?v= suffix - so those files were only there if that exact
   session had fetched them. A cold offline open then had no lectures to render.

   How it works now:
   - install() fills the whole cache: the shell, every file index.html loads, and every lecture
     file the boot loader will ask for (read out of sem2-boot.js itself, with the ?v= it appends).
     Each file is fetched on its own, so one miss costs one file and never the install.
   - The new worker only takes over once the new cache is filled (skipWaiting), and activate()
     deletes this app's older caches only, and only when the new cache really holds the shell.
   - fetch() is cache first for our own files, with a quiet background refresh, so a cold start
     renders from cache with no connection. A new build still lands: BUILD names the cache, so a
     deploy installs a new worker, which fills a new cache and reloads the page once when it takes
     control.
   - Cache lookups fall back to the same path with the query string ignored, so a file that was
     cached under one ?v= is still served when the page asks for another.
*/
const BUILD = "2026-12-16T0945";
const CACHE = "ayatstudy-" + BUILD;
const PREFIX = "ayatstudy-";

/* the shell and the scripts index.html loads directly */
const CORE = [
  "index.html",
  "./",
  "manifest.webmanifest",
  "icon-192.svg",
  "icon-512.svg",
  "icon-maskable-512.svg",
  "figs.js",
  "back.js",
  "content-sync.js",
  "content-config.json",
  "sem2-boot.js?v=1"
];

/* what sem2-boot.js loads, if it cannot be read at install time. Kept in step with that file. */
const BOOTV = "20261214bootS";
const S1V = "20261214s1e";
const BOOT_FILES = [
  "16-sem2-path2-1.js", "17-sem2-path2-2.js", "sem2-path2-3.js", "sem2-path2-4.js",
  "sem2-instr-1.js", "sem2-instr-2.js", "sem2-tech-1.js", "sem2-tech-2.js", "sem2-tech-3.js",
  "sem2-tech-4.js", "sem2-tech-4b.js", "sem2-comm-1.js", "sem2-comm-2.js", "sem2-comm-3.js",
  "sem2-phys-1.js", "sem2-phys-2.js", "sem2-phys-3.js", "sem2-phys-4.js", "sem2-phys-5.js",
  "sem2-phys-6.js", "sem2-phys-7.js", "sem2-phys-8.js", "sem2-phys-9.js", "sem2-phys-10.js",
  "sem2-phys-11.js", "sem2-phys-12.js", "sem2-phys-13.js",
  "sem2-prot-1.js", "sem2-prot-2.js", "sem2-prot-3.js", "sem2-prot-4.js", "sem2-prot-5.js",
  "sem2-prot-6.js", "sem2-sect-1.js", "sem2-sect-2.js", "sem2-sect-3.js", "sem2-sect-4.js",
  "sem2-sect-5.js", "15-sem2-core.js"
];
const S1_FILES = [
  "s1-fund.js", "s1-fund-b.js", "s1-elec.js", "s1-anat.js", "s1-anat-b.js", "s1-path.js",
  "s1-physio.js", "s1-physio-b.js", "s1-physics.js", "s1-physics-b.js", "s1-physics-c.js",
  "s1-care.js", "s1-care-b.js"
];

/* ---- helpers ---------------------------------------------------------------- */

/* one file, on its own: a miss here can never fail the install */
function keep(cache, url) {
  return fetch(new Request(url, { cache: "reload" })).then(function (r) {
    if (r && r.ok) return cache.put(url, r).catch(function () {});
    return null;
  }).catch(function () { return null; });
}

/* a few at a time, so a phone is not asked for forty files at once */
function pool(items, fn) {
  var i = 0;
  function run() {
    if (i >= items.length) return Promise.resolve();
    var item = items[i++];
    return Promise.resolve(fn(item)).catch(function () {}).then(run);
  }
  var lanes = [];
  for (var n = 0; n < Math.min(6, items.length); n++) lanes.push(run());
  return Promise.all(lanes);
}

/* read the boot loader so the precache list matches what it will actually request */
function bootList(loaderText) {
  var urls = [];
  function names(re) {
    var m = re.exec(loaderText);
    if (!m) return [];
    var out = [], all = m[1].match(/"[^"]+\.js"/g) || [];
    for (var i = 0; i < all.length; i++) out.push(all[i].slice(1, -1));
    return out;
  }
  var v2 = (/var v = "([^"]+)"/.exec(loaderText) || [])[1] || BOOTV;
  var v1 = (/var s1v = "([^"]+)"/.exec(loaderText) || [])[1] || S1V;
  var s2 = names(/bundled2 = \[([\s\S]*?)\]/);
  var s1 = names(/bundled1 = \[([\s\S]*?)\]/);
  if (!s2.length) s2 = BOOT_FILES;
  if (!s1.length) s1 = S1_FILES;
  for (var i = 0; i < s2.length; i++) urls.push(s2[i] + "?v=" + v2);
  for (var j = 0; j < s1.length; j++) urls.push(s1[j] + "?v=" + v1);
  return urls;
}

async function fill(cache) {
  var urls = CORE.slice();
  /* the shell, fetched past the CDN so a new deploy is what gets cached */
  try {
    var r = await fetch("index.html?b=" + BUILD, { cache: "no-store" });
    if (r && r.ok) {
      var html = await r.text();
      var page = new Response(html, { headers: r.headers });
      await cache.put("index.html", page.clone()).catch(function () {});
      await cache.put("./", page).catch(function () {});
      var re = /<(?:script|link)[^>]*(?:src|href)=["']([^"'#]+)["']/gi, m;
      while ((m = re.exec(html))) {
        var u = m[1];
        if (/^https?:|^\/\//.test(u)) continue;
        urls.push(u);
      }
    }
  } catch (e) {}

  /* what the boot loader will ask for, with the ?v= it appends */
  try {
    var t = await (await fetch("sem2-boot.js?b=" + BUILD, { cache: "no-store" })).text();
    urls = urls.concat(bootList(t));
  } catch (e) {
    urls = urls.concat(bootList(""));
  }

  /* the manifest is the authority on which content files exist and what they hash to, so the
     cache holds the same URLs the loader will ask for */
  try {
    var man = await (await fetch("content-manifest.json?b=" + BUILD, { cache: "no-store" })).json();
    if (man && man.files) {
      for (var mi = 0; mi < man.files.length; mi++) {
        var mf = man.files[mi];
        if (mf && mf.f && mf.h) urls.push(mf.f + "?h=" + mf.h);
      }
    }
  } catch (e) {}

  var seen = {}, list = [];
  for (var i = 0; i < urls.length; i++) {
    if (!seen[urls[i]]) { seen[urls[i]] = 1; list.push(urls[i]); }
  }
  await pool(list, function (u) { return keep(cache, u); });
}

/* current cache first, then any other cache of this app */
async function lookup(key) {
  try {
    var cur = await caches.open(CACHE);
    var hit = await cur.match(key);
    if (hit) return hit;
    hit = await cur.match(key, { ignoreSearch: true });
    if (hit) return hit;
  } catch (e) {}
  try {
    var keys = await caches.keys();
    for (var i = 0; i < keys.length; i++) {
      if (keys[i] === CACHE || keys[i].indexOf(PREFIX) !== 0) continue;
      var c = await caches.open(keys[i]);
      var h = await c.match(key);
      if (!h) h = await c.match(key, { ignoreSearch: true });
      if (h) return h;
    }
  } catch (e) {}
  return null;
}

/* keep the cache fresh in the background when there is a connection */
function refresh(req) {
  fetch(req.url, { cache: "no-cache" }).then(function (r) {
    if (!r || !r.ok) return;
    caches.open(CACHE).then(function (c) { c.put(req, r.clone()).catch(function () {}); }).catch(function () {});
  }).catch(function () {});
}

/* ---- lifecycle -------------------------------------------------------------- */

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return fill(c);
  }).catch(function () {}).then(function () {
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (err) {}
    return self.skipWaiting();
  }).catch(function () {}));
});

self.addEventListener("activate", function (e) {
  e.waitUntil((async function () {
    try {
      var c = await caches.open(CACHE);
      var shell = await c.match("index.html");
      /* never drop the last good cache for an empty one */
      if (shell) {
        var keys = await caches.keys();
        var mine = keys.filter(function (k) { return k !== CACHE && k.indexOf(PREFIX) === 0; });
        await Promise.all(mine.map(function (k) { return caches.delete(k); }));
      }
    } catch (err) {}
    try { await self.clients.claim(); } catch (err) {}
  })());
});

/* ---- fetch ------------------------------------------------------------------ */

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    e.respondWith((async function () {
      var hit = await lookup("index.html");
      if (hit) {
        fetch("index.html?b=" + BUILD, { cache: "no-store" }).then(function (r) {
          if (!r || !r.ok) return;
          caches.open(CACHE).then(function (c) {
            var copy = r.clone();
            c.put("index.html", copy).catch(function () {});
            c.put("./", r).catch(function () {});
          }).catch(function () {});
        }).catch(function () {});
        return inj(hit, req);
      }
      try {
        var res = await fetch(req);
        if (res && res.ok) {
          var c = await caches.open(CACHE);
          var copy = res.clone();
          c.put("index.html", copy).catch(function () {});
        }
        return inj(res, req);
      } catch (err) {
        var shell = await lookup("./");
        return shell ? inj(shell, req) : Response.error();
      }
    })());
    return;
  }

  /* the manifest and the config are the app's two live facts: ask the network first, fall back to
     the last good copy. Everything else stays cache first. */
  if (/\/content-(manifest|config)\.json$/.test(url.pathname)) {
    e.respondWith((async function () {
      try {
        var fresh = await fetch(req.url, { cache: "no-store" });
        if (fresh && fresh.ok) {
          var c = await caches.open(CACHE);
          c.put(req, fresh.clone()).catch(function () {});
          return fresh;
        }
      } catch (err) {}
      var last = await lookup(req);
      return last || Response.error();
    })());
    return;
  }

  e.respondWith((async function () {
    var hit = await lookup(req);
    if (hit) {
      if (/\.(?:js|css|json|webmanifest)$/i.test(url.pathname)) refresh(req);
      return hit;
    }
    try {
      var res = await fetch(req);
      if (res && res.ok) {
        var c = await caches.open(CACHE);
        c.put(req, res.clone()).catch(function () {});
      }
      return res;
    } catch (err) {
      var shell = await lookup("index.html");
      return shell || Response.error();
    }
  })());
});

/* ---- served-page decoration -------------------------------------------------- */

function inj(res, req) {
  if (!res || !res.ok || req.mode !== "navigate") return Promise.resolve(res);
  var ct = res.headers.get("content-type") || "";
  if (ct.indexOf("text/html") < 0) return Promise.resolve(res);
  return res.text().then(function (t) {
    if (t.indexOf("hk-credit") < 0) {
      var c = '<div id="hk-credit" style="position:fixed;bottom:3px;left:0;right:0;text-align:center;font-size:10px;font-family:system-ui,sans-serif;opacity:.45;pointer-events:none;z-index:99999;direction:ltr;line-height:1.4">Designed by R.t:Hassan kmal</div>';
      var j = t.toLowerCase().lastIndexOf("</body>");
      t = j < 0 ? t + c : t.slice(0, j) + c + t.slice(j);
    }
    return new Response(t, { status: res.status, statusText: res.statusText, headers: { "content-type": ct } });
  });
}
