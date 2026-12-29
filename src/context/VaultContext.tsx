import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  INITIAL_ACCESS_GRANTS,
  INITIAL_DOWNLOAD_HISTORY,
  INITIAL_FILES,
  INITIAL_KEYS,
  INITIAL_LEAKAGE_EVENTS,
  INITIAL_LOGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REQUESTS,
  INITIAL_SETTINGS,
  INITIAL_TA_POLICY,
  INITIAL_USERS,
  PAGE_ROUTES,
} from '../data/seedData';
import { clearAllDbRecords, deleteFileFromDb } from '../lib/indexedDb';
import type {
  AccessGrant,
  AccessRequestRecord,
  ActivityLogRecord,
  DataUserRecord,
  DownloadHistoryRecord,
  LeakageEventRecord,
  OperationalRole,
  PageId,
  PermissionType,
  RsaKeyPairRecord,
  SecurityNotification,
  ToastMessage,
  TrustedAuthorityPolicy,
  VaultFile,
  VaultSettings,
} from '../types/vault';

const STORAGE_KEY = 'securevault_demo_v2';

interface PersistedState {
  files: VaultFile[];
  accessGrants: AccessGrant[];
  keys: RsaKeyPairRecord[];
  requests: AccessRequestRecord[];
  users: DataUserRecord[];
  leakageEvents: LeakageEventRecord[];
  logs: ActivityLogRecord[];
  downloadHistory: DownloadHistoryRecord[];
  notifications: SecurityNotification[];
  taPolicy: TrustedAuthorityPolicy;
  settings: VaultSettings;
  role: OperationalRole;
  failedAttempts: Record<string, number>;
}

function getDefaultState(): PersistedState {
  return {
    files: INITIAL_FILES,
    accessGrants: INITIAL_ACCESS_GRANTS,
    keys: INITIAL_KEYS,
    requests: INITIAL_REQUESTS,
    users: INITIAL_USERS,
    leakageEvents: INITIAL_LEAKAGE_EVENTS,
    logs: INITIAL_LOGS,
    downloadHistory: INITIAL_DOWNLOAD_HISTORY,
    notifications: INITIAL_NOTIFICATIONS,
    taPolicy: INITIAL_TA_POLICY,
    settings: INITIAL_SETTINGS,
    role: 'Data Owner',
    failedAttempts: {},
  };
}

function loadState(): PersistedState {
  const defaults = getDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        ...defaults,
        ...parsed,
        // Never restore revealed private key state across refreshes
        keys: (parsed.keys ?? defaults.keys).map((k) => ({ ...k, revealed: false })),
      };
    }
  } catch {
    // Fallback to initial seed data if LocalStorage is unavailable
  }
  return defaults;
}

function nowStamp(): { short: string; full: string; dateIso: string } {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const day = now.getDate();
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = monthNames[now.getMonth()];
  const year = now.getFullYear();
  const mmIso = String(now.getMonth() + 1).padStart(2, '0');
  const ddIso = String(day).padStart(2, '0');
  return {
    short: `${day} ${month} ${hh}:${mm}`,
    full: `${day} ${month} ${year}, ${hh}:${mm}`,
    dateIso: `${year}-${mmIso}-${ddIso}`,
  };
}

function resolvePageFromPath(pathname: string): PageId {
  const match = (Object.entries(PAGE_ROUTES) as [PageId, string][]).find(
    ([, route]) => route === pathname
  );
  return match ? match[0] : 'dashboard';
}

interface ModalState {
  open: boolean;
  title: string;
  content: ReactNode;
  confirmLabel: string;
  isDestructive?: boolean;
  hideCancel?: boolean;
  onConfirm?: () => void;
}

export interface PermissionCheckResult {
  allowed: boolean;
  reason: string;
  grant?: AccessGrant;
  alertType?: LeakageEventRecord['alertType'];
}

interface VaultContextValue extends PersistedState {
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  setRole: (role: OperationalRole) => void;
  addFile: (file: VaultFile) => void;
  deleteFile: (id: number) => void;
  markFileEncrypted: (
    fileId: number,
    keyId: string,
    cipherPreview: string,
    sha256: string,
    mode: VaultFile['encryptionMode']
  ) => void;
  addAccessGrant: (grant: Omit<AccessGrant, 'id'>) => void;
  revokeAccessGrant: (id: string) => void;
  addKeyPair: (key: RsaKeyPairRecord) => void;
  toggleKeyReveal: (id: string) => void;
  revokeKeyPair: (id: string) => void;
  createAccessRequest: (req: {
    user: string;
    file: string;
    purpose: string;
    requestedPermission: PermissionType;
  }) => void;
  updateRequestStatus: (id: string, status: 'Approved' | 'Rejected') => void;
  updateUserStatus: (id: string, status: DataUserRecord['status']) => void;
  checkDownloadPermission: (fileName: string, userName?: string) => PermissionCheckResult;
  recordDownloadAttempt: (
    fileName: string,
    userName: string,
    permissionType: PermissionType,
    allowed: boolean,
    reason?: string,
    alertType?: LeakageEventRecord['alertType']
  ) => void;
  raiseLeakageAlert: (
    alertType: LeakageEventRecord['alertType'],
    description: string,
    source: string,
    target: string,
    severity: LeakageEventRecord['severity']
  ) => void;
  resolveLeakageEvent: (id: string, status: LeakageEventRecord['status']) => void;
  updateTaPolicy: (partial: Partial<TrustedAuthorityPolicy>) => void;
  updateSettings: (partial: Partial<VaultSettings>) => void;
  markAllNotificationsRead: () => void;
  appendLog: (type: ActivityLogRecord['type'], actor: string, details: string) => void;
  resetDemoData: () => void;
  toast: ToastMessage | null;
  showToast: (message: string, tone?: ToastMessage['tone']) => void;
  modal: ModalState;
  openModal: (opts: Omit<ModalState, 'open'>) => void;
  closeModal: () => void;
}

const VaultContext = createContext<VaultContextValue | null>(null);

export function VaultProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [state, setState] = useState<PersistedState>(loadState);
  const [globalSearch, setGlobalSearch] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [modal, setModal] = useState<ModalState>({
    open: false,
    title: '',
    content: null,
    confirmLabel: 'Confirm',
  });

  const activePage = resolvePageFromPath(location.pathname);

  const setActivePage = useCallback(
    (page: PageId) => {
      navigate(PAGE_ROUTES[page]);
    },
    [navigate]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const showToast = useCallback((message: string, tone: ToastMessage['tone'] = 'info') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((prev) => (prev?.id === toast.id ? null : prev));
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const appendLog = useCallback(
    (type: ActivityLogRecord['type'], actor: string, details: string) => {
      const { short, dateIso } = nowStamp();
      const entry: ActivityLogRecord = {
        id: `LOG-${Date.now().toString().slice(-5)}`,
        time: short,
        dateIso,
        type,
        actor,
        details,
      };
      setState((prev) => ({ ...prev, logs: [entry, ...prev.logs] }));
    },
    []
  );

  const raiseLeakageAlert = useCallback(
    (
      alertType: LeakageEventRecord['alertType'],
      description: string,
      source: string,
      target: string,
      severity: LeakageEventRecord['severity']
    ) => {
      const { short, full, dateIso } = nowStamp();
      const alertId = `ALT-${Math.floor(910 + Math.random() * 880)}`;
      const newAlert: LeakageEventRecord = {
        id: alertId,
        alertType,
        description,
        source,
        target,
        date: full,
        severity,
        status: 'Blocked',
      };
      const newNotification: SecurityNotification = {
        id: `NOT-${Date.now()}`,
        title: alertType,
        description: `${source} → ${target}`,
        severity: severity === 'High' ? 'error' : severity === 'Medium' ? 'warning' : 'info',
        read: false,
        targetPage: 'leakage',
      };
      setState((prev) => ({
        ...prev,
        leakageEvents: [newAlert, ...prev.leakageEvents],
        notifications: [newNotification, ...prev.notifications].slice(0, 8),
        logs: [
          {
            id: `LOG-${Date.now().toString().slice(-5)}AL`,
            time: short,
            dateIso,
            type: 'Security Alert',
            actor: 'Leakage Monitor',
            details: `${alertType}: ${description}`,
          },
          ...prev.logs,
        ],
      }));
    },
    []
  );

  const setRole = useCallback(
    (role: OperationalRole) => {
      setState((prev) => ({ ...prev, role }));
      showToast(`Switched operational role to ${role}`);
    },
    [showToast]
  );

  const addFile = useCallback((file: VaultFile) => {
    const { short, dateIso } = nowStamp();
    const newLogs: ActivityLogRecord[] = [
      {
        id: `LOG-${Date.now().toString().slice(-5)}U`,
        time: short,
        dateIso,
        type: 'File Upload',
        actor: file.owner,
        details: `Uploaded ${file.name} (${file.size}) to ${file.storageNode}`,
      },
    ];
    if (file.encryption === 'Encrypted') {
      newLogs.unshift({
        id: `LOG-${Date.now().toString().slice(-5)}E`,
        time: short,
        dateIso,
        type: 'File Encryption',
        actor: file.owner,
        details: `Encrypted ${file.name} using Hybrid AES-256-GCM + RSA-OAEP (${file.keyId ?? 'KEY'})`,
      });
    }
    setState((prev) => ({
      ...prev,
      files: [file, ...prev.files],
      logs: [...newLogs, ...prev.logs],
    }));
  }, []);

  const deleteFile = useCallback((id: number) => {
    void deleteFileFromDb(id);
    setState((prev) => {
      const target = prev.files.find((f) => f.id === id);
      if (!target) return prev;
      const { short, dateIso } = nowStamp();
      return {
        ...prev,
        files: prev.files.filter((f) => f.id !== id),
        accessGrants: prev.accessGrants.filter((g) => g.file !== target.name),
        logs: [
          {
            id: `LOG-${Date.now().toString().slice(-5)}D`,
            time: short,
            dateIso,
            type: 'Permission Revocation',
            actor: prev.role,
            details: `Deleted ${target.name} and removed associated permissions`,
          },
          ...prev.logs,
        ],
      };
    });
  }, []);

  const markFileEncrypted = useCallback(
    (
      fileId: number,
      keyId: string,
      cipherPreview: string,
      sha256: string,
      mode: VaultFile['encryptionMode']
    ) => {
      const { short, dateIso } = nowStamp();
      setState((prev) => {
        const target = prev.files.find((f) => f.id === fileId);
        return {
          ...prev,
          files: prev.files.map((f) =>
            f.id === fileId
              ? {
                  ...f,
                  encryption: 'Encrypted',
                  encryptionMode: mode,
                  keyId,
                  cipherPreview,
                  sha256,
                  hasStoredBlob: true,
                }
              : f
          ),
          logs: [
            {
              id: `LOG-${Date.now().toString().slice(-5)}ENC`,
              time: short,
              dateIso,
              type: 'File Encryption',
              actor: prev.role,
              details: `Encrypted ${target?.name ?? fileId} using ${mode} (${keyId})`,
            },
            ...prev.logs,
          ],
        };
      });
    },
    []
  );

  const addAccessGrant = useCallback((grant: Omit<AccessGrant, 'id'>) => {
    const { short, dateIso } = nowStamp();
    const id = `GRT-${Math.floor(310 + Math.random() * 680)}`;
    setState((prev) => ({
      ...prev,
      accessGrants: [{ ...grant, id }, ...prev.accessGrants],
      files: prev.files.map((f) => {
        if (f.name !== grant.file) return f;
        const activeCount =
          prev.accessGrants.filter((g) => g.file === grant.file && g.status === 'Active').length + 1;
        return { ...f, access: `Shared (${activeCount})` };
      }),
      users: prev.users.map((u) =>
        u.name === grant.user ? { ...u, authorizedFiles: u.authorizedFiles + 1 } : u
      ),
      logs: [
        {
          id: `LOG-${Date.now().toString().slice(-5)}G`,
          time: short,
          dateIso,
          type: 'Access Approval',
          actor: prev.role,
          details: `Granted ${grant.type} on ${grant.file} to ${grant.user} until ${grant.expiry}`,
        },
        ...prev.logs,
      ],
    }));
  }, []);

  const revokeAccessGrant = useCallback((id: string) => {
    const { short, dateIso } = nowStamp();
    setState((prev) => {
      const target = prev.accessGrants.find((g) => g.id === id);
      if (!target) return prev;
      return {
        ...prev,
        accessGrants: prev.accessGrants.map((g) => (g.id === id ? { ...g, status: 'Revoked' } : g)),
        users: prev.users.map((u) =>
          u.name === target.user
            ? { ...u, authorizedFiles: Math.max(0, u.authorizedFiles - 1) }
            : u
        ),
        logs: [
          {
            id: `LOG-${Date.now().toString().slice(-5)}R`,
            time: short,
            dateIso,
            type: 'Permission Revocation',
            actor: prev.role,
            details: `Revoked ${target.type} access for ${target.user} on ${target.file}`,
          },
          ...prev.logs,
        ],
      };
    });
  }, []);

  const addKeyPair = useCallback((key: RsaKeyPairRecord) => {
    const { short, dateIso } = nowStamp();
    setState((prev) => ({
      ...prev,
      keys: [key, ...prev.keys],
      logs: [
        {
          id: `LOG-${Date.now().toString().slice(-5)}K`,
          time: short,
          dateIso,
          type: 'Key Generation',
          actor: key.owner,
          details: `Generated RSA-${key.bits} key pair ${key.id}`,
        },
        ...prev.logs,
      ],
    }));
  }, []);

  const toggleKeyReveal = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      keys: prev.keys.map((k) => (k.id === id ? { ...k, revealed: !k.revealed } : k)),
    }));
  }, []);

  const revokeKeyPair = useCallback((id: string) => {
    const { short, dateIso } = nowStamp();
    setState((prev) => ({
      ...prev,
      keys: prev.keys.map((k) => (k.id === id ? { ...k, status: 'Revoked', revealed: false } : k)),
      logs: [
        {
          id: `LOG-${Date.now().toString().slice(-5)}KR`,
          time: short,
          dateIso,
          type: 'Permission Revocation',
          actor: prev.role,
          details: `Revoked RSA key pair ${id}`,
        },
        ...prev.logs,
      ],
    }));
  }, []);

  const createAccessRequest = useCallback(
    (payload: {
      user: string;
      file: string;
      purpose: string;
      requestedPermission: PermissionType;
    }) => {
      const { short, dateIso } = nowStamp();
      const id = `REQ-${Math.floor(1050 + Math.random() * 890)}`;
      const newReq: AccessRequestRecord = {
        id,
        user: payload.user,
        file: payload.file,
        date: short.split(' ').slice(0, 2).join(' ') + ' 2026',
        purpose: payload.purpose,
        requestedPermission: payload.requestedPermission,
        status: 'Pending',
      };
      setState((prev) => ({
        ...prev,
        requests: [newReq, ...prev.requests],
        users: prev.users.map((u) =>
          u.name === payload.user ? { ...u, requestedFiles: u.requestedFiles + 1 } : u
        ),
        notifications: [
          {
            id: `NOT-${Date.now()}`,
            title: `New Access Request: ${id}`,
            description: `${payload.user} requested ${payload.file}`,
            severity: 'info' as const,
            read: false,
            targetPage: 'requests' as const,
          },
          ...prev.notifications,
        ].slice(0, 8),
        logs: [
          {
            id: `LOG-${Date.now().toString().slice(-5)}CR`,
            time: short,
            dateIso,
            type: 'Access Request',
            actor: payload.user,
            details: `Requested ${payload.requestedPermission} access for ${payload.file} (${id})`,
          },
          ...prev.logs,
        ],
      }));
    },
    []
  );

  const updateRequestStatus = useCallback((id: string, status: 'Approved' | 'Rejected') => {
    const { short, dateIso } = nowStamp();
    setState((prev) => {
      const req = prev.requests.find((r) => r.id === id);
      if (!req) return prev;
      const shouldGrant = status === 'Approved';
      const newGrants = shouldGrant
        ? [
            {
              id: `GRT-${Math.floor(310 + Math.random() * 680)}`,
              file: req.file,
              user: req.user,
              type: req.requestedPermission,
              granted: '29 Dec 2026',
              expiry: '2027-01-31',
              status: 'Active' as const,
            },
            ...prev.accessGrants,
          ]
        : prev.accessGrants;
      return {
        ...prev,
        requests: prev.requests.map((r) => (r.id === id ? { ...r, status } : r)),
        accessGrants: newGrants,
        users: shouldGrant
          ? prev.users.map((u) =>
              u.name === req.user ? { ...u, authorizedFiles: u.authorizedFiles + 1 } : u
            )
          : prev.users,
        logs: [
          {
            id: `LOG-${Date.now().toString().slice(-5)}REQ`,
            time: short,
            dateIso,
            type: status === 'Approved' ? 'Access Approval' : 'Access Rejection',
            actor: prev.role,
            details: `${status} ${req.id} (${req.user} → ${req.file})`,
          },
          ...prev.logs,
        ],
      };
    });
  }, []);

  const updateUserStatus = useCallback((id: string, status: DataUserRecord['status']) => {
    const { short, dateIso } = nowStamp();
    setState((prev) => {
      const user = prev.users.find((u) => u.id === id);
      if (!user) return prev;
      return {
        ...prev,
        users: prev.users.map((u) => (u.id === id ? { ...u, status } : u)),
        logs: [
          {
            id: `LOG-${Date.now().toString().slice(-5)}USR`,
            time: short,
            dateIso,
            type: 'Policy Update',
            actor: prev.role,
            details: `Updated ${user.id} (${user.name}) status to ${status}`,
          },
          ...prev.logs,
        ],
      };
    });
  }, []);

  const checkDownloadPermission = useCallback(
    (fileName: string, userName?: string): PermissionCheckResult => {
      const targetUser = userName ?? state.settings.demoUserName;
      if (state.role === 'Data Owner' || state.role === 'Trusted Authority') {
        return {
          allowed: true,
          reason: `Authorized via ${state.role} role privileges.`,
        };
      }
      const grants = state.accessGrants.filter(
        (g) => g.file === fileName && g.user === targetUser
      );
      const activeGrant = grants.find((g) => g.status === 'Active');
      if (activeGrant) {
        const todayIso = new Date().toISOString().slice(0, 10);
        if (activeGrant.expiry && activeGrant.expiry < todayIso) {
          return {
            allowed: false,
            reason: `Permission expired on ${activeGrant.expiry}.`,
            grant: activeGrant,
            alertType: 'Revoked Permission Attempt',
          };
        }
        if (activeGrant.type === 'View') {
          return {
            allowed: false,
            reason: 'User only holds View permission; Download is restricted.',
            grant: activeGrant,
            alertType: 'Unauthorized Download Attempt',
          };
        }
        return {
          allowed: true,
          reason: `Authorized (${activeGrant.type}) until ${activeGrant.expiry}.`,
          grant: activeGrant,
        };
      }
      const revoked = grants.find((g) => g.status === 'Revoked');
      if (revoked) {
        return {
          allowed: false,
          reason: 'Access permission for this file was revoked.',
          grant: revoked,
          alertType: 'Revoked Permission Attempt',
        };
      }
      return {
        allowed: false,
        reason: `No active download permission granted for ${targetUser}.`,
        alertType: 'Access Denied Event',
      };
    },
    [state.accessGrants, state.role, state.settings.demoUserName]
  );

  const recordDownloadAttempt = useCallback(
    (
      fileName: string,
      userName: string,
      permissionType: PermissionType,
      allowed: boolean,
      reason?: string,
      alertType: LeakageEventRecord['alertType'] = 'Unauthorized Download Attempt'
    ) => {
      const { short, full, dateIso } = nowStamp();
      const historyEntry: DownloadHistoryRecord = {
        id: `DWN-${Math.floor(410 + Math.random() * 580)}`,
        file: fileName,
        user: userName,
        permissionType,
        date: full,
        status: allowed ? 'Authorized' : 'Denied',
      };

      setState((prev) => {
        const prevFails = prev.failedAttempts[userName] ?? 0;
        const nextFails = allowed ? 0 : prevFails + 1;
        const shouldEscalate = !allowed && nextFails >= prev.taPolicy.alertAfterFailedAttempts;
        const extraAlerts: LeakageEventRecord[] = [];
        const extraLogs: ActivityLogRecord[] = [
          {
            id: `LOG-${Date.now().toString().slice(-5)}DL`,
            time: short,
            dateIso,
            type: allowed ? 'File Download' : 'Security Alert',
            actor: userName,
            details: allowed
              ? `Downloaded ${fileName} (${permissionType})`
              : `Denied download of ${fileName}: ${reason ?? 'Missing permission'}`,
          },
        ];

        if (!allowed) {
          extraAlerts.push({
            id: `ALT-${Math.floor(910 + Math.random() * 880)}`,
            alertType,
            description: `${userName} attempted to download ${fileName}. ${reason ?? ''}`.trim(),
            source: userName,
            target: fileName,
            date: full,
            severity: alertType === 'Revoked Permission Attempt' ? 'High' : 'Medium',
            status: 'Blocked',
          });
        }
        if (shouldEscalate) {
          extraAlerts.push({
            id: `ALT-${Math.floor(910 + Math.random() * 880)}R`,
            alertType: 'Repeated Failed Access',
            description: `${userName} triggered ${nextFails} consecutive failed download attempts.`,
            source: userName,
            target: fileName,
            date: full,
            severity: 'High',
            status: 'Blocked',
          });
        }

        return {
          ...prev,
          downloadHistory: [historyEntry, ...prev.downloadHistory].slice(0, 30),
          failedAttempts: { ...prev.failedAttempts, [userName]: nextFails },
          leakageEvents: [...extraAlerts, ...prev.leakageEvents],
          logs: [...extraLogs, ...prev.logs],
        };
      });
    },
    []
  );

  const resolveLeakageEvent = useCallback((id: string, status: LeakageEventRecord['status']) => {
    const { short, dateIso } = nowStamp();
    setState((prev) => ({
      ...prev,
      leakageEvents: prev.leakageEvents.map((e) => (e.id === id ? { ...e, status } : e)),
      logs: [
        {
          id: `LOG-${Date.now().toString().slice(-5)}LK`,
          time: short,
          dateIso,
          type: 'Policy Update',
          actor: prev.role,
          details: `Updated security alert ${id} status to ${status}`,
        },
        ...prev.logs,
      ],
    }));
  }, []);

  const updateTaPolicy = useCallback((partial: Partial<TrustedAuthorityPolicy>) => {
    const { short, dateIso } = nowStamp();
    setState((prev) => ({
      ...prev,
      taPolicy: { ...prev.taPolicy, ...partial },
      logs: [
        {
          id: `LOG-${Date.now().toString().slice(-5)}POL`,
          time: short,
          dateIso,
          type: 'Policy Update',
          actor: 'Trusted Authority',
          details: 'Updated Trusted Authority access policy rules',
        },
        ...prev.logs,
      ],
    }));
  }, []);

  const updateSettings = useCallback((partial: Partial<VaultSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    void clearAllDbRecords();
    setState(getDefaultState());
    showToast('Restored initial SecureVault demonstration dataset.', 'success');
  }, [showToast]);

  const openModal = useCallback((opts: Omit<ModalState, 'open'>) => {
    setModal({ ...opts, open: true });
  }, []);

  const closeModal = useCallback(() => {
    setModal((prev) => ({ ...prev, open: false }));
  }, []);

  return (
    <VaultContext.Provider
      value={{
        ...state,
        activePage,
        setActivePage,
        globalSearch,
        setGlobalSearch,
        setRole,
        addFile,
        deleteFile,
        markFileEncrypted,
        addAccessGrant,
        revokeAccessGrant,
        addKeyPair,
        toggleKeyReveal,
        revokeKeyPair,
        createAccessRequest,
        updateRequestStatus,
        updateUserStatus,
        checkDownloadPermission,
        recordDownloadAttempt,
        raiseLeakageAlert,
        resolveLeakageEvent,
        updateTaPolicy,
        updateSettings,
        markAllNotificationsRead,
        appendLog,
        resetDemoData,
        toast,
        showToast,
        modal,
        openModal,
        closeModal,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
}

export function useVault(): VaultContextValue {
  const ctx = useContext(VaultContext);
  if (!ctx) {
    throw new Error('useVault must be used within a VaultProvider');
  }
  return ctx;
}
