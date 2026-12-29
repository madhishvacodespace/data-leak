import { AlertTriangle, Info } from 'lucide-react';
import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';
import type { LeakageEventRecord } from '../types/vault';

export function LeakagePage() {
  const { leakageEvents, resolveLeakageEvent, raiseLeakageAlert, openModal, showToast } =
    useVault();

  const openAlerts = leakageEvents.filter((e) => e.status !== 'Resolved');
  const highSeverity = leakageEvents.filter((e) => e.severity === 'High' && e.status !== 'Resolved');

  const handleInspect = (evt: LeakageEventRecord) => {
    openModal({
      title: evt.alertType,
      confirmLabel: evt.status === 'Resolved' ? 'Close' : 'Mark Resolved',
      hideCancel: evt.status === 'Resolved',
      content: (
        <div className="flex flex-col gap-2.5 text-on-surface">
          <p className="text-on-surface-variant">{evt.description}</p>
          <div className="flex justify-between border-t border-outline-variant/40 pt-2">
            <span className="text-on-surface-variant">Source</span>
            <span className="font-mono text-mono-sm">{evt.source}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Target</span>
            <span className="font-mono text-mono-sm">{evt.target}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Date</span>
            <span className="font-mono text-mono-sm">{evt.date}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Severity / Status</span>
            <span className="font-medium">
              {evt.severity} · {evt.status}
            </span>
          </div>
        </div>
      ),
      onConfirm:
        evt.status === 'Resolved'
          ? undefined
          : () => {
              resolveLeakageEvent(evt.id, 'Resolved');
              showToast(`Alert ${evt.id} marked as resolved`, 'success');
            },
    });
  };

  const handleSimulateAlert = () => {
    raiseLeakageAlert(
      'Unauthorized Download Attempt',
      'Simulated unverified download request intercepted on Employee_Records.pdf.',
      'Demo Test Runner',
      'Employee_Records.pdf',
      'High'
    );
    showToast('Simulated security alert logged.', 'error');
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-surface-container-low border border-outline-variant/60 rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-body-md text-on-surface-variant">
        <div className="flex items-start gap-2.5">
          <Info className="w-5 h-5 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Rule-based monitoring tracks demo access denials, revoked permission attempts, and
            repeated failures. It demonstrates basic concepts and does not detect every real-world
            data leakage attack.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSimulateAlert}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-error/40 text-error font-label text-label-md font-medium hover:bg-error-container/30 whitespace-nowrap shrink-0"
        >
          <AlertTriangle className="w-4 h-4" aria-hidden="true" />
          <span>Simulate Alert</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-label-md font-medium text-on-surface-variant">
            Total Tracked Alerts
          </span>
          <p className="font-headline text-headline-lg text-on-surface tabular-nums mt-1">
            {leakageEvents.length}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-label-md font-medium text-on-surface-variant">
            Open Alerts
          </span>
          <p className="font-headline text-headline-lg text-warning tabular-nums mt-1">
            {openAlerts.length}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-label-md font-medium text-on-surface-variant">
            High Severity Open
          </span>
          <p className="font-headline text-headline-lg text-error tabular-nums mt-1">
            {highSeverity.length}
          </p>
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container-low border-b border-outline-variant/60">
            <tr>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Alert Type
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Description
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Date
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Severity
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Status
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/40">
            {leakageEvents.map((evt) => (
              <tr key={evt.id} className="hover:bg-surface-container-low/50 transition-colors">
                <td className="px-4 py-3 font-medium text-on-surface whitespace-nowrap">
                  {evt.alertType}
                </td>
                <td className="px-4 py-3 text-on-surface-variant max-w-sm">
                  {evt.description}
                </td>
                <td className="px-4 py-3 font-mono text-mono-sm tabular-nums whitespace-nowrap">
                  {evt.date}
                </td>
                <td className="px-4 py-3">
                  <StatusTag
                    label={evt.severity}
                    tone={
                      evt.severity === 'High'
                        ? 'error'
                        : evt.severity === 'Medium'
                        ? 'warning'
                        : 'success'
                    }
                  />
                </td>
                <td className="px-4 py-3">
                  <StatusTag
                    label={evt.status}
                    tone={
                      evt.status === 'Resolved'
                        ? 'success'
                        : evt.status === 'Under Review'
                        ? 'warning'
                        : 'error'
                    }
                  />
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleInspect(evt)}
                    className="px-2.5 py-1 rounded-md border border-outline-variant text-label-md font-medium text-on-surface hover:bg-surface-container-low"
                  >
                    {evt.status === 'Resolved' ? 'View' : 'Inspect'}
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
