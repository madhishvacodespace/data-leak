export type PageId =
  | 'dashboard'
  | 'files'
  | 'upload'
  | 'encryption'
  | 'owner'
  | 'access-control'
  | 'keys'
  | 'requests'
  | 'users'
  | 'downloads'
  | 'authority'
  | 'cloud'
  | 'leakage'
  | 'logs'
  | 'reports'
  | 'settings';

export type OperationalRole =
  | 'Data Owner'
  | 'Data User'
  | 'Trusted Authority'
  | 'Cloud Service Provider';

export type PermissionType = 'View' | 'Download' | 'Full Access';

export interface VaultFile {
  id: number;
  name: string;
  type: string;
  mimeType: string;
  owner: string;
  size: string;
  sizeBytes: number;
  date: string;
  encryption: 'Encrypted' | 'Unencrypted';
  encryptionMode?: 'HYBRID-AES256GCM-RSAOAEP' | 'RSA-OAEP';
  access: string;
  keyId?: string;
  sha256?: string;
  cipherPreview?: string;
  contentPreview?: string;
  storageNode: string;
  hasStoredBlob?: boolean;
}

export interface AccessGrant {
  id: string;
  file: string;
  user: string;
  type: PermissionType;
  granted: string;
  expiry: string;
  status: 'Active' | 'Expired' | 'Revoked';
}

export interface RsaKeyPairRecord {
  id: string;
  owner: string;
  created: string;
  bits: 2048 | 4096;
  status: 'Active' | 'Revoked';
  publicKeyPem: string;
  privateKeyMasked: string;
  fingerprint: string;
  revealed: boolean;
  isRealWebCrypto: boolean;
}

export interface AccessRequestRecord {
  id: string;
  user: string;
  file: string;
  date: string;
  purpose: string;
  requestedPermission: PermissionType;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface DataUserRecord {
  id: string;
  name: string;
  email: string;
  organization: string;
  requestedFiles: number;
  authorizedFiles: number;
  status: 'Verified' | 'Pending TA' | 'Suspended';
}

export interface DownloadHistoryRecord {
  id: string;
  file: string;
  user: string;
  permissionType: PermissionType;
  date: string;
  status: 'Authorized' | 'Denied';
}

export interface LeakageEventRecord {
  id: string;
  alertType:
    | 'Unauthorized Download Attempt'
    | 'Access Denied Event'
    | 'Repeated Failed Access'
    | 'Revoked Permission Attempt'
    | 'Unusual Access Activity';
  description: string;
  source: string;
  target: string;
  date: string;
  severity: 'High' | 'Medium' | 'Low';
  status: 'Blocked' | 'Under Review' | 'Resolved';
}

export interface ActivityLogRecord {
  id: string;
  time: string;
  dateIso: string;
  type:
    | 'File Upload'
    | 'File Encryption'
    | 'File Decryption'
    | 'Key Generation'
    | 'Access Request'
    | 'Access Approval'
    | 'Access Rejection'
    | 'Permission Revocation'
    | 'File Download'
    | 'Security Alert'
    | 'Policy Update';
  actor: string;
  details: string;
}

export interface SecurityNotification {
  id: string;
  title: string;
  description: string;
  severity: 'error' | 'warning' | 'info';
  read: boolean;
  targetPage: PageId;
}

export interface TrustedAuthorityPolicy {
  dualApprovalConfidentialPdf: boolean;
  autoExpireExternalKeys14Days: boolean;
  blockUnverifiedIpRanges: boolean;
  alertAfterFailedAttempts: number;
}

export interface VaultSettings {
  organizationName: string;
  demoUserName: string;
  defaultKeyLength: 2048 | 4096;
  enforceEncryptionBeforeUpload: boolean;
  storageQuotaGb: number;
  emailAlertsOnSuspiciousDecrypt: boolean;
  inAppSecurityBanners: boolean;
  autoLogIntegrityDigest: boolean;
}

export interface ToastMessage {
  id: number;
  message: string;
  tone?: 'info' | 'success' | 'error';
}
