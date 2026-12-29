import type { ComponentType } from 'react';
import {
  BarChart3,
  Clock,
  Cloud,
  CloudUpload,
  Download,
  FolderOpen,
  Gavel,
  KeyRound,
  LayoutDashboard,
  Lock,
  ScrollText,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useVault } from '../context/VaultContext';
import type { PageId } from '../types/vault';

interface NavItem {
  id: PageId;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

const NAV_GROUPS: { section: string; items: NavItem[] }[] = [
  {
    section: 'Core',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'files', label: 'File Management', icon: FolderOpen },
      { id: 'upload', label: 'Upload Files', icon: CloudUpload },
      { id: 'encryption', label: 'RSA Encryption', icon: Lock },
    ],
  },
  {
    section: 'Roles & Access',
    items: [
      { id: 'owner', label: 'Data Owner', icon: UserCog },
      { id: 'access-control', label: 'Access Control', icon: ShieldCheck },
      { id: 'keys', label: 'Key Management', icon: KeyRound },
      { id: 'requests', label: 'Access Requests', icon: Clock },
      { id: 'users', label: 'Data Users', icon: Users },
      { id: 'downloads', label: 'Secure Downloads', icon: Download },
    ],
  },
  {
    section: 'Authority & Cloud',
    items: [
      { id: 'authority', label: 'Trusted Authority', icon: Gavel },
      { id: 'cloud', label: 'Cloud Storage', icon: Cloud },
    ],
  },
  {
    section: 'Security & Audit',
    items: [
      { id: 'leakage', label: 'Leakage Monitoring', icon: ShieldAlert },
      { id: 'logs', label: 'Activity Logs', icon: ScrollText },
      { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ collapsed, mobileOpen, onCloseMobile }: SidebarProps) {
  const { activePage, setActivePage } = useVault();

  const handleSelect = (id: PageId) => {
    setActivePage(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-scrim/50 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Application Sidebar"
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen bg-primary text-on-primary flex flex-col shrink-0 border-r border-primary-container transition-all duration-200 ease-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed ? 'lg:w-[72px]' : 'w-64'}`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-primary-container shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-3 overflow-hidden text-left"
          >
            <div className="w-9 h-9 rounded-md bg-secondary flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-on-secondary" aria-hidden="true" />
            </div>
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-md font-semibold text-on-primary leading-tight whitespace-nowrap">
                  SecureVault
                </span>
                <span className="font-label text-[11px] font-medium text-on-primary-container/90 whitespace-nowrap">
                  RSA Data Guard
                </span>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="lg:hidden w-8 h-8 rounded flex items-center justify-center text-on-primary-container hover:bg-primary-container"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto py-4 px-3 flex flex-col gap-1">
          {NAV_GROUPS.map((group, groupIndex) => (
            <div key={group.section} className={groupIndex > 0 ? 'pt-3' : ''}>
              {!collapsed && (
                <div className="px-3 pb-1.5 font-label text-[11px] font-semibold text-on-primary-container/75 uppercase tracking-wider">
                  {group.section}
                </div>
              )}
              <div className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      title={collapsed ? item.label : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-left transition-colors duration-150 ${
                        collapsed ? 'justify-center px-2' : ''
                      } ${
                        isActive
                          ? 'bg-secondary text-on-secondary'
                          : 'text-on-primary-container hover:bg-primary-container hover:text-on-primary'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                      {!collapsed && (
                        <span className="font-label text-label-lg whitespace-nowrap truncate">
                          {item.label}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
