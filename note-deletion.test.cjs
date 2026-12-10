const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

test('sync, refresh, and reopen do not restore a deleted note from the cache', async () => {
  const html = fs.readFileSync(path.join(__dirname, 'locker.html'), 'utf8');
  const start = html.indexOf('    async function loadData() {');
  const end = html.indexOf('    // ── Render from cache', start);
  assert.ok(start > 0 && end > start, 'locker sync function is present');
  const loadDataSource = html.slice(start, end);
  const deleted = { id: 'delete-me', title: 'Disposable' };
  const kept = { id: 'keep-me', title: 'Keep this' };
  const server = [kept];

  async function sync(cachedNotes) {
    let notes = cachedNotes, allFiles = [], activeNoteId = 'delete-me';
    let deletedNoteIds = [], deletedFileIds = [], lastSynced;
    const fetchLockerJSON = async url => url.includes('/notes?') ? { notes: server } : { files: [] };
    const sortNotesNewestFirst = notes => notes;
    const generateId = () => 'placeholder';
    const updateSyncLabel = () => {};
    const renderNoteCards = () => {};
    const renderFileList = () => {};
    let cacheWrites = 0;
    const saveCache = () => { cacheWrites++; };
    // The real function closes over mutable state; bind the state variables in
    // the same lexical scope to inspect its post-sync cache contents.
    const run = new Function('fetchLockerJSON', 'lockerName', 'sortNotesNewestFirst',
      'generateId', 'updateSyncLabel', 'renderNoteCards', 'renderFileList', 'saveCache',
      'initial', `let {notes, allFiles, activeNoteId, deletedNoteIds, deletedFileIds, lastSynced} = initial;
        ${loadDataSource}; return async () => { await loadData(); return {notes, activeNoteId}; };`);
    const result = await run(fetchLockerJSON, 'vault', sortNotesNewestFirst, generateId,
      updateSyncLabel, renderNoteCards, renderFileList, saveCache,
      { notes, allFiles, activeNoteId, deletedNoteIds, deletedFileIds, lastSynced })();
    assert.ok(cacheWrites > 0, 'sync writes the cache');
    assert.deepEqual(result.notes.map(n => n.id), ['keep-me']);
    assert.equal(result.activeNoteId, 'keep-me');
    return result.notes;
  }

  const afterSync = await sync([deleted, kept]);
  const afterRefresh = await sync(afterSync);
  const afterReopen = await sync(afterRefresh);
  assert.deepEqual(afterReopen.map(n => n.title), ['Keep this']);
});
