import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Modal } from './components/Modal';
import { Sidebar } from './components/Sidebar';
import { Toast } from './components/Toast';
import { TopBar } from './components/TopBar';
import { VaultProvider } from './context/VaultContext';
import { AccessControlPage } from './pages/AccessControlPage';
import { AuthorityPage } from './pages/AuthorityPage';
import { CloudStoragePage } from './pages/CloudStoragePage';
import { DashboardPage } from './pages/DashboardPage';
import { DownloadsPage } from './pages/DownloadsPage';
import { EncryptionPage } from './pages/EncryptionPage';
import { FilesPage } from './pages/FilesPage';
import { KeysPage } from './pages/KeysPage';
import { LeakagePage } from './pages/LeakagePage';
import { LogsPage } from './pages/LogsPage';
import { OwnerPage } from './pages/OwnerPage';
import { ReportsPage } from './pages/ReportsPage';
import { RequestsPage } from './pages/RequestsPage';
import { SettingsPage } from './pages/SettingsPage';
import { UploadPage } from './pages/UploadPage';
import { UsersPage } from './pages/UsersPage';

function VaultLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex w-full bg-surface text-on-surface relative">
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          sidebarCollapsed={sidebarCollapsed}
          onToggleDesktopSidebar={() => setSidebarCollapsed((c) => !c)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 pb-20 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/files" element={<FilesPage />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/encryption" element={<EncryptionPage />} />
            <Route path="/owner" element={<OwnerPage />} />
            <Route path="/access-control" element={<AccessControlPage />} />
            <Route path="/keys" element={<KeysPage />} />
            <Route path="/requests" element={<RequestsPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/downloads" element={<DownloadsPage />} />
            <Route path="/authority" element={<AuthorityPage />} />
            <Route path="/cloud" element={<CloudStoragePage />} />
            <Route path="/leakage" element={<LeakagePage />} />
            <Route path="/logs" element={<LogsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      <Modal />
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <VaultProvider>
        <VaultLayout />
      </VaultProvider>
    </BrowserRouter>
  );
}
