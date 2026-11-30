package app.mdview

/**
 * Guesses which file a "content" address from another app stands for. There is no rule for
 * these addresses, only habits; each guess is checked against the real file by the caller
 * (same name, same length) before it is believed.
 */
object FilePaths {

    /**
     * Possible file paths, likeliest first.
     *
     * @param scheme     "file" or "content"
     * @param path       the address's path, decoded: "/document/primary:Download/a.md", "/external_files/Download/a.md", ...
     * @param dataColumn what the sender's _data column said, if anything
     * @param roots      the storage roots, e.g. "/storage/emulated/0"
     */
    fun candidates(scheme: String?, path: String?, dataColumn: String?, roots: List<String>): List<String> {
        val found = LinkedHashSet<String>()
        if (!dataColumn.isNullOrBlank()) found += dataColumn
        if (path.isNullOrBlank()) return found.toList()
        if (scheme == "file") { found += path; return found.toList() }

        // the path is spelled out in full somewhere in the address: ".../storage/emulated/0/Download/a.md"
        for (root in roots) {
            val at = path.indexOf(root)
            if (at >= 0) found += path.substring(at)
        }

        // Android's own file pickers: "/document/primary:Download/a.md", "/document/raw:/storage/..."
        val id = path.substringAfterLast("/document/", "").ifEmpty { path.substringAfterLast("/tree/", "") }
        if (id.startsWith("raw:")) found += id.removePrefix("raw:")
        if (id.contains(':')) {
            val volume = id.substringBefore(':')
            val rest = id.substringAfter(':')
            if (volume == "primary") roots.firstOrNull()?.let { found += "$it/$rest" }
            roots.filter { it.endsWith("/$volume") }.forEach { found += "$it/$rest" }
        }

        // file managers that name a root and then the path under it: "/external_files/Download/a.md", "/device_storage/0/Download/a.md"
        val parts = path.trim('/').split('/')
        for (skip in 1..minOf(2, parts.size - 1)) {
            val rest = parts.drop(skip).joinToString("/")
            for (root in roots) found += "$root/$rest"
        }
        return found.toList()
    }
}
