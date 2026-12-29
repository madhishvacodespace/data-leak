import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';

export function SettingsPage() {
  const { settings, users, updateSettings, resetDemoData, openModal, showToast } = useVault();

  const handleSave = () => {
    showToast('Settings saved to LocalStorage.', 'success');
  };

  const handleReset = () => {
    openModal({
      title: 'Reset Demonstration Data?',
      confirmLabel: 'Reset Data',
      isDestructive: true,
      content: (
        <p>
          Restore all 8 sample files, 5 users, 4 access requests, 5 permissions, 10 activity logs,
          3 security alerts, and clear IndexedDB demo blobs?
        </p>
      ),
      onConfirm: () => resetDemoData(),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      <div className="flex flex-col gap-6">
        {/* General Settings */}
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <h2 className="font-title text-title-lg font-semibold text-on-surface">
            General Settings
          </h2>
          <div>
            <label
              htmlFor="org-name"
              className="block font-label text-label-md font-medium text-on-surface-variant mb-1"
            >
              Organization / Lab Name
            </label>
            <input
              id="org-name"
              type="text"
              value={settings.organizationName}
              onChange={(e) => updateSettings({ organizationName: e.target.value })}
              className="w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md text-on-surface"
            />
          </div>
          <div>
            <label
              htmlFor="demo-user-default"
              className="block font-label text-label-md font-medium text-on-surface-variant mb-1"
            >
              Default Demo Data User
            </label>
            <select
              id="demo-user-default"
              value={settings.demoUserName}
              onChange={(e) => updateSettings({ demoUserName: e.target.value })}
              className="w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md text-on-surface"
            >
              {users.map((u) => (
                <option key={u.id} value={u.name}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Storage & Encryption Preferences */}
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <h2 className="font-title text-title-lg font-semibold text-on-surface">
            Storage &amp; Encryption Preferences
          </h2>
          <div>
            <label
              htmlFor="quota-gb"
              className="block font-label text-label-md font-medium text-on-surface-variant mb-1"
            >
              Simulated Storage Quota (GB)
            </label>
            <select
              id="quota-gb"
              value={settings.storageQuotaGb}
              onChange={(e) => updateSettings({ storageQuotaGb: Number(e.target.value) })}
              className="w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md text-on-surface"
            >
              <option value={1}>1 GB (Demo Default)</option>
              <option value={5}>5 GB</option>
              <option value={10}>10 GB</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="default-key-length"
              className="block font-label text-label-md font-medium text-on-surface-variant mb-1"
            >
              Default RSA Key Length
            </label>
            <select
              id="default-key-length"
              value={settings.defaultKeyLength}
              onChange={(e) =>
                updateSettings({ defaultKeyLength: Number(e.target.value) as 2048 | 4096 })
              }
              className="w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md text-on-surface"
            >
              <option value={2048}>RSA-2048 (Recommended)</option>
              <option value={4096}>RSA-4096 (High Security)</option>
            </select>
          </div>
          <label className="flex items-center justify-between gap-4 p-3 rounded-md bg-surface border border-outline-variant/50 cursor-pointer">
            <span className="font-body text-body-md text-on-surface">
              Enforce Encryption Before Upload
            </span>
            <input
              type="checkbox"
              checked={settings.enforceEncryptionBeforeUpload}
              onChange={(e) => updateSettings({ enforceEncryptionBeforeUpload: e.target.checked })}
              className="w-4 h-4 rounded accent-secondary shrink-0"
            />
          </label>
          <label className="flex items-center justify-between gap-4 p-3 rounded-md bg-surface border border-outline-variant/50 cursor-pointer">
            <span className="font-body text-body-md text-on-surface">
              Auto-Log SHA-256 Integrity Digests
            </span>
            <input
              type="checkbox"
              checked={settings.autoLogIntegrityDigest}
              onChange={(e) => updateSettings({ autoLogIntegrityDigest: e.target.checked })}
              className="w-4 h-4 rounded accent-secondary shrink-0"
            />
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {/* Notification Preferences */}
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4">
          <h2 className="font-title text-title-lg font-semibold text-on-surface">
            Notification Preferences
          </h2>
          <label className="flex items-center justify-between gap-4 p-3 rounded-md bg-surface border border-outline-variant/50 cursor-pointer">
            <span className="font-body text-body-md text-on-surface">
              Alert on Suspicious Decryption Attempts
            </span>
            <input
              type="checkbox"
              checked={settings.emailAlertsOnSuspiciousDecrypt}
              onChange={(e) =>
                updateSettings({ emailAlertsOnSuspiciousDecrypt: e.target.checked })
              }
              className="w-4 h-4 rounded accent-secondary shrink-0"
            />
          </label>
          <label className="flex items-center justify-between gap-4 p-3 rounded-md bg-surface border border-outline-variant/50 cursor-pointer">
            <span className="font-body text-body-md text-on-surface">
              Show In-App Security Banners
            </span>
            <input
              type="checkbox"
              checked={settings.inAppSecurityBanners}
              onChange={(e) => updateSettings({ inAppSecurityBanners: e.target.checked })}
              className="w-4 h-4 rounded accent-secondary shrink-0"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-md border border-outline-variant text-on-surface font-label text-label-md font-medium hover:bg-surface-container-low"
            >
              Reset Demo Data
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-md bg-secondary text-on-secondary font-label text-label-lg font-medium hover:bg-primary transition-colors"
            >
              Save Preferences
            </button>
          </div>
        </div>

        {/* Application Information */}
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-3">
          <h2 className="font-title text-title-lg font-semibold text-on-surface">
            Application Information
          </h2>
          <div className="flex justify-between py-2 border-b border-outline-variant/40 text-body-md">
            <span className="text-on-surface-variant">Application</span>
            <span className="font-medium text-on-surface">SecureVault</span>
          </div>
          <div className="flex justify-between py-2 border-b border-outline-variant/40 text-body-md">
            <span className="text-on-surface-variant">Version</span>
            <span className="font-mono text-mono-sm text-on-surface">v2.5.0-demo</span>
          </div>
          <div className="flex justify-between py-2 border-b border-outline-variant/40 text-body-md">
            <span className="text-on-surface-variant">Crypto Engine</span>
            <span className="font-mono text-mono-sm text-on-surface">
              Hybrid AES-256-GCM + RSA-OAEP
            </span>
          </div>
          <div className="flex justify-between py-2 border-b border-outline-variant/40 text-body-md">
            <span className="text-on-surface-variant">Demo Persistence</span>
            <span className="font-mono text-mono-sm text-on-surface">LocalStorage + IndexedDB</span>
          </div>
          <div className="flex justify-between items-center py-2 text-body-md">
            <span className="text-on-surface-variant">Mode</span>
            <StatusTag label="College Demonstration" tone="tertiary" />
          </div>
          <p className="text-[12px] text-on-surface-variant pt-1">
            Built for educational demonstration of RSA encryption, access control, and data leakage
            monitoring. Do not use browser-only storage for production secrets.
          </p>
        </div>
      </div>
    </div>
  );
}
