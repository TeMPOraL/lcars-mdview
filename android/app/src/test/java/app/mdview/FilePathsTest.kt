package app.mdview

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class FilePathsTest {
    private val roots = listOf("/storage/emulated/0", "/storage/1A2B-3C4D")
    private fun guesses(path: String, data: String? = null, scheme: String = "content") = FilePaths.candidates(scheme, path, data, roots)

    @Test fun `a file address is its own path`() {
        assertEquals(listOf("/storage/emulated/0/Download/a.md"), guesses("/storage/emulated/0/Download/a.md", scheme = "file"))
    }

    @Test fun `what the sender says outright comes first`() {
        assertEquals("/storage/emulated/0/Notes/a.md", guesses("/document/55", data = "/storage/emulated/0/Notes/a.md").first())
    }

    @Test fun `Android's picker, phone storage`() {
        assertTrue("/storage/emulated/0/Download/notes/a.md" in guesses("/document/primary:Download/notes/a.md"))
    }

    @Test fun `Android's picker, memory card`() {
        assertTrue("/storage/1A2B-3C4D/docs/a.md" in guesses("/document/1A2B-3C4D:docs/a.md"))
    }

    @Test fun `the downloads picker's raw form`() {
        assertTrue("/storage/emulated/0/Download/a.md" in guesses("/document/raw:/storage/emulated/0/Download/a.md"))
    }

    @Test fun `file managers that name a root first`() {
        assertTrue("/storage/emulated/0/Download/a.md" in guesses("/external_files/Download/a.md"))
        assertTrue("/storage/emulated/0/Download/a.md" in guesses("/device_storage/0/Download/a.md"))
        assertTrue("/storage/emulated/0/Download/a.md" in guesses("/root/storage/emulated/0/Download/a.md"))
    }

    @Test fun `text names survive as file names`() {
        assertEquals("Pull request summary.md", Incoming.nameForText("# Pull request: summary\n\nBody", null))
        assertEquals("From the subject.md", Incoming.nameForText("text", "From the subject"))
        assertEquals("shared text.md", Incoming.nameForText("   \n", null))
    }
}
