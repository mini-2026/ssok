package io.github.mini2026.ssok;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;

import java.io.File;
import java.io.FileNotFoundException;

/** 이 앱 캐시의 두 곳만 읽기 전용으로 내보내요: 새 버전 파일(upd/update.apk), 공유할 캡처·PDF(out/이름). exported=false라 허락받은 앱만 읽어요. */
public class UpdProvider extends ContentProvider {
    @Override public boolean onCreate() { return true; }

    private File fileFor(Uri uri) throws FileNotFoundException {
        String p = uri.getPath();
        if (p == null || getContext() == null) throw new FileNotFoundException();
        File cache = getContext().getCacheDir();
        if (p.equals("/update.apk")) return new File(new File(cache, "upd"), "update.apk");
        if (p.startsWith("/out/")) {
            String n = p.substring(5);
            if (n.matches("[A-Za-z0-9_-]{1,40}\\.(png|jpg|jpeg|webp|gif|pdf)")) return new File(new File(cache, "out"), n);
        }
        throw new FileNotFoundException();
    }

    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) throw new FileNotFoundException();
        File f = fileFor(uri);
        if (!f.isFile()) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override public String getType(Uri uri) {
        String p = String.valueOf(uri.getPath());
        if (p.endsWith(".apk")) return "application/vnd.android.package-archive";
        if (p.endsWith(".pdf")) return "application/pdf";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".gif")) return "image/gif";
        return "image/jpeg";
    }

    @Override public Cursor query(Uri u, String[] a, String s, String[] b, String o) {
        try {
            File f = fileFor(u);
            android.database.MatrixCursor c = new android.database.MatrixCursor(new String[]{android.provider.OpenableColumns.DISPLAY_NAME, android.provider.OpenableColumns.SIZE});
            c.addRow(new Object[]{f.getName(), f.length()});
            return c;
        } catch (FileNotFoundException e) { return null; }
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
