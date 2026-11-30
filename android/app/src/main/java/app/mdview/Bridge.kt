package app.mdview

import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.net.Uri
import android.webkit.JavascriptInterface
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.concurrent.FutureTask

/**
 * What the page can ask of the app. The page sees this object as `MdvNative` and calls it from
 * web/src/host/android.js, the only place that does. Answers that are more than a word are JSON
 * text. These functions run on a thread of the WebView's, not on the main thread; the few that
 * touch the screen or the clipboard hop over to it.
 */
class Bridge(
    private val activity: Activity,
    private val storage: Storage,
    private val incoming: Incoming,
    private val copies: Copies,
) {
    private fun failure(e: Exception) = JSONObject().put("ok", false).put("error", e.message ?: e.javaClass.simpleName).toString()

    private fun <T> onMainThread(work: () -> T): T {
        val task = FutureTask(work)
        activity.runOnUiThread(task)
        return task.get()
    }

    // ---- documents handed over by other apps ------------------------------------------------

    /** The document waiting to be shown, or the text "null". */
    @JavascriptInterface
    fun takeIncoming(): String {
        val doc = incoming.take() ?: return "null"
        return JSONObject()
            .put("name", doc.name)
            .put("text", doc.text)
            .put("path", doc.path ?: JSONObject.NULL)
            .put("modified", doc.modified)
            .put("error", doc.error ?: JSONObject.NULL)
            .toString()
    }

    /** Opens the system's file picker; the choice arrives like any other incoming document. */
    @JavascriptInterface
    fun pickFile() {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
        activity.runOnUiThread { activity.startActivityForResult(intent, MainActivity.PICK_FILE) }
    }

    // ---- files by path (all need file access) -----------------------------------------------

    /** "granted" or "missing". */
    @JavascriptInterface
    fun access(): String = if (storage.hasAccess()) "granted" else "missing"

    @JavascriptInterface
    fun requestAccess() = activity.runOnUiThread { storage.requestAccess() }

    /** [{ name, dir }] */
    @JavascriptInterface
    fun roots(): String = JSONArray(storage.roots().map { JSONObject().put("name", it.name).put("dir", it.dir.path) }).toString()

    /** { ok, name, parent, entries: [{ name, path, dir, modified }] }; `name` is the folder as words, `parent` null at a root. */
    @JavascriptInterface
    fun list(path: String): String = try {
        val dir = File(path)
        val entries = storage.list(dir)
        val root = storage.rootOf(dir)
        val shown = if (root == null) dir.path else (root.name + dir.path.removePrefix(root.dir.path)).replace("/", " / ")
        JSONObject()
            .put("ok", true)
            .put("name", shown)
            .put("parent", if (root == null || dir.path == root.dir.path) JSONObject.NULL else dir.parent)
            .put("entries", JSONArray(entries.map {
                JSONObject().put("name", it.file.name).put("path", it.file.path).put("dir", it.isDir).put("modified", it.modified)
            }))
            .toString()
    } catch (e: Exception) {
        failure(e)
    }

    /** { ok, text, modified } */
    @JavascriptInterface
    fun readFile(path: String): String = try {
        val file = File(path)
        JSONObject().put("ok", true).put("text", storage.readText(file)).put("modified", file.lastModified()).toString()
    } catch (e: Exception) {
        failure(e)
    }

    /** { exists, dir, modified } */
    @JavascriptInterface
    fun stat(path: String): String {
        val file = File(path)
        val visible = storage.hasAccess() && storage.isInside(file) && file.exists()
        return JSONObject().put("exists", visible).put("dir", visible && file.isDirectory).put("modified", if (visible) file.lastModified() else 0).toString()
    }

    // ---- kept copies ------------------------------------------------------------------------

    @JavascriptInterface
    fun saveCopy(id: String, text: String) = copies.save(id, text)

    /** { ok, text, modified } */
    @JavascriptInterface
    fun readCopy(id: String): String {
        val (text, taken) = copies.read(id) ?: return failure(IllegalStateException("The copy of this document is gone"))
        return JSONObject().put("ok", true).put("text", text).put("modified", taken).toString()
    }

    // ---- clipboard and the outside ----------------------------------------------------------

    /** The text on the clipboard, or "". */
    @JavascriptInterface
    fun clipboard(): String = onMainThread {
        val clipboard = activity.getSystemService(ClipboardManager::class.java)
        clipboard.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(activity)?.toString() ?: ""
    }

    @JavascriptInterface
    fun copy(text: String): Boolean = onMainThread {
        activity.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("code", text))
        true
    }

    /** Hands a web or mail address to whichever app deals with it. */
    @JavascriptInterface
    fun openExternal(url: String) = activity.runOnUiThread { WebFiles.openOutside(activity, Uri.parse(url)) }
}
