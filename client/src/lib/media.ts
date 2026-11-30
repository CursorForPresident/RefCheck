const DB_NAME = "refcheck-media";

function openDb() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 2);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("videos")) db.createObjectStore("videos");
      if (!db.objectStoreNames.contains("files")) db.createObjectStore("files");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function putBlob(store: "videos" | "files", id: string, file: Blob) {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).put(file, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

async function getBlob(store: "videos" | "files", id: string) {
  const db = await openDb();
  const file = await new Promise<Blob | null>((resolve, reject) => {
    const tx = db.transaction(store, "readonly");
    const request = tx.objectStore(store).get(id);
    request.onsuccess = () => resolve((request.result as Blob | undefined) ?? null);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return file;
}

async function dropBlob(store: "videos" | "files", id: string) {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export const saveVideo = (id: string, file: Blob) => putBlob("videos", id, file);
export const loadVideo = (id: string) => getBlob("videos", id);
export const deleteVideo = (id: string) => dropBlob("videos", id);
export const saveFile = (id: string, file: Blob) => putBlob("files", id, file);
export const loadFile = (id: string) => getBlob("files", id);
export const deleteFile = (id: string) => dropBlob("files", id);
