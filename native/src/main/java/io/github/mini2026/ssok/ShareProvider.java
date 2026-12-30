package io.github.mini2026.ssok;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.util.List;

/**
 * 공유할 때만 쓰는 창구예요. 캐시의 out 폴더에 만들어 둔 파일 하나를 읽기만 하게 해 줘요.
 * 매니페스트에서 exported=false 라서, 공유 창에서 고른 앱만 그 파일을 읽을 수 있어요.
 */
public class ShareProvider extends ContentProvider {
    private File find(Uri u) throws FileNotFoundException {
        List<String> p = u.getPathSegments();
        if (getContext() == null || p.size() != 2 || !"out".equals(p.get(0)) || !p.get(1).matches("ssok(_[0-9]{1,2})?\\.[a-z]{3,4}"))
            throw new FileNotFoundException();
        File f = new File(new File(getContext().getCacheDir(), "out"), p.get(1));
        if (!f.isFile()) throw new FileNotFoundException();
        return f;
    }

    @Override public boolean onCreate() { return true; }

    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(find(u), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override public String getType(Uri u) {
        try {
            String n = find(u).getName();
            return n.endsWith(".pdf") ? "application/pdf" : MainActivity.mime(n);
        } catch (FileNotFoundException e) { return null; }
    }

    @Override public Cursor query(Uri u, String[] cols, String sel, String[] args, String sort) {
        try {
            File f = find(u);
            if (cols == null) cols = new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
            Object[] row = new Object[cols.length];
            for (int i = 0; i < cols.length; i++)
                row[i] = OpenableColumns.DISPLAY_NAME.equals(cols[i]) ? f.getName() : OpenableColumns.SIZE.equals(cols[i]) ? (Object) f.length() : null;
            MatrixCursor c = new MatrixCursor(cols, 1);
            c.addRow(row);
            return c;
        } catch (FileNotFoundException e) { return null; }
    }

    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
