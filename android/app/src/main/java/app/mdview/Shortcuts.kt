package app.mdview

import android.content.Context
import android.view.KeyEvent
import android.view.KeyboardShortcutGroup
import android.view.KeyboardShortcutInfo
import org.json.JSONArray

/**
 * The viewer's keyboard shortcuts in the form Android's own keyboard shortcuts screen asks for
 * (the one that opens with Meta + /; see MainActivity.onProvideKeyboardShortcuts).
 *
 * The list is not written here. It is the table in web/src/app/shortcuts.js, the same one the
 * viewer's key handler works from; the build writes it to assets/web/shortcuts.json as
 * [{ group, label, key, ctrl, alt, shift }, ...], and this turns each entry into Android's form.
 */
object Shortcuts {
    private const val FILE = "web/shortcuts.json"

    /** Keys that have a name rather than a character, as the table spells them. */
    private val NAMED = mapOf(
        "space" to KeyEvent.KEYCODE_SPACE,
        "enter" to KeyEvent.KEYCODE_ENTER,
        "escape" to KeyEvent.KEYCODE_ESCAPE,
        "backspace" to KeyEvent.KEYCODE_DEL,
        "home" to KeyEvent.KEYCODE_MOVE_HOME,
        "end" to KeyEvent.KEYCODE_MOVE_END,
        "pageup" to KeyEvent.KEYCODE_PAGE_UP,
        "pagedown" to KeyEvent.KEYCODE_PAGE_DOWN,
        "arrowup" to KeyEvent.KEYCODE_DPAD_UP,
        "arrowdown" to KeyEvent.KEYCODE_DPAD_DOWN,
        "arrowleft" to KeyEvent.KEYCODE_DPAD_LEFT,
        "arrowright" to KeyEvent.KEYCODE_DPAD_RIGHT,
        "plus" to KeyEvent.KEYCODE_PLUS,
        "f1" to KeyEvent.KEYCODE_F1,
        "f3" to KeyEvent.KEYCODE_F3,
    )

    private var cached: List<KeyboardShortcutGroup>? = null

    /** One group per heading of the table, in the table's order. Empty if the list cannot be read. */
    fun groups(context: Context): List<KeyboardShortcutGroup> = cached ?: read(context).also { cached = it }

    private fun read(context: Context): List<KeyboardShortcutGroup> = try {
        val entries = JSONArray(context.assets.open(FILE).bufferedReader().use { it.readText() })
        val groups = LinkedHashMap<String, KeyboardShortcutGroup>()
        for (i in 0 until entries.length()) {
            val entry = entries.getJSONObject(i)
            val info = info(entry.getString("label"), entry.getString("key"), modifiers(entry.optBoolean("ctrl"), entry.optBoolean("alt"), entry.optBoolean("shift"))) ?: continue
            groups.getOrPut(entry.getString("group")) { KeyboardShortcutGroup(entry.getString("group")) }.addItem(info)
        }
        groups.values.toList()
    } catch (e: Exception) {
        emptyList()
    }

    private fun modifiers(ctrl: Boolean, alt: Boolean, shift: Boolean): Int =
        (if (ctrl) KeyEvent.META_CTRL_ON else 0) or (if (alt) KeyEvent.META_ALT_ON else 0) or (if (shift) KeyEvent.META_SHIFT_ON else 0)

    /** A named key by its key code, anything else by its character; null for a key this file does not know. */
    private fun info(label: String, key: String, modifiers: Int): KeyboardShortcutInfo? {
        NAMED[key]?.let { return KeyboardShortcutInfo(label, it, modifiers) }
        // a letter is shown the way it is printed on the key
        return if (key.length == 1) KeyboardShortcutInfo(label, key[0].uppercaseChar(), modifiers) else null
    }
}
