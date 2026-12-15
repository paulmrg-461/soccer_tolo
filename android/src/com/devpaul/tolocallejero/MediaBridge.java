package com.devpaul.tolocallejero;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/** Guarda y comparte la repetición WebM grabada por el canvas. */
public class MediaBridge {
    private final Activity activity;

    public MediaBridge(Activity activity) {
        this.activity = activity;
    }

    @JavascriptInterface
    public void shareReplay(final String base64, final String filename) {
        if (base64 == null || base64.isEmpty()) return;
        activity.runOnUiThread(new Runnable() {
            @Override public void run() {
                try {
                    byte[] data = Base64.decode(base64, Base64.DEFAULT);
                    String safeName = (filename == null || filename.trim().isEmpty()) ? "tolo-gol.webm" : filename.replaceAll("[^a-zA-Z0-9._-]", "_");
                    if (Build.VERSION.SDK_INT >= 29) {
                        ContentResolver resolver = activity.getContentResolver();
                        ContentValues values = new ContentValues();
                        values.put(MediaStore.Video.Media.DISPLAY_NAME, safeName);
                        values.put(MediaStore.Video.Media.MIME_TYPE, "video/webm");
                        values.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/TOLO CALLEJERO 3D");
                        Uri uri = resolver.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values);
                        if (uri == null) throw new Exception("No se pudo crear el video");
                        OutputStream out = resolver.openOutputStream(uri);
                        out.write(data);
                        out.flush();
                        out.close();
                        Intent share = new Intent(Intent.ACTION_SEND);
                        share.setType("video/webm");
                        share.putExtra(Intent.EXTRA_STREAM, uri);
                        share.putExtra(Intent.EXTRA_TEXT, "¡Gol callejero en TOLO CALLEJERO 3D!");
                        share.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        activity.startActivity(Intent.createChooser(share, "Compartir repetición"));
                    } else {
                        File dir = activity.getExternalFilesDir(Environment.DIRECTORY_MOVIES);
                        if (dir == null) dir = activity.getCacheDir();
                        File file = new File(dir, safeName);
                        FileOutputStream out = new FileOutputStream(file);
                        out.write(data);
                        out.flush();
                        out.close();
                        Toast.makeText(activity, "Repetición guardada en " + file.getAbsolutePath(), Toast.LENGTH_LONG).show();
                    }
                } catch (Exception e) {
                    Toast.makeText(activity, "No se pudo compartir: " + (e.getMessage() != null ? e.getMessage() : "error"), Toast.LENGTH_LONG).show();
                }
            }
        });
    }
}
