import { useState } from 'react';
import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';
import type { DataUserRecord } from '../types/vault';

export function UsersPage() {
  const { users, accessGrants, requests, updateUserStatus, showToast } = useVault();
  const [selectedUserId, setSelectedUserId] = useState<string>(users[0]?.id ?? '');

  const selectedUser = users.find((u) => u.id === selectedUserId) ?? users[0];
  const userGrants = selectedUser
    ? accessGrants.filter((g) => g.user === selectedUser.name)
    : [];
  const userRequests = selectedUser
    ? requests.filter((r) => r.user === selectedUser.name)
    : [];

  const toggleStatus = (user: DataUserRecord) => {
    const next: DataUserRecord['status'] =
      user.status === 'Verified' ? 'Suspended' : 'Verified';
    updateUserStatus(user.id, next);
    showToast(`${user.name} marked as ${next}`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant/60 rounded-md shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container-low border-b border-outline-variant/60">
            <tr>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                User Name
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                User ID
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Email
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Requested
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Authorized
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/40">
            {users.map((user) => {
              const isSelected = selectedUser?.id === user.id;
              return (
                <tr
                  key={user.id}
                  onClick={() => setSelectedUserId(user.id)}
                  className={`cursor-pointer transition-colors ${
                    isSelected ? 'bg-secondary-container/40' : 'hover:bg-surface-container-low/60'
                  }`}
                >
                  <td className="px-4 py-3 font-medium text-on-surface whitespace-nowrap">
                    {user.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-mono-sm whitespace-nowrap">{user.id}</td>
                  <td className="px-4 py-3 text-on-surface-variant whitespace-nowrap">
                    {user.email}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{user.requestedFiles}</td>
                  <td className="px-4 py-3 tabular-nums">{user.authorizedFiles}</td>
                  <td className="px-4 py-3">
                    <StatusTag
                      label={user.status}
                      tone={
                        user.status === 'Verified'
                          ? 'success'
                          : user.status === 'Pending TA'
                          ? 'warning'
                          : 'error'
                      }
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Selected User Access Details */}
      {selectedUser && (
        <div className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="font-mono text-mono-sm text-secondary">{selectedUser.id}</span>
              <h2 className="font-title text-title-lg font-semibold text-on-surface">
                {selectedUser.name}
              </h2>
              <p className="text-body-md text-on-surface-variant">{selectedUser.organization}</p>
            </div>
            <StatusTag
              label={selectedUser.status}
              tone={
                selectedUser.status === 'Verified'
                  ? 'success'
                  : selectedUser.status === 'Pending TA'
                  ? 'warning'
                  : 'error'
              }
            />
          </div>

          <div className="border-t border-outline-variant/40 pt-3">
            <h3 className="font-label text-label-md font-semibold text-on-surface-variant mb-2">
              Assigned Permissions ({userGrants.length})
            </h3>
            {userGrants.length > 0 ? (
              <ul className="flex flex-col gap-2 text-body-md">
                {userGrants.map((g) => (
                  <li
                    key={g.id}
                    className="p-2.5 rounded-md bg-surface flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-on-surface truncate">{g.file}</p>
                      <p className="text-[11px] text-on-surface-variant">
                        {g.type} · Expires {g.expiry}
                      </p>
                    </div>
                    <StatusTag
                      label={g.status}
                      tone={g.status === 'Active' ? 'success' : 'error'}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-body-md text-on-surface-variant">No file permissions assigned.</p>
            )}
          </div>

          <div className="border-t border-outline-variant/40 pt-3">
            <h3 className="font-label text-label-md font-semibold text-on-surface-variant mb-2">
              Access Requests ({userRequests.length})
            </h3>
            {userRequests.length > 0 ? (
              <ul className="flex flex-col gap-2 text-body-md">
                {userRequests.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between gap-2 text-on-surface-variant"
                  >
                    <span className="truncate">{r.file}</span>
                    <StatusTag
                      label={r.status}
                      tone={
                        r.status === 'Approved'
                          ? 'success'
                          : r.status === 'Pending'
                          ? 'warning'
                          : 'error'
                      }
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-body-md text-on-surface-variant">No requests recorded.</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => toggleStatus(selectedUser)}
            className={`w-full py-2 rounded-md font-label text-label-lg font-medium transition-colors ${
              selectedUser.status === 'Verified'
                ? 'border border-error/40 text-error hover:bg-error-container/30'
                : 'bg-success text-on-success hover:opacity-90'
            }`}
          >
            {selectedUser.status === 'Verified' ? 'Suspend User' : 'Verify User'}
          </button>
        </div>
      )}
    </div>
  );
}
