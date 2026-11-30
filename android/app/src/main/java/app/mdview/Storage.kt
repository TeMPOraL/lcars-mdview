package app.mdview

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Environment
import android.os.storage.StorageManager
import android.provider.Settings
import java.io.File

/**
 * Files and folders in the phone's shared storage, read by path. All of it needs Android's
 * "all files access", which the owner switches on for this app in the system's settings; every
 * function here answers "no" or "nothing" until then. Reading only: nothing here writes.
 */
class Storage(private val context: Context) {

    class Root(val name: String, val dir: File)
    class Entry(val file: File) {
        val isDir: Boolean = file.isDirectory
        val modified: Long = file.lastModified()
    }

    fun hasAccess(): Boolean = Environment.isExternalStorageManager()

    /** Opens the system's page where the owner allows (or withdraws) file access for this app. */
    fun requestAccess() {
        val forThisApp = Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:${context.packageName}"))
        val general = Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION)
        for (intent in listOf(forThisApp, general)) {
            try {
                context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                return
            } catch (e: Exception) {
                // this phone does not have that page: try the next
            }
        }
    }

    /** The places files can be: the phone's own storage, and a memory card if there is one. */
    fun roots(): List<Root> {
        if (!hasAccess()) return emptyList()
        val manager = context.getSystemService(StorageManager::class.java)
        return manager.storageVolumes.mapNotNull { volume ->
            val dir = volume.directory ?: return@mapNotNull null
            Root(if (volume.isPrimary) "Internal storage" else volume.getDescription(context), dir)
        }
    }

    /** True for a file in one of the roots: the only files the page is ever given. */
    fun isInside(file: File): Boolean {
        val path = try { file.canonicalPath } catch (e: Exception) { return false }
        return roots().any { path == it.dir.path || path.startsWith(it.dir.path + File.separator) }
    }

    fun rootOf(file: File): Root? = roots().firstOrNull { file.path == it.dir.path || file.path.startsWith(it.dir.path + File.separator) }

    /** What is in [dir]; throws with a readable message when it cannot be read. */
    fun list(dir: File): List<Entry> {
        if (!hasAccess()) throw IllegalStateException("No file access")
        if (!isInside(dir)) throw IllegalArgumentException("Outside the phone's storage")
        val files = dir.listFiles() ?: throw IllegalStateException("Not a folder that can be read")
        return files.map(::Entry)
    }

    /** The text of [file], which must be in shared storage and not absurdly large. */
    fun readText(file: File): String {
        if (!hasAccess()) throw IllegalStateException("No file access")
        if (!isInside(file) || !file.isFile) throw IllegalArgumentException("No such file")
        if (file.length() > MAX_BYTES) throw IllegalArgumentException("Too large to show (${file.length() / 1_000_000} MB)")
        return file.readText(Charsets.UTF_8).removePrefix("﻿")
    }

    companion object {
        /** Larger than any document; a file beyond this was opened by mistake. */
        const val MAX_BYTES = 20_000_000L
    }
}
