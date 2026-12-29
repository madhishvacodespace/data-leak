import { useEffect, useState } from 'react';
import { Download, Info, KeyRound, Lock, LockOpen } from 'lucide-react';
import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';
import {
  base64ToArrayBuffer,
  generateRsaKeyPairPem,
  hybridDecryptBytes,
  hybridEncryptBytes,
  triggerBinaryDownload,
  triggerTextDownload,
} from '../lib/crypto';
import {
  getEncryptedPackage,
  getFileContent,
  getKeyMaterial,
  saveEncryptedPackage,
  saveKeyMaterial,
  type EncryptedPackageRecord,
} from '../lib/indexedDb';

export function EncryptionPage() {
  const { files, keys, settings, addKeyPair, markFileEncrypted, appendLog, showToast, role } =
    useVault();

  const [selectedFileId, setSelectedFileId] = useState<number>(files[0]?.id ?? 0);
  const [selectedDecryptFileId, setSelectedDecryptFileId] = useState<number>(
    files.find((f) => f.encryption === 'Encrypted')?.id ?? files[0]?.id ?? 0
  );

  const [activeKeyId, setActiveKeyId] = useState<string>('');
  const [publicKeyPem, setPublicKeyPem] = useState<string>('');
  const [privateKeyPem, setPrivateKeyPem] = useState<string>('');
  const [isPrivateRevealed, setIsPrivateRevealed] = useState(false);

  const [customText, setCustomText] = useState(
    'Confidential audit record for SecureVault hybrid encryption demo.'
  );
  const [lastEncryptedPkg, setLastEncryptedPkg] = useState<EncryptedPackageRecord | null>(null);
  const [lastDecryptedBytes, setLastDecryptedBytes] = useState<{
    fileName: string;
    mimeType: string;
    bytes: ArrayBuffer;
    preview: string;
  } | null>(null);

  const [encryptStatus, setEncryptStatus] = useState(
    'Ready · Select a file and click Encrypt to run AES-256-GCM + RSA-OAEP.'
  );
  const [decryptStatus, setDecryptStatus] = useState(
    'Idle · Awaiting an encrypted package and matching RSA private key.'
  );
  const [isGenerating, setIsGenerating] = useState(false);

  // Load any previously generated real Web Crypto key material from IndexedDB
  useEffect(() => {
    const loadActive = async () => {
      const realKey = keys.find((k) => k.status === 'Active' && k.isRealWebCrypto);
      if (realKey) {
        const mat = await getKeyMaterial(realKey.id);
        if (mat) {
          setActiveKeyId(mat.keyId);
          setPublicKeyPem(mat.publicKeyPem);
          setPrivateKeyPem(mat.privateKeyPem);
          return;
        }
      }
      if (keys[0] && !publicKeyPem) {
        setActiveKeyId(keys[0].id);
        setPublicKeyPem(keys[0].publicKeyPem);
      }
    };
    void loadActive();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys.length]);

  const handleGenerateKeys = async () => {
    setIsGenerating(true);
    try {
      const pair = await generateRsaKeyPairPem(settings.defaultKeyLength);
      const id = `KEY-${Math.floor(8850 + Math.random() * 140)}`;
      await saveKeyMaterial({
        keyId: id,
        publicKeyPem: pair.publicKeyPem,
        privateKeyPem: pair.privateKeyPem,
      });
      addKeyPair({
        id,
        owner: 'Dr. Elena Vance',
        created: '29 Dec 2026',
        bits: pair.bits,
        status: 'Active',
        publicKeyPem: pair.publicKeyPem,
        privateKeyMasked: 'Protected in IndexedDB (demonstration area only)',
        fingerprint: pair.fingerprint,
        revealed: false,
        isRealWebCrypto: true,
      });
      setActiveKeyId(id);
      setPublicKeyPem(pair.publicKeyPem);
      setPrivateKeyPem(pair.privateKeyPem);
      showToast(`Generated live RSA-${pair.bits} key pair (${id})`, 'success');
    } catch {
      showToast('Web Crypto RSA generation failed in this browser.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const ensureRealPair = async () => {
    if (privateKeyPem && publicKeyPem && keys.some((k) => k.id === activeKeyId && k.isRealWebCrypto)) {
      return { id: activeKeyId, pub: publicKeyPem, priv: privateKeyPem };
    }
    const pair = await generateRsaKeyPairPem(settings.defaultKeyLength);
    const id = `KEY-${Math.floor(8850 + Math.random() * 140)}`;
    await saveKeyMaterial({
      keyId: id,
      publicKeyPem: pair.publicKeyPem,
      privateKeyPem: pair.privateKeyPem,
    });
    addKeyPair({
      id,
      owner: 'Dr. Elena Vance',
      created: '29 Dec 2026',
      bits: pair.bits,
      status: 'Active',
      publicKeyPem: pair.publicKeyPem,
      privateKeyMasked: 'Protected in IndexedDB (demonstration area only)',
      fingerprint: pair.fingerprint,
      revealed: false,
      isRealWebCrypto: true,
    });
    setActiveKeyId(id);
    setPublicKeyPem(pair.publicKeyPem);
    setPrivateKeyPem(pair.privateKeyPem);
    return { id, pub: pair.publicKeyPem, priv: pair.privateKeyPem };
  };

  const handleEncrypt = async () => {
    const file = files.find((f) => f.id === selectedFileId);
    if (!file) {
      showToast('Please select a file first.', 'error');
      return;
    }

    try {
      const keySet = await ensureRealPair();
      const storedBlob = await getFileContent(file.id);
      const plainBytes = storedBlob
        ? base64ToArrayBuffer(storedBlob.contentBase64)
        : new TextEncoder().encode(customText || file.contentPreview || file.name).buffer;

      const result = await hybridEncryptBytes(plainBytes, keySet.pub);
      const pkg: EncryptedPackageRecord = {
        fileId: file.id,
        fileName: file.name,
        mimeType: file.mimeType,
        keyId: keySet.id,
        mode: result.mode,
        ivBase64: result.ivBase64,
        encryptedAesKeyBase64: result.encryptedAesKeyBase64,
        ciphertextBase64: result.ciphertextBase64,
        sha256: result.digestHex,
        encryptedAt: new Date().toLocaleString(),
        sizeBytes: plainBytes.byteLength,
      };
      await saveEncryptedPackage(pkg);
      setLastEncryptedPkg(pkg);
      setSelectedDecryptFileId(file.id);

      const preview = `${result.ciphertextBase64.slice(0, 12)}...${result.ciphertextBase64.slice(-8)}`;
      markFileEncrypted(file.id, keySet.id, preview, result.digestHex, result.mode);
      setEncryptStatus(
        `Encrypted ${file.name} (${plainBytes.byteLength} B) using AES-256-GCM + RSA-OAEP (${keySet.id}). SHA-256: ${result.digestHex.slice(0, 16)}...`
      );
      showToast(`Encrypted ${file.name} with ${keySet.id}`, 'success');
    } catch {
      showToast('Encryption failed. Generate a fresh key pair and try again.', 'error');
    }
  };

  const handleDecrypt = async () => {
    const file = files.find((f) => f.id === selectedDecryptFileId);
    if (!file) return;

    const pkg =
      (lastEncryptedPkg?.fileId === file.id ? lastEncryptedPkg : null) ??
      (await getEncryptedPackage(file.id));

    if (!pkg || !pkg.ivBase64) {
      setDecryptStatus(
        'No live hybrid encrypted package found for this file yet. Encrypt it on the left first to run real Web Crypto decryption.'
      );
      showToast('Encrypt this file first to generate a live ciphertext package.', 'info');
      return;
    }

    const keyMat = (await getKeyMaterial(pkg.keyId)) ?? {
      keyId: activeKeyId,
      publicKeyPem,
      privateKeyPem,
    };
    const privToUse = privateKeyPem || keyMat.privateKeyPem;
    if (!privToUse) {
      setDecryptStatus('Missing RSA private key. Generate or load the matching key pair.');
      showToast('Private key unavailable.', 'error');
      return;
    }

    try {
      const decryptedBytes = await hybridDecryptBytes(
        pkg.encryptedAesKeyBase64,
        pkg.ivBase64,
        pkg.ciphertextBase64,
        privToUse
      );
      const isText =
        pkg.mimeType.startsWith('text/') ||
        pkg.mimeType.includes('json') ||
        pkg.fileName.endsWith('.csv') ||
        decryptedBytes.byteLength < 2048;
      const preview = isText
        ? new TextDecoder().decode(decryptedBytes).slice(0, 140)
        : `Binary payload restored (${decryptedBytes.byteLength} bytes).`;

      setLastDecryptedBytes({
        fileName: pkg.fileName,
        mimeType: pkg.mimeType,
        bytes: decryptedBytes,
        preview,
      });
      setDecryptStatus(`Restored ${pkg.fileName}: "${preview}"`);
      appendLog(
        'File Decryption',
        role,
        `Decrypted ${pkg.fileName} via RSA-OAEP unwrapped AES-256-GCM key (${pkg.keyId})`
      );
      showToast(`Decrypted ${pkg.fileName} successfully!`, 'success');
    } catch {
      setDecryptStatus('Decryption failed: Private key does not match the wrapped AES key.');
      showToast('Private key mismatch — decryption blocked.', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* College Demonstration Disclaimer */}
      <div className="bg-tertiary-container/60 border border-tertiary/25 rounded-md px-4 py-3 flex items-start gap-3 text-body-md text-on-tertiary-container">
        <Info className="w-5 h-5 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong className="font-semibold">College Project Demonstration:</strong> Uses the browser
          Web Crypto API with <strong>Hybrid Encryption</strong> (AES-256-GCM for file content +
          RSA-OAEP SHA-256 to wrap the AES key). Browser-only key storage is for educational
          demonstration only and does not provide production-grade security.
        </p>
      </div>

      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <StatusTag
            label={`Algorithm: AES-256-GCM + RSA-${settings.defaultKeyLength} (OAEP-SHA256)`}
            tone="tertiary"
          />
          <StatusTag
            label={activeKeyId ? `Active Key: ${activeKeyId}` : 'No Live Key Yet'}
            tone={activeKeyId ? 'success' : 'warning'}
          />
        </div>

        <button
          type="button"
          disabled={isGenerating}
          onClick={() => void handleGenerateKeys()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg font-medium transition-colors disabled:opacity-60"
        >
          <KeyRound className="w-4 h-4" aria-hidden="true" />
          <span>{isGenerating ? 'Generating...' : 'Generate RSA Key Pair'}</span>
        </button>
      </div>

      {/* Two-Panel Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Encryption Panel */}
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <Lock className="w-5 h-5 text-secondary" aria-hidden="true" />
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              Encrypt File (Hybrid)
            </h2>
          </div>

          <div>
            <label
              htmlFor="enc-file-select"
              className="block font-label text-label-md font-medium text-on-surface-variant mb-1"
            >
              Select File
            </label>
            <select
              id="enc-file-select"
              value={selectedFileId}
              onChange={(e) => setSelectedFileId(Number(e.target.value))}
              className="w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md text-on-surface"
            >
              {files.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.size}) — {f.encryption}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="enc-plaintext"
              className="block font-label text-label-md font-medium text-on-surface-variant mb-1"
            >
              Demo Content (used for seeded files without uploaded bytes)
            </label>
            <textarea
              id="enc-plaintext"
              rows={2}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              className="w-full rounded-md border border-outline-variant bg-surface p-3 text-body-md text-on-surface"
            />
          </div>

          <div>
            <label
              htmlFor="enc-pub-key"
              className="block font-label text-label-md font-medium text-on-surface-variant mb-1"
            >
              Public Key (RSA-{settings.defaultKeyLength})
            </label>
            <textarea
              id="enc-pub-key"
              rows={4}
              readOnly
              value={publicKeyPem}
              placeholder="Click Generate RSA Key Pair to create a live public key..."
              className="w-full rounded-md border border-outline-variant bg-surface p-3 font-mono text-[11px] text-on-surface"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleEncrypt()}
              className="flex-1 py-2.5 px-4 rounded-md bg-secondary text-on-secondary hover:bg-primary font-label text-label-lg font-medium transition-colors"
            >
              Encrypt File Content
            </button>
            {lastEncryptedPkg && (
              <button
                type="button"
                onClick={() => {
                  triggerTextDownload(
                    `${lastEncryptedPkg.fileName}.svault.json`,
                    JSON.stringify(lastEncryptedPkg, null, 2),
                    'application/json'
                  );
                  showToast(`Downloaded ${lastEncryptedPkg.fileName}.svault.json`, 'success');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md border border-outline-variant text-on-surface font-label text-label-md font-medium hover:bg-surface-container-low"
              >
                <Download className="w-4 h-4" />
                <span>Download Encrypted</span>
              </button>
            )}
          </div>

          <div className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant/50 font-mono text-mono-sm text-on-surface break-words">
            {encryptStatus}
          </div>
        </div>

        {/* Decryption Panel */}
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <LockOpen className="w-5 h-5 text-tertiary" aria-hidden="true" />
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              Decrypt File (Hybrid)
            </h2>
          </div>

          <div>
            <label
              htmlFor="dec-file-select"
              className="block font-label text-label-md font-medium text-on-surface-variant mb-1"
            >
              Select Encrypted File
            </label>
            <select
              id="dec-file-select"
              value={selectedDecryptFileId}
              onChange={(e) => setSelectedDecryptFileId(Number(e.target.value))}
              className="w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md text-on-surface"
            >
              {files
                .filter((f) => f.encryption === 'Encrypted')
                .map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.keyId ?? 'RSA'})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="dec-priv-key"
                className="font-label text-label-md font-medium text-on-surface-variant"
              >
                Private Key (Protected Demonstration Area)
              </label>
              <button
                type="button"
                onClick={() => setIsPrivateRevealed((v) => !v)}
                className="font-label text-label-md font-medium text-secondary hover:underline"
              >
                {isPrivateRevealed ? 'Mask Key' : 'Reveal Key'}
              </button>
            </div>
            <textarea
              id="dec-priv-key"
              rows={6}
              readOnly={!isPrivateRevealed}
              value={
                isPrivateRevealed
                  ? privateKeyPem
                  : `-----BEGIN PRIVATE KEY-----\n[MASKED FOR DEMONSTRATION]\nNever expose private keys in LocalStorage.\nClick "Reveal Key" only to verify the RSA key pair.\n-----END PRIVATE KEY-----`
              }
              onChange={(e) => setPrivateKeyPem(e.target.value)}
              className="w-full rounded-md border border-outline-variant bg-surface p-3 font-mono text-[11px] text-on-surface"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleDecrypt()}
              className="flex-1 py-2.5 px-4 rounded-md bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg font-medium transition-colors"
            >
              Decrypt Encrypted Content
            </button>
            {lastDecryptedBytes && (
              <button
                type="button"
                onClick={() => {
                  triggerBinaryDownload(
                    `decrypted-${lastDecryptedBytes.fileName}`,
                    lastDecryptedBytes.bytes,
                    lastDecryptedBytes.mimeType
                  );
                  showToast(`Downloaded decrypted-${lastDecryptedBytes.fileName}`, 'success');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md border border-outline-variant text-on-surface font-label text-label-md font-medium hover:bg-surface-container-low"
              >
                <Download className="w-4 h-4" />
                <span>Download Decrypted</span>
              </button>
            )}
          </div>

          <div className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant/50 font-mono text-mono-sm text-on-surface break-words">
            {decryptStatus}
          </div>
        </div>
      </div>
    </div>
  );
}
