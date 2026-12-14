const CACHE = "ayatstudy-20261214ph6";
const ASSETS = ["./", "index.html", "manifest.webmanifest", "figs.js", "16-sem2-path2-1.js", "17-sem2-path2-2.js", "sem2-path2-3.js", "sem2-path2-4.js", "sem2-instr-1.js", "sem2-instr-2.js", "sem2-tech-1.js", "sem2-tech-2.js", "sem2-tech-3.js", "sem2-tech-4.js", "sem2-comm-1.js", "sem2-comm-2.js", "sem2-comm-3.js", "sem2-phys-1.js", "sem2-phys-2.js", "sem2-phys-3.js", "sem2-phys-4.js", "sem2-phys-5.js", "sem2-prot-1.js", "sem2-prot-2.js", "sem2-prot-3.js", "sem2-prot-4.js", "sem2-prot-5.js", "sem2-prot-6.js", "sem2-sect-1.js", "sem2-sect-2.js", "sem2-sect-3.js", "sem2-sect-4.js", "sem2-sect-5.js", "15-sem2-core.js", "icon-192.svg", "icon-512.svg", "icon-maskable-512.svg"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map(a=>new Request(a,{cache:"reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith("ayatstudy-")).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// network first (fresh content when online), cache fallback (works offline)
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then((res) => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request).then((hit) => hit || caches.match("./"))).then((res) => inj(res, e.request)));
});

function inj(res,req){if(!res||!res.ok||req.mode!=="navigate")return Promise.resolve(res);var ct=res.headers.get("content-type")||"";if(ct.indexOf("text/html")<0)return Promise.resolve(res);return res.text().then(function(t){if(t.indexOf("hk-credit")<0){var c='<div id="hk-credit" style="position:fixed;bottom:3px;left:0;right:0;text-align:center;font-size:10px;font-family:system-ui,sans-serif;opacity:.45;pointer-events:none;z-index:99999;direction:ltr;line-height:1.4">Designed by R.t:Hassan kmal</div>',i=t.lastIndexOf("</body>");t=i<0?t+c:t.slice(0,i)+c+t.slice(i)}return new Response(t,{status:res.status,statusText:res.statusText,headers:{"content-type":ct}})})}
