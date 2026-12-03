package com.makakaplay.defense;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ROOT_URL = "https://" + HOST + "/assets/index.html";
    private static final int IMPORT_REQUEST = 201;
    private static final int EXPORT_REQUEST = 202;
    private WebView web;
    private ValueCallback<Uri[]> importCallback;
    private String pendingSave;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(16, 24, 18));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);

        WebViewAssetLoader assets = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (HOST.equals(request.getUrl().getHost())) {
                    WebResourceResponse resource = assets.shouldInterceptRequest(request.getUrl());
                    if (resource != null) return resource;
                }
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                        java.util.Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !HOST.equals(request.getUrl().getHost()) || !"https".equals(request.getUrl().getScheme());
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                                        FileChooserParams params) {
                if (importCallback != null) importCallback.onReceiveValue(null);
                importCallback = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                try {
                    startActivityForResult(intent, IMPORT_REQUEST);
                    return true;
                } catch (android.content.ActivityNotFoundException error) {
                    importCallback = null;
                    callback.onReceiveValue(null);
                    return true;
                }
            }
        });
        web.addJavascriptInterface(new NativeFiles(), "MakakFiles");
        setContentView(web);
        web.setFitsSystemWindows(true);
        web.loadUrl(ROOT_URL);
    }

    private final class NativeFiles {
        @JavascriptInterface public void exportSave(String data) {
            if (data == null || data.length() > 512000) return;
            runOnUiThread(() -> {
                if (pendingSave != null) return;
                pendingSave = data;
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("application/json");
                intent.putExtra(Intent.EXTRA_TITLE, "makak-defense-save.json");
                try {
                    startActivityForResult(intent, EXPORT_REQUEST);
                } catch (android.content.ActivityNotFoundException error) {
                    pendingSave = null;
                    reportExport(false);
                }
            });
        }
    }

    private void reportExport(boolean good) {
        if (web != null) web.evaluateJavascript("window.makakExported?.(" + good + ")", null);
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        Uri uri = resultCode == RESULT_OK && data != null ? data.getData() : null;
        if (requestCode == IMPORT_REQUEST && importCallback != null) {
            ValueCallback<Uri[]> callback = importCallback;
            importCallback = null;
            callback.onReceiveValue(uri == null ? null : new Uri[]{uri});
        } else if (requestCode == EXPORT_REQUEST) {
            String save = pendingSave;
            pendingSave = null;
            if (uri == null || save == null) return;
            try (OutputStream output = getContentResolver().openOutputStream(uri, "wt")) {
                if (output == null) throw new IOException("Unable to open destination");
                output.write(save.getBytes(StandardCharsets.UTF_8));
                reportExport(true);
            } catch (IOException error) {
                reportExport(false);
            }
        }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("Boolean(window.makakBack && window.makakBack())", handled -> {
            if (!"true".equals(handled)) super.onBackPressed();
        });
    }

    @Override protected void onPause() {
        if (web != null) {
            web.evaluateJavascript("window.makakPause?.()", null);
            web.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override protected void onDestroy() {
        if (importCallback != null) importCallback.onReceiveValue(null);
        if (web != null) {
            web.removeJavascriptInterface("MakakFiles");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
