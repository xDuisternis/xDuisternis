package app.ultimafila;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;

import androidx.core.content.FileProvider;

import org.json.JSONObject;

import java.io.File;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Arrays;

/** Prueba lo que hace el teléfono y no la web: adb shell am instrument -w app.ultimafila/.PruebaTelefono */
public class PruebaTelefono extends Instrumentation {
    private final StringBuilder informe = new StringBuilder();
    private int fallos;

    @Override
    public void onCreate(Bundle b) {
        super.onCreate(b);
        start();
    }

    private void ver(String que, boolean bien) {
        if (!bien) fallos++;
        informe.append(bien ? "bien  " : "MAL   ").append(que).append('\n');
    }

    @Override
    public void onStart() {
        try {
            probar();
        } catch (Throwable e) {
            fallos++;
            informe.append("MAL   ").append(android.util.Log.getStackTraceString(e));
        }
        Bundle r = new Bundle();
        r.putString(REPORT_KEY_STREAMRESULT, "\n" + informe + (fallos == 0 ? "Todo en orden.\n" : fallos + " fallos.\n"));
        finish(fallos == 0 ? Activity.RESULT_OK : Activity.RESULT_CANCELED, r);
    }

    private void probar() throws Exception {
        Context c = getTargetContext();
        MainActivity a = (MainActivity) startActivitySync(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        Puente p = new Puente(a);
        File f = new File(c.getFilesDir(), "cuaderno/criticas/prueba-1.json");

        p.guardar("criticas", "prueba-1", "{\"doc\":{\"texto\":\"viejo\"}}");
        p.guardar("criticas", "prueba-1", "{\"doc\":{\"texto\":\"El ñandú vio «Ordet» 🎬\"}}");
        for (int i = 0; i < 50 && !f.exists(); i++) Thread.sleep(200);
        ver("escribe solo, sin cerrar la app", f.exists() && new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8).contains("ñandú vio «Ordet» 🎬"));
        ver("lee lo guardado", new JSONObject(new Puente(a).leer()).getJSONObject("criticas").getJSONObject("prueba-1").getJSONObject("doc").getString("texto").startsWith("El ñandú"));
        p.guardar("criticas", "../fuera", "{}");
        p.guardar("otra", "x", "{}");
        p.volcar();
        ver("no escribe fuera del cuaderno", !new File(c.getFilesDir(), "cuaderno/fuera.json").exists() && !new File(c.getFilesDir(), "cuaderno/otra").exists());
        p.guardar("criticas", "prueba-1", null);
        ver("borra", !new JSONObject(p.leer()).getJSONObject("criticas").has("prueba-1") && !f.exists());

        String habia = p.clave(), secreto = "clave-de-mentira-ñ-123";
        if (habia.isEmpty()) {
            ver("guarda la clave", p.ponerClave(secreto) && new Puente(a).clave().equals(secreto));
            ver("la clave no se lee en el archivo", !c.getSharedPreferences("ajustes", 0).getAll().toString().contains("mentira"));
            ver("quita la clave", p.ponerClave("") && p.clave().isEmpty());
        }
        p.ponerAjuste("prueba", "sí");
        ver("ajustes", new Puente(a).ajuste("prueba").equals("sí") && p.ajuste("nada").isEmpty());

        byte[] datos = new byte[300_000];
        Arrays.fill(datos, (byte) 7);
        String b64 = Base64.encodeToString(datos, Base64.NO_WRAP);
        Intent[] visto = new Intent[1];
        ActivityMonitor m = new ActivityMonitor() {
            @Override
            public ActivityResult onStartActivity(Intent i) {
                visto[0] = i;
                Uri u = null;
                if (Intent.ACTION_CREATE_DOCUMENT.equals(i.getAction())) {
                    File d = new File(c.getCacheDir(), "compartir");
                    d.mkdirs();
                    u = FileProvider.getUriForFile(c, BuildConfig.APPLICATION_ID + ".archivos", new File(d, "guardado.bin"));
                }
                return new ActivityResult(Activity.RESULT_OK, new Intent().setData(u));
            }
        };
        addMonitor(m);
        p.compartirTexto("Compartir", "Hola, «mundo»");
        Intent dentro = esperar(visto).getParcelableExtra(Intent.EXTRA_INTENT);
        ver("comparte texto", "Hola, «mundo»".equals(dentro.getStringExtra(Intent.EXTRA_TEXT)));
        p.abrirClaude("Lee esto");
        Intent claude = esperar(visto);
        ver("abre la app de Claude", "com.anthropic.claude".equals(claude.getPackage()) && "Lee esto".equals(claude.getStringExtra(Intent.EXTRA_TEXT)));
        p.compartirArchivo("La Odisea ñ.png", "image/png", b64);
        dentro = esperar(visto).getParcelableExtra(Intent.EXTRA_INTENT);
        Uri u = dentro.getParcelableExtra(Intent.EXTRA_STREAM);
        try (InputStream s = c.getContentResolver().openInputStream(u)) {
            ver("comparte la tarjeta: " + u.getLastPathSegment(), Arrays.equals(datos, s.readAllBytes()) && (dentro.getFlags() & Intent.FLAG_GRANT_READ_URI_PERMISSION) != 0);
        }
        p.guardarArchivo("copia.json", "application/json", b64);
        ver("guardar como: propone el nombre", "copia.json".equals(esperar(visto).getStringExtra(Intent.EXTRA_TITLE)));
        File g = new File(c.getCacheDir(), "compartir/guardado.bin");
        for (int i = 0; i < 50 && g.length() < datos.length; i++) Thread.sleep(200);
        ver("guardar como: escribe el archivo", g.length() == datos.length);
        g.delete();
        removeMonitor(m);

        var campo = MainActivity.class.getDeclaredField("arriba");
        campo.setAccessible(true);
        View arriba = (View) campo.get(a);
        for (int i = 0; i < 50 && arriba.getHeight() == 0; i++) Thread.sleep(200);
        ver("deja sitio a la barra de estado: " + arriba.getHeight() + " px", arriba.getHeight() > 0);
        p.barras("#5c1a2e", "#f6e8e5");
        ver("versión " + p.version(), !p.version().isEmpty());
    }

    private static Intent esperar(Intent[] visto) throws InterruptedException {
        for (int i = 0; i < 100 && visto[0] == null; i++) Thread.sleep(200);
        Intent i = visto[0];
        visto[0] = null;
        if (i == null) throw new AssertionError("No se ha abierto nada");
        return i;
    }
}
