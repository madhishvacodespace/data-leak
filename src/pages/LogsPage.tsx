import { useState } from 'react';
import { Download } from 'lucide-react';
import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';
import { triggerTextDownload } from '../lib/crypto';

const ACTIVITY_TYPES = [
  'all',
  'File Upload',
  'File Encryption',
  'File Decryption',
  'Key Generation',
  'Access Request',
  'Access Approval',
  'Access Rejection',
  'Permission Revocation',
  'File Download',
  'Security Alert',
  'Policy Update',
];

export function LogsPage() {
  const { logs, showToast } = useVault();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  const filteredLogs = logs.filter((entry) => {
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      entry.details.toLowerCase().includes(q) ||
      entry.actor.toLowerCase().includes(q) ||
      entry.type.toLowerCase().includes(q);
    const matchT = typeFilter === 'all' || entry.type === typeFilter;
    const matchD = !dateFilter || entry.dateIso === dateFilter;
    return matchQ && matchT && matchD;
  });

  const handleExportCsv = () => {
    const header = 'Timestamp,Activity Type,Actor,Details';
    const rows = filteredLogs.map(
      (l) => `"${l.time}","${l.type}","${l.actor}","${l.details.replace(/"/g, '""')}"`
    );
    triggerTextDownload('securevault-activity-logs.csv', [header, ...rows].join('\n'), 'text/csv');
    showToast('Exported activity logs CSV', 'success');
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search logs..."
            className="w-64 rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface focus:border-secondary focus:outline-none"
          />
          <select
            aria-label="Filter activity type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface focus:border-secondary focus:outline-none"
          >
            {ACTIVITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === 'all' ? 'All Activity Types' : t}
              </option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Filter by date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface tabular-nums focus:border-secondary focus:outline-none"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="font-label text-label-md text-secondary hover:underline"
            >
              Clear date
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-label-md font-medium hover:bg-surface-container-low"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container-low border-b border-outline-variant/60">
            <tr>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Timestamp
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Activity Type
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Actor
              </th>
              <th className="px-4 py-3 font-label text-label-md font-semibold text-on-surface-variant">
                Details
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/40">
            {filteredLogs.length > 0 ? (
              filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="px-4 py-3 font-mono text-mono-sm tabular-nums whitespace-nowrap">
                    {log.time}
                  </td>
                  <td className="px-4 py-3">
                    <StatusTag
                      label={log.type}
                      tone={
                        log.type === 'Security Alert'
                          ? 'error'
                          : log.type === 'File Encryption' || log.type === 'Access Approval'
                          ? 'success'
                          : log.type === 'Access Rejection' || log.type === 'Permission Revocation'
                          ? 'warning'
                          : 'neutral'
                      }
                    />
                  </td>
                  <td className="px-4 py-3 font-medium text-on-surface whitespace-nowrap">
                    {log.actor}
                  </td>
                  <td className="px-4 py-3 text-on-surface-variant">{log.details}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-on-surface-variant">
                  No activity logs match your current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
