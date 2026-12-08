// Unsent text belongs to this browser tab, account and conversation only.
export function createChatDrafts(uid, storage) {
    const entries = new Map();
    const key = id => `vortex-composer-draft:${JSON.stringify([uid, id])}`;

    function get(id) {
        if (!id) return null;
        if (!entries.has(id)) {
            let text = '';
            try { text = storage?.getItem(key(id)) || ''; } catch { /* In-memory fallback. */ }
            entries.set(id, { text });
        }
        return entries.get(id);
    }

    function set(id, text) {
        if (!id || get(id).text === text) return false;
        entries.set(id, { text });
        try {
            if (text.trim()) storage?.setItem(key(id), text);
            else storage?.removeItem(key(id));
        } catch { /* In-memory fallback. */ }
        return true;
    }

    return {
        get,
        set,
        clearIfCurrent: (id, submitted) => get(id) === submitted && set(id, '')
    };
}
