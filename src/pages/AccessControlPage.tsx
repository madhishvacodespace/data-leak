import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';
import type { AccessGrant, PermissionType } from '../types/vault';

export function AccessControlPage() {
  const {
    accessGrants,
    files,
    users,
    addAccessGrant,
    revokeAccessGrant,
    openModal,
    showToast,
  } = useVault();

  const [grantOpen, setGrantOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(files[0]?.name ?? 'Employee_Records.pdf');
  const [selectedUser, setSelectedUser] = useState(users[0]?.name ?? 'Marcus Chen');
  const [accessType, setAccessType] = useState<PermissionType>('Download');
  const [expiry, setExpiry] = useState('2027-01-31');

  const handleSubmitGrant = () => {
    addAccessGrant({
      file: selectedFile,
      user: selectedUser,
      type: accessType,
      granted: '29 Dec 2026',
      expiry,
      status: 'Active',
    });
    setGrantOpen(false);
    showToast(`Granted ${accessType} access on ${selectedFile} to ${selectedUser}`, 'success');
  };

  const handleViewScope = (grant: AccessGrant) => {
    openModal({
      title: 'Permission Scope',
      confirmLabel: 'Done',
      hideCancel: true,
      content: (
        <p>
          User <strong className="text-on-surface">{grant.user}</strong> holds{' '}
          <strong className="text-on-surface">{grant.type}</strong> permission for{' '}
          <strong className="text-on-surface">{grant.file}</strong> until{' '}
          <span className="font-mono text-mono-sm">{grant.expiry}</span>.
        </p>
      ),
    });
  };

  const handleRevoke = (grant: AccessGrant) => {
    openModal({
      title: 'Revoke Access?',
      confirmLabel: 'Revoke Access',
      isDestructive: true,
      content: (
        <p>
          Immediately revoke <strong className="text-on-surface">{grant.type}</strong> permission for{' '}
          <strong className="text-on-surface">{grant.user}</strong> on{' '}
          <strong className="text-on-surface">{grant.file}</strong>?
        </p>
      ),
      onConfirm: () => {
        revokeAccessGrant(grant.id);
        showToast(`Access revoked for ${grant.user}`);
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="font-body text-body-md text-on-surface-variant">
          Grant View, Download, or Full Access permissions with expiration dates. Download actions
          verify these permissions automatically.
        </p>
        <button
          type="button"
          onClick={() => setGrantOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-secondary text-on-secondary hover:bg-primary font-label text-label-lg font-medium transition-colors"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>Grant Access</span>
        </button>
      </div>

      {grantOpen && (
        <div className="bg-surface-container-lowest border border-secondary/40 rounded-md p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block font-label text-label-md font-medium text-on-surface-variant mb-1">
              File
            </label>
            <select
              value={selectedFile}
              onChange={(e) => setSelectedFile(e.target.value)}
              className="w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md text-on-surface"
            >
              {files.map((f) => (
                <option key={f.id} value={f.name}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-md font-medium text-on-surface-variant mb-1">
              Demo User
            </label>
            <select
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              className="w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md text-on-surface"
            >
              {users.map((u) => (
                <option key={u.id} value={u.name}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-md font-medium text-on-surface-variant mb-1">
              Permission Type
            </label>
            <select
              value={accessType}
              onChange={(e) => setAccessType(e.target.value as PermissionType)}
              className="w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md text-on-surface"
            >
              <option value="View">View</option>
              <option value="Download">Download</option>
              <option value="Full Access">Full Access</option>
            </select>
          </div>
          <div>
            <label className="block font-label text-label-md font-medium text-on-surface-variant mb-1">
              Expiry Date
            </label>
            <input
              type="date"
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
              className="w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md text-on-surface tabular-nums"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSubmitGrant}
              className="flex-1 px-4 py-2 rounded-md bg-secondary text-on-secondary font-label text-label-lg font-medium hover:bg-primary"
            >
              Save Grant
            </button>
            <button
              type="button"
              onClick={() => setGrantOpen(false)}
              className="px-3 py-2 rounded-md border border-outline-variant text-label-md hover:bg-surface-container-low"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container-low border-b border-outline-variant/60">
            <tr>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                File Name
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                User Name
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Permission Type
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Granted Date
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Expiry Date
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Status
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/40">
            {accessGrants.map((grant) => (
              <tr key={grant.id} className="hover:bg-surface-container-low/50 transition-colors">
                <td className="px-4 py-3 font-medium text-on-surface whitespace-nowrap">
                  {grant.file}
                </td>
                <td className="px-4 py-3 text-on-surface-variant whitespace-nowrap">{grant.user}</td>
                <td className="px-4 py-3 whitespace-nowrap">{grant.type}</td>
                <td className="px-4 py-3 font-mono text-mono-sm tabular-nums whitespace-nowrap">
                  {grant.granted}
                </td>
                <td className="px-4 py-3 font-mono text-mono-sm tabular-nums whitespace-nowrap">
                  {grant.expiry}
                </td>
                <td className="px-4 py-3">
                  <StatusTag
                    label={grant.status}
                    tone={grant.status === 'Active' ? 'success' : 'error'}
                  />
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                  <button
                    type="button"
                    onClick={() => handleViewScope(grant)}
                    className="px-2.5 py-1 rounded-md border border-outline-variant text-label-md font-medium hover:bg-surface-container-low"
                  >
                    View
                  </button>
                  {grant.status === 'Active' && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(grant)}
                      className="px-2.5 py-1 rounded-md bg-error text-on-error text-label-md font-medium hover:opacity-90"
                    >
                      Revoke
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
