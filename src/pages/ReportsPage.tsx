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
import { useVault } from '../context/VaultContext';

export function ReportsPage() {
  const { files, requests, downloadHistory, leakageEvents, logs } = useVault();

  const totalFiles = files.length;
  const encryptedFiles = files.filter((f) => f.encryption === 'Encrypted').length;
  const encRate = totalFiles > 0 ? ((encryptedFiles / totalFiles) * 100).toFixed(1) : '0.0';
  const authorizedDownloads = downloadHistory.filter((d) => d.status === 'Authorized').length;
  const deniedDownloads = downloadHistory.filter((d) => d.status === 'Denied').length;

  const requestChartData = [
    {
      name: 'Pending',
      count: requests.filter((r) => r.status === 'Pending').length,
      color: '#D97706',
    },
    {
      name: 'Approved',
      count: requests.filter((r) => r.status === 'Approved').length,
      color: '#006E2D',
    },
    {
      name: 'Rejected',
      count: requests.filter((r) => r.status === 'Rejected').length,
      color: '#BF0715',
    },
  ];

  const activityBreakdown = [
    { category: 'Uploads', count: logs.filter((l) => l.type === 'File Upload').length },
    { category: 'Encryptions', count: logs.filter((l) => l.type === 'File Encryption').length },
    { category: 'Decryptions', count: logs.filter((l) => l.type === 'File Decryption').length },
    { category: 'Downloads', count: logs.filter((l) => l.type === 'File Download').length },
    { category: 'Alerts', count: logs.filter((l) => l.type === 'Security Alert').length },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-[11px] font-semibold text-on-surface-variant">
            Total Files Report
          </span>
          <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
            {totalFiles}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-[11px] font-semibold text-on-surface-variant">
            Encryption Report
          </span>
          <p className="font-headline text-headline-md text-tertiary tabular-nums mt-1">
            {encRate}%
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-[11px] font-semibold text-on-surface-variant">
            Access Request Report
          </span>
          <p className="font-headline text-headline-md text-secondary tabular-nums mt-1">
            {requests.length}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-[11px] font-semibold text-on-surface-variant">
            Download Report
          </span>
          <p className="font-headline text-headline-md text-success tabular-nums mt-1">
            {authorizedDownloads} OK / {deniedDownloads} No
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-4 shadow-sm">
          <span className="font-label text-[11px] font-semibold text-on-surface-variant">
            Security Activity
          </span>
          <p className="font-headline text-headline-md text-error tabular-nums mt-1">
            {leakageEvents.length} alerts
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div>
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              Security Activity Breakdown
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Live event counts derived from Activity Logs
            </p>
          </div>
          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityBreakdown} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#E5EEFF" />
                <XAxis
                  dataKey="category"
                  axisLine={{ stroke: '#C6C6CD' }}
                  tickLine={false}
                  tick={{ fill: '#45464D', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#45464D', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#C6C6CD',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Events" fill="#1D4ED8" radius={[4, 4, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div>
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              Access Request Status
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Distribution of pending, approved, and rejected requests
            </p>
          </div>
          <div className="w-full h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={requestChartData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={2}
                >
                  {requestChartData.map((entry) => (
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
          </div>
          <div className="flex flex-wrap justify-center gap-4 text-label-md text-on-surface-variant">
            {requestChartData.map((d) => (
              <span key={d.name} className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                {d.name}: {d.count}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
