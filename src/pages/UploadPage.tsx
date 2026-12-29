import { useRef, useState, type DragEvent } from 'react';
import { CheckCircle2, CloudUpload, Lock, Trash2, Upload } from 'lucide-react';
import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';
import {
  arrayBufferToBase64,
  formatBytes,
  generateRsaKeyPairPem,
  hybridEncryptBytes,
  sha256Hex,
} from '../lib/crypto';
import { saveEncryptedPackage, saveFileContent, saveKeyMaterial } from '../lib/indexedDb';

interface QueuedFileItem {
  id: string;
  file?: File;
  name: string;
  mimeType: string;
  sizeBytes: number;
  sizeLabel: string;
  sampleText?: string;
  progress: number;
  status: 'Queued' | 'Uploading' | 'Completed' | 'Error';
  sha256?: string;
}

const DEMO_PRESET_FILES: QueuedFileItem[] = [
  {
    id: 'sample-1',
    name: 'Audit_Summary_2026.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 18420,
    sizeLabel: '18.0 KB',
    sampleText: 'SecureVault Demo Audit Summary — Confidential college demonstration payload.',
    progress: 0,
    status: 'Queued',
  },
  {
    id: 'sample-2',
    name: 'Network_Config.json',
    mimeType: 'application/json',
    sizeBytes: 2480,
    sizeLabel: '2.4 KB',
    sampleText: '{"node":"EU-Central-1","cipher":"HYBRID-AES256GCM-RSAOAEP","demo":true}',
    progress: 0,
    status: 'Queued',
  },
];

const NODES = ['Node EU-Central-1', 'Node US-East-2', 'Node AP-South-1'];

export function UploadPage() {
  const { addFile, addKeyPair, keys, settings, showToast, setActivePage } = useVault();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [queue, setQueue] = useState<QueuedFileItem[]>([]);
  const [encryptBeforeUpload, setEncryptBeforeUpload] = useState(
    settings.enforceEncryptionBeforeUpload
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const enqueueBrowserFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const additions: QueuedFileItem[] = Array.from(fileList).map((f) => ({
      id: `${f.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      file: f,
      name: f.name,
      mimeType: f.type || 'application/octet-stream',
      sizeBytes: f.size,
      sizeLabel: formatBytes(f.size),
      progress: 0,
      status: 'Queued',
    }));
    setQueue((prev) => [...prev, ...additions]);
    showToast(`Added ${additions.length} file${additions.length === 1 ? '' : 's'} to upload queue`);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    enqueueBrowserFiles(e.dataTransfer.files);
  };

  const handleAddSampleQueue = () => {
    const fresh = DEMO_PRESET_FILES.map((s) => ({
      ...s,
      id: `${s.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    }));
    setQueue((prev) => [...prev, ...fresh]);
    showToast('Added 2 sample files to queue');
  };

  const removeFromQueue = (id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const ensureRealKeyPair = async (): Promise<{ id: string; publicKeyPem: string }> => {
    const existingReal = keys.find((k) => k.status === 'Active' && k.isRealWebCrypto);
    if (existingReal) {
      return { id: existingReal.id, publicKeyPem: existingReal.publicKeyPem };
    }
    const generated = await generateRsaKeyPairPem(settings.defaultKeyLength);
    const id = `KEY-${Math.floor(8850 + Math.random() * 140)}`;
    await saveKeyMaterial({
      keyId: id,
      publicKeyPem: generated.publicKeyPem,
      privateKeyPem: generated.privateKeyPem,
    });
    addKeyPair({
      id,
      owner: 'Dr. Elena Vance',
      created: '29 Dec 2026',
      bits: generated.bits,
      status: 'Active',
      publicKeyPem: generated.publicKeyPem,
      privateKeyMasked: 'Protected in IndexedDB (demonstration area only)',
      fingerprint: generated.fingerprint,
      revealed: false,
      isRealWebCrypto: true,
    });
    return { id, publicKeyPem: generated.publicKeyPem };
  };

  const handleUploadAll = async () => {
    const pending = queue.filter((q) => q.status === 'Queued');
    if (pending.length === 0) {
      showToast('Select or add at least one file to upload.', 'error');
      return;
    }

    setIsUploading(true);
    try {
      const keyInfo = encryptBeforeUpload ? await ensureRealKeyPair() : null;

      for (let i = 0; i < pending.length; i++) {
        const item = pending[i];
        setQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: 'Uploading', progress: 30 } : q))
        );

        const rawBytes = item.file
          ? await item.file.arrayBuffer()
          : new TextEncoder().encode(item.sampleText ?? `Demo content for ${item.name}`).buffer;

        const fileId = Date.now() + i;
        const sha256 = await sha256Hex(rawBytes);

        setQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, progress: 65, sha256 } : q))
        );

        // Save original content in IndexedDB (keeps large data out of LocalStorage)
        await saveFileContent({
          fileId,
          fileName: item.name,
          mimeType: item.mimeType,
          contentBase64: arrayBufferToBase64(rawBytes),
          sizeBytes: rawBytes.byteLength,
        });

        let cipherPreview: string | undefined;
        if (encryptBeforeUpload && keyInfo) {
          const enc = await hybridEncryptBytes(rawBytes, keyInfo.publicKeyPem);
          await saveEncryptedPackage({
            fileId,
            fileName: item.name,
            mimeType: item.mimeType,
            keyId: keyInfo.id,
            mode: enc.mode,
            ivBase64: enc.ivBase64,
            encryptedAesKeyBase64: enc.encryptedAesKeyBase64,
            ciphertextBase64: enc.ciphertextBase64,
            sha256: enc.digestHex,
            encryptedAt: new Date().toLocaleString(),
            sizeBytes: rawBytes.byteLength,
          });
          cipherPreview = `${enc.ciphertextBase64.slice(0, 12)}...${enc.ciphertextBase64.slice(-8)}`;
        }

        const ext = item.name.includes('.')
          ? item.name.split('.').pop()!.toUpperCase()
          : 'FILE';
        const textPreview = item.file
          ? item.mimeType.startsWith('text/') || item.name.endsWith('.json') || item.name.endsWith('.csv')
            ? new TextDecoder().decode(rawBytes).slice(0, 160)
            : `Uploaded binary file (${item.mimeType}, ${formatBytes(rawBytes.byteLength)})`
          : item.sampleText;

        addFile({
          id: fileId,
          name: item.name,
          type: ext,
          mimeType: item.mimeType,
          owner: 'Dr. Elena Vance',
          size: item.sizeLabel,
          sizeBytes: rawBytes.byteLength,
          date: '29 Dec 2026',
          encryption: encryptBeforeUpload ? 'Encrypted' : 'Unencrypted',
          encryptionMode: encryptBeforeUpload ? 'HYBRID-AES256GCM-RSAOAEP' : undefined,
          access: 'Owner Only',
          keyId: encryptBeforeUpload && keyInfo ? keyInfo.id : undefined,
          sha256,
          cipherPreview,
          contentPreview: textPreview,
          storageNode: NODES[i % NODES.length],
          hasStoredBlob: true,
        });

        setQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, progress: 100, status: 'Completed' } : q))
        );
      }

      showToast(
        `Uploaded ${pending.length} file${pending.length === 1 ? '' : 's'}${
          encryptBeforeUpload ? ' with Hybrid RSA + AES-256-GCM encryption' : ''
        }.`,
        'success'
      );
    } catch {
      showToast('One or more uploads failed.', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-title text-title-lg font-semibold text-on-surface">
            Multiple File Upload
          </h2>
          <button
            type="button"
            onClick={handleAddSampleQueue}
            className="font-label text-label-md font-medium text-secondary hover:underline"
          >
            Add Sample Files
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            enqueueBrowserFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`border-2 border-dashed rounded-md p-10 text-center flex flex-col items-center gap-3 cursor-pointer transition-colors ${
            isDragging
              ? 'border-secondary bg-secondary-container/40'
              : 'border-secondary/50 bg-surface-container-low/60 hover:bg-surface-container-low'
          }`}
        >
          <div className="w-12 h-12 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
            <CloudUpload className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="font-title text-title-md font-semibold text-on-surface">
            Drag and drop one or multiple files here
          </p>
          <p className="font-body text-body-md text-on-surface-variant">
            File contents are stored in IndexedDB; metadata is stored in LocalStorage.
          </p>
          <span className="mt-2 px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-lg font-medium hover:bg-primary-container transition-colors">
            Browse Files
          </span>
        </div>

        <label className="flex items-center justify-between gap-4 p-4 rounded-md border border-outline-variant/60 bg-surface-container-lowest cursor-pointer">
          <div className="flex items-center gap-3 min-w-0">
            <Lock className="w-5 h-5 text-tertiary shrink-0" aria-hidden="true" />
            <div>
              <p className="font-label text-label-lg font-semibold text-on-surface">
                Encrypt Before Upload (Hybrid AES-256-GCM + RSA-{settings.defaultKeyLength})
              </p>
              <p className="font-body text-body-md text-on-surface-variant">
                Encrypts file contents with AES-GCM and wraps the AES key using RSA-OAEP.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={encryptBeforeUpload}
            onChange={(e) => setEncryptBeforeUpload(e.target.checked)}
            className="w-5 h-5 rounded accent-secondary shrink-0"
          />
        </label>

        {/* Upload Queue */}
        {queue.length > 0 && (
          <div className="flex flex-col gap-3">
            <h3 className="font-label text-label-md font-semibold text-on-surface-variant">
              Upload Queue ({queue.length})
            </h3>
            <ul className="flex flex-col gap-2.5">
              {queue.map((item) => (
                <li
                  key={item.id}
                  className="p-3.5 rounded-md border border-outline-variant/60 bg-surface flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-body text-body-md font-medium text-on-surface truncate">
                        {item.name}
                      </p>
                      <p className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                        {item.sizeLabel} · {item.mimeType}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusTag
                        label={item.status}
                        tone={
                          item.status === 'Completed'
                            ? 'success'
                            : item.status === 'Uploading'
                            ? 'secondary'
                            : item.status === 'Error'
                            ? 'error'
                            : 'neutral'
                        }
                      />
                      {item.status === 'Queued' && (
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => removeFromQueue(item.id)}
                          className="p-1 rounded hover:bg-surface-container text-on-surface-variant"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full bg-secondary rounded-full transition-all duration-300"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3">
          {queue.some((q) => q.status === 'Completed') && (
            <button
              type="button"
              onClick={() => setActivePage('files')}
              className="px-4 py-2.5 rounded-md border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-label-lg hover:bg-surface-container-low"
            >
              View in File Management
            </button>
          )}
          <button
            type="button"
            disabled={isUploading || queue.filter((q) => q.status === 'Queued').length === 0}
            onClick={() => void handleUploadAll()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-secondary text-on-secondary hover:bg-primary font-label text-label-lg font-medium transition-colors disabled:opacity-50"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{isUploading ? 'Processing...' : 'Upload to SecureVault'}</span>
          </button>
        </div>
      </div>

      <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
        <h2 className="font-title text-title-lg font-semibold text-on-surface">
          Pre-Upload Security Checklist
        </h2>
        <ul className="flex flex-col gap-3 text-body-md text-on-surface-variant">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" aria-hidden="true" />
            <span>Large files use hybrid AES-256-GCM + RSA-OAEP (avoids RSA plaintext size limit).</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" aria-hidden="true" />
            <span>File bytes and encrypted envelopes are stored in IndexedDB, not LocalStorage.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" aria-hidden="true" />
            <span>SHA-256 digest and upload events are recorded automatically in Activity Logs.</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
