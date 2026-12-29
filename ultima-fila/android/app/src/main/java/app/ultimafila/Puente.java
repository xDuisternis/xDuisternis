package app.ultimafila;

import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import android.util.Base64;
import android.util.Log;
import android.webkit.JavascriptInterface;

import androidx.core.content.FileProvider;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Lo que la página puede pedirle al teléfono. Cada crítica es un archivo en files/cuaderno/. */
final class Puente {
    private static final String LISTAS = "criticas|escuela", ID = "[a-zA-Z0-9-]{1,60}", ALIAS = "clave-editor";
    private static final Object CERROJO = new Object();

    private final MainActivity app;
    private final File cuaderno;
    private final SharedPreferences ajustes;
    private final Map<String, String> pendientes = new HashMap<>();
    private final ScheduledExecutorService hilo = Executors.newSingleThreadScheduledExecutor();

    Puente(MainActivity app) {
        this.app = app;
        cuaderno = new File(app.getFilesDir(), "cuaderno");
        ajustes = app.getSharedPreferences("ajustes", Context.MODE_PRIVATE);
    }

    /* ---- Cuaderno ---- */

    /** Todo el cuaderno: {"criticas": {id: crítica}, "escuela": {id: ejercicio}}. */
    @JavascriptInterface
    public String leer() {
        volcar();
        JSONObject todo = new JSONObject();
        try {
            for (String lista : LISTAS.split("\\|")) {
                JSONObject de = new JSONObject();
                File[] fs = new File(cuaderno, lista).listFiles((d, n) -> n.endsWith(".json"));
                if (fs != null) for (File f : fs) {
                    try {
                        de.put(f.getName().replace(".json", ""), new JSONObject(new String(new AtomicFile(f).readFully(), StandardCharsets.UTF_8)));
                    } catch (IOException | JSONException e) {
                        Log.w("UltimaFila", "Archivo ilegible: " + f.getName(), e);
                    }
                }
                todo.put(lista, de);
            }
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
        return todo.toString();
    }

    /** Guarda una crítica o un ejercicio. Con json nulo lo borra. */
    @JavascriptInterface
    public void guardar(String lista, String id, String json) {
        if (!lista.matches(LISTAS) || !id.matches(ID)) return;
        synchronized (pendientes) {
            boolean programado = !pendientes.isEmpty();
            pendientes.put(lista + "/" + id, json);
            if (!programado) hilo.schedule(this::volcar, 300, TimeUnit.MILLISECONDS);
        }
    }

    /** Escribe en el teléfono lo que quede por guardar. */
    void volcar() {
        synchronized (CERROJO) {
            Map<String, String> ahora;
            synchronized (pendientes) {
                ahora = new HashMap<>(pendientes);
                pendientes.clear();
            }
            for (Map.Entry<String, String> e : ahora.entrySet()) {
                AtomicFile f = new AtomicFile(new File(cuaderno, e.getKey() + ".json"));
                if (e.getValue() == null) {
                    f.delete();
                    continue;
                }
                FileOutputStream s = null;
                try {
                    f.getBaseFile().getParentFile().mkdirs();
                    s = f.startWrite();
                    s.write(e.getValue().getBytes(StandardCharsets.UTF_8));
                    f.finishWrite(s);
                } catch (IOException x) {
                    if (s != null) f.failWrite(s);
                    synchronized (pendientes) {
                        pendientes.putIfAbsent(e.getKey(), e.getValue());
                    }
                    if (!hilo.isShutdown()) hilo.schedule(this::volcar, 5, TimeUnit.SECONDS);
                    avisar("No queda sitio en el teléfono: tu último cambio no se ha guardado.");
                }
            }
        }
    }

    void cerrar() {
        volcar();
        hilo.shutdown();
    }

    /* ---- Ajustes y clave del editor ---- */

    @JavascriptInterface
    public String ajuste(String k) {
        return ajustes.getString("a." + k, "");
    }

    @JavascriptInterface
    public void ponerAjuste(String k, String v) {
        ajustes.edit().putString("a." + k, v).apply();
    }

    /** La clave se guarda cifrada con una llave que no sale del teléfono. */
    @JavascriptInterface
    public String clave() {
        String g = ajustes.getString("clave", "");
        if (g.isEmpty()) return "";
        try {
            byte[] b = Base64.decode(g, Base64.NO_WRAP);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, llave(), new GCMParameterSpec(128, b, 0, 12));
            return new String(c.doFinal(b, 12, b.length - 12), StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | IOException | IllegalArgumentException e) {
            Log.w("UltimaFila", "Clave ilegible", e);
            return "";
        }
    }

    @JavascriptInterface
    public boolean ponerClave(String clave) {
        if (clave == null || clave.isEmpty()) return ajustes.edit().remove("clave").commit();
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, llave());
            byte[] iv = c.getIV(), d = c.doFinal(clave.getBytes(StandardCharsets.UTF_8)), b = new byte[12 + d.length];
            System.arraycopy(iv, 0, b, 0, 12);
            System.arraycopy(d, 0, b, 12, d.length);
            return ajustes.edit().putString("clave", Base64.encodeToString(b, Base64.NO_WRAP)).commit();
        } catch (GeneralSecurityException | IOException e) {
            Log.w("UltimaFila", "No se puede cifrar la clave", e);
            return false;
        }
    }

    private static SecretKey llave() throws GeneralSecurityException, IOException {
        KeyStore k = KeyStore.getInstance("AndroidKeyStore");
        k.load(null);
        if (k.getKey(ALIAS, null) instanceof SecretKey s) return s;
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return g.generateKey();
    }

    /* ---- Copiar, compartir y guardar ---- */

    @JavascriptInterface
    public void copiar(String texto) {
        app.getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Última fila", texto));
    }

    @JavascriptInterface
    public void compartirTexto(String titulo, String texto) {
        elegir(titulo, new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texto));
    }

    /** Abre la app de Claude con el encargo escrito. Si no está, se elige otra en el menú de compartir. */
    @JavascriptInterface
    public void abrirClaude(String texto) {
        Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texto);
        app.runOnUiThread(() -> {
            try {
                app.startActivity(new Intent(i).setPackage("com.anthropic.claude"));
            } catch (ActivityNotFoundException e) {
                elegir("Elige dónde enviarlo", i);
            }
        });
    }

    @JavascriptInterface
    public void compartirArchivo(String nombre, String tipo, String base64) {
        try {
            File d = new File(app.getCacheDir(), "compartir"), f = new File(d, limpio(nombre));
            d.mkdirs();
            try (FileOutputStream s = new FileOutputStream(f)) {
                s.write(Base64.decode(base64, Base64.DEFAULT));
            }
            Uri u = FileProvider.getUriForFile(app, BuildConfig.APPLICATION_ID + ".archivos", f);
            Intent i = new Intent(Intent.ACTION_SEND).setType(tipo).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setClipData(ClipData.newRawUri(nombre, u));
            elegir("Compartir", i);
        } catch (IOException | IllegalArgumentException e) {
            avisar("No se ha podido compartir. Vuelve a intentarlo.");
        }
    }

    @JavascriptInterface
    public void guardarArchivo(String nombre, String tipo, String base64) {
        byte[] b = Base64.decode(base64, Base64.DEFAULT);
        app.runOnUiThread(() -> app.guardarComo(limpio(nombre), tipo, b));
    }

    private void elegir(String titulo, Intent i) {
        app.runOnUiThread(() -> app.startActivity(Intent.createChooser(i, titulo)));
    }

    private static String limpio(String nombre) {
        return nombre.replaceAll("[^A-Za-z0-9._-]", "-");
    }

    /* ---- Ventana ---- */

    @JavascriptInterface
    public void barras(String arriba, String abajo) {
        int a = Color.parseColor(arriba), b = Color.parseColor(abajo);
        app.runOnUiThread(() -> app.barras(a, b));
    }

    @JavascriptInterface
    public String version() {
        return BuildConfig.VERSION_NAME;
    }

    void avisar(String t) {
        app.enPagina("window.UltimaFila && window.UltimaFila.avisar(" + JSONObject.quote(t) + ")");
    }
}
