import { useEffect, useRef, useState } from 'react';
import { Bell, Calendar, Menu, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react';
import { useVault } from '../context/VaultContext';
import { PAGE_TITLES } from '../data/seedData';
import type { OperationalRole } from '../types/vault';

interface TopBarProps {
  sidebarCollapsed: boolean;
  onToggleDesktopSidebar: () => void;
  onOpenMobileSidebar: () => void;
}

const ROLES: OperationalRole[] = [
  'Data Owner',
  'Data User',
  'Trusted Authority',
  'Cloud Service Provider',
];

export function TopBar({
  sidebarCollapsed,
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
}: TopBarProps) {
  const {
    activePage,
    setActivePage,
    globalSearch,
    setGlobalSearch,
    role,
    setRole,
    notifications,
    markAllNotificationsRead,
  } = useVault();

  const [notifOpen, setNotifOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen]);

  const handleSearchChange = (value: string) => {
    setGlobalSearch(value);
    if (value.trim() && activePage !== 'files' && activePage !== 'logs') {
      setActivePage('files');
    }
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-surface-container-lowest border-b border-outline-variant/60 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4 shrink-0">
      <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open menu"
          className="lg:hidden w-9 h-9 shrink-0 rounded-md flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onToggleDesktopSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex w-9 h-9 shrink-0 rounded-md items-center justify-center text-on-surface-variant hover:bg-surface-container-low transition-colors"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="w-5 h-5" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="w-5 h-5" aria-hidden="true" />
          )}
        </button>

        <h1 className="font-title text-title-lg font-semibold text-on-surface whitespace-nowrap truncate">
          {PAGE_TITLES[activePage]}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Global Search */}
        <div className="relative hidden md:block w-52 lg:w-64">
          <Search
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search files, keys, users..."
            aria-label="Search files, keys, users"
            className="w-full pl-9 pr-3 py-1.5 rounded-md border border-outline-variant bg-surface text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
          />
        </div>

        {/* Date Display */}
        <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-low text-on-surface-variant tabular-nums whitespace-nowrap shrink-0">
          <Calendar className="w-4 h-4" aria-hidden="true" />
          <span className="font-label text-label-md font-medium">29 Dec 2026</span>
        </div>

        {/* Operational Role Switcher */}
        <div className="flex items-center shrink-0">
          <label htmlFor="role-switcher" className="sr-only">
            Operational Role
          </label>
          <select
            id="role-switcher"
            value={role}
            onChange={(e) => setRole(e.target.value as OperationalRole)}
            className="max-w-[135px] sm:max-w-none rounded-md border border-outline-variant bg-surface-container-lowest py-1.5 pl-2.5 pr-7 font-label text-label-md font-medium text-on-surface focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        {/* Notifications Popover */}
        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
            className="relative w-9 h-9 rounded-md flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low transition-colors"
          >
            <Bell className="w-5 h-5" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-surface-container-lowest border border-outline-variant rounded-md shadow-lg p-4 z-50">
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-outline-variant/50">
                <span className="font-title text-title-md font-semibold text-on-surface">
                  Security Notifications
                </span>
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-[11px] font-semibold hover:opacity-90"
                  >
                    {unreadCount} New · Clear
                  </button>
                ) : (
                  <span className="font-label text-[11px] text-on-surface-variant">All read</span>
                )}
              </div>
              <ul className="flex flex-col gap-2 text-body-md">
                {notifications.map((notif) => (
                  <li key={notif.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePage(notif.targetPage);
                        setNotifOpen(false);
                      }}
                      className={`w-full text-left p-2.5 rounded-md transition-colors hover:brightness-95 ${
                        notif.severity === 'error'
                          ? 'bg-error-container/45'
                          : 'bg-surface-container-low'
                      }`}
                    >
                      <p className="font-medium text-on-surface">{notif.title}</p>
                      <p className="text-on-surface-variant mt-0.5">{notif.description}</p>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-outline-variant/60 shrink-0">
          <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md font-semibold shrink-0">
            DA
          </div>
          <div className="hidden sm:flex flex-col min-w-0">
            <span className="font-label text-label-md font-semibold text-on-surface leading-tight whitespace-nowrap">
              Demo Administrator
            </span>
            <span className="font-label text-[11px] font-semibold text-secondary leading-tight whitespace-nowrap">
              {role}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
