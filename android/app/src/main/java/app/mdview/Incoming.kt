package app.mdview

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import java.io.File

/**
 * A document that reached the app from outside and waits for the page to take it: a file opened
 * with the viewer, a file or text shared to it, or a file chosen in the system's picker.
 *
 * Another app hands over an address that can be read once, not a file. So the text is read at
 * once; and where the viewer has file access and can tell which file it is, the file's path
 * goes along too, which is what makes pictures beside the document and re-reading work.
 */
class Incoming(private val context: Context, private val storage: Storage) {

    /** [path] is null when only the text is known; [error] is set when it could not be read at all. */
    class Document(val name: String, val text: String, val path: String?, val modified: Long, val error: String? = null)

    @Volatile private var waiting: Document? = null

    /** The waiting document, once. */
    fun take(): Document? = waiting.also { waiting = null }

    /** Looks at an intent the app was started or woken with; true if it brought a document. */
    fun offer(intent: Intent?): Boolean {
        when (intent?.action) {
            Intent.ACTION_VIEW -> return intent.data?.let(::offer) ?: false
            Intent.ACTION_SEND -> {
                @Suppress("DEPRECATION")
                val stream = intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
                if (stream != null) return offer(stream)
                val text = intent.getStringExtra(Intent.EXTRA_TEXT) ?: return false
                waiting = Document(nameForText(text, intent.getStringExtra(Intent.EXTRA_SUBJECT)), text, null, 0)
                return true
            }
        }
        return false
    }

    /** Reads the document at [uri]; always true (a failure becomes a document that says so). */
    fun offer(uri: Uri): Boolean {
        val name = displayName(uri)
        waiting = try {
            val text = read(uri)
            val file = if (storage.hasAccess()) fileBehind(uri, name, text) else null
            Document(name, text, file?.path, file?.lastModified() ?: 0)
        } catch (e: Exception) {
            Document(name, "", null, 0, error = e.message ?: e.javaClass.simpleName)
        }
        return true
    }

    private fun read(uri: Uri): String {
        val stream = (if (uri.scheme == "file") File(uri.path!!).inputStream() else context.contentResolver.openInputStream(uri))
            ?: throw IllegalStateException("The sender gave nothing to read")
        val bytes = stream.use { it.readNBytes(Storage.MAX_BYTES.toInt() + 1) }
        if (bytes.size > Storage.MAX_BYTES) throw IllegalArgumentException("Too large to show")
        return String(bytes, Charsets.UTF_8).removePrefix("﻿")
    }

    private fun displayName(uri: Uri): String {
        if (uri.scheme == "content") {
            try {
                context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
                    if (cursor.moveToFirst() && !cursor.isNull(0)) return cursor.getString(0)
                }
            } catch (e: Exception) {
                // the sender does not say: fall back to the address
            }
        }
        return uri.lastPathSegment?.substringAfterLast('/')?.substringAfterLast(':') ?: "document.md"
    }

    /**
     * The file in shared storage that [uri] stands for, if one of the usual spellings of such
     * addresses leads to a file with the same name and the same content length.
     */
    private fun fileBehind(uri: Uri, name: String, text: String): File? {
        val size = text.toByteArray(Charsets.UTF_8).size.toLong()
        val roots = storage.roots().map { it.dir.path }
        return FilePaths.candidates(uri.scheme, uri.path, dataColumn(uri), roots)
            .map { File(it).canonicalFile }   // one spelling per file: /sdcard/... and /storage/emulated/0/... are the same place
            .firstOrNull { it.isFile && it.name == name && storage.isInside(it) && (it.length() == size || it.length() == size + 3) }
    }

    /** Some senders tell the file's path outright, in a column named _data. */
    private fun dataColumn(uri: Uri): String? {
        if (uri.scheme != "content") return null
        return try {
            context.contentResolver.query(uri, arrayOf("_data"), null, null, null)?.use { cursor ->
                if (cursor.moveToFirst() && !cursor.isNull(0)) cursor.getString(0) else null
            }
        } catch (e: Exception) {
            null
        }
    }

    companion object {
        /** A file name for shared text: its subject, else its first line, without what a file name cannot hold. */
        fun nameForText(text: String, subject: String?): String {
            val line = subject?.takeIf { it.isNotBlank() }
                ?: text.lineSequence().map { it.trim().trimStart('#', '>', '-', '*', ' ') }.firstOrNull { it.isNotBlank() }
                ?: "shared text"
            val clean = line.replace(Regex("""[\\/:*?"<>|`\[\]()]"""), "").replace(Regex("""\s+"""), " ").trim().take(48).trim()
            return "${clean.ifEmpty { "shared text" }}.md"
        }
    }
}
