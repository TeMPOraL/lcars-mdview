package app.mdview

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileInputStream

/**
 * Answers the page's requests without any network. The page lives at a made-up https address
 * that never leaves the phone:
 *
 *   https://appassets.androidplatform.net/web/...    the viewer, from the app's assets
 *   https://appassets.androidplatform.net/file/...   a file in shared storage, by its path
 *                                                     (pictures beside a document)
 *
 * Anything else is refused: the viewer works offline and never uses the network (the app does not
 * even hold the permission). The page itself is never replaced: a link that would navigate away
 * is handed to the browser instead.
 */
class WebFiles(private val context: Context, private val storage: Storage) : WebViewClient() {

    override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
        val url = request.url
        if (url.host != HOST) return notFound()   // never the network
        val path = url.path ?: return notFound()
        return when {
            path.startsWith("/web/") -> asset(path.removePrefix("/"))
            path.startsWith("/file/") -> file(path.removePrefix("/file"))
            else -> notFound()
        }
    }

    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
        val url = request.url
        if (url.host == HOST) return false
        if (url.scheme == "https" || url.scheme == "http") openOutside(context, url)
        return true
    }

    private fun asset(name: String): WebResourceResponse = try {
        WebResourceResponse(typeOf(name), null, context.assets.open(name))
    } catch (e: Exception) {
        notFound()
    }

    private fun file(path: String): WebResourceResponse {
        val file = File(path)
        if (!storage.hasAccess() || !storage.isInside(file) || !file.isFile) return notFound()
        return try {
            WebResourceResponse(typeOf(file.name), null, FileInputStream(file))
        } catch (e: Exception) {
            notFound()
        }
    }

    private fun notFound() = WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), ByteArrayInputStream(ByteArray(0)))

    companion object {
        const val HOST = "appassets.androidplatform.net"
        const val START = "https://$HOST/web/index.html"

        private val TYPES = mapOf(
            "html" to "text/html", "js" to "text/javascript", "css" to "text/css", "json" to "application/json",
            "ttf" to "font/ttf", "woff2" to "font/woff2", "svg" to "image/svg+xml", "png" to "image/png",
            "jpg" to "image/jpeg", "jpeg" to "image/jpeg", "gif" to "image/gif", "webp" to "image/webp",
            "avif" to "image/avif", "bmp" to "image/bmp",
        )

        fun typeOf(name: String): String = TYPES[name.substringAfterLast('.', "").lowercase()] ?: "application/octet-stream"

        fun openOutside(context: Context, url: Uri) {
            try {
                context.startActivity(Intent(Intent.ACTION_VIEW, url).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            } catch (e: Exception) {
                // no app for this kind of address: nothing to do
            }
        }
    }
}
