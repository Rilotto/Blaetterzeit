package de.blaetterzeit;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * REQ-129: Frontcover als neues Bild in der Galerie speichern (Album "Blätterzeit").
 * Ab Android 10 über MediaStore (RELATIVE_PATH, keine Berechtigung nötig), bis Android 9 als Datei in
 * Pictures/Blätterzeit mit WRITE_EXTERNAL_STORAGE (im Manifest auf maxSdkVersion 28 begrenzt) und Medienscan.
 *
 * JS-Name "CoverGalerie" (src/bild/galerie.ts): speichern({ daten: base64, mime, dateiname, album }).
 */
@CapacitorPlugin(
    name = "CoverGalerie",
    permissions = { @Permission(strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE }, alias = "speicher") }
)
public class CoverGaleriePlugin extends Plugin {

    @PluginMethod
    public void speichern(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q && getPermissionState("speicher") != PermissionState.GRANTED) {
            requestPermissionForAlias("speicher", call, "nachBerechtigung");
            return;
        }
        ausfuehren(call);
    }

    @PermissionCallback
    private void nachBerechtigung(PluginCall call) {
        if (getPermissionState("speicher") == PermissionState.GRANTED) {
            ausfuehren(call);
        } else {
            call.reject("Galeriezugriff verweigert");
        }
    }

    private void ausfuehren(PluginCall call) {
        String daten = call.getString("daten");
        String mime = call.getString("mime", "image/jpeg");
        String dateiname = call.getString("dateiname", "blaetterzeit-cover.jpg");
        String album = call.getString("album", "Blätterzeit");
        if (daten == null || mime == null || !mime.startsWith("image/")) {
            call.reject("Kein Bild");
            return;
        }
        byte[] bytes;
        try {
            bytes = Base64.decode(daten, Base64.DEFAULT);
        } catch (IllegalArgumentException e) {
            call.reject("Bild nicht lesbar", e);
            return;
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                speichernMediaStore(bytes, mime, dateiname, album);
            } else {
                speichernDatei(bytes, mime, dateiname, album);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Cover nicht gespeichert: " + e.getMessage(), e);
        }
    }

    /** Android 10+: neuer Eintrag im MediaStore, erst nach dem Schreiben sichtbar (IS_PENDING). */
    private void speichernMediaStore(byte[] bytes, String mime, String dateiname, String album) throws Exception {
        ContentResolver resolver = getContext().getContentResolver();
        ContentValues werte = new ContentValues();
        werte.put(MediaStore.Images.Media.DISPLAY_NAME, dateiname);
        werte.put(MediaStore.Images.Media.MIME_TYPE, mime);
        werte.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/" + album);
        werte.put(MediaStore.Images.Media.IS_PENDING, 1);
        Uri ziel = resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), werte);
        if (ziel == null) throw new Exception("MediaStore-Eintrag nicht angelegt");
        try {
            try (OutputStream aus = resolver.openOutputStream(ziel)) {
                if (aus == null) throw new Exception("Ausgabe nicht geöffnet");
                aus.write(bytes);
            }
            ContentValues fertig = new ContentValues();
            fertig.put(MediaStore.Images.Media.IS_PENDING, 0);
            resolver.update(ziel, fertig, null, null);
        } catch (Exception e) {
            resolver.delete(ziel, null, null);
            throw e;
        }
    }

    /** Bis Android 9: Datei in Pictures/<Album>, danach Medienscan, damit die Galerie sie zeigt. */
    @SuppressWarnings("deprecation")
    private void speichernDatei(byte[] bytes, String mime, String dateiname, String album) throws Exception {
        File ordner = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES), album);
        if (!ordner.isDirectory() && !ordner.mkdirs()) throw new Exception("Album nicht angelegt");
        File datei = new File(ordner, dateiname);
        try (FileOutputStream aus = new FileOutputStream(datei)) {
            aus.write(bytes);
        }
        MediaScannerConnection.scanFile(getContext(), new String[] { datei.getAbsolutePath() }, new String[] { mime }, null);
    }
}
