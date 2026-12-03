import type { Dashboard } from "./types";
const DB = "glazee-local-demo";
const STORE = "catalog";
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(
        new Error(
          "Your browser could not open local storage. Enable site storage and reload.",
        ),
      );
  });
}
export async function readDemo(): Promise<Dashboard | undefined> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).get("v1");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(new Error("Could not load the local catalogue."));
    tx.oncomplete = () => db.close();
  });
}
export async function writeDemo(value: Dashboard) {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, "v1");
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(
        new Error(
          "Could not save changes. Your browser’s local storage may be full.",
        ),
      );
    };
  });
}
