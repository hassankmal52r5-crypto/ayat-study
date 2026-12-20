
(function () {
  // Inside the installed Android app: leave it exactly as it is. The APK's WebView exposes
  // My3goNative, and the app loads this same live page, so without this check the gate would
  // follow him into the APK. Nothing else in the app changes: it keeps loading the same files.
  if (window.My3goNative) return;
  var CFG = window.M3GO_GATE || {};
  var API = CFG.api || "https://my3go-gate.jinoposlab.workers.dev";
  var APP = CFG.app || (location.pathname.indexOf("/ayat-study") > -1 ? "ayat-study" : "my-3go");
  var TK = "m3go.acc", DK = "m3go.dev", RQ = "m3go.req";
  var T = {
    my: { title: "My 3go", sub: "التطبيق ده خاص. اطلب إذن الدخول وهيوصل لصاحبه، وأول ما يوافق هيفتح." },
    ayat: { title: "Ayat Study", sub: "التطبيق ده خاص. اطلب إذن الدخول وهيوصل لصاحبه، وأول ما يوافق هيفتح." }
  }[APP === "ayat-study" ? "ayat" : "my"];

  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); return v; } catch (e) { return null; }
  }
  function dev() {
    var d = ls(DK);
    if (!d) { d = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); ls(DK, d); }
    return d;
  }
  function post(path, body) {
    return fetch(API + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
  var host = document.documentElement;
  var wrap = null, timer = null;

  function css() {
    var s = document.createElement("style");
    s.textContent = "html.m3lock body{visibility:hidden!important}"
      + "#m3g{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;padding:22px;background:#f7f5ff;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;direction:rtl}"
      + "#m3g *{box-sizing:border-box}"
      + "#m3g .box{width:100%;max-width:360px;text-align:center}"
      + "#m3g .lk{width:54px;height:54px;margin:0 auto 12px;border-radius:16px;background:#ede9fe;display:flex;align-items:center;justify-content:center;font-size:26px}"
      + "#m3g h1{font-size:21px;margin:0 0 6px;color:#4c1d95}"
      + "#m3g p{font-size:13.5px;line-height:1.65;color:#4b5563;margin:0 0 16px}"
      + "#m3g input,#m3g textarea{width:100%;padding:12px 14px;border:1px solid #ddd6fe;border-radius:12px;font:inherit;font-size:14px;margin-bottom:9px;background:#fff;color:#1e1b4b;outline:none}"
      + "#m3g textarea{min-height:64px;resize:vertical}"
      + "#m3g button{width:100%;padding:13px;border:0;border-radius:12px;background:#5b21b6;color:#fff;font:inherit;font-weight:700;font-size:15px}"
      + "#m3g button:disabled{opacity:.6}"
      + "#m3g .msg{min-height:20px;font-size:13px;margin-top:11px;color:#b91c1c}"
      + "#m3g .ok{color:#047857}"
      + "#m3g .small{font-size:11.5px;color:#9ca3af;margin-top:14px}";
    return s;
  }

  function show(state, extra) {
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "m3g";
      wrap.innerHTML = '<div class="box"><div class="lk">🔒</div><h1>' + T.title + '</h1><div id="m3gb"></div><div class="msg" id="m3gm"></div><div class="small">طلبك بيوصل لصاحب التطبيق على طول</div></div>';
      document.head.appendChild(css());
      host.appendChild(wrap);
    }
    var b = wrap.querySelector("#m3gb"), m = wrap.querySelector("#m3gm");
    m.className = "msg"; m.textContent = "";
    if (state === "form") {
      b.innerHTML = '<p>' + T.sub + '</p>'
        + '<input id="m3gn" placeholder="اسمك" autocomplete="name">'
        + '<textarea id="m3gwhy" placeholder="مين حضرتك أو ليه محتاج التطبيق؟ (اختياري)"></textarea>'
        + '<button id="m3gs">اطلب الدخول</button>';
      b.querySelector("#m3gs").onclick = send;
      b.querySelector("#m3gn").focus();
    } else if (state === "wait") {
      b.innerHTML = '<p class="ok">تم إرسال الطلب ✅<br>مستني موافقة صاحب التطبيق. الصفحة هتفتح لوحدها أول ما يوافق.</p>';
    } else if (state === "denied") {
      b.innerHTML = '<p>صاحب التطبيق رفض الطلب ده.</p><button id="m3gr">ابعت طلب تاني</button>';
      b.querySelector("#m3gr").onclick = function () { ls(RQ, ""); show("form"); };
    } else if (state === "offline") {
      b.innerHTML = '<p>مش قادر أوصل للسيرفر. اتأكد من النت وجرب تاني.</p><button id="m3gr">جرب تاني</button>';
      b.querySelector("#m3gr").onclick = function () { show("form"); };
    }
  }

  function send() {
    var n = wrap.querySelector("#m3gn").value.trim();
    var why = wrap.querySelector("#m3gwhy").value.trim();
    var m = wrap.querySelector("#m3gm");
    if (n.length < 2) { m.textContent = "اكتب اسمك الأول"; return; }
    var btn = wrap.querySelector("#m3gs");
    btn.disabled = true; btn.textContent = "بيتبعت…";
    post("/req", { name: n, note: why, dev: dev(), app: APP }).then(function (r) {
      if (r && r.id) { ls(RQ, r.id); show("wait"); poll(); }
      else if (r && r.status === "approved" && r.tok) { unlock(r.tok); }
      else { btn.disabled = false; btn.textContent = "اطلب الدخول"; m.textContent = "حصلت مشكلة، جرب تاني"; }
    }).catch(function () {
      btn.disabled = false; btn.textContent = "اطلب الدخول"; m.textContent = "مش قادر أوصل للسيرفر";
    });
  }

  function poll() {
    var id = ls(RQ);
    if (!id) return;
    clearInterval(timer);
    timer = setInterval(function () {
      fetch(API + "/req/" + encodeURIComponent(id) + "?dev=" + encodeURIComponent(dev()))
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (!r) return;
          if (r.status === "approved" && r.tok) { clearInterval(timer); unlock(r.tok); }
          else if (r.status === "denied") { clearInterval(timer); show("denied"); }
        }).catch(function () {});
    }, 4000);
  }

  function unlock(tok) {
    ls(TK, tok);
    if (timer) clearInterval(timer);
    host.className = host.className.replace(/\s*m3lock/g, "");
    if (wrap) { wrap.remove(); wrap = null; }
    if (CFG.preview) {
      var d = document.createElement("div");
      d.style.cssText = "position:fixed;left:0;right:0;bottom:0;padding:11px 14px;background:#065f46;color:#fff;font:600 13px system-ui;text-align:center;z-index:2147483600;direction:ltr";
      d.textContent = "Approved — in the real app this is where My 3go opens.";
      document.body.appendChild(d);
    }
  }

  var tok = ls(TK);
  if (tok) {
    // already approved on this browser: open straight away (offline included), verify quietly
    post("/check", { tok: tok, dev: dev() }).then(function (r) {
      if (r && r.status === "no") { ls(TK, ""); host.className += " m3lock"; show("form"); }
    }).catch(function () {});
  } else {
    if (host.className.indexOf("m3lock") < 0) host.className += " m3lock";
    var rid = ls(RQ);
    if (rid) { show("wait"); poll(); } else { show("form"); }
  }
})();
