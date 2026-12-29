import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';

export function AuthorityPage() {
  const {
    requests,
    users,
    logs,
    taPolicy,
    updateTaPolicy,
    updateRequestStatus,
    updateUserStatus,
    showToast,
  } = useVault();

  const pendingRequests = requests.filter((r) => r.status === 'Pending');
  const approvedCount = requests.filter((r) => r.status === 'Approved').length;
  const rejectedCount = requests.filter((r) => r.status === 'Rejected').length;
  const authHistory = logs.filter(
    (l) =>
      l.type === 'Access Approval' ||
      l.type === 'Access Rejection' ||
      l.type === 'Permission Revocation' ||
      l.type === 'Policy Update'
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-label-md font-medium text-on-surface-variant">
            Pending Verification
          </span>
          <p className="font-headline text-headline-lg text-warning tabular-nums mt-1">
            {pendingRequests.length}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-label-md font-medium text-on-surface-variant">
            Approved Requests
          </span>
          <p className="font-headline text-headline-lg text-success tabular-nums mt-1">
            {approvedCount}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-label-md font-medium text-on-surface-variant">
            Rejected Requests
          </span>
          <p className="font-headline text-headline-lg text-error tabular-nums mt-1">
            {rejectedCount}
          </p>
        </div>
      </div>

      {/* Review Pending Requests */}
      <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
        <h2 className="font-title text-title-lg font-semibold text-on-surface">
          Review Pending Access Requests
        </h2>
        {pendingRequests.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant/60">
                <tr>
                  <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant">
                    Request ID
                  </th>
                  <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant">
                    User
                  </th>
                  <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant">
                    File
                  </th>
                  <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant">
                    Purpose
                  </th>
                  <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant text-right">
                    Decision
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40">
                {pendingRequests.map((req) => (
                  <tr key={req.id}>
                    <td className="px-3 py-2.5 font-mono text-mono-sm whitespace-nowrap">
                      {req.id}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-on-surface whitespace-nowrap">
                      {req.user}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{req.file}</td>
                    <td className="px-3 py-2.5 text-on-surface-variant">{req.purpose}</td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          updateRequestStatus(req.id, 'Approved');
                          showToast(`Trusted Authority approved ${req.id}`, 'success');
                        }}
                        className="px-2.5 py-1 rounded-md bg-success text-on-success text-label-md font-medium"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateRequestStatus(req.id, 'Rejected');
                          showToast(`Trusted Authority rejected ${req.id}`);
                        }}
                        className="px-2.5 py-1 rounded-md bg-error text-on-error text-label-md font-medium"
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-body-md text-on-surface-variant">
            No pending access requests awaiting review.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <h2 className="font-title text-title-lg font-semibold text-on-surface">
            Access Policy Management
          </h2>
          <label className="flex items-center justify-between gap-4 p-3 rounded-md bg-surface border border-outline-variant/50 cursor-pointer">
            <span className="font-body text-body-md text-on-surface">
              Require Dual-Approval for Confidential PDFs
            </span>
            <input
              type="checkbox"
              checked={taPolicy.dualApprovalConfidentialPdf}
              onChange={(e) => {
                updateTaPolicy({ dualApprovalConfidentialPdf: e.target.checked });
                showToast('Updated dual-approval policy.');
              }}
              className="w-4 h-4 rounded accent-secondary shrink-0"
            />
          </label>
          <label className="flex items-center justify-between gap-4 p-3 rounded-md bg-surface border border-outline-variant/50 cursor-pointer">
            <span className="font-body text-body-md text-on-surface">
              Auto-Expire External Keys After 14 Days
            </span>
            <input
              type="checkbox"
              checked={taPolicy.autoExpireExternalKeys14Days}
              onChange={(e) => {
                updateTaPolicy({ autoExpireExternalKeys14Days: e.target.checked });
                showToast('Updated key auto-expiry policy.');
              }}
              className="w-4 h-4 rounded accent-secondary shrink-0"
            />
          </label>
          <label className="flex items-center justify-between gap-4 p-3 rounded-md bg-surface border border-outline-variant/50 cursor-pointer">
            <span className="font-body text-body-md text-on-surface">
              Block Unverified IP Ranges on Decryption
            </span>
            <input
              type="checkbox"
              checked={taPolicy.blockUnverifiedIpRanges}
              onChange={(e) => {
                updateTaPolicy({ blockUnverifiedIpRanges: e.target.checked });
                showToast('Updated IP verification policy.');
              }}
              className="w-4 h-4 rounded accent-secondary shrink-0"
            />
          </label>
          <div className="flex items-center justify-between gap-4 p-3 rounded-md bg-surface border border-outline-variant/50">
            <span className="font-body text-body-md text-on-surface">
              Escalate Alert After Failed Attempts
            </span>
            <select
              value={taPolicy.alertAfterFailedAttempts}
              onChange={(e) => {
                updateTaPolicy({ alertAfterFailedAttempts: Number(e.target.value) });
                showToast('Updated failed-attempt alert threshold.');
              }}
              className="rounded-md border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-body-md"
            >
              <option value={2}>2 attempts</option>
              <option value={3}>3 attempts</option>
              <option value={5}>5 attempts</option>
            </select>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <h2 className="font-title text-title-lg font-semibold text-on-surface">
            Verify Demo Users
          </h2>
          <ul className="divide-y divide-outline-variant/40 text-body-md">
            {users.map((u) => (
              <li key={u.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-on-surface truncate">
                    {u.name} <span className="font-mono text-[11px] text-on-surface-variant">({u.id})</span>
                  </p>
                  <p className="text-[12px] text-on-surface-variant truncate">{u.organization}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusTag
                    label={u.status}
                    tone={
                      u.status === 'Verified'
                        ? 'success'
                        : u.status === 'Pending TA'
                        ? 'warning'
                        : 'error'
                    }
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = u.status === 'Verified' ? 'Suspended' : 'Verified';
                      updateUserStatus(u.id, next);
                      showToast(`${u.name} set to ${next}`);
                    }}
                    className="px-2.5 py-1 rounded-md border border-outline-variant text-label-md font-medium hover:bg-surface-container-low"
                  >
                    {u.status === 'Verified' ? 'Suspend' : 'Verify'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Authorization History */}
      <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
        <h2 className="font-title text-title-lg font-semibold text-on-surface">
          Authorization History
        </h2>
        <ul className="divide-y divide-outline-variant/40 text-body-md">
          {authHistory.slice(0, 6).map((entry) => (
            <li key={entry.id} className="py-2.5 flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-on-surface">{entry.details}</p>
                <p className="text-on-surface-variant">
                  {entry.actor} · {entry.type}
                </p>
              </div>
              <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums shrink-0">
                {entry.time}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
