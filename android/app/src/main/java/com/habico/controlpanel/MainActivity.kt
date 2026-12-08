package com.habico.controlpanel

import android.annotation.SuppressLint
import android.app.Activity
import android.net.Uri
import android.os.Bundle
import android.util.Log
import android.view.KeyEvent
import android.webkit.WebView
import android.webkit.WebViewClient

private const val TAG = "HabicoControlPanel"
private const val CONTROL_PANEL_PATH = "/control-panel"

/**
 * Shows the webapp's control panel and forwards the phone's volume buttons to it.
 * Browsers never hand volume buttons to a page, so this wrapper does it instead.
 */
class MainActivity : Activity() {
    private lateinit var webView: WebView
    private lateinit var controlPanelUrl: String

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Debug builds accept another URL, e.g. a local webapp on the emulator.
        controlPanelUrl = intent.getStringExtra("url")
            ?.takeIf { applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE != 0 }
            ?: BuildConfig.CONTROL_PANEL_URL
        Log.i(TAG, "Opening $controlPanelUrl")

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            webViewClient = ControlPanelClient()
        }
        setContentView(webView)
        if (savedInstanceState == null) webView.loadUrl(controlPanelUrl) else webView.restoreState(savedInstanceState)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val key = when (event.keyCode) {
            KeyEvent.KEYCODE_VOLUME_UP -> "AudioVolumeUp"
            KeyEvent.KEYCODE_VOLUME_DOWN -> "AudioVolumeDown"
            else -> return super.dispatchKeyEvent(event)
        }
        // Outside the control panel the buttons keep changing the volume.
        if (!isOnControlPanel()) return super.dispatchKeyEvent(event)
        if (event.action == KeyEvent.ACTION_DOWN && event.repeatCount == 0) {
            Log.d(TAG, "Forwarding $key")
            webView.evaluateJavascript(
                "window.dispatchEvent(new KeyboardEvent('keydown', {key: '$key', code: '$key', bubbles: true, cancelable: true}))",
                null,
            )
        }
        return true
    }

    @Deprecated("Activity back handling; fine for a single WebView")
    override fun onBackPressed() {
        if (webView.canGoBack()) webView.goBack() else super.onBackPressed()
    }

    private fun isOnControlPanel() = Uri.parse(webView.url ?: "").path == CONTROL_PANEL_PATH

    private inner class ControlPanelClient : WebViewClient() {
        // After logging in the webapp sends everyone to the dashboard; the app only exists for the control panel.
        override fun doUpdateVisitedHistory(view: WebView, url: String, isReload: Boolean) {
            if (Uri.parse(url).path?.startsWith("/dashboard") == true) {
                Log.i(TAG, "Landed on dashboard after login, going to the control panel")
                view.loadUrl(controlPanelUrl)
            }
        }

        override fun onReceivedError(
            view: WebView,
            request: android.webkit.WebResourceRequest,
            error: android.webkit.WebResourceError,
        ) {
            if (request.isForMainFrame) Log.w(TAG, "Loading ${request.url} failed: ${error.description} (VPN on?)")
        }
    }
}
