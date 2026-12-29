/**
 * Lightweight IndexedDB wrapper for storing demo file contents,
 * hybrid-encrypted blobs, and Web Crypto key material outside LocalStorage.
 * Note: For college project demonstration only; not production key storage.
 */

const DB_NAME = 'securevault_demo_db';
const DB_VERSION = 1;
const STORE_FILES = 'file_contents';
const STORE_ENCRYPTED = 'encrypted_packages';
const STORE_KEYS = 'crypto_keys';

export interface EncryptedPackageRecord {
  fileId: number;
  fileName: string;
  mimeType: string;
  keyId: string;
  mode: 'HYBRID-AES256GCM-RSAOAEP' | 'RSA-OAEP-DIRECT';
  ivBase64?: string;
  encryptedAesKeyBase64: string;
  ciphertextBase64: string;
  sha256: string;
  encryptedAt: string;
  sizeBytes: number;
}

export interface StoredFileBlob {
  fileId: number;
  fileName: string;
  mimeType: string;
  contentBase64: string;
  sizeBytes: number;
}

export interface StoredKeyMaterial {
  keyId: string;
  publicKeyPem: string;
  privateKeyPem: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        db.createObjectStore(STORE_FILES, { keyPath: 'fileId' });
      }
      if (!db.objectStoreNames.contains(STORE_ENCRYPTED)) {
        db.createObjectStore(STORE_ENCRYPTED, { keyPath: 'fileId' });
      }
      if (!db.objectStoreNames.contains(STORE_KEYS)) {
        db.createObjectStore(STORE_KEYS, { keyPath: 'keyId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

async function putRecord<T>(storeName: string, value: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Gracefully degrade if IndexedDB is blocked in private sandbox frames
  }
}

async function getRecord<T>(storeName: string, key: IDBValidKey): Promise<T | null> {
  try {
    const db = await openDb();
    const result = await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

async function deleteRecord(storeName: string, key: IDBValidKey): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage cleanup errors
  }
}

export async function saveFileContent(record: StoredFileBlob): Promise<void> {
  await putRecord(STORE_FILES, record);
}

export async function getFileContent(fileId: number): Promise<StoredFileBlob | null> {
  return getRecord<StoredFileBlob>(STORE_FILES, fileId);
}

export async function saveEncryptedPackage(record: EncryptedPackageRecord): Promise<void> {
  await putRecord(STORE_ENCRYPTED, record);
}

export async function getEncryptedPackage(fileId: number): Promise<EncryptedPackageRecord | null> {
  return getRecord<EncryptedPackageRecord>(STORE_ENCRYPTED, fileId);
}

export async function deleteFileFromDb(fileId: number): Promise<void> {
  await deleteRecord(STORE_FILES, fileId);
  await deleteRecord(STORE_ENCRYPTED, fileId);
}

export async function saveKeyMaterial(record: StoredKeyMaterial): Promise<void> {
  await putRecord(STORE_KEYS, record);
}

export async function getKeyMaterial(keyId: string): Promise<StoredKeyMaterial | null> {
  return getRecord<StoredKeyMaterial>(STORE_KEYS, keyId);
}

export async function clearAllDbRecords(): Promise<void> {
  try {
    const db = await openDb();
    const stores = [STORE_FILES, STORE_ENCRYPTED, STORE_KEYS];
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(stores, 'readwrite');
      stores.forEach((s) => tx.objectStore(s).clear());
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore clear errors
  }
}
