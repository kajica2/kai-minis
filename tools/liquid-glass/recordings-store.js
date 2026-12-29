// recordings-store.js
// IndexedDB-backed store for completed recordings. Each entry holds
// the raw Blob, the filename, mime, size, audio flag, and the
// createdAt timestamp. Survives page reloads, so the Recordings
// panel can list everything the user has ever recorded in this
// browser and re-issue downloads / deletions on demand.

const DB_NAME = "kai-minis-lgs-recordings";
const DB_VERSION = 1;
const STORE = "recordings";
const MAX_ENTRIES = 20;

let _db = null;

function open() {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const os = db.createObjectStore(STORE, { keyPath: "key" });
        os.createIndex("createdAt", "createdAt", { unique: false });
      }
    };
    req.onsuccess = () => { _db = req.result; resolve(_db); };
    req.onerror = () => reject(req.error);
  });
}

function tx(mode) {
  return open().then((db) => db.transaction(STORE, mode).objectStore(STORE));
}

function promisify(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Persist a freshly-finished recording. Returns the assigned key.
 * Caps the list at MAX_ENTRIES; oldest are evicted.
 */
export async function saveRecording({ hash, filename, mime, size, audio, blob }) {
  const key = hash || `rec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const createdAt = Date.now();
  // Mirror common fields under the names the rest of the app uses.
  const entry = {
    key, hash, filename, mime, size, audio, createdAt, blob,
    id: key, name: filename,
  };
  try {
    const store = await tx("readwrite");
    await promisify(store.put(entry));
    // Enforce cap: read all sorted by createdAt, drop oldest.
    const all = await promisify(store.getAll());
    if (all.length > MAX_ENTRIES) {
      all.sort((a, b) => a.createdAt - b.createdAt);
      const toDrop = all.slice(0, all.length - MAX_ENTRIES);
      for (const e of toDrop) {
        await promisify(store.delete(e.key));
      }
    }
    return key;
  } catch (e) {
    console.warn("[recordings-store] saveRecording failed:", e);
    return null;
  }
}

/** Read all recordings, newest first. Blobs are included. */
export async function loadRecordings() {
  try {
    const store = await tx("readonly");
    const all = await promisify(store.getAll());
    all.sort((a, b) => b.createdAt - a.createdAt);
    // Mirror `key` to `id` so the rest of the app can use a single
    // stable identifier regardless of which field it reads.
    for (const r of all) {
      if (r.id == null) r.id = r.key || r.hash;
      if (r.name == null) r.name = r.filename;
    }
    return all;
  } catch (e) {
    console.warn("[recordings-store] loadRecordings failed:", e);
    return [];
  }
}

/** Delete a single recording by key. */
export async function deleteRecording(key) {
  try {
    const store = await tx("readwrite");
    await promisify(store.delete(key));
    return true;
  } catch (e) {
    console.warn("[recordings-store] deleteRecording failed:", e);
    return false;
  }
}

/** Wipe all recordings. */
export async function clearRecordings() {
  try {
    const store = await tx("readwrite");
    await promisify(store.clear());
    return true;
  } catch (e) {
    console.warn("[recordings-store] clearRecordings failed:", e);
    return false;
  }
}

/**
 * Create a fresh object URL for a stored blob. Caller is responsible
 * for revoking it when done (we don't track them globally).
 */
export function blobUrl(blob) {
  return URL.createObjectURL(blob);
}

/** Format a byte count as a human-readable string. */
export function formatBytes(n) {
  if (!n || n < 1024) return (n || 0) + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + " MB";
  return (n / 1024 / 1024 / 1024).toFixed(2) + " GB";
}
