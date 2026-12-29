package app.ultimafila;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.window.OnBackInvokedDispatcher;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;

import java.io.IOException;
import java.io.OutputStream;

/** Una sola ventana: la web de la app a pantalla completa y dos franjas para las barras del sistema. */
public class MainActivity extends Activity {
    private static final String ORIGEN = "https://" + WebViewAssetLoader.DEFAULT_DOMAIN + "/";
    private static final int ELEGIR = 1, GUARDAR = 2;

    private WebView web;
    private View arriba, abajo;
    private Puente puente;
    private ValueCallback<Uri[]> esperaArchivo;
    private byte[] porGuardar;
    private static int caidas;
    private static long ultimaCaida;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);

        LinearLayout raiz = new LinearLayout(this);
        raiz.setOrientation(LinearLayout.VERTICAL);
        arriba = new View(this);
        abajo = new View(this);
        web = new WebView(this);
        raiz.addView(arriba, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0));
        raiz.addView(web, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        raiz.addView(abajo, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0));
        setContentView(raiz);
        barras(getColor(R.color.vino), getColor(R.color.fondo));
        ViewCompat.setOnApplyWindowInsetsListener(raiz, (v, todos) -> {
            Insets barras = todos.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets teclado = todos.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(barras.left, 0, barras.right, 0);
            alto(arriba, barras.top);
            alto(abajo, Math.max(barras.bottom, teclado.bottom));
            return WindowInsetsCompat.CONSUMED;
        });

        puente = new Puente(this);
        prepararWeb();
        if (estado == null || web.restoreState(estado) == null) web.loadUrl(ORIGEN + "web/index.html");
        if (estado == null) avisarSiEsAntigua();

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::atras);
        }
    }

    private void prepararWeb() {
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        web.setBackgroundColor(getColor(R.color.fondo));
        WebSettings a = web.getSettings();
        a.setJavaScriptEnabled(true);
        a.setDomStorageEnabled(true);
        a.setAllowFileAccess(false);
        a.setAllowContentAccess(false);
        a.setGeolocationEnabled(false);
        web.addJavascriptInterface(puente, "Nativo");

        WebViewAssetLoader archivos = new WebViewAssetLoader.Builder()
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest p) {
                return archivos.shouldInterceptRequest(p.getUrl());
            }

            /* Dentro de la app solo se navega por la app; lo demás se abre en el navegador. */
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest p) {
                Uri u = p.getUrl();
                if (WebViewAssetLoader.DEFAULT_DOMAIN.equals(u.getHost())) return false;
                if ("https".equals(u.getScheme())) abrir(u);
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                caidas = SystemClock.elapsedRealtime() - ultimaCaida < 120_000 ? caidas + 1 : 1;
                ultimaCaida = SystemClock.elapsedRealtime();
                if (caidas < 3) recreate();
                else noArranca();
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> respuesta, FileChooserParams p) {
                if (esperaArchivo != null) esperaArchivo.onReceiveValue(null);
                esperaArchivo = respuesta;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try {
                    startActivityForResult(i, ELEGIR);
                } catch (ActivityNotFoundException e) {
                    esperaArchivo = null;
                    return false;
                }
                return true;
            }
        });
    }

    private static void alto(View v, int px) {
        if (v.getLayoutParams().height == px) return;
        v.getLayoutParams().height = px;
        v.requestLayout();
    }

    /** Colores de las franjas de arriba y abajo, y de los iconos del sistema según lo clara que sea cada una. */
    void barras(int colorArriba, int colorAbajo) {
        arriba.setBackgroundColor(colorArriba);
        abajo.setBackgroundColor(colorAbajo);
        var c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setAppearanceLightStatusBars(Color.luminance(colorArriba) > .45f);
        c.setAppearanceLightNavigationBars(Color.luminance(colorAbajo) > .45f);
    }

    void abrir(Uri u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException e) {
            puente.avisar("No hay ningún navegador para abrir ese enlace.");
        }
    }

    /** Abre el selector del sistema para elegir dónde se guarda el archivo. */
    void guardarComo(String nombre, String tipo, byte[] datos) {
        porGuardar = datos;
        try {
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(tipo).putExtra(Intent.EXTRA_TITLE, nombre), GUARDAR);
        } catch (ActivityNotFoundException e) {
            porGuardar = null;
            puente.avisar("Tu teléfono no tiene gestor de archivos. Usa Compartir.");
        }
    }

    @Override
    protected void onActivityResult(int que, int resultado, Intent datos) {
        super.onActivityResult(que, resultado, datos);
        Uri u = resultado == RESULT_OK && datos != null ? datos.getData() : null;
        if (que == ELEGIR && esperaArchivo != null) {
            esperaArchivo.onReceiveValue(u == null ? null : new Uri[]{u});
            esperaArchivo = null;
        } else if (que == GUARDAR) {
            byte[] b = porGuardar;
            porGuardar = null;
            if (u == null) return;
            try (OutputStream s = b == null ? null : getContentResolver().openOutputStream(u, "wt")) {
                if (s == null) throw new IOException();
                s.write(b);
                puente.avisar("Guardado");
            } catch (IOException | SecurityException e) {
                puente.avisar("No se ha podido guardar. Vuelve a intentarlo.");
            }
        }
    }

    /** Primero cierra lo que esté abierto en la página, luego vuelve atrás y al final sale. */
    private void atras() {
        web.evaluateJavascript("!!(window.UltimaFila && window.UltimaFila.atras())", r -> {
            if ("true".equals(r)) return;
            if (web.canGoBack()) web.goBack();
            else moveTaskToBack(true);
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        atras();
    }

    void enPagina(String js) {
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    /** Si el componente web se cae una y otra vez, se pregunta en vez de recargar sin fin. */
    private void noArranca() {
        PackageInfo p = WebViewCompat.getCurrentWebViewPackage(this);
        var d = new AlertDialog.Builder(this).setMessage(R.string.webview_caida).setCancelable(false)
                .setPositiveButton(R.string.reintentar, (x, b) -> {
                    caidas = 0;
                    recreate();
                });
        if (p != null) d.setNeutralButton(R.string.actualizar, (x, b) -> {
            caidas = 0;
            verEnTienda(p);
            finish();
        });
        d.show();
    }

    private void verEnTienda(PackageInfo p) {
        abrir(Uri.parse("https://play.google.com/store/apps/details?id=" + p.packageName));
    }

    private void avisarSiEsAntigua() {
        PackageInfo p = WebViewCompat.getCurrentWebViewPackage(this);
        if (p == null || p.versionName == null) return;
        try {
            if (Integer.parseInt(p.versionName.split("\\.")[0]) >= 111) return;
        } catch (NumberFormatException e) {
            return;
        }
        new AlertDialog.Builder(this).setMessage(R.string.webview_vieja)
                .setPositiveButton(R.string.actualizar, (d, b) -> verEnTienda(p))
                .setNegativeButton(R.string.seguir, null).show();
    }

    @Override
    protected void onSaveInstanceState(Bundle estado) {
        super.onSaveInstanceState(estado);
        web.saveState(estado);
    }

    @Override
    protected void onPause() {
        super.onPause();
        puente.volcar();
    }

    @Override
    protected void onDestroy() {
        puente.cerrar();
        ((ViewGroup) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
