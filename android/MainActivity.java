package com.hassankmal52r5crypto.radiology2;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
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

    private static final String ORIGIN = "https://hassankmal52r5-crypto.github.io/ayat-study/";
    private static final String HOST = "hassankmal52r5-crypto.github.io";
    private static final String PREFIX = "/ayat-study/";
    private static final int CONNECT_TIMEOUT = 5000;
    private static final int READ_TIMEOUT = 8000;

    private WebView web;
    private final HashMap<String, String> bundledHash = new HashMap<String, String>();
    private boolean manifestRead;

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
        });

        web.loadUrl(ORIGIN + "index.html");
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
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
