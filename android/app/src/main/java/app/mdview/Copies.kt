package app.mdview

import android.content.Context
import java.io.File
import java.security.MessageDigest

/**
 * Kept copies of documents that reached the app as text only (shared, pasted, or opened without
 * file access), so that RECENT can show them again. They live in the app's private folder, one
 * file per name the page gives them; a newer copy under the same name replaces the older.
 */
class Copies(context: Context) {
    private val dir = File(context.filesDir, "copies").apply { mkdirs() }

    private fun fileFor(id: String): File {
        val digest = MessageDigest.getInstance("SHA-1").digest(id.toByteArray())
        return File(dir, digest.joinToString("") { "%02x".format(it) } + ".txt")
    }

    fun save(id: String, text: String) = fileFor(id).writeText(text, Charsets.UTF_8)

    /** The copy's text and when it was taken, or null if there is none. */
    fun read(id: String): Pair<String, Long>? {
        val file = fileFor(id)
        return if (file.isFile) file.readText(Charsets.UTF_8) to file.lastModified() else null
    }
}
