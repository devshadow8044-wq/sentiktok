package com.sentiktok.app;

import android.Manifest;
import android.content.ContentUris;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Size;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.io.*;

@CapacitorPlugin(name = "Gallery", permissions = {
    @Permission(alias = "media", strings = {Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO}),
    @Permission(alias = "old", strings = {Manifest.permission.READ_EXTERNAL_STORAGE})
})
public class GalleryPlugin extends Plugin {
    private String alias() { return Build.VERSION.SDK_INT >= 33 ? "media" : "old"; }

    @PluginMethod
    public void list(PluginCall call) {
        if (getPermissionState(alias()) != PermissionState.GRANTED) requestPermissionForAlias(alias(), call, "done");
        else load(call);
    }

    @PermissionCallback
    private void done(PluginCall call) {
        if (getPermissionState(alias()) == PermissionState.GRANTED) load(call);
        else call.reject("Autorisation refusée");
    }

    private void load(PluginCall call) {
        getBridge().execute(() -> {
            JSArray items = new JSArray();
            Uri all = MediaStore.Files.getContentUri("external");
            String[] cols = {"_id", "media_type"};
            try (Cursor c = getContext().getContentResolver().query(all, cols, "media_type IN (1,3)", null, "date_added DESC")) {
                while (c != null && c.moveToNext() && items.length() < 60) {
                    boolean video = c.getInt(1) == 3;
                    Uri uri = ContentUris.withAppendedId(video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI
                        : MediaStore.Images.Media.EXTERNAL_CONTENT_URI, c.getLong(0));
                    try {
                        Bitmap b = getContext().getContentResolver().loadThumbnail(uri, new Size(240, 240), null);
                        ByteArrayOutputStream out = new ByteArrayOutputStream();
                        b.compress(Bitmap.CompressFormat.JPEG, 70, out);
                        JSObject o = new JSObject();
                        o.put("uri", uri.toString());
                        o.put("video", video);
                        o.put("thumb", "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP));
                        items.put(o);
                    } catch (Throwable ignored) { }
                }
                JSObject r = new JSObject();
                r.put("items", items);
                call.resolve(r);
            } catch (Exception e) { call.reject(e.getMessage()); }
        });
    }

    @PluginMethod
    public void open(PluginCall call) {
        Uri uri = Uri.parse(call.getString("uri"));
        File file = new File(getContext().getCacheDir(), "media_" + uri.getLastPathSegment());
        try (InputStream in = getContext().getContentResolver().openInputStream(uri);
             OutputStream out = new FileOutputStream(file)) {
            byte[] buf = new byte[65536];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            JSObject r = new JSObject();
            r.put("path", file.getAbsolutePath());
            call.resolve(r);
        } catch (Exception e) { call.reject(e.getMessage()); }
    }
}
