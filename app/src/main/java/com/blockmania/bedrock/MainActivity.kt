package com.blockmania.bedrock

import android.annotation.SuppressLint
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONObject
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.webkit.WebViewAssetLoader

class MainActivity : ComponentActivity() {
    private lateinit var gameView: WebView
    private var pendingFileChooser: ValueCallback<Array<Uri>>? = null
    private var pendingExportBytes: ByteArray? = null

    private val openGameFile = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        val callback = pendingFileChooser
        pendingFileChooser = null
        if (uri == null) callback?.onReceiveValue(null)
        else callback?.onReceiveValue(arrayOf(uri))
    }

    private val createGameFile = registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        val bytes = pendingExportBytes
        pendingExportBytes = null
        if (uri == null || bytes == null) {
            pendingExportBytes = null
            if (::gameView.isInitialized) gameView.evaluateJavascript("window.dispatchEvent(new Event('bm-android-file-cancelled'));", null)
            return@registerForActivityResult
        }
        try {
            contentResolver.openOutputStream(uri, "w")?.use { it.write(bytes) }
                ?: throw IllegalStateException("Could not open the selected destination")
            android.util.Log.i("BlockmaniaFiles", "Export saved: $uri")
        } catch (error: Exception) {
            android.util.Log.e("BlockmaniaFiles", "Export failed", error)
            gameView.evaluateJavascript("window.dispatchEvent(new CustomEvent('bm-android-file-error',{detail:${JSONObject.quote(error.message ?: "File save failed")}}));", null)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        enterImmersiveMode()

        gameView = createGameView()
        setContentView(gameView)
        gameView.loadUrl("https://appassets.androidplatform.net/assets/index.html")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                gameView.evaluateJavascript("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))", null)
            }
        })
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun createGameView(): WebView {
        val view = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.mediaPlaybackRequiresUserGesture = true
            settings.allowFileAccess = false
            settings.allowContentAccess = true // SAF content:// URIs are supplied only by the system picker.
            settings.javaScriptCanOpenWindowsAutomatically = false
            settings.setSupportMultipleWindows(false)
            settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
            addJavascriptInterface(AndroidFileBridge(), "BlockmaniaAndroid")
        }
        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        view.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(message: ConsoleMessage): Boolean {
                android.util.Log.d("BlockmaniaWeb", "${message.message()} (${message.sourceId()}:${message.lineNumber()})")
                return true
            }

            override fun onShowFileChooser(
                webView: WebView,
                filePathCallback: ValueCallback<Array<Uri>>,
                fileChooserParams: FileChooserParams
            ): Boolean {
                pendingFileChooser?.onReceiveValue(null)
                pendingFileChooser = filePathCallback
                return try {
                    val accepted = fileChooserParams.acceptTypes
                        .flatMap { it.split(",") }
                        .map { it.trim().lowercase() }
                        .mapNotNull { type ->
                            when {
                                type == "application/json" || type.endsWith(".json") -> "application/json"
                                type == "text/plain" -> "text/plain"
                                type == "application/octet-stream" || type.endsWith(".mcstructure") -> "application/octet-stream"
                                type == "application/x-mcstructure" -> "application/x-mcstructure"
                                type == "*/*" -> "*/*"
                                else -> null
                            }
                        }.distinct().toTypedArray()
                    openGameFile.launch(if (accepted.isEmpty()) arrayOf("*/*") else accepted)
                    true
                } catch (error: Exception) {
                    android.util.Log.e("BlockmaniaFiles", "Could not open file picker", error)
                    pendingFileChooser = null
                    filePathCallback.onReceiveValue(null)
                    false
                }
            }
        }

        view.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView, url: String) {
                view.evaluateJavascript("document.body.classList.add('bm-android-app');window.BM_ANDROID_APP=true;", null)
            }

            override fun onRenderProcessGone(view: WebView, detail: android.webkit.RenderProcessGoneDetail): Boolean {
                android.util.Log.e("BlockmaniaWeb", "WebView renderer exited; crashed=${detail.didCrash()}")
                if (!isFinishing && !isDestroyed && ::gameView.isInitialized && gameView === view) {
                    pendingFileChooser?.onReceiveValue(null)
                    pendingFileChooser = null
                    val replacement = createGameView()
                    gameView = replacement
                    setContentView(replacement)
                    replacement.loadUrl("https://appassets.androidplatform.net/assets/index.html")
                }
                // Android requires a WebView whose renderer exited to be destroyed.
                view.destroy()
                return true
            }

            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) =
                assetLoader.shouldInterceptRequest(request.url)
            @Suppress("DEPRECATION")
            override fun shouldInterceptRequest(view: WebView, url: String) =
                assetLoader.shouldInterceptRequest(Uri.parse(url))
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
                request.url.host != "appassets.androidplatform.net"
        }
        return view
    }

    private inner class AndroidFileBridge {
        @JavascriptInterface
        fun saveTextFile(fileName: String, mimeType: String, content: String): Boolean {
            if (!mimeType.startsWith("application/json") || content.length > 24 * 1024 * 1024) return false
            return try {
                pendingExportBytes = content.toByteArray(Charsets.UTF_8)
                val safeName = fileName.replace(Regex("[^A-Za-z0-9._-]"), "_").take(100)
                    .ifBlank { "blockmania-export.json" }
                runOnUiThread {
                    try {
                        createGameFile.launch(safeName)
                    } catch (error: Exception) {
                        pendingExportBytes = null
                        android.util.Log.e("BlockmaniaFiles", "Could not launch Save As", error)
                        gameView.evaluateJavascript("window.dispatchEvent(new CustomEvent('bm-android-file-error',{detail:${JSONObject.quote(error.message ?: "Could not open Save As")}}));", null)
                    }
                }
                true
            } catch (error: Exception) {
                pendingExportBytes = null
                android.util.Log.e("BlockmaniaFiles", "Could not prepare export", error)
                false
            }
        }
    }

    private fun enterImmersiveMode() {
        @Suppress("DEPRECATION")
        window.decorView.systemUiVisibility = (
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                or View.SYSTEM_UI_FLAG_FULLSCREEN
                or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            )
    }

    override fun onPause() {
        if (::gameView.isInitialized) {
            gameView.evaluateJavascript("window.__bmHandleHostLifecycle?.(true);", null)
            gameView.onPause()
        }
        window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        if (::gameView.isInitialized) {
            gameView.onResume()
            gameView.evaluateJavascript("window.__bmHandleHostLifecycle?.(false);", null)
        }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        enterImmersiveMode()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) enterImmersiveMode()
    }

    override fun onDestroy() {
        pendingFileChooser?.onReceiveValue(null)
        pendingFileChooser = null
        if (::gameView.isInitialized) {
            gameView.removeJavascriptInterface("BlockmaniaAndroid")
            gameView.stopLoading()
            gameView.destroy()
        }
        super.onDestroy()
    }
}
