(function () {
  async function save({ fetchJSON, name, noteId, title, content, baseline }) {
    const post = expectedUpdatedAt => fetchJSON('/api/locker/notes', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, noteId, title, content, expectedUpdatedAt: expectedUpdatedAt || '' })
    });
    try { return await post(baseline.updatedAt); }
    catch (error) {
      if (error.status !== 409) throw error;
      const response = await fetchJSON('/api/locker/notes?name=' + encodeURIComponent(name));
      const latest = (response.notes || []).find(note => note.id === noteId);
      if (!latest || !latest.updatedAt) throw error;
      const same = (a, b) => (a.title || '') === (b.title || '') && (a.content || '') === (b.content || '');
      if (same(latest, { title, content })) return { note: latest };
      if (!same(latest, baseline)) throw error;
      // Only retry when the server content is unchanged. Never bypass a real edit.
      return post(latest.updatedAt);
    }
  }
  window.DropLockNoteSave = { save };
})();
