import {
  CloudCheck,
  Clock,
  FileText,
  Lock,
  Share2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';
import { formatBytes } from '../lib/crypto';

export function DashboardPage() {
  const {
    files,
    accessGrants,
    requests,
    keys,
    leakageEvents,
    logs,
    role,
    settings,
    setActivePage,
  } = useVault();

  // All KPIs computed strictly from live application data
  const totalFilesCount = files.length;
  const encryptedFilesCount = files.filter((f) => f.encryption === 'Encrypted').length;
  const unencryptedCount = Math.max(0, totalFilesCount - encryptedFilesCount);
  const encRatio =
    totalFilesCount > 0 ? ((encryptedFilesCount / totalFilesCount) * 100).toFixed(1) : '0.0';

  const sharedFileNames = new Set(
    accessGrants.filter((g) => g.status === 'Active').map((g) => g.file)
  );
  const sharedFilesCount = sharedFileNames.size;
  const pendingRequestsCount = requests.filter((r) => r.status === 'Pending').length;
  const totalBytes = files.reduce((sum, f) => sum + (f.sizeBytes || 0), 0);
  const storageUsedLabel = formatBytes(totalBytes);
  const activeAlerts = leakageEvents.filter((e) => e.status !== 'Resolved');
  const highRiskCount = activeAlerts.filter((e) => e.severity === 'High').length;
  const activeKeysCount = keys.filter((k) => k.status === 'Active').length;

  // Dynamic storage chart grouped by file type
  const typeTotals: Record<string, { type: string; encryptedMb: number; plainMb: number }> = {};
  for (const f of files) {
    const mb = Number(((f.sizeBytes || 0) / (1024 * 1024)).toFixed(2));
    if (!typeTotals[f.type]) {
      typeTotals[f.type] = { type: f.type, encryptedMb: 0, plainMb: 0 };
    }
    if (f.encryption === 'Encrypted') {
      typeTotals[f.type].encryptedMb = Number((typeTotals[f.type].encryptedMb + mb).toFixed(2));
    } else {
      typeTotals[f.type].plainMb = Number((typeTotals[f.type].plainMb + mb).toFixed(2));
    }
  }
  const storageChartData = Object.values(typeTotals);

  const donutData = [
    { name: 'Encrypted', value: encryptedFilesCount, color: '#1D4ED8' },
    { name: 'Unencrypted', value: unencryptedCount, color: '#06B6D4' },
  ];

  const roleQuickAction =
    role === 'Data User'
      ? { label: 'Open Secure Downloads', page: 'downloads' as const, note: `Viewing as ${settings.demoUserName} (demo Data User). Download permissions are verified before access.` }
      : role === 'Trusted Authority'
      ? { label: 'Review Requests', page: 'authority' as const, note: 'Verify demo users, approve or reject pending requests, and manage access policies.' }
      : role === 'Cloud Service Provider'
      ? { label: 'Inspect Cloud Storage', page: 'cloud' as const, note: 'Simulated cloud service provider view displaying stored metadata and storage allocations.' }
      : { label: 'Upload & Encrypt Files', page: 'upload' as const, note: 'Manage owned files, RSA key pairs, sharing permissions, and monitor security alerts.' };

  return (
    <div className="flex flex-col gap-6">
      {/* Role Context Strip */}
      <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="text-body-md text-on-surface-variant">
          <span className="font-semibold text-on-surface">{role} View</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>{roleQuickAction.note}</span>
        </div>
        <button
          type="button"
          onClick={() => setActivePage(roleQuickAction.page)}
          className="px-3.5 py-1.5 rounded-md bg-secondary text-on-secondary font-label text-label-md font-medium hover:bg-primary transition-colors whitespace-nowrap shrink-0"
        >
          {roleQuickAction.label}
        </button>
      </div>

      {/* 6 Statistic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 items-stretch">
        <article className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md font-medium text-on-surface-variant">
              Total Files
            </span>
            <span className="w-8 h-8 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div>
            <p className="font-headline text-headline-lg text-on-surface tabular-nums">
              {totalFilesCount}
            </p>
            <p className="font-label text-[11px] font-semibold text-on-surface-variant mt-1">
              In demo vault
            </p>
          </div>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md font-medium text-on-surface-variant">
              Encrypted Files
            </span>
            <span className="w-8 h-8 rounded-md bg-tertiary-container text-on-tertiary-container flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div>
            <p className="font-headline text-headline-lg text-on-surface tabular-nums">
              {encryptedFilesCount}
            </p>
            <p className="font-label text-[11px] font-semibold text-tertiary mt-1 tabular-nums">
              {encRatio}% protected
            </p>
          </div>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md font-medium text-on-surface-variant">
              Shared Files
            </span>
            <span className="w-8 h-8 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div>
            <p className="font-headline text-headline-lg text-on-surface tabular-nums">
              {sharedFilesCount}
            </p>
            <p className="font-label text-[11px] font-semibold text-on-surface-variant mt-1">
              Active grants
            </p>
          </div>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md font-medium text-on-surface-variant">
              Pending Requests
            </span>
            <span className="w-8 h-8 rounded-md bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div>
            <p className="font-headline text-headline-lg text-on-surface tabular-nums">
              {pendingRequestsCount}
            </p>
            <p className="font-label text-[11px] font-semibold text-warning mt-1">
              Awaiting review
            </p>
          </div>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md font-medium text-on-surface-variant">
              Storage Used
            </span>
            <span className="w-8 h-8 rounded-md bg-surface-container text-on-surface flex items-center justify-center shrink-0">
              <CloudCheck className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">
              {storageUsedLabel}
            </p>
            <p className="font-label text-[11px] font-semibold text-on-surface-variant mt-1 tabular-nums">
              of {settings.storageQuotaGb} GB quota
            </p>
          </div>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md font-medium text-on-surface-variant">
              Security Alerts
            </span>
            <span className="w-8 h-8 rounded-md bg-error-container text-on-error-container flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div>
            <p className="font-headline text-headline-lg text-on-surface tabular-nums">
              {activeAlerts.length}
            </p>
            <p className="font-label text-[11px] font-semibold text-error mt-1">
              {highRiskCount} high severity
            </p>
          </div>
        </article>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* File Storage Chart */}
        <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-title text-title-lg font-semibold text-on-surface">
                File Storage Chart
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Live encrypted vs. unencrypted storage volume by file type (MB)
              </p>
            </div>
            <StatusTag label="Hybrid RSA-OAEP + AES-256" tone="tertiary" />
          </div>

          <div className="w-full h-52 pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={storageChartData}
                barGap={6}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid vertical={false} stroke="#E5EEFF" />
                <XAxis
                  dataKey="type"
                  axisLine={{ stroke: '#C6C6CD' }}
                  tickLine={false}
                  tick={{ fill: '#45464D', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#45464D', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: '#EFF4FF' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#C6C6CD',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="encryptedMb"
                  name="Encrypted (MB)"
                  fill="#1D4ED8"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
                <Bar
                  dataKey="plainMb"
                  name="Unencrypted (MB)"
                  fill="#06B6D4"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-label-md text-on-surface-variant">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm bg-secondary" />
              Encrypted Volume (MB)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm bg-cyan-accent" />
              Unencrypted Volume (MB)
            </span>
          </div>
        </div>

        {/* Encryption Statistics & Security Overview */}
        <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              Encryption Statistics
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Distribution across cryptographic states
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-36 h-36 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={58}
                    startAngle={90}
                    endAngle={-270}
                    strokeWidth={0}
                  >
                    {donutData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#C6C6CD',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="font-title text-[16px] font-semibold text-on-surface tabular-nums">
                  {encRatio}%
                </span>
              </div>
            </div>

            <div className="flex-1 w-full flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-on-surface">Encrypted Files</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {encryptedFilesCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-on-surface">Unencrypted Files</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {unencryptedCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-on-surface">Active RSA Keys</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {activeKeysCount}
                </span>
              </div>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-md border flex items-center justify-between gap-3 ${
              highRiskCount > 0
                ? 'bg-warning-container/45 border-warning/25'
                : 'bg-success-container/50 border-success/20'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck
                className={`w-5 h-5 shrink-0 ${highRiskCount > 0 ? 'text-warning' : 'text-success'}`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-label text-label-lg font-semibold text-on-surface">
                  Security Overview: Monitoring Active
                </p>
                <p className="font-body text-body-md text-on-surface-variant truncate">
                  {activeAlerts.length} open alert{activeAlerts.length === 1 ? '' : 's'} tracked by rule-based monitor.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('leakage')}
              className="shrink-0 px-3 py-1.5 rounded-md bg-surface-container-lowest text-on-surface font-label text-label-md font-medium border border-outline-variant hover:bg-surface-container-low"
            >
              Inspect
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              Recent Activities
            </h2>
            <button
              type="button"
              onClick={() => setActivePage('logs')}
              className="font-label text-label-md font-medium text-secondary hover:underline whitespace-nowrap"
            >
              View All
            </button>
          </div>
          <ul className="divide-y divide-outline-variant/40">
            {logs.slice(0, 4).map((log) => (
              <li key={log.id} className="py-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-body text-body-md font-medium text-on-surface truncate">
                    {log.details}
                  </p>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {log.actor} · {log.type}
                  </p>
                </div>
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums shrink-0">
                  {log.time.split(' ').pop()}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              Recent Access Requests
            </h2>
            <button
              type="button"
              onClick={() => setActivePage('requests')}
              className="shrink-0 whitespace-nowrap font-label text-label-md font-medium text-secondary hover:underline"
            >
              Review All
            </button>
          </div>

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
                    File Name
                  </th>
                  <th className="px-3 py-2.5 font-label text-label-md font-semibold text-on-surface-variant">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40">
                {requests.slice(0, 4).map((req) => (
                  <tr key={req.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="px-3 py-2.5 font-mono text-mono-sm whitespace-nowrap">
                      {req.id}
                    </td>
                    <td className="px-3 py-2.5 font-body text-body-md text-on-surface-variant whitespace-nowrap">
                      {req.user}
                    </td>
                    <td className="px-3 py-2.5 font-body text-body-md font-medium text-on-surface whitespace-nowrap">
                      {req.file}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusTag
                        label={req.status}
                        tone={
                          req.status === 'Approved'
                            ? 'success'
                            : req.status === 'Pending'
                            ? 'warning'
                            : 'error'
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
