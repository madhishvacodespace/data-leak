import { useState } from 'react';
import { Download, ShieldBan } from 'lucide-react';
import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';
import { base64ToArrayBuffer, triggerBinaryDownload, triggerTextDownload } from '../lib/crypto';
import { getEncryptedPackage, getFileContent } from '../lib/indexedDb';

export function DownloadsPage() {
  const {
    files,
    users,
    settings,
    downloadHistory,
    checkDownloadPermission,
    recordDownloadAttempt,
    showToast,
  } = useVault();

  const [activeUser, setActiveUser] = useState(settings.demoUserName);

  const handleAttemptDownload = async (fileId: number, fileName: string) => {
    const check = checkDownloadPermission(fileName, activeUser);
    if (!check.allowed) {
      recordDownloadAttempt(
        fileName,
        activeUser,
        check.grant?.type ?? 'Download',
        false,
        check.reason,
        check.alertType
      );
      showToast(`Access Denied: ${check.reason} Security alert logged.`, 'error');
      return;
    }

    const file = files.find((f) => f.id === fileId);
    const encPkg = await getEncryptedPackage(fileId);
    if (file?.encryption === 'Encrypted' && encPkg) {
      triggerTextDownload(
        `${fileName}.svault.json`,
        JSON.stringify(encPkg, null, 2),
        'application/json'
      );
    } else {
      const storedBlob = await getFileContent(fileId);
      if (storedBlob) {
        triggerBinaryDownload(
          fileName,
          base64ToArrayBuffer(storedBlob.contentBase64),
          storedBlob.mimeType
        );
      } else {
        triggerTextDownload(
          `${fileName}.verified.txt`,
          [
            'SecureVault Authorized Export',
            `File: ${fileName}`,
            `Demo User: ${activeUser}`,
            `Permission: ${check.grant?.type ?? 'Authorized'}`,
            '---',
            file?.contentPreview ?? 'Verified file contents.',
          ].join('\n')
        );
      }
    }

    recordDownloadAttempt(fileName, activeUser, check.grant?.type ?? 'Download', true);
    showToast(`Permission verified! Downloaded ${fileName}.`, 'success');
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
        <div>
          <h2 className="font-title text-title-md font-semibold text-on-surface">
            Active Demo User Context
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Switch demo user to test authorized downloads versus blocked attempts (triggers leakage alerts).
          </p>
        </div>
        <select
          aria-label="Select demo user"
          value={activeUser}
          onChange={(e) => setActiveUser(e.target.value)}
          className="rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md text-on-surface"
        >
          {users.map((u) => (
            <option key={u.id} value={u.name}>
              {u.name} ({u.status})
            </option>
          ))}
        </select>
      </div>

      {/* Permission Verification Table */}
      <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container-low border-b border-outline-variant/60">
            <tr>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                File Name
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Owner
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Permission Status
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/40">
            {files.map((file) => {
              const check = checkDownloadPermission(file.name, activeUser);
              return (
                <tr key={file.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="px-4 py-3 font-medium text-on-surface whitespace-nowrap">
                    {file.name}
                  </td>
                  <td className="px-4 py-3 text-on-surface-variant whitespace-nowrap">
                    {file.owner}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusTag
                        label={check.allowed ? 'Authorized' : 'Restricted'}
                        tone={check.allowed ? 'success' : 'error'}
                      />
                      <span className="text-[12px] text-on-surface-variant">{check.reason}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => void handleAttemptDownload(file.id, file.name)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-label text-label-md font-medium transition-colors ${
                        check.allowed
                          ? 'bg-secondary text-on-secondary hover:bg-primary'
                          : 'border border-error/40 text-error hover:bg-error-container/30'
                      }`}
                    >
                      {check.allowed ? (
                        <Download className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ShieldBan className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>{check.allowed ? 'Download' : 'Test Access'}</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Download History */}
      <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
        <h2 className="font-title text-title-lg font-semibold text-on-surface">
          Download History
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant/60">
              <tr>
                <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant">
                  File
                </th>
                <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant">
                  User
                </th>
                <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant">
                  Permission
                </th>
                <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant">
                  Date
                </th>
                <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant">
                  Result
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/40">
              {downloadHistory.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-2.5 font-medium text-on-surface whitespace-nowrap">
                    {item.file}
                  </td>
                  <td className="px-3 py-2.5 text-on-surface-variant whitespace-nowrap">
                    {item.user}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">{item.permissionType}</td>
                  <td className="px-3 py-2.5 font-mono text-mono-sm tabular-nums whitespace-nowrap">
                    {item.date}
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusTag
                      label={item.status}
                      tone={item.status === 'Authorized' ? 'success' : 'error'}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
