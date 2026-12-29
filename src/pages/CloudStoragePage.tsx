import { Info } from 'lucide-react';
import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';
import { formatBytes } from '../lib/crypto';

export function CloudStoragePage() {
  const { files, settings, deleteFile, openModal, showToast, setActivePage } = useVault();

  const totalBytes = files.reduce((sum, f) => sum + (f.sizeBytes || 0), 0);
  const encryptedBytes = files
    .filter((f) => f.encryption === 'Encrypted')
    .reduce((sum, f) => sum + (f.sizeBytes || 0), 0);
  const quotaBytes = settings.storageQuotaGb * 1024 * 1024 * 1024;
  const availableBytes = Math.max(0, quotaBytes - totalBytes);
  const encryptedPct = Math.min(100, Math.round((encryptedBytes / quotaBytes) * 100) || (encryptedBytes > 0 ? 4 : 0));
  const plainPct = Math.min(100 - encryptedPct, Math.round(((totalBytes - encryptedBytes) / quotaBytes) * 100) || (totalBytes > encryptedBytes ? 2 : 0));

  const nodes = ['Node EU-Central-1', 'Node US-East-2', 'Node AP-South-1'].map((name) => {
    const nodeFiles = files.filter((f) => f.storageNode === name);
    const bytes = nodeFiles.reduce((s, f) => s + (f.sizeBytes || 0), 0);
    return { name, count: nodeFiles.length, bytes };
  });

  const handleDeleteRecord = (id: number, name: string) => {
    openModal({
      title: 'Remove Cloud Storage Record?',
      confirmLabel: 'Remove Record',
      isDestructive: true,
      content: (
        <p>
          Remove simulated cloud storage record for <strong className="text-on-surface">{name}</strong>?
        </p>
      ),
      onConfirm: () => {
        deleteFile(id);
        showToast(`Removed cloud record for ${name}`);
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-surface-container-low border border-outline-variant/60 rounded-md px-4 py-3 flex items-start gap-3 text-body-md text-on-surface-variant">
        <Info className="w-5 h-5 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong className="text-on-surface">Simulated Cloud Service Provider:</strong> This module
          simulates cloud object metadata and storage nodes inside your browser (LocalStorage &amp;
          IndexedDB). It is not connected to external cloud infrastructure.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-label-md font-medium text-on-surface-variant">
            Total Quota
          </span>
          <p className="font-headline text-headline-lg text-on-surface tabular-nums mt-1">
            {settings.storageQuotaGb}.0 GB
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-label-md font-medium text-on-surface-variant">
            Used Storage
          </span>
          <p className="font-headline text-headline-lg text-secondary tabular-nums mt-1">
            {formatBytes(totalBytes)}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-label-md font-medium text-on-surface-variant">
            Available Storage
          </span>
          <p className="font-headline text-headline-lg text-success tabular-nums mt-1">
            {formatBytes(availableBytes)}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-label-md font-medium text-on-surface-variant">
            Stored Records
          </span>
          <p className="font-headline text-headline-lg text-on-surface tabular-nums mt-1">
            {files.length}
          </p>
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-title text-title-lg font-semibold text-on-surface">
            Simulated Storage Allocation
          </h2>
          <button
            type="button"
            onClick={() => setActivePage('upload')}
            className="px-3.5 py-1.5 rounded-md bg-secondary text-on-secondary font-label text-label-md font-medium hover:bg-primary transition-colors"
          >
            Upload File
          </button>
        </div>

        <div className="w-full h-4 rounded-full bg-surface-container overflow-hidden flex">
          <div className="bg-secondary h-full" style={{ width: `${Math.max(encryptedPct, 2)}%` }} />
          <div className="bg-cyan-accent h-full" style={{ width: `${Math.max(plainPct, 1)}%` }} />
        </div>

        <div className="flex flex-wrap gap-6 text-label-md text-on-surface-variant">
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-3 rounded-sm bg-secondary" />
            Encrypted Blobs ({formatBytes(encryptedBytes)})
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-3 rounded-sm bg-cyan-accent" />
            Unencrypted Metadata ({formatBytes(totalBytes - encryptedBytes)})
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {nodes.map((node) => (
          <div
            key={node.name}
            className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-5 shadow-sm flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-title text-title-md font-semibold text-on-surface">
                {node.name}
              </h3>
              <span className="font-label text-[11px] font-semibold text-success">Simulated</span>
            </div>
            <p className="text-body-md text-on-surface-variant tabular-nums">
              {node.count} records · {formatBytes(node.bytes)}
            </p>
          </div>
        ))}
      </div>

      {/* Stored Metadata Table */}
      <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container-low border-b border-outline-variant/60">
            <tr>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                File Metadata Record
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                File Owner
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Storage Node
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Size
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                State
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/40">
            {files.map((file) => (
              <tr key={file.id} className="hover:bg-surface-container-low/50 transition-colors">
                <td className="px-4 py-3 font-medium text-on-surface whitespace-nowrap">
                  {file.name}
                </td>
                <td className="px-4 py-3 text-on-surface-variant whitespace-nowrap">{file.owner}</td>
                <td className="px-4 py-3 font-mono text-mono-sm whitespace-nowrap">
                  {file.storageNode}
                </td>
                <td className="px-4 py-3 font-mono text-mono-sm tabular-nums whitespace-nowrap">
                  {file.size}
                </td>
                <td className="px-4 py-3">
                  <StatusTag
                    label={file.encryption}
                    tone={file.encryption === 'Encrypted' ? 'success' : 'warning'}
                  />
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleDeleteRecord(file.id, file.name)}
                    className="px-2.5 py-1 rounded-md bg-error text-on-error text-label-md font-medium hover:opacity-90"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
