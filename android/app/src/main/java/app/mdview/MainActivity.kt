package app.mdview

import android.app.Activity
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.graphics.Color
import android.os.Bundle
import android.view.KeyboardShortcutGroup
import android.view.Menu
import android.view.ViewGroup
import android.webkit.WebView

/**
 * The app is a shell around the viewer, which is a web page (../web in this project, built into
 * assets/web). This activity owns the one WebView and passes things between the page and
 * Android; the work is in the classes beside it:
 *
 *   WebFiles   serves the page from the app's assets, and pictures from the phone's storage
 *   Bridge     the functions the page can call: read a file, list a folder, clipboard, ...
 *   Incoming   turns "Open with" and "Share" from other apps into a document for the page
 *   Storage    files and folders in shared storage (needs the "all files" permission)
 *   Copies     kept copies of documents that were handed over only once
 *   Shortcuts  the viewer's keyboard shortcuts, for the system's keyboard shortcuts screen
 *
 * The page keeps running through folding, unfolding and rotation (see configChanges in the
 * manifest): it is resized, not restarted.
 */
class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var incoming: Incoming

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val debuggable = applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0
        WebView.setWebContentsDebuggingEnabled(debuggable)

        val storage = Storage(this)
        incoming = Incoming(this, storage)
        incoming.offer(intent)

        web = WebView(this).apply {
            setBackgroundColor(Color.BLACK)
            overScrollMode = WebView.OVER_SCROLL_NEVER
            isVerticalScrollBarEnabled = false
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true      // the page remembers settings and reading places
                blockNetworkLoads = true      // nothing comes from the network; the app has no permission for it either
                allowFileAccess = false       // files reach the page only through WebFiles and Bridge
                allowContentAccess = false
                textZoom = 100                // text size is the viewer's own setting, not the system's
                setSupportZoom(false)
            }
            webViewClient = WebFiles(this@MainActivity, storage)
            addJavascriptInterface(Bridge(this@MainActivity, storage, incoming, Copies(this@MainActivity)), "MdvNative")
        }
        setContentView(web, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        web.loadUrl(WebFiles.START)
        web.requestFocus()   // so that the first key pressed on a keyboard already reaches the page
    }

    /** Another app sent a document while the viewer was already running. */
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (incoming.offer(intent)) tellPage()
    }

    /** The system's file picker returned (Bridge.pickFile started it). */
    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        val uri = data?.data
        if (requestCode == PICK_FILE && resultCode == RESULT_OK && uri != null && incoming.offer(uri)) tellPage()
    }

    private fun tellPage() = web.evaluateJavascript("globalThis.mdvHost && mdvHost.incoming()", null)

    /**
     * BACK belongs to the page first (close an enlarged picture, a panel, return to the previous
     * document). When the page has nothing to go back to, the app steps aside but stays as it is.
     */
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        web.evaluateJavascript("globalThis.mdvBack ? mdvBack() : false") { handled ->
            if (handled != "true") moveTaskToBack(true)
        }
    }

    /**
     * The system asks for the shortcuts when its keyboard shortcuts screen opens (Meta + /).
     * The keys themselves are handled by the page, which gets every key press first.
     */
    override fun onProvideKeyboardShortcuts(data: MutableList<KeyboardShortcutGroup>?, menu: Menu?, deviceId: Int) {
        super.onProvideKeyboardShortcuts(data, menu, deviceId)
        data?.addAll(Shortcuts.groups(this))
    }

    override fun onResume() {
        super.onResume()
        web.onResume()   // the page becomes visible again: it checks whether the open file has changed
        web.requestFocus()
    }

    override fun onPause() {
        web.onPause()    // the page becomes hidden: it stores the reading place
        super.onPause()
    }

    override fun onDestroy() {
        (web.parent as? ViewGroup)?.removeView(web)
        web.destroy()
        super.onDestroy()
    }

    companion object {
        const val PICK_FILE = 1
    }
}
