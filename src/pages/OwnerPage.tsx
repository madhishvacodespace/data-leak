import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';

export function OwnerPage() {
  const {
    files,
    accessGrants,
    requests,
    updateRequestStatus,
    revokeAccessGrant,
    showToast,
    setActivePage,
  } = useVault();

  const myFiles = files.filter((f) => f.owner === 'Dr. Elena Vance');
  const myEncrypted = myFiles.filter((f) => f.encryption === 'Encrypted');
  const pendingRequests = requests.filter((r) => r.status === 'Pending');
  const sharedFileCount = new Set(
    accessGrants.filter((g) => g.status === 'Active').map((g) => g.file)
  ).size;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-label-md font-medium text-on-surface-variant">
            My Files
          </span>
          <p className="font-headline text-headline-lg text-on-surface tabular-nums mt-1">
            {myFiles.length}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-label-md font-medium text-on-surface-variant">
            My Encrypted Files
          </span>
          <p className="font-headline text-headline-lg text-on-surface tabular-nums mt-1">
            {myEncrypted.length}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-label-md font-medium text-on-surface-variant">
            Key Requests
          </span>
          <p className="font-headline text-headline-lg text-warning tabular-nums mt-1">
            {pendingRequests.length}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-label-md font-medium text-on-surface-variant">
            Shared Files
          </span>
          <p className="font-headline text-headline-lg text-secondary tabular-nums mt-1">
            {sharedFileCount}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              Access Permissions
            </h2>
            <button
              type="button"
              onClick={() => setActivePage('access-control')}
              className="font-label text-label-md font-medium text-secondary hover:underline"
            >
              Grant New Access
            </button>
          </div>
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
                  <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40">
                {accessGrants
                  .filter((g) => g.status === 'Active')
                  .map((grant) => (
                    <tr key={grant.id}>
                      <td className="px-3 py-2.5 text-body-md font-medium text-on-surface whitespace-nowrap">
                        {grant.file}
                      </td>
                      <td className="px-3 py-2.5 text-body-md text-on-surface-variant whitespace-nowrap">
                        {grant.user}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusTag
                          label={grant.type}
                          tone={grant.type === 'View' ? 'tertiary' : 'success'}
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            revokeAccessGrant(grant.id);
                            showToast(`Revoked access for ${grant.user}`);
                          }}
                          className="px-2.5 py-1 rounded-md bg-error text-on-error text-label-md font-medium hover:opacity-90"
                        >
                          Revoke
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <h2 className="font-title text-title-lg font-semibold text-on-surface">
            Pending Key &amp; Sharing Requests
          </h2>
          {pendingRequests.length > 0 ? (
            <ul className="divide-y divide-outline-variant/40 text-body-md">
              {pendingRequests.map((req) => (
                <li key={req.id} className="py-3 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-on-surface">{req.file}</p>
                      <p className="text-on-surface-variant">
                        {req.user} · {req.requestedPermission}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-on-surface-variant">{req.id}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        updateRequestStatus(req.id, 'Approved');
                        showToast(`Approved ${req.id}`, 'success');
                      }}
                      className="px-2.5 py-1 rounded-md bg-success text-on-success text-label-md font-medium hover:opacity-90"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateRequestStatus(req.id, 'Rejected');
                        showToast(`Rejected ${req.id}`);
                      }}
                      className="px-2.5 py-1 rounded-md bg-error text-on-error text-label-md font-medium hover:opacity-90"
                    >
                      Reject
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-body-md text-on-surface-variant py-6 text-center">
              All pending sharing requests have been reviewed.
            </p>
          )}
        </div>
      </div>

      {/* My Files Table */}
      <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-title text-title-lg font-semibold text-on-surface">
            My Files (Dr. Elena Vance)
          </h2>
          <button
            type="button"
            onClick={() => setActivePage('files')}
            className="font-label text-label-md font-medium text-secondary hover:underline"
          >
            View All Files
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant/60">
              <tr>
                <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant">
                  File Name
                </th>
                <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant">
                  Size
                </th>
                <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant">
                  Encryption
                </th>
                <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant">
                  Access
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/40">
              {myFiles.map((f) => (
                <tr key={f.id}>
                  <td className="px-3 py-2.5 font-medium text-on-surface whitespace-nowrap">
                    {f.name}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-mono-sm tabular-nums whitespace-nowrap">
                    {f.size}
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusTag
                      label={f.encryption}
                      tone={f.encryption === 'Encrypted' ? 'success' : 'warning'}
                    />
                  </td>
                  <td className="px-3 py-2.5 text-on-surface-variant whitespace-nowrap">
                    {f.access}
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
