/**
 * Real Web Crypto API helpers for RSA-OAEP (SHA-256) key generation,
 * hybrid AES-256-GCM + RSA-OAEP encryption/decryption for arbitrary file sizes,
 * PEM formatting, SHA-256 digests, and browser downloads.
 *
 * College demonstration note: Browser-side key handling is for educational
 * demonstration only and is not a substitute for HSM/KMS key management.
 */

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function formatPem(base64: string, label: 'PUBLIC KEY' | 'PRIVATE KEY'): string {
  const lines = base64.match(/.{1,64}/g) ?? [base64];
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`;
}

function stripPemHeaders(pem: string): string {
  return pem
    .replace(/-----BEGIN [A-Z ]+-----/g, '')
    .replace(/-----END [A-Z ]+-----/g, '')
    .replace(/\s+/g, '');
}

export async function sha256Hex(input: ArrayBuffer | string): Promise<string> {
  const data = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface GeneratedRsaPemPair {
  publicKeyPem: string;
  privateKeyPem: string;
  fingerprint: string;
  bits: 2048 | 4096;
}

export async function generateRsaKeyPairPem(
  bits: 2048 | 4096 = 2048
): Promise<GeneratedRsaPemPair> {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: bits,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['encrypt', 'decrypt']
  );

  const spki = await crypto.subtle.exportKey('spki', keyPair.publicKey);
  const pkcs8 = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
  const publicKeyPem = formatPem(arrayBufferToBase64(spki), 'PUBLIC KEY');
  const privateKeyPem = formatPem(arrayBufferToBase64(pkcs8), 'PRIVATE KEY');
  const fullHash = await sha256Hex(spki);
  const fingerprint = `SHA256:${fullHash.slice(0, 16).toUpperCase()}`;

  return { publicKeyPem, privateKeyPem, fingerprint, bits };
}

export interface HybridEncryptionResult {
  mode: 'HYBRID-AES256GCM-RSAOAEP';
  ivBase64: string;
  encryptedAesKeyBase64: string;
  ciphertextBase64: string;
  digestHex: string;
}

/**
 * Encrypts arbitrary binary data using hybrid encryption:
 * 1. Generate random AES-256-GCM key + 12-byte IV.
 * 2. Encrypt file bytes with AES-256-GCM.
 * 3. Encrypt the raw AES key with RSA-OAEP (SHA-256).
 */
export async function hybridEncryptBytes(
  plainBytes: ArrayBuffer,
  publicKeyPem: string
): Promise<HybridEncryptionResult> {
  const spki = base64ToArrayBuffer(stripPemHeaders(publicKeyPem));
  const rsaPublicKey = await crypto.subtle.importKey(
    'spki',
    spki,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['encrypt']
  );

  const aesKey = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encryptedContent = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    plainBytes
  );
  const rawAesKey = await crypto.subtle.exportKey('raw', aesKey);
  const encryptedAesKey = await crypto.subtle.encrypt(
    { name: 'RSA-OAEP' },
    rsaPublicKey,
    rawAesKey
  );
  const digestHex = await sha256Hex(encryptedContent);

  return {
    mode: 'HYBRID-AES256GCM-RSAOAEP',
    ivBase64: arrayBufferToBase64(iv.buffer),
    encryptedAesKeyBase64: arrayBufferToBase64(encryptedAesKey),
    ciphertextBase64: arrayBufferToBase64(encryptedContent),
    digestHex,
  };
}

/**
 * Decrypts a hybrid AES-256-GCM + RSA-OAEP package:
 * 1. Unwrap the AES key using the RSA private key.
 * 2. Decrypt the file bytes using AES-256-GCM and IV.
 */
export async function hybridDecryptBytes(
  encryptedAesKeyBase64: string,
  ivBase64: string,
  ciphertextBase64: string,
  privateKeyPem: string
): Promise<ArrayBuffer> {
  const pkcs8 = base64ToArrayBuffer(stripPemHeaders(privateKeyPem));
  const rsaPrivateKey = await crypto.subtle.importKey(
    'pkcs8',
    pkcs8,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['decrypt']
  );

  const rawAesKey = await crypto.subtle.decrypt(
    { name: 'RSA-OAEP' },
    rsaPrivateKey,
    base64ToArrayBuffer(encryptedAesKeyBase64)
  );
  const aesKey = await crypto.subtle.importKey(
    'raw',
    rawAesKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  return crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(base64ToArrayBuffer(ivBase64)) },
    aesKey,
    base64ToArrayBuffer(ciphertextBase64)
  );
}

export function triggerBinaryDownload(filename: string, bytes: ArrayBuffer, mime = 'application/octet-stream'): void {
  const blob = new Blob([bytes], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerTextDownload(filename: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function shortenPemPreview(pem: string): string {
  const body = stripPemHeaders(pem);
  if (body.length <= 42) return body;
  return `${body.slice(0, 32)}...${body.slice(-7)}`;
}
