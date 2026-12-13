package eg.salem.invoicear;

import android.app.Activity;
import android.content.res.AssetManager;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;

/**
 * فاتورة — a single-file offline web app inside a WebView.
 *
 * The whole app (HTML, CSS, JS and the Arabic font) is one asset served with
 * loadDataWithBaseURL, so the page gets a stable https origin for localStorage
 * and the app never touches the network. The manifest declares no permissions,
 * so there is no INTERNET permission to leak anything through.
 */
public class MainActivity extends Activity {

    private static final String BASE_URL = "https://invoicear.local/";
    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.setBackgroundColor(0xFFEEF2F6);
        web.setWebViewClient(new WebViewClient());

        setContentView(web, new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        // Always load the bundled asset. WebView.restoreState() would replay the
        // https:// URL as a network request, which cannot succeed without the
        // INTERNET permission and would leave a blank error page after a
        // low-memory restart. Data lives in localStorage, so reloading is safe.
        String html = readAsset("index.html");
        if (html == null) {
            web.loadDataWithBaseURL(BASE_URL,
                    "<html dir=rtl><body style='font-family:sans-serif;padding:24px'>"
                            + "تعذر تحميل التطبيق. أعد تثبيت الحزمة.</body></html>",
                    "text/html", "utf-8", null);
        } else {
            web.loadDataWithBaseURL(BASE_URL, html, "text/html", "utf-8", null);
        }
    }

    private String readAsset(String name) {
        AssetManager am = getAssets();
        InputStream in = null;
        try {
            in = am.open(name);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return new String(out.toByteArray(), "UTF-8");
        } catch (IOException e) {
            return null;
        } finally {
            if (in != null) {
                try { in.close(); } catch (IOException ignored) { }
            }
        }
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.loadUrl("about:blank");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
