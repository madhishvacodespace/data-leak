import { useState } from 'react';
import { Plus } from 'lucide-react';
import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';
import type { AccessRequestRecord, PermissionType } from '../types/vault';

export function RequestsPage() {
  const {
    requests,
    files,
    users,
    createAccessRequest,
    updateRequestStatus,
    openModal,
    showToast,
  } = useVault();

  const [formOpen, setFormOpen] = useState(false);
  const [reqUser, setReqUser] = useState(users[0]?.name ?? 'Marcus Chen');
  const [reqFile, setReqFile] = useState(files[0]?.name ?? 'Employee_Records.pdf');
  const [reqPermission, setReqPermission] = useState<PermissionType>('Download');
  const [reqPurpose, setReqPurpose] = useState('');

  const handleSubmit = () => {
    if (!reqPurpose.trim()) {
      showToast('Please enter a brief purpose for the request.', 'error');
      return;
    }
    createAccessRequest({
      user: reqUser,
      file: reqFile,
      purpose: reqPurpose.trim(),
      requestedPermission: reqPermission,
    });
    setReqPurpose('');
    setFormOpen(false);
    showToast(`Submitted access request for ${reqFile}`, 'success');
  };

  const handleViewDetails = (req: AccessRequestRecord) => {
    openModal({
      title: `Request ${req.id}`,
      confirmLabel: 'Close',
      hideCancel: true,
      content: (
        <div className="flex flex-col gap-2.5 text-on-surface">
          <div className="flex justify-between border-b border-outline-variant/40 pb-2">
            <span className="text-on-surface-variant">Requester</span>
            <span className="font-medium">{req.user}</span>
          </div>
          <div className="flex justify-between border-b border-outline-variant/40 pb-2">
            <span className="text-on-surface-variant">Requested File</span>
            <span className="font-medium">{req.file}</span>
          </div>
          <div className="flex justify-between border-b border-outline-variant/40 pb-2">
            <span className="text-on-surface-variant">Permission</span>
            <span>{req.requestedPermission}</span>
          </div>
          <div className="flex justify-between border-b border-outline-variant/40 pb-2">
            <span className="text-on-surface-variant">Date</span>
            <span className="font-mono text-mono-sm">{req.date}</span>
          </div>
          <div className="flex justify-between border-b border-outline-variant/40 pb-2">
            <span className="text-on-surface-variant">Status</span>
            <span>{req.status}</span>
          </div>
          <div>
            <span className="text-on-surface-variant text-label-md">Purpose</span>
            <p className="mt-1">{req.purpose}</p>
          </div>
        </div>
      ),
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="font-body text-body-md text-on-surface-variant">
          Create new file access requests or review pending authorization requests.
        </p>
        <button
          type="button"
          onClick={() => setFormOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-secondary text-on-secondary hover:bg-primary font-label text-label-lg font-medium transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Access Request</span>
        </button>
      </div>

      {formOpen && (
        <div className="bg-surface-container-lowest border border-secondary/40 rounded-md p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block font-label text-label-md font-medium text-on-surface-variant mb-1">
              User
            </label>
            <select
              value={reqUser}
              onChange={(e) => setReqUser(e.target.value)}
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
              File
            </label>
            <select
              value={reqFile}
              onChange={(e) => setReqFile(e.target.value)}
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
              Permission
            </label>
            <select
              value={reqPermission}
              onChange={(e) => setReqPermission(e.target.value as PermissionType)}
              className="w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md text-on-surface"
            >
              <option value="View">View</option>
              <option value="Download">Download</option>
              <option value="Full Access">Full Access</option>
            </select>
          </div>
          <div>
            <label className="block font-label text-label-md font-medium text-on-surface-variant mb-1">
              Purpose
            </label>
            <input
              type="text"
              value={reqPurpose}
              onChange={(e) => setReqPurpose(e.target.value)}
              placeholder="Reason for access..."
              className="w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md text-on-surface"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSubmit}
              className="flex-1 px-4 py-2 rounded-md bg-secondary text-on-secondary font-label text-label-lg font-medium hover:bg-primary"
            >
              Submit
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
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
                Request ID
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                User Name
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Requested File
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Permission
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Request Date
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
            {requests.map((req) => (
              <tr key={req.id} className="hover:bg-surface-container-low/50 transition-colors">
                <td className="px-4 py-3 font-mono text-mono-sm whitespace-nowrap">{req.id}</td>
                <td className="px-4 py-3 font-medium text-on-surface whitespace-nowrap">
                  {req.user}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">{req.file}</td>
                <td className="px-4 py-3 whitespace-nowrap">{req.requestedPermission}</td>
                <td className="px-4 py-3 font-mono text-mono-sm tabular-nums whitespace-nowrap">
                  {req.date}
                </td>
                <td className="px-4 py-3">
                  <StatusTag
                    label={req.status}
                    tone={
                      req.status === 'Approved'
                        ? 'success'
                        : req.status === 'Rejected'
                        ? 'error'
                        : 'warning'
                    }
                  />
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                  <button
                    type="button"
                    onClick={() => handleViewDetails(req)}
                    className="px-2.5 py-1 rounded-md border border-outline-variant text-label-md font-medium hover:bg-surface-container-low"
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    disabled={req.status === 'Approved'}
                    onClick={() => {
                      updateRequestStatus(req.id, 'Approved');
                      showToast(`Approved ${req.id}`, 'success');
                    }}
                    className="px-2.5 py-1 rounded-md bg-success text-on-success text-label-md font-medium hover:opacity-90 disabled:opacity-40"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={req.status === 'Rejected'}
                    onClick={() => {
                      updateRequestStatus(req.id, 'Rejected');
                      showToast(`Rejected ${req.id}`);
                    }}
                    className="px-2.5 py-1 rounded-md bg-error text-on-error text-label-md font-medium hover:opacity-90 disabled:opacity-40"
                  >
                    Reject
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
