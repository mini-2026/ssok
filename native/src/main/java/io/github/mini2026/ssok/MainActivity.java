package io.github.mini2026.ssok;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.DocumentsContract;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.korean.KoreanTextRecognizerOptions;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * 쏙 안드로이드 앱. 화면은 앱 안의 웹 파일(assets)이고, 폰 기능만 여기서 해요:
 * 캡처 고르기(여러 장), 공유하기로 받기, 글자 읽기(폰 안 ML Kit), 원본 지우기(사용자 확인), 공유, 앱 안 업데이트.
 * 인터넷은 새 버전을 확인하고 받을 때만 써요.
 */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String REPO = "mini-2026/ssok";
    static final long MAX_APK = 50L << 20, MAX_SHARED = 30L << 20;
    static final int REQ_PICK = 71, REQ_PERM = 72, REQ_DEL = 73, REQ_BAK = 74;
    static final long MAX_BAK = 2000L << 20, MAX_PDF = 80L << 20;

    WebView web;
    ValueCallback<Uri[]> pickCb;
    boolean pickImages = true;
    final ArrayList<Uri> sources = new ArrayList<>();
    final ExecutorService io = Executors.newSingleThreadExecutor();
    final ExecutorService ocrQ = Executors.newSingleThreadExecutor();
    TextRecognizer recognizer;
    boolean pageReady = false;
    String pendingShare = null;
    volatile boolean downloading = false;
    int lastDelCount = 0;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        io.execute(() -> { new File(new File(getCacheDir(), "upd"), "update.apk").delete(); wipe(new File(getCacheDir(), "out")); });
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        web.addJavascriptInterface(new Bridge(), "Bridge");
        handleIntent(getIntent());
        web.loadUrl("https://" + HOST + "/index.html");
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); handleIntent(i); }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() {
        io.shutdown(); ocrQ.shutdown();
        if (recognizer != null) recognizer.close();
        web.removeJavascriptInterface("Bridge"); web.destroy();
        super.onDestroy();
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("(window.onBackKey&&window.onBackKey())?1:0", v -> { if (!"1".equals(v)) finish(); });
    }

    void js(final String code) { runOnUiThread(() -> { if (web != null) web.evaluateJavascript(code, null); }); }

    void openExternal(String url) {
        try {
            Uri u = Uri.parse(url);
            if (!"https".equals(u.getScheme())) return;
            startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception ignored) { }
    }

    static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
    }

    static String mime(String p) {
        String l = p.toLowerCase();
        if (l.endsWith(".html")) return "text/html";
        if (l.endsWith(".js")) return "text/javascript";
        if (l.endsWith(".css")) return "text/css";
        if (l.endsWith(".json") || l.endsWith(".webmanifest")) return "application/json";
        if (l.endsWith(".png")) return "image/png";
        if (l.endsWith(".svg")) return "image/svg+xml";
        if (l.endsWith(".webp")) return "image/webp";
        if (l.endsWith(".jpg") || l.endsWith(".jpeg")) return "image/jpeg";
        if (l.endsWith(".gif")) return "image/gif";
        return "application/octet-stream";
    }

    /** 앱 안 파일만 보여 줘요. 다른 주소로 가는 링크는 브라우저로 열어요(https만). */
    class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            if (!"https".equals(u.getScheme())) return notFound();
            String p = u.getPath();
            if (p == null || p.equals("/")) p = "/index.html";
            if (p.contains("..") || p.contains("\\")) return notFound();
            try {
                if (p.startsWith("/shared/")) {
                    String n = p.substring(8);
                    if (!n.matches("[A-Za-z0-9._-]{1,60}")) return notFound();
                    File f = new File(new File(getCacheDir(), "shared"), n);
                    if (!f.isFile()) return notFound();
                    return new WebResourceResponse(mime(n), null, new FileInputStream(f));
                }
                String m = mime(p);
                boolean text = m.startsWith("text/") || m.equals("application/json");
                return new WebResourceResponse(m, text ? "utf-8" : null, getAssets().open(p.substring(1)));
            } catch (IOException e) {
                return notFound();
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (HOST.equals(u.getHost())) return false;
            openExternal(u.toString());
            return true;
        }

        @Override public void onPageFinished(WebView v, String url) { pageReady = true; deliverShared(); }
    }

    /** <input type=file>: 갤러리·파일에서 여러 장 고르기 */
    class Chrome extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
            if (pickCb != null) pickCb.onReceiveValue(null);
            pickCb = cb;
            String[] at = params.getAcceptTypes();
            pickImages = at == null || at.length == 0 || at[0] == null || at[0].isEmpty() || at[0].startsWith("image/");
            Intent i = new Intent(Intent.ACTION_GET_CONTENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            // 사진은 여러 장, 백업 파일은 한 개만 골라요
            i.setType(pickImages ? "image/*" : "*/*");
            i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, pickImages);
            try {
                startActivityForResult(i, REQ_PICK);
            } catch (Exception e) {
                pickCb = null;
                cb.onReceiveValue(null);
            }
            return true;
        }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_PICK) {
            Uri[] out = null;
            if (res == RESULT_OK && data != null) {
                ArrayList<Uri> l = new ArrayList<>();
                ClipData c = data.getClipData();
                if (c != null) { for (int i = 0; i < c.getItemCount(); i++) if (c.getItemAt(i).getUri() != null) l.add(c.getItemAt(i).getUri()); }
                else if (data.getData() != null) l.add(data.getData());
                if (!l.isEmpty()) {
                    out = l.toArray(new Uri[0]);
                    // '원본 지우기'는 가져온 사진에만 (백업 파일은 넣지 않아요)
                    if (pickImages) synchronized (sources) { sources.clear(); sources.addAll(l); }
                }
            }
            if (pickCb != null) { pickCb.onReceiveValue(out); pickCb = null; }
        } else if (req == REQ_PERM) {
            if (canInstall()) startInstall(); else js("window.AppInfo&&AppInfo.updState('permno')");
        } else if (req == REQ_BAK) {
            final Uri dest = res == RESULT_OK && data != null ? data.getData() : null;
            if (dest == null) { js("window.onBakSaved&&window.onBakSaved(0)"); return; }
            io.execute(() -> {
                boolean ok = false;
                try (InputStream in = new FileInputStream(bakFile()); OutputStream o = getContentResolver().openOutputStream(dest, "w")) {
                    byte[] buf = new byte[1 << 16]; int n;
                    while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
                    ok = true;
                } catch (Exception ignored) { }
                bakFile().delete();
                js("window.onBakSaved&&window.onBakSaved(" + (ok ? 1 : -1) + ")");
            });
        } else if (req == REQ_DEL) {
            int n = res == RESULT_OK ? lastDelCount : 0;
            if (n > 0) synchronized (sources) { sources.clear(); }
            js("window.onDeleted&&window.onDeleted(" + n + ")");
        }
    }

    // ---------- 공유하기로 받기 ----------
    void handleIntent(Intent in) {
        if (in == null) return;
        String a = in.getAction();
        final ArrayList<Uri> list = new ArrayList<>();
        try {
            if (Intent.ACTION_SEND.equals(a)) {
                Uri u = in.getParcelableExtra(Intent.EXTRA_STREAM);
                if (u != null) list.add(u);
            } else if (Intent.ACTION_SEND_MULTIPLE.equals(a)) {
                ArrayList<Uri> m = in.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                if (m != null) for (Uri u : m) if (u != null) list.add(u);
            }
        } catch (Exception ignored) { }
        if (list.isEmpty()) return;
        in.setAction(Intent.ACTION_MAIN); // 화면을 다시 만들 때 또 받지 않게
        io.execute(() -> {
            File dir = new File(getCacheDir(), "shared");
            dir.mkdirs();
            JSONArray arr = new JSONArray();
            ArrayList<Uri> got = new ArrayList<>();
            int n = 0;
            for (Uri u : list) {
                if (n >= 100) break;
                try {
                    String type = getContentResolver().getType(u);
                    if (type == null || !type.startsWith("image/")) continue;
                    String ext = type.substring(6).replaceAll("[^a-z0-9]", "");
                    if (!ext.matches("png|jpg|jpeg|webp|gif|heic|heif")) ext = "png";
                    String fn = System.currentTimeMillis() + "_" + n + "." + ext;
                    File f = new File(dir, fn);
                    if (copy(u, f, MAX_SHARED) <= 0) { f.delete(); continue; }
                    JSONObject o = new JSONObject();
                    o.put("f", fn); o.put("n", displayName(u, fn)); o.put("m", type);
                    arr.put(o);
                    got.add(u);
                    n++;
                } catch (Exception ignored) { }
            }
            synchronized (sources) { sources.clear(); sources.addAll(got); } // 쏙에 복사된 사진만 '원본 지우기' 대상
            final String json = arr.toString();
            runOnUiThread(() -> { pendingShare = json; deliverShared(); });
        });
    }

    void deliverShared() {
        if (!pageReady || pendingShare == null) return;
        String j = pendingShare;
        pendingShare = null;
        js("window.onSharedImages&&window.onSharedImages(" + j + ")");
    }

    long copy(Uri u, File f, long max) {
        try (InputStream in = getContentResolver().openInputStream(u); OutputStream out = new FileOutputStream(f)) {
            if (in == null) return -1;
            byte[] buf = new byte[65536];
            long got = 0;
            int r;
            while ((r = in.read(buf)) > 0) {
                got += r;
                if (got > max) return -1;
                out.write(buf, 0, r);
            }
            return got;
        } catch (Exception e) {
            return -1;
        }
    }

    String displayName(Uri u, String fallback) {
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) { String s = c.getString(0); if (s != null && !s.isEmpty()) return s; }
        } catch (Exception ignored) { }
        return fallback;
    }

    static void wipe(File dir) {
        File[] fs = dir.listFiles();
        if (fs != null) for (File f : fs) f.delete();
    }

    // ---------- 글자 읽기 (폰 안에서만) ----------
    void runOcr(final String id, final String dataUrl) {
        ocrQ.execute(() -> {
            String text = null;
            try {
                int c = dataUrl.indexOf(',');
                byte[] bytes = Base64.decode(dataUrl.substring(c + 1), Base64.DEFAULT);
                Bitmap bm = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                if (bm != null) {
                    if (recognizer == null) recognizer = TextRecognition.getClient(new KoreanTextRecognizerOptions.Builder().build());
                    Text t = Tasks.await(recognizer.process(InputImage.fromBitmap(bm, 0)), 40, TimeUnit.SECONDS);
                    text = t.getText();
                    bm.recycle();
                }
            } catch (Exception e) {
                text = null; // 글자 읽기 기능을 아직 내려받는 중일 수 있어요. 다음에 다시 해요.
            }
            js("window.onOcr&&window.onOcr(" + JSONObject.quote(id) + "," + (text == null ? "null" : JSONObject.quote(text)) + ")");
        });
    }

    // ---------- 원본 지우기 (안드로이드 11부터, 사용자가 확인 창에서 허락할 때만) ----------
    Uri mediaUri(Uri u) {
        try {
            if ("media".equals(u.getAuthority()) && !String.valueOf(u.getPath()).contains("/picker")) return u;
            if ("com.android.providers.media.documents".equals(u.getAuthority())) {
                String[] p = DocumentsContract.getDocumentId(u).split(":");
                if (p.length == 2 && "image".equals(p[0]) && p[1].matches("\\d+"))
                    return Uri.withAppendedPath(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, p[1]);
            }
        } catch (Exception ignored) { }
        return null;
    }

    void askDelete() {
        ArrayList<Uri> ok = new ArrayList<>();
        synchronized (sources) { for (Uri u : sources) { Uri m = mediaUri(u); if (m != null) ok.add(m); } }
        if (Build.VERSION.SDK_INT < 30 || ok.isEmpty()) { js("window.onDeleted&&window.onDeleted(-1)"); return; }
        try {
            PendingIntent pi = MediaStore.createDeleteRequest(getContentResolver(), ok);
            lastDelCount = ok.size();
            startIntentSenderForResult(pi.getIntentSender(), REQ_DEL, null, 0, 0, 0);
        } catch (Exception e) {
            js("window.onDeleted&&window.onDeleted(-1)");
        }
    }

    // ---------- 공유 ----------
    // ---------- 백업 파일 저장·PDF 공유: 화면에서 조각(base64)으로 받아 캐시에 써요 ----------
    File bakFile() { return new File(new File(getCacheDir(), "bak"), "tmp.bin"); }
    OutputStream bakOut = null;
    long bakSize = 0;
    synchronized boolean bakStart() {
        try {
            if (bakOut != null) bakOut.close();
            File f = bakFile(); f.getParentFile().mkdirs(); f.delete();
            bakOut = new FileOutputStream(f); bakSize = 0; return true;
        } catch (Exception e) { bakOut = null; return false; }
    }
    synchronized boolean bakWrite(String b64) {
        if (bakOut == null || b64 == null || b64.length() > (4 << 20)) return false;
        try {
            byte[] b = Base64.decode(b64, Base64.DEFAULT);
            bakSize += b.length;
            if (bakSize > MAX_BAK) { bakAbort(); return false; }
            bakOut.write(b); return true;
        } catch (Exception e) { bakAbort(); return false; }
    }
    synchronized boolean bakClose() {
        if (bakOut == null) return false;
        try { bakOut.close(); bakOut = null; return true; } catch (Exception e) { bakAbort(); return false; }
    }
    synchronized void bakAbort() {
        try { if (bakOut != null) bakOut.close(); } catch (Exception ignored) { }
        bakOut = null; bakFile().delete();
    }
    void bakSave(String name) {
        if (!bakClose()) { js("window.onBakSaved&&window.onBakSaved(-1)"); return; }
        String n = name != null && name.matches("[A-Za-z0-9가-힣_. -]{1,60}\\.ssok") ? name : "ssok-backup.ssok";
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("application/octet-stream");
        i.putExtra(Intent.EXTRA_TITLE, n);
        try { startActivityForResult(i, REQ_BAK); } catch (Exception e) { bakFile().delete(); js("window.onBakSaved&&window.onBakSaved(-1)"); }
    }
    void pdfShare() {
        io.execute(() -> {
            try {
                if (!bakClose() || bakFile().length() > MAX_PDF) throw new IOException();
                File dir = new File(getCacheDir(), "out");
                dir.mkdirs();
                wipe(dir);
                File f = new File(dir, "ssok.pdf");
                if (!bakFile().renameTo(f)) throw new IOException();
                Uri u = Uri.parse("content://" + getPackageName() + ".upd/out/ssok.pdf");
                Intent s = new Intent(Intent.ACTION_SEND);
                s.setType("application/pdf");
                s.putExtra(Intent.EXTRA_STREAM, u);
                s.setClipData(ClipData.newRawUri("", u));
                s.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                final Intent chooser = Intent.createChooser(s, "PDF 공유").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> { try { startActivity(chooser); } catch (Exception ignored) { } });
            } catch (Exception e) {
                bakAbort();
                js("window.onShareFail&&window.onShareFail()");
            }
        });
    }

    void shareImages(String json) {
        io.execute(() -> {
            try {
                JSONArray a = new JSONArray(json);
                File dir = new File(getCacheDir(), "out");
                dir.mkdirs();
                wipe(dir);
                ArrayList<Uri> uris = new ArrayList<>();
                for (int i = 0; i < a.length() && i < 20; i++) {
                    String d = a.getString(i);
                    int c = d.indexOf(',');
                    if (!d.startsWith("data:image/") || c < 0) continue;
                    String ext = d.substring(11, d.indexOf(';') > 0 ? d.indexOf(';') : c).replaceAll("[^a-z]", "");
                    if (!ext.matches("png|jpg|jpeg|webp|gif")) ext = "png";
                    String n = "ssok_" + (i + 1) + "." + ext;
                    try (OutputStream o = new FileOutputStream(new File(dir, n))) { o.write(Base64.decode(d.substring(c + 1), Base64.DEFAULT)); }
                    uris.add(Uri.parse("content://" + getPackageName() + ".upd/out/" + n));
                }
                if (uris.isEmpty()) return;
                Intent s = new Intent(uris.size() == 1 ? Intent.ACTION_SEND : Intent.ACTION_SEND_MULTIPLE);
                s.setType("image/*");
                if (uris.size() == 1) s.putExtra(Intent.EXTRA_STREAM, uris.get(0));
                else s.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
                ClipData clip = ClipData.newRawUri("", uris.get(0));
                for (int i = 1; i < uris.size(); i++) clip.addItem(new ClipData.Item(uris.get(i)));
                s.setClipData(clip);
                s.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                final Intent chooser = Intent.createChooser(s, "캡처 공유").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> { try { startActivity(chooser); } catch (Exception ignored) { } });
            } catch (Exception e) {
                js("window.onShareFail&&window.onShareFail()");
            }
        });
    }

    // ---------- 앱 안 업데이트 ----------
    File updFile() { return new File(new File(getCacheDir(), "upd"), "update.apk"); }
    void state(String st, int n) { js("window.AppInfo&&AppInfo.updState('" + st + "'," + n + ")"); }
    void fail(String why) { js("window.AppInfo&&AppInfo.updState('fail','" + why + "')"); }
    boolean canInstall() { return Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls(); }

    void startUpdate() {
        if (downloading) return;
        downloading = true;
        io.execute(() -> {
            String why;
            try {
                state("dl", -1);
                JSONArray as = new JSONObject(getText("https://api.github.com/repos/" + REPO + "/releases/latest")).getJSONArray("assets");
                String url = null;
                for (int i = 0; i < as.length(); i++) {
                    JSONObject a = as.getJSONObject(i);
                    if (a.optString("name").endsWith(".apk")) { url = a.optString("browser_download_url"); break; }
                }
                if (url == null || !url.startsWith("https://github.com/" + REPO + "/releases/download/")) why = "none";
                else {
                    File f = updFile();
                    f.getParentFile().mkdirs();
                    why = download(url, f);
                    if (why == null) why = verify(f);
                }
            } catch (Exception e) {
                why = "net";
            }
            downloading = false;
            if (why != null) { updFile().delete(); fail(why); }
            else runOnUiThread(() -> {
                if (canInstall()) startInstall();
                else {
                    state("perm", 0);
                    try { startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())), REQ_PERM); }
                    catch (Exception e) { fail("open"); }
                }
            });
        });
    }

    static boolean allowedHost(URL u) {
        String h = u.getHost();
        return "https".equals(u.getProtocol()) && ("github.com".equals(h) || "objects.githubusercontent.com".equals(h) || "release-assets.githubusercontent.com".equals(h));
    }

    String getText(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(20000);
        c.setRequestProperty("Accept", "application/vnd.github+json");
        c.setRequestProperty("User-Agent", "Ssok-Android");
        try {
            if (c.getResponseCode() != 200) throw new IOException("http");
            try (InputStream in = c.getInputStream(); ByteArrayOutputStream o = new ByteArrayOutputStream()) {
                byte[] b = new byte[8192]; int r; long got = 0;
                while ((r = in.read(b)) > 0) { got += r; if (got > (1 << 20)) throw new IOException("big"); o.write(b, 0, r); }
                return o.toString("UTF-8");
            }
        } finally { c.disconnect(); }
    }

    /** 리디렉트는 직접 따라가며 GitHub 주소(https)만 허용, 50MB까지 */
    String download(String url, File f) throws IOException {
        for (int hop = 0; hop < 6; hop++) {
            URL u = new URL(url);
            if (!allowedHost(u)) return "net";
            HttpURLConnection c = (HttpURLConnection) u.openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(15000); c.setReadTimeout(30000);
            c.setRequestProperty("User-Agent", "Ssok-Android");
            try {
                int code = c.getResponseCode();
                if (code >= 300 && code < 400) {
                    String loc = c.getHeaderField("Location");
                    if (loc == null) return "net";
                    url = new URL(u, loc).toString();
                    continue;
                }
                if (code != 200) return "net";
                long len = c.getContentLengthLong();
                if (len > MAX_APK) return "size";
                try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(f)) {
                    byte[] buf = new byte[65536];
                    long got = 0; int r, last = -1;
                    while ((r = in.read(buf)) > 0) {
                        got += r;
                        if (got > MAX_APK) return "size";
                        out.write(buf, 0, r);
                        if (len > 0) { int p = (int) (got * 100 / len); if (p != last) { last = p; state("dl", p); } }
                    }
                }
                return null;
            } finally { c.disconnect(); }
        }
        return "net";
    }

    /** 같은 앱(패키지 이름), 더 높은 버전, 같은 서명일 때만 설치해요 */
    String verify(File f) {
        PackageManager pm = getPackageManager();
        int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
        PackageInfo n = pm.getPackageArchiveInfo(f.getPath(), flags);
        if (n == null) return "bad";
        if (!getPackageName().equals(n.packageName)) return "pkg";
        try {
            PackageInfo me = pm.getPackageInfo(getPackageName(), flags);
            if (code(n) <= code(me)) return "old";
            Set<String> a = sigs(me), b = sigs(n);
            if (a.isEmpty() || !a.equals(b)) return "sign";
        } catch (Exception e) {
            return "bad";
        }
        return null;
    }

    @SuppressWarnings("deprecation")
    static long code(PackageInfo p) { return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode; }

    @SuppressWarnings("deprecation")
    static Set<String> sigs(PackageInfo p) throws Exception {
        Signature[] s = null;
        if (Build.VERSION.SDK_INT >= 28) {
            SigningInfo si = p.signingInfo;
            if (si != null) s = si.hasMultipleSigners() ? si.getApkContentsSigners() : si.getSigningCertificateHistory();
        } else s = p.signatures;
        Set<String> out = new HashSet<>();
        if (s == null) return out;
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        for (Signature x : s) out.add(Base64.encodeToString(md.digest(x.toByteArray()), Base64.NO_WRAP));
        return out;
    }

    void startInstall() {
        if (!updFile().isFile()) { fail("bad"); return; }
        Intent i = new Intent(Intent.ACTION_VIEW);
        i.setDataAndType(Uri.parse("content://" + getPackageName() + ".upd/update.apk"), "application/vnd.android.package-archive");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        try { startActivity(i); state("ok", 0); } catch (Exception e) { fail("open"); }
    }

    // ---------- 웹 화면에서 부르는 기능 ----------
    class Bridge {
        @JavascriptInterface public boolean isApp() { return true; }
        @JavascriptInterface public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void openUrl(String url) { runOnUiThread(() -> openExternal(url)); }
        @JavascriptInterface public void installUpdate() { startUpdate(); }
        @JavascriptInterface public void updateInBrowser() { runOnUiThread(() -> openExternal("https://github.com/" + REPO + "/releases/latest/download/ssok.apk")); }
        @JavascriptInterface public void clearShared() { io.execute(() -> wipe(new File(getCacheDir(), "shared"))); }
        @JavascriptInterface public void ocr(String id, String dataUrl) { if (id != null && dataUrl != null && dataUrl.length() < (40 << 20)) runOcr(id, dataUrl); }
        @JavascriptInterface public boolean canDelete() { return Build.VERSION.SDK_INT >= 30; }
        @JavascriptInterface public void deleteOriginals() { runOnUiThread(MainActivity.this::askDelete); }
        @JavascriptInterface public boolean bakStart() { return MainActivity.this.bakStart(); }
        @JavascriptInterface public boolean bakWrite(String b64) { return MainActivity.this.bakWrite(b64); }
        @JavascriptInterface public void bakSave(String name) { runOnUiThread(() -> MainActivity.this.bakSave(name)); }
        @JavascriptInterface public void pdfShare() { MainActivity.this.pdfShare(); }
        @JavascriptInterface public void bakAbort() { MainActivity.this.bakAbort(); }
        @JavascriptInterface public void shareImages(String json) { if (json != null && json.length() < (80 << 20)) MainActivity.this.shareImages(json); }
    }
}
