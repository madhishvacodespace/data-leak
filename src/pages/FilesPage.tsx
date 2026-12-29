import { useState } from 'react';
import { FolderX, Upload } from 'lucide-react';
import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';
import { base64ToArrayBuffer, triggerBinaryDownload, triggerTextDownload } from '../lib/crypto';
import { getEncryptedPackage, getFileContent } from '../lib/indexedDb';
import type { VaultFile } from '../types/vault';

export function FilesPage() {
  const {
    files,
    deleteFile,
    globalSearch,
    setGlobalSearch,
    setActivePage,
    openModal,
    showToast,
    checkDownloadPermission,
    recordDownloadAttempt,
    role,
    settings,
  } = useVault();

  const [statusFilter, setStatusFilter] = useState<'all' | 'Encrypted' | 'Unencrypted'>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const uniqueTypes = Array.from(new Set(files.map((f) => f.type))).sort();

  const query = globalSearch.trim().toLowerCase();
  const filteredFiles = files.filter((f) => {
    const matchQuery =
      !query ||
      f.name.toLowerCase().includes(query) ||
      f.owner.toLowerCase().includes(query) ||
      f.type.toLowerCase().includes(query);
    const matchStatus = statusFilter === 'all' || f.encryption === statusFilter;
    const matchType = typeFilter === 'all' || f.type === typeFilter;
    return matchQuery && matchStatus && matchType;
  });

  const handleViewDetails = (file: VaultFile) => {
    openModal({
      title: 'File Details',
      confirmLabel: 'Close',
      hideCancel: true,
      content: (
        <div className="flex flex-col gap-2.5 text-on-surface">
          <div className="flex justify-between gap-4 border-b border-outline-variant/40 pb-2">
            <span className="text-on-surface-variant">File Name</span>
            <span className="font-medium text-right">{file.name}</span>
          </div>
          <div className="flex justify-between gap-4 border-b border-outline-variant/40 pb-2">
            <span className="text-on-surface-variant">Owner</span>
            <span>{file.owner}</span>
          </div>
          <div className="flex justify-between gap-4 border-b border-outline-variant/40 pb-2">
            <span className="text-on-surface-variant">Type &amp; Size</span>
            <span className="font-mono text-mono-sm tabular-nums">
              {file.type} · {file.size}
            </span>
          </div>
          <div className="flex justify-between gap-4 border-b border-outline-variant/40 pb-2">
            <span className="text-on-surface-variant">Storage Node</span>
            <span className="text-right">{file.storageNode}</span>
          </div>
          <div className="flex justify-between gap-4 border-b border-outline-variant/40 pb-2">
            <span className="text-on-surface-variant">Encryption</span>
            <span className="font-mono text-mono-sm">
              {file.encryption === 'Encrypted'
                ? file.encryptionMode ?? 'HYBRID-AES256GCM-RSAOAEP'
                : 'Unencrypted'}
            </span>
          </div>
          {file.keyId && (
            <div className="flex justify-between gap-4 border-b border-outline-variant/40 pb-2">
              <span className="text-on-surface-variant">Key ID</span>
              <span className="font-mono text-mono-sm text-secondary">{file.keyId}</span>
            </div>
          )}
          {file.sha256 && (
            <div className="flex flex-col gap-1 pt-1">
              <span className="text-on-surface-variant text-label-md">SHA-256 Digest</span>
              <p className="p-2 rounded bg-surface font-mono text-[11px] break-all text-on-surface">
                {file.sha256}
              </p>
            </div>
          )}
        </div>
      ),
    });
  };

  const handleDownload = async (file: VaultFile) => {
    const actor = role === 'Data User' ? settings.demoUserName : role;
    const permCheck = checkDownloadPermission(file.name, actor);
    if (!permCheck.allowed) {
      recordDownloadAttempt(
        file.name,
        actor,
        permCheck.grant?.type ?? 'Download',
        false,
        permCheck.reason,
        permCheck.alertType
      );
      showToast(`Download blocked: ${permCheck.reason}`, 'error');
      return;
    }

    const encPkg = await getEncryptedPackage(file.id);
    if (file.encryption === 'Encrypted' && encPkg) {
      triggerTextDownload(
        `${file.name}.svault.json`,
        JSON.stringify(encPkg, null, 2),
        'application/json'
      );
    } else {
      const storedBlob = await getFileContent(file.id);
      if (storedBlob) {
        triggerBinaryDownload(
          file.name,
          base64ToArrayBuffer(storedBlob.contentBase64),
          storedBlob.mimeType
        );
      } else {
        triggerTextDownload(
          `${file.name}.txt`,
          file.contentPreview ?? `SecureVault demo export for ${file.name}`
        );
      }
    }

    recordDownloadAttempt(file.name, actor, permCheck.grant?.type ?? 'Full Access', true);
    showToast(`Downloaded ${file.name}`, 'success');
  };

  const handleDelete = (file: VaultFile) => {
    openModal({
      title: 'Delete File?',
      confirmLabel: 'Delete File',
      isDestructive: true,
      content: (
        <p>
          Permanently remove <strong className="text-on-surface">{file.name}</strong> and its stored
          demo content from browser storage?
        </p>
      ),
      onConfirm: () => {
        deleteFile(file.id);
        showToast(`Deleted ${file.name}`);
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Search files or owners..."
            className="w-60 rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
          />
          <select
            aria-label="Filter by file type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface focus:border-secondary focus:outline-none"
          >
            <option value="all">All File Types</option>
            {uniqueTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by encryption status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'Encrypted' | 'Unencrypted')}
            className="rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface focus:border-secondary focus:outline-none"
          >
            <option value="all">All Encryption States</option>
            <option value="Encrypted">Encrypted</option>
            <option value="Unencrypted">Unencrypted</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setActivePage('upload')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-secondary text-on-secondary hover:bg-primary transition-colors whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4" aria-hidden="true" />
          <span className="font-label text-label-lg font-medium">Upload Files</span>
        </button>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md shadow-sm overflow-x-auto">
        {filteredFiles.length > 0 ? (
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant/60">
              <tr>
                <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                  File Name &amp; Type
                </th>
                <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                  Owner
                </th>
                <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                  Size
                </th>
                <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                  Upload Date
                </th>
                <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                  Encryption
                </th>
                <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                  Access
                </th>
                <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/40">
              {filteredFiles.map((file) => (
                <tr key={file.id} className="hover:bg-surface-container-low/60 transition-colors">
                  <td className="px-4 py-3 font-medium text-on-surface whitespace-nowrap">
                    {file.name}{' '}
                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-surface-container font-mono text-[11px] text-on-surface-variant">
                      {file.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-on-surface-variant whitespace-nowrap">{file.owner}</td>
                  <td className="px-4 py-3 font-mono text-mono-sm tabular-nums whitespace-nowrap">
                    {file.size}
                  </td>
                  <td className="px-4 py-3 font-mono text-mono-sm tabular-nums whitespace-nowrap">
                    {file.date}
                  </td>
                  <td className="px-4 py-3">
                    <StatusTag
                      label={file.encryption}
                      tone={file.encryption === 'Encrypted' ? 'success' : 'warning'}
                    />
                  </td>
                  <td className="px-4 py-3 text-on-surface-variant whitespace-nowrap">{file.access}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => handleViewDetails(file)}
                      className="px-2.5 py-1 rounded-md border border-outline-variant text-label-md font-medium text-on-surface hover:bg-surface-container-low"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDownload(file)}
                      className="px-2.5 py-1 rounded-md bg-secondary text-on-secondary text-label-md font-medium hover:bg-primary"
                    >
                      Download
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(file)}
                      className="px-2.5 py-1 rounded-md bg-error text-on-error text-label-md font-medium hover:opacity-90"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-12 text-center flex flex-col items-center gap-3">
            <FolderX className="w-10 h-10 text-on-surface-variant" aria-hidden="true" />
            <p className="font-title text-title-md font-semibold text-on-surface">
              No matching files found
            </p>
            <p className="font-body text-body-md text-on-surface-variant">
              Clear your filters or upload a new file to get started.
            </p>
            <button
              type="button"
              onClick={() => {
                setGlobalSearch('');
                setStatusFilter('all');
                setTypeFilter('all');
              }}
              className="mt-1 px-4 py-2 rounded-md border border-outline-variant text-label-md font-medium text-on-surface hover:bg-surface-container-low"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
