package com.hassankmal52r5crypto.radiology2;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.view.ViewGroup;
import android.util.Base64;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.Charset;
import java.util.HashMap;

/**
 * Runs the Faculty app from its real site origin, with the copy inside the APK as the floor.
 *
 * The page keeps its identity (same https origin, so storage and the app's own links are the same
 * as the web), and every request is answered here:
 *
 *  - the app itself (index.html, the loader, the scripts, the icons) comes from assets/www, so the
 *    first open after install works with no network at all;
 *  - content-manifest.json and content-config.json are fetched from the site first, with a short
 *    timeout, and the last good copy is kept on the device: the manifest is how a new or edited
 *    lecture is discovered, the config is how Semester 2 is locked or opened;
 *  - a lecture file asked for at a hash (?h=...) that matches the copy inside the APK is served from
 *    assets; a different hash is fetched once from the site, kept on the device, and served from
 *    there afterwards. That is how content changes reach the app without a new APK.
 *
 * Nothing is ever allowed to fall through to a browser error page: a miss falls back to the copy in
 * the APK, and a request for any other host is refused.
 */
public final class MainActivity extends Activity {

    /* the origin this build runs on: a path inside the my-3go site, which is the only place this
       account can still publish to. It is a different origin from the one 1.1.3 used, so the
       storage the app had there has to be carried across - see migrate(). */
    private static final String ORIGIN = "https://hassankmal52r5-crypto.github.io/my-3go/faculty/";
    private static final String HOST = "hassankmal52r5-crypto.github.io";
    private static final String PREFIX = "/my-3go/faculty/";

    /* where the app used to live, and the one key the whole of a student's progress sits under */
    private static final String OLD_ORIGIN = "https://hassankmal52r5-crypto.github.io/ayat-study/";
    private static final String STORE_KEY = "ayatStudyV1";
    private static final String PREFS = "faculty";
    private static final String P_MIG_DONE = "migrationDone";
    private static final int CONNECT_TIMEOUT = 5000;
    private static final int READ_TIMEOUT = 8000;

    /* what this build is: shown on screen on every open, and served as build.json inside the APK */
    private static final String APP_VERSION = "1.1.5";
    private static final String APP_BUILD = "2026-12-20T1038";
    private static final String APP_COMMIT = "0d2fd6d";

    private WebView web;
    private final HashMap<String, String> bundledHash = new HashMap<String, String>();
    private boolean manifestRead;

    /* progress carried over from the old origin, base64 of the JSON blob, injected into the first
       index.html this WebView is given and then dropped */
    private String migBlob;
    private boolean migInjected;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        web = new WebView(this);
        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.addView(web, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        setContentView(column);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        try { s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW); } catch (Throwable ignored) {}

        web.setBackgroundColor(Color.WHITE);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return serve(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (u != null && HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Throwable ignored) {}
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                showBuildChip(view);
            }
        });

        migrate(new Runnable() {
            @Override public void run() { web.loadUrl(ORIGIN + "index.html"); }
        });
    }

    @Override
    public void onBackPressed() {
        /* one step up each time: viewer, then lecture to its subject, then subject to the semester
           picker, and only when the page says there is nothing above does back leave the app */
        if (web == null) { exitApp(); return; }
        try {
            web.evaluateJavascript(BACK_JS, new ValueCallback<String>() {
                @Override public void onReceiveValue(String value) {
                    String v = value == null ? "" : value.replace("\"", "").trim();
                    if (!"up".equals(v) && !"overlay".equals(v) && !"viewer".equals(v)) exitApp();
                }
            });
        } catch (Throwable t) {
            exitApp();
        }
    }

    /* leaves the app the way the platform expects; finish() is the fallback if super refuses */
    private void exitApp() {
        try { super.onBackPressed(); } catch (Throwable t) { try { finish(); } catch (Throwable ignored) {} }
    }

    /* the page's own back controls are the stack: the shell's overlay closers first (tour, viewers),
       then .back one level up (lecture to its subject, subject to its semester, semester to the
       picker), and the semester picker is the top, so that is where back leaves the app. */
    private static final String BACK_JS =
        "(function(){try{"
        + "var H=window.__bkHooks;"
        + "if(H&&H.overlays){for(var i=0;i<H.overlays.length;i++){try{if(H.overlays[i]())return 'overlay'}catch(e){}}}"
        + "var b=document.querySelector('#hdr .back');if(b){b.click();return 'up';}"
        + "if(document.querySelector('[onclick*=\\\"goSem(\\\"]'))return 'exit';"
        + "if(document.querySelector('[onclick*=\\\"goSubj(\\\"]')&&typeof window.goHome==='function'){window.goHome();return 'up';}"
        + "return 'exit';}catch(e){return 'exit';}})()";

    /* a small chip with the version and the build, on every open, gone after ten seconds or a tap */
    private void showBuildChip(WebView view) {
        String js = "(function(){try{"
            + "if(document.getElementById('__buildchip'))return;"
            + "var d=document.createElement('div');d.id='__buildchip';d.setAttribute('dir','ltr');"
            + "d.textContent='v" + APP_VERSION + " \\u00b7 " + APP_BUILD + "';"
            + "d.style.cssText='position:fixed;left:8px;bottom:8px;z-index:2147483647;"
            + "font:11px/1.4 system-ui,sans-serif;color:#4c1d95;background:rgba(255,255,255,.93);"
            + "border:1px solid #ddd6fe;border-radius:8px;padding:3px 7px;"
            + "box-shadow:0 1px 4px rgba(0,0,0,.12);opacity:.95;transition:opacity .6s';"
            + "d.onclick=function(){try{d.remove()}catch(e){}};"
            + "document.body.appendChild(d);"
            + "setTimeout(function(){d.style.opacity='0';"
            + "setTimeout(function(){try{d.remove()}catch(e){}},700)},10000);"
            + "}catch(e){}})();";
        try { view.evaluateJavascript(js, null); } catch (Throwable ignored) {}
    }

    /* ---- progress migration ----------------------------------------------- */

    /**
     * 1.1.3 and earlier ran on the ayat-study origin, where the student's progress lives under one
     * localStorage key. This build runs on a different origin, whose storage starts empty, so the
     * old value is read once out of the old origin in a WebView nobody sees and injected into the
     * new origin before the app's own script runs.
     *
     * The read is only recorded as done when it either returned something or proved the old origin
     * was reachable and genuinely empty. A read that failed because the phone was offline is
     * retried on the next launch instead of being lost.
     */
    private void migrate(final Runnable then) {
        final SharedPreferences p = getSharedPreferences(PREFS, MODE_PRIVATE);
        if (p.getBoolean(P_MIG_DONE, false)) { then.run(); return; }

        final WebView ghost = new WebView(this);
        WebSettings gs = ghost.getSettings();
        gs.setJavaScriptEnabled(true);
        gs.setDomStorageEnabled(true);
        gs.setDatabaseEnabled(true);
        gs.setCacheMode(WebSettings.LOAD_NO_CACHE);

        final boolean[] finished = new boolean[] { false };
        final Runnable go = new Runnable() {
            @Override public void run() {
                if (finished[0]) return;
                finished[0] = true;
                try { ghost.destroy(); } catch (Throwable ignored) {}
                then.run();
            }
        };

        ghost.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) {
                if (finished[0]) return;
                v.evaluateJavascript(
                    "(function(){try{var s=localStorage.getItem('" + STORE_KEY + "');return s?s:''}catch(e){return ''}})()",
                    new ValueCallback<String>() {
                        @Override public void onReceiveValue(String raw) {
                            String value = unquote(raw);
                            if (value != null && value.length() > 2) {
                                migBlob = Base64.encodeToString(value.getBytes(Charset.forName("UTF-8")),
                                                                Base64.NO_WRAP);
                                p.edit().putBoolean(P_MIG_DONE, true).apply();
                            } else {
                                /* nothing there: only call it done if the old origin answered */
                                byte[] probe = http(OLD_ORIGIN + "content-manifest.json?t="
                                                    + System.currentTimeMillis());
                                if (probe != null && probe.length > 0) {
                                    p.edit().putBoolean(P_MIG_DONE, true).apply();
                                }
                            }
                            go.run();
                        }
                    });
            }
        });

        /* a ghost that never finishes must not hold the app shut */
        new Handler().postDelayed(go, 7000);
        ghost.loadUrl(OLD_ORIGIN + "__migrate");
    }

    /* evaluateJavascript hands back a JSON-encoded string; take the string out of it */
    private String unquote(String raw) {
        if (raw == null) return null;
        if (raw.length() >= 2 && raw.startsWith("\"") && raw.endsWith("\"")) {
            StringBuilder b = new StringBuilder();
            for (int i = 1; i < raw.length() - 1; i++) {
                char c = raw.charAt(i);
                if (c == '\\' && i + 1 < raw.length() - 1) {
                    char n = raw.charAt(++i);
                    if (n == 'n') b.append('\n');
                    else if (n == 't') b.append('\t');
                    else if (n == 'r') b.append('\r');
                    else if (n == 'u' && i + 4 < raw.length()) {
                        try {
                            b.append((char) Integer.parseInt(raw.substring(i + 1, i + 5), 16));
                            i += 4;
                        } catch (Throwable ignored) {}
                    } else b.append(n);
                } else b.append(c);
            }
            return b.toString();
        }
        return raw.equals("null") ? null : raw;
    }

    /* the first index.html the app is given carries the carried-over progress, before its own
       script reads storage */
    private byte[] withMigration(byte[] html) {
        if (html == null || migBlob == null || migInjected) return html;
        migInjected = true;
        try {
            String s = new String(html, "UTF-8");
            String script = "<script>try{if(!localStorage.getItem('" + STORE_KEY + "')&&typeof atob==='function')"
                + "{localStorage.setItem('" + STORE_KEY + "',decodeURIComponent(escape(atob('" + migBlob + "'))))}}"
                + "catch(e){}</script>";
            int at = s.indexOf("<head");
            if (at >= 0) {
                int gt = s.indexOf('>', at);
                if (gt > 0) s = s.substring(0, gt + 1) + script + s.substring(gt + 1);
                else s = script + s;
            } else s = script + s;
            return s.getBytes("UTF-8");
        } catch (Throwable t) {
            return html;
        }
    }

    /* ---- routing ---------------------------------------------------------- */

    private WebResourceResponse serve(Uri uri) {
        if (uri == null || !HOST.equalsIgnoreCase(uri.getHost())) return refuse();
        String path = uri.getPath();
        if (path == null) path = "/";
        if (!path.startsWith(PREFIX)) return refuse();
        String rel = path.substring(PREFIX.length());
        if (rel.isEmpty() || rel.endsWith("/")) rel = rel + "index.html";
        if (rel.contains("..")) return refuse();

        String h = uri.getQueryParameter("h");

        if (rel.equals("content-manifest.json") || rel.equals("content-config.json")) {
            return live(rel);
        }
        if (rel.equals("index.html")) {
            return respond(rel, withMigration(assetBytes(rel)));
        }
        if (h != null && h.length() > 0 && rel.endsWith(".js")) {
            if (h.equals(bundled(rel))) return asset(rel);
            return cached(rel, h);
        }
        return asset(rel);
    }

    /* the two files the app reads on every open: network first, last good copy as the floor */
    private WebResourceResponse live(String rel) {
        byte[] fresh = http(ORIGIN + rel + "?t=" + System.currentTimeMillis());
        if (fresh != null && fresh.length > 0) {
            keep(rel, fresh);
            return respond(rel, fresh);
        }
        byte[] last = read(new File(dir(), rel));
        if (last != null && last.length > 0) return respond(rel, last);
        return asset(rel);
    }

    /* a lecture file the app asked for at a hash the APK does not carry */
    private WebResourceResponse cached(String rel, String h) {
        File f = new File(dir(), rel + "@" + h);
        byte[] have = read(f);
        if (have != null && have.length > 0) return respond(rel, have);
        byte[] fresh = http(ORIGIN + rel + "?h=" + h);
        if (fresh != null && fresh.length > 0) {
            keep(rel + "@" + h, fresh);
            return respond(rel, fresh);
        }
        return asset(rel);
    }

    /* ---- sources ---------------------------------------------------------- */

    private File dir() {
        File d = new File(getFilesDir(), "web");
        if (!d.isDirectory()) d.mkdirs();
        return d;
    }

    private void keep(String name, byte[] bytes) {
        try {
            File f = new File(dir(), name);
            File tmp = new File(dir(), name + ".tmp");
            OutputStream out = new FileOutputStream(tmp);
            out.write(bytes);
            out.close();
            if (f.exists()) f.delete();
            tmp.renameTo(f);
        } catch (Throwable ignored) {}
    }

    private byte[] read(File f) {
        if (f == null || !f.isFile()) return null;
        try {
            InputStream in = new FileInputStream(f);
            byte[] b = new byte[(int) f.length()];
            int off = 0;
            while (off < b.length) {
                int n = in.read(b, off, b.length - off);
                if (n < 0) break;
                off += n;
            }
            in.close();
            return b;
        } catch (Throwable t) {
            return null;
        }
    }

    private byte[] http(String url) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(CONNECT_TIMEOUT);
            c.setReadTimeout(READ_TIMEOUT);
            c.setInstanceFollowRedirects(true);
            c.setRequestProperty("Cache-Control", "no-cache");
            c.setRequestProperty("User-Agent", "FacultyRadiologyApp/1.0.5 (Android)");
            if (c.getResponseCode() != 200) return null;
            InputStream in = c.getInputStream();
            java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            in.close();
            return out.toByteArray();
        } catch (Throwable t) {
            return null;
        } finally {
            if (c != null) try { c.disconnect(); } catch (Throwable ignored) {}
        }
    }

    private byte[] assetBytes(String rel) {
        try {
            InputStream in = getAssets().open("www/" + rel);
            java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            in.close();
            return out.toByteArray();
        } catch (Throwable t) {
            return null;
        }
    }

    private WebResourceResponse asset(String rel) {
        byte[] b = assetBytes(rel);
        if (b == null && rel.indexOf('.') < 0) b = assetBytes(rel + "/index.html");
        if (b == null) {
            /* a file the app asks for and the APK does not carry: an empty answer, never the shell,
               so a missing script cannot be mistaken for one that parsed */
            if (rel.endsWith(".js") || rel.endsWith(".json") || rel.endsWith(".css")
                    || rel.endsWith(".png") || rel.endsWith(".svg") || rel.endsWith(".webp")) {
                return new WebResourceResponse(mime(rel), "UTF-8", 404, "Not Found",
                        new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
            }
            b = assetBytes("index.html");
        }
        return respond(rel, b);
    }

    /* the hash of a file as the APK shipped it, read once out of the bundled manifest */
    private String bundled(String rel) {
        if (!manifestRead) {
            manifestRead = true;
            try {
                String t = new String(assetBytes("content-manifest.json"), "UTF-8");
                int i = 0;
                while ((i = t.indexOf("\"f\"", i)) >= 0) {
                    int fs = t.indexOf('"', t.indexOf(':', i) + 1) + 1;
                    int fe = t.indexOf('"', fs);
                    int hs = t.indexOf('"', t.indexOf("\"h\"", fe) + 4) + 1;
                    int he = t.indexOf('"', hs);
                    if (fs > 0 && fe > fs && hs > 0 && he > hs) {
                        bundledHash.put(t.substring(fs, fe), t.substring(hs, he));
                    }
                    i = he > 0 ? he : i + 2;
                }
            } catch (Throwable ignored) {}
        }
        String v = bundledHash.get(rel);
        return v == null ? "" : v;
    }

    private WebResourceResponse respond(String rel, byte[] body) {
        if (body == null) body = new byte[0];
        return new WebResourceResponse(mime(rel), encoding(rel), 200, "OK",
                new HashMap<String, String>() {{
                    put("Access-Control-Allow-Origin", "*");
                    put("Cache-Control", "no-store");
                }}, new ByteArrayInputStream(body));
    }

    private WebResourceResponse refuse() {
        return new WebResourceResponse("text/plain", "UTF-8", 403, "Blocked",
                new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
    }

    private String encoding(String rel) {
        if (mime(rel).startsWith("image/") || mime(rel).equals("application/octet-stream")) return null;
        return "UTF-8";
    }

    private String mime(String rel) {
        String r = rel.toLowerCase();
        if (r.endsWith(".html") || r.endsWith(".htm")) return "text/html";
        if (r.endsWith(".js")) return "application/javascript";
        if (r.endsWith(".css")) return "text/css";
        if (r.endsWith(".json") || r.endsWith(".webmanifest")) return "application/json";
        if (r.endsWith(".svg")) return "image/svg+xml";
        if (r.endsWith(".png")) return "image/png";
        if (r.endsWith(".webp")) return "image/webp";
        if (r.endsWith(".jpg") || r.endsWith(".jpeg")) return "image/jpeg";
        if (r.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }
}
