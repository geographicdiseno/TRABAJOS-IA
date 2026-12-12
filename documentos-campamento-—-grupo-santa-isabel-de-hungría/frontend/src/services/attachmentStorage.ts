import { normalizeMedicalAttachments } from '../domain/attachmentProcessor';
import type { MedicalAttachment } from '../domain/types';

const DB_NAME = 'gsidh_camp_attachments_db';
const DB_VERSION = 1;
const STORE_NAME = 'draft_attachments';
const RECORD_KEY = 'current';

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openAttachmentsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('No se pudo abrir IndexedDB.'));
  });
}

/**
 * Persiste los adjuntos médicos (fotos escaneadas y PDFs) en IndexedDB para
 * evitar el límite de ~5 MB de localStorage.
 */
export async function saveDraftAttachmentsToIndexedDb(
  attachments: readonly MedicalAttachment[],
): Promise<boolean> {
  if (!hasIndexedDb()) return false;
  try {
    const db = await openAttachmentsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const plain = attachments.map((item) => ({
        ...item,
        pageDataUrls: [...item.pageDataUrls],
      }));
      store.put(plain, RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Error al guardar adjuntos.'));
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

export async function loadDraftAttachmentsFromIndexedDb(): Promise<MedicalAttachment[] | null> {
  if (!hasIndexedDb()) return null;
  try {
    const db = await openAttachmentsDb();
    const raw = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Error al leer adjuntos.'));
    });
    db.close();
    if (!Array.isArray(raw)) return null;
    return normalizeMedicalAttachments(raw);
  } catch {
    return null;
  }
}

export async function clearDraftAttachmentsFromIndexedDb(): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    const db = await openAttachmentsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Error al limpiar adjuntos.'));
    });
    db.close();
  } catch {
    // Sin acción si IndexedDB no está disponible
  }
}
