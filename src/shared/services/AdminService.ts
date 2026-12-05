import { $api } from '@/services/api.service';

export type TSeverity = 'Noise' | 'Warning' | 'Error' | 'Critical';
export type TSide =
  | 'Unknown'
  | 'PlayerDevice'
  | 'Network'
  | 'Server'
  | 'GameFiles'
  | 'Auth'
  | 'LauncherCode'
  | 'ServerCode';

export type TDiagnosis = {
  severity: TSeverity;
  side: TSide;
  title: string;
  explanation: string;
  action: string;
  location: string | null;
  component: string | null;
};

export type TErrorGroup = {
  key: string;
  source: string;
  type: string | null;
  message: string | null;
  diagnosis: TDiagnosis;
  count: number;
  devices: number;
  firstSeen: string;
  lastSeen: string;
  repeats: number;
};

export type TWatchEntry = { value: string; until: string };
export type TReportLimits = { maxReports: number; days: number };

export type TRelatedPlayer = {
  name: string;
  matchedBy: string;
  isBanned: boolean;
  machineAccounts: number;
  hwid: string | null;
  system: string | null;
  lastAuth: string | null;
};

export type TErrorEvent = {
  id: string;
  date: string;
  pcName: string | null;
  windowsUser: string | null;
  ip: string | null;
  os: string | null;
  runtime: string | null;
  release: string | null;
  memoryGb: number | null;
  details: Record<string, string>;
  players: TRelatedPlayer[];
};

export type TErrorDetails = { group: TErrorGroup; stackTrace: string; events: TErrorEvent[] };

export type TWatchedReport = {
  event: TErrorEvent;
  type: string | null;
  message: string | null;
  stackTrace: string;
  diagnosis: TDiagnosis;
};

export type TServerEvent = {
  date: string;
  type: string;
  message: string;
  details: string | null;
  diagnosis: TDiagnosis | null;
};

export type TDatabaseInfo = {
  id: string;
  title: string;
  sizeBytes: number;
  reclaimableBytes: number;
  tables: { name: string; rows: number }[];
};

export type TTablePage = {
  columns: string[];
  rows: Record<string, string | null>[];
  total: number;
};

export type TCleanupCriteria = {
  inactiveDays?: number;
  withoutHwid?: boolean;
  offlineUuid?: boolean;
  players?: string[];
  includeBanned?: boolean;
};

export type TCleanupPreview = {
  totalPlayers: number;
  matched: number;
  players: {
    name: string;
    uuid: string | null;
    lastAuth: string | null;
    authorizations: number;
    isBanned: boolean;
    hasHwid: boolean;
    offlineUuid: boolean;
  }[];
  skippedBanned: number;
  skippedWhitelisted: number;
  skippedOnline: number;
  confirmation: string;
};

export type TTrashItem = {
  id: number;
  deletedAt: string;
  actor: string;
  login: string;
  uuid: string | null;
  reason: string;
};

export type TBackupSettings = { enabled: boolean; hourUtc: number; keep: number };
export type TBackup = { name: string; kind: string; createdAt: string; sizeBytes: number };

export type TAuditItem = {
  id: number;
  date: string;
  actor: string;
  action: string;
  method: string;
  path: string;
  status: number;
  ip: string | null;
  details: string | null;
};

export type THealth = {
  checkedAt: string;
  uptimeHours: number;
  version: string;
  checks: {
    key: string;
    title: string;
    status: 'Ok' | 'Warning' | 'Critical';
    value: string;
    advice: string | null;
  }[];
};

export type TAlertSettings = {
  enabled: boolean;
  kind: 'discord' | 'telegram';
  discordWebhook: string | null;
  telegramToken: string | null;
  telegramChat: string | null;
  minFreeDiskPercent: number;
  errorsPerHour: number;
};

type TResult<T> = { data: T; message: string };

const get = async <T>(url: string, params?: object) =>
  (await $api.get<TResult<T>>(`/admin${url}`, { params })).data.data;

const post = async <T>(url: string, body?: unknown) =>
  (await $api.post<TResult<T>>(`/admin${url}`, body)).data;

const put = async <T>(url: string, body: unknown) =>
  (await $api.put<TResult<T>>(`/admin${url}`, body)).data;

const remove = async (url: string, params?: object) =>
  (await $api.delete<TResult<unknown>>(`/admin${url}`, { params })).data;

export const adminService = {
  databases: () => get<TDatabaseInfo[]>('/database'),
  table: (database: string, table: string, params: object) =>
    get<TTablePage>(`/database/${database}/${table}`, params),
  compact: () => post<{ before: number; after: number }>('/database/compact'),

  previewCleanup: (criteria: TCleanupCriteria) =>
    post<TCleanupPreview>('/players/cleanup/preview', criteria),
  cleanup: (criteria: TCleanupCriteria, confirmation: string) =>
    post<{ removed: number }>('/players/cleanup', { criteria, confirmation }),
  trash: (params: object) => get<{ total: number; items: TTrashItem[] }>('/trash', params),
  restoreTrash: (ids: number[]) => post('/trash/restore', ids),

  backups: () => get<{ items: TBackup[]; settings: TBackupSettings }>('/backups'),
  createBackup: () => post<TBackup>('/backups'),
  saveBackupSettings: (settings: TBackupSettings) => put('/backups/settings', settings),
  deleteBackup: (name: string) => remove(`/backups/${name}`),
  restorePlayers: (name: string) => post(`/backups/${name}/restore-players`),
  downloadBackup: async (name: string) => {
    const { data } = await $api.get<Blob>(`/admin/backups/${name}`, { responseType: 'blob' });
    const url = URL.createObjectURL(data);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  },

  errors: (days: number) => get<TErrorGroup[]>('/errors', { days }),
  error: (key: string, days: number) => get<TErrorDetails>(`/errors/${key}`, { days }),
  serverEvents: () => get<TServerEvent[]>('/errors/events', { take: 200 }),
  removeError: (key: string, days: number) => remove(`/errors/${key}`, { days }),

  reportLimits: () => get<TReportLimits>('/report-limits'),
  saveReportLimits: (limits: TReportLimits) => put<TReportLimits>('/report-limits', limits),
  watchList: () => get<TWatchEntry[]>('/watch'),
  watch: (value: string, hours: number) => post<TWatchEntry[]>('/watch', { value, hours }),
  unwatch: (value: string) => remove('/watch', { value }),
  watchReports: (value: string) => get<TWatchedReport[]>('/watch/reports', { value }),

  audit: (params: object) => get<{ total: number; items: TAuditItem[] }>('/audit', params),

  health: () => get<THealth>('/health'),
  alerts: () => get<TAlertSettings>('/alerts'),
  saveAlerts: (settings: TAlertSettings) => put<TAlertSettings>('/alerts', settings),
  testAlerts: () => post('/alerts/test'),
};
