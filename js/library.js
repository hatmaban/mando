// Song files are kept in this browser only. If storage is unavailable they last until the page closes.
const memory = new Map();
let opening = null;

function open() {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('mandolin', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('songs', { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return opening;
}

async function run(mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('songs', mode);
    const req = action(tx.objectStore('songs'));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

// Returns false when the song could only be kept for this visit.
export async function addSong(file) {
  const song = { id: `${file.name}|${file.size}`, name: file.name.replace(/\.[^.]+$/, ''), type: file.type, added: Date.now(), data: await file.arrayBuffer() };
  try {
    await run('readwrite', (s) => s.put(song));
    navigator.storage?.persist?.().catch(() => {});
    return true;
  } catch {
    memory.set(song.id, song);
    return false;
  }
}

export async function listSongs() {
  let saved = [];
  try { saved = await run('readonly', (s) => s.getAll()); } catch { /* storage unavailable */ }
  return [...saved, ...memory.values()].sort((a, b) => b.added - a.added).map(({ id, name }) => ({ id, name }));
}

export async function getSong(id) {
  if (memory.has(id)) return memory.get(id);
  return run('readonly', (s) => s.get(id));
}

export async function removeSong(id) {
  memory.delete(id);
  try { await run('readwrite', (s) => s.delete(id)); } catch { /* storage unavailable */ }
}
