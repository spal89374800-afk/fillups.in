import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShieldAlert, ShieldCheck, Ban, RefreshCw, Globe2, Server, Activity, Lock, Unlock, CreditCard, Save, Trash2, BookOpen, CheckCircle, XCircle, Users, UserX, UserCheck, Search, Clock, Bell, MapPin } from 'lucide-react';
import { API_FALLBACK_ORIGIN, fetchWithRetry, parseJsonResponse } from '../services/apiClient';
import { LocalizedTree, type AppLanguage } from '../localization';
import { GovernmentNoticeSourcesAdmin } from './GovernmentNoticeSourcesAdmin';

// ========================================================
// 🛡️ ADMIN SECURITY CONSOLE
// ========================================================
// Attack log dikhata hai: kaunsa IP, kaunsa country, kaunsa Cloudflare ray,
// kaunsa path target ho raha hai, aur kitne requests aaye.
// Yahan se IP ko block/unblock bhi kar sakte ho.

export type SecurityVerdict = 'ALLOWED' | 'SUSPICIOUS' | 'BLOCKED';

export interface SecurityEvent {
  id: number;
  time: string;
  ip: string;
  country: string;
  cfRay: string;
  viaCloudflare: boolean;
  method: string;
  path: string;
  status: number;
  score: number;
  verdict: SecurityVerdict;
  reasons: string[];
  userAgent: string;
  referer: string;
}

export interface SecuritySummary {
  totalRequests: number;
  last24hRequests: number;
  last1hRequests: number;
  blocked: number;
  suspicious: number;
  allowed: number;
  blockedLast24h: number;
  viaCloudflare: number;
  directToOrigin: number;
  thresholds: { blockScore: number; suspiciousScore: number; allowedCountries: string[] };
  topBlockedIps: { key: string; count: number }[];
  topPaths: { key: string; count: number }[];
  byCountry: { key: string; count: number }[];
  blockedIpList: string[];
}

export interface AdminSecurityPanelProps {
  onBack: () => void;
  language?: AppLanguage;
}

interface AdminUpiSettings {
  upiId: string;
  payeeName: string;
  source: string;
}

interface OperatorSuspensionEntry {
  action: 'suspend' | 'unsuspend' | 'auto-expired';
  reason: string;
  days?: number;
  note?: string;
  at: string;
  by?: string;
}

interface AdminOperatorView {
  id: string;
  accountId?: string;
  name: string;
  centerName?: string;
  cscId: string;
  role: 'vle' | 'filler';
  district: string;
  city: string;
  state?: string;
  phone: string;
  email?: string;
  status: string;
  complianceScore: number;
  bidsSuspended: boolean;
  bidsSuspendedAt?: string;
  bidsSuspendedReason?: string;
  bidsSuspendedUntil?: string;
  suspensionHistory: OperatorSuspensionEntry[];
  activeBidCount: number;
}

export function isAdminConsoleAvailableLocally(): boolean {
  if (typeof window === 'undefined') return false;
  return ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
}

function adminApiUrl(path: string): string {
  return `${API_FALLBACK_ORIGIN}${path}`;
}

interface LocalOperatorRequest {
  id: string;
  clientName: string;
  city: string;
  district: string;
  serviceName: string;
  createdAt: string;
}

interface AdminTrackedUser {
  id: string;
  cscId?: string;
  name: string;
  phone: string;
  email: string;
  role: string;
  roleLabel: string;
  blocked: boolean;
  blockedAt?: string;
  blockReason?: string;
  blockedOrderId?: string;
  blockedOperatorId?: string;
  blockedOperatorName?: string;
  orderIds?: string[];
  blockHistory?: { action: string; reason: string; at: string; by?: string }[];
}

interface AdminTrackedOrder {
  id: string;
  status: string;
  createdAt: string;
  serviceName: string;
  citizen: { name: string; phone: string; email: string; accountId: string; blocked: boolean; blockReason: string };
  operator: { id: string; accountId: string; name: string; roleLabel: string; blocked: boolean; blockReason: string };
  reason: string;
  isPaymentDoneInApp: boolean;
  paymentVerificationStatus: string;
  autoBlockedAt?: string;
}

const USER_BLOCK_REASON_PRESETS = [
  'Auto-Blocked for Non-Payment',
  'In-app payment bypass (direct UPI/WhatsApp)',
  'Verified citizen complaint',
  'Fake document / payment proof'
];

const SUSPENSION_REASON_PRESETS = [
  'In-app payment bypass — client ne direct UPI/WhatsApp se paisa diya',
  'Chat me phone/UPI share karke platform se bahar payment maanga',
  'Fake / galat document ya PDF upload kiya',
  'Order accept karke abandon kiya (client ko wait karaya)',
  'Verified client complaint (screenshot/proof ke saath)',
  'Fake payment screenshot / UTR mismatch'
];

export const AdminSecurityPanel: React.FC<AdminSecurityPanelProps> = ({ onBack, language = 'EN' }) => {
  const [token, setToken] = useState('');
  const [tokenInput, setTokenInput] = useState<string>(token);
  const [summary, setSummary] = useState<SecuritySummary | null>(null);
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [verdictFilter, setVerdictFilter] = useState<'ALL' | SecurityVerdict>('ALL');
  const [countryFilter, setCountryFilter] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'ok' | 'error' } | null>(null);
  const [upiSettings, setUpiSettings] = useState<AdminUpiSettings | null>(null);
  const [upiInput, setUpiInput] = useState('');
  const [upiNameInput, setUpiNameInput] = useState('');
  const [isSavingUpi, setIsSavingUpi] = useState(false);
  const [ledger, setLedger] = useState<any[]>([]);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerNote, setLedgerNote] = useState('');
  const [operators, setOperators] = useState<AdminOperatorView[]>([]);
  const [operatorsLoading, setOperatorsLoading] = useState(false);
  const [operatorSearch, setOperatorSearch] = useState('');
  const [suspendTarget, setSuspendTarget] = useState<AdminOperatorView | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [suspendDays, setSuspendDays] = useState('7');
  const [suspendNote, setSuspendNote] = useState('');
  const [suspendBusy, setSuspendBusy] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<AdminOperatorView | null>(null);
  const [localOperatorRequests, setLocalOperatorRequests] = useState<LocalOperatorRequest[]>([]);
  const [isLoadingLocalRequests, setIsLoadingLocalRequests] = useState(false);
  const [resolvingLocalRequestId, setResolvingLocalRequestId] = useState('');
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? window.Notification.permission : 'unsupported'
  );
  const knownLocalRequestIdsRef = useRef<Set<string>>(new Set());
  const hasLoadedLocalRequestsRef = useRef(false);
  const isLoadingLocalRequestsRef = useRef(false);
  const [trackedUsers, setTrackedUsers] = useState<AdminTrackedUser[]>([]);
  const [trackedOrders, setTrackedOrders] = useState<AdminTrackedOrder[]>([]);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [blockTarget, setBlockTarget] = useState<AdminTrackedUser | null>(null);
  const [blockReason, setBlockReason] = useState('');
  const [blockBusyId, setBlockBusyId] = useState('');

  const authHeaders = useMemo<Record<string, string>>(() => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['x-admin-token'] = token;
    return headers;
  }, [token]);

  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);

  const loadLedger = async () => {
    setLedgerLoading(true);
    try {
      const res = await fetchWithRetry(adminApiUrl('/api/admin/payments/ledger'), { headers: authHeaders });
      const data = await parseJsonResponse(res);
      if (data.success && Array.isArray(data.ledger)) setLedger(data.ledger);
    } catch {}
    setLedgerLoading(false);
  };

  const updateLedgerStatus = async (id: string, status: 'Reconciled' | 'Reversed') => {
    try {
      await fetchWithRetry(adminApiUrl(`/api/admin/payments/ledger/${id}/status`), {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ status, note: ledgerNote })
      });
      setLedgerNote('');
      await loadLedger();
    } catch {}
  };

  const loadOperators = useCallback(async (search = '') => {
    setOperatorsLoading(true);
    try {
      const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await fetchWithRetry(adminApiUrl(`/api/admin/operators${query}`), { headers: authHeaders });
      const data = await parseJsonResponse(res);
      if (res.ok && data.success && Array.isArray(data.operators)) {
        setOperators(data.operators as AdminOperatorView[]);
      }
    } catch {}
    setOperatorsLoading(false);
  }, [authHeaders]);

  const loadTracking = useCallback(async () => {
    setTrackingLoading(true);
    try {
      const [usersRes, ordersRes] = await Promise.all([
        fetchWithRetry(adminApiUrl('/api/admin/users/blocked'), { headers: authHeaders }),
        fetchWithRetry(adminApiUrl('/api/admin/orders'), { headers: authHeaders })
      ]);
      const usersData = await parseJsonResponse(usersRes);
      const ordersData = await parseJsonResponse(ordersRes);
      if (usersRes.ok && usersData.success && Array.isArray(usersData.users)) {
        setTrackedUsers(usersData.users as AdminTrackedUser[]);
      }
      if (ordersRes.ok && ordersData.success && Array.isArray(ordersData.orders)) {
        setTrackedOrders(ordersData.orders as AdminTrackedOrder[]);
      }
    } catch {}
    setTrackingLoading(false);
  }, [authHeaders]);

  const loadLocalOperatorRequests = useCallback(async (notifyNew: boolean) => {
    if (!isAdminConsoleAvailableLocally() || !token || isLoadingLocalRequestsRef.current) return;
    isLoadingLocalRequestsRef.current = true;
    setIsLoadingLocalRequests(true);
    try {
      const response = await fetchWithRetry(adminApiUrl('/api/admin/local-operator-requests'), {
        headers: authHeaders
      });
      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success || !Array.isArray(data.requests)) {
        throw new Error(data.error || 'Could not load requests from areas without a Jan Seva operator.');
      }

      const requests = data.requests as LocalOperatorRequest[];
      if (notifyNew && hasLoadedLocalRequestsRef.current) {
        const newRequests = requests.filter(request => !knownLocalRequestIdsRef.current.has(request.id));
        if (newRequests.length > 0) {
          setMessage({
            text: `${newRequests.length} new request${newRequests.length === 1 ? '' : 's'} from an area without a Jan Seva operator.`,
            type: 'ok'
          });
          if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
            const request = newRequests[0];
            try {
              new window.Notification('Jan Seva coverage request', {
                body: `${request.city || request.district || 'Unknown area'} needs a local operator. Open the admin panel to review.`
              });
            } catch (error) {
              setMessage({
                text: error instanceof Error ? `Request saved, but desktop alert failed: ${error.message}` : 'Request saved, but the desktop alert failed.',
                type: 'error'
              });
            }
          }
        }
      }
      knownLocalRequestIdsRef.current = new Set(requests.map(request => request.id));
      hasLoadedLocalRequestsRef.current = true;
      setLocalOperatorRequests(requests);
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : 'Could not load locality requests.',
        type: 'error'
      });
    } finally {
      isLoadingLocalRequestsRef.current = false;
      setIsLoadingLocalRequests(false);
    }
  }, [authHeaders, token]);

  const handleEnableBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      setMessage({ text: 'This browser does not support desktop notifications.', type: 'error' });
      return;
    }
    try {
      const permission = await window.Notification.requestPermission();
      setNotificationPermission(permission);
      setMessage({
        text: permission === 'granted'
          ? 'Desktop alerts enabled for new locality requests.'
          : 'Desktop alerts were not enabled. Requests will still appear in this panel.',
        type: permission === 'granted' ? 'ok' : 'error'
      });
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : 'Could not enable desktop notifications.',
        type: 'error'
      });
    }
  };

  const handleResolveLocalRequest = async (request: LocalOperatorRequest) => {
    setResolvingLocalRequestId(request.id);
    try {
      const response = await fetchWithRetry(adminApiUrl(`/api/admin/local-operator-requests/${encodeURIComponent(request.id)}/resolve`), {
        method: 'POST',
        headers: authHeaders
      });
      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Could not mark this locality request as handled.');
      }
      setLocalOperatorRequests(current => current.filter(item => item.id !== request.id));
      setMessage({ text: data.message || 'Locality request marked as handled.', type: 'ok' });
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : 'Could not mark this locality request as handled.',
        type: 'error'
      });
    } finally {
      setResolvingLocalRequestId('');
    }
  };

  const handleSuspend = async () => {
    if (!suspendTarget) return;
    if (!suspendReason.trim()) {
      setMessage({ text: 'Suspension reason likhna zaroori hai (proof-based action).', type: 'error' });
      return;
    }
    setSuspendBusy(true);
    try {
      const res = await fetchWithRetry(adminApiUrl(`/api/admin/operators/${encodeURIComponent(suspendTarget.id)}/suspend`), {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          reason: suspendReason.trim(),
          days: Number(suspendDays) || 0,
          note: suspendNote.trim()
        })
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || 'Could not suspend the operator.');
      setMessage({ text: data.message || 'Operator suspended.', type: 'ok' });
      setSuspendTarget(null);
      setSuspendReason('');
      setSuspendNote('');
      setSuspendDays('7');
      await loadOperators(operatorSearch);
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Could not suspend the operator.', type: 'error' });
    } finally {
      setSuspendBusy(false);
    }
  };

  const handleUnsuspend = async (operator: AdminOperatorView) => {
    setSuspendBusy(true);
    try {
      const res = await fetchWithRetry(adminApiUrl(`/api/admin/operators/${encodeURIComponent(operator.id)}/unsuspend`), {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ reason: 'Admin review ke baad suspension hataayi gayi.' })
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || 'Could not unsuspend the operator.');
      setMessage({ text: data.message || 'Operator unsuspended.', type: 'ok' });
      setHistoryTarget(null);
      await loadOperators(operatorSearch);
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Could not unsuspend the operator.', type: 'error' });
    } finally {
      setSuspendBusy(false);
    }
  };

  const loadData = useCallback(async () => {
    if (!token.trim()) {
      setMessage({ text: 'Enter the ADMIN_TOKEN to open the security console.', type: 'error' });
      return;
    }
    setIsLoading(true);
    setMessage(null);
    try {
      const query = new URLSearchParams({ limit: '200' });
      if (verdictFilter !== 'ALL') query.set('verdict', verdictFilter);
      if (countryFilter.trim()) query.set('country', countryFilter.trim());

      const [summaryResponse, logResponse, upiResponse] = await Promise.all([
        fetchWithRetry(adminApiUrl('/api/admin/security/summary'), { headers: authHeaders }),
        fetchWithRetry(adminApiUrl(`/api/admin/security/log?${query.toString()}`), { headers: authHeaders }),
        fetchWithRetry(adminApiUrl('/api/admin/settings/upi'), { headers: authHeaders })
      ]);

      const summaryData = await parseJsonResponse(summaryResponse);
      const logData = await parseJsonResponse(logResponse);
      const upiData = await parseJsonResponse(upiResponse);

      if (!summaryResponse.ok || !summaryData.success) {
        throw new Error(summaryData.error || 'Could not load the security summary.');
      }
      if (!logResponse.ok || !logData.success) {
        throw new Error(logData.error || 'Could not load the attack log.');
      }

      setSummary(summaryData.summary as SecuritySummary);
      setEvents((logData.events as SecurityEvent[]) || []);
      if (upiResponse.ok && upiData.success) {
        setUpiSettings(upiData.settings as AdminUpiSettings);
        setUpiInput(upiData.settings?.upiId || '');
        setUpiNameInput(upiData.settings?.payeeName || '');
      }
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Could not load security data.', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  }, [authHeaders, countryFilter, token, verdictFilter]);

  useEffect(() => {
    if (isAdminConsoleAvailableLocally() && token) void loadData();
  }, [token, loadData]);

  useEffect(() => {
    if (isAdminConsoleAvailableLocally() && token) void loadOperators('');
  }, [token, loadOperators]);

  useEffect(() => {
    if (isAdminConsoleAvailableLocally() && token) void loadTracking();
  }, [token, loadTracking]);

  useEffect(() => {
    if (!isAdminConsoleAvailableLocally() || !token) return;
    void loadLocalOperatorRequests(false);
    const interval = window.setInterval(() => {
      void loadLocalOperatorRequests(true);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [token, loadLocalOperatorRequests]);

  const handleSaveToken = () => {
    const clean = tokenInput.trim();
    setToken(clean);
    if (clean) {
      setMessage({ text: 'Admin token set for this page session.', type: 'ok' });
    } else {
      setMessage({ text: 'Admin token cleared.', type: 'ok' });
    }
  };

  const handleBlockIp = async (ip: string, action: 'block' | 'unblock') => {
    try {
      const response = await fetchWithRetry(adminApiUrl(`/api/admin/security/${action}-ip`), {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ ip })
      });
      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success) throw new Error(data.error || 'Action failed.');
      setMessage({
        text: action === 'block' ? `Blocked ${ip}.` : `Unblocked ${ip}.`,
        type: 'ok'
      });
      await loadData();
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Action failed.', type: 'error' });
    }
  };

  const confirmBlockUser = async () => {
    if (!blockTarget) return;
    if (blockReason.trim().length < 3) {
      setMessage({ text: tr('Block reason is mandatory.', 'ब्लॉक का कारण अनिवार्य है।'), type: 'error' });
      return;
    }
    setBlockBusyId(blockTarget.id);
    try {
      const res = await fetchWithRetry(adminApiUrl(`/api/admin/users/${encodeURIComponent(blockTarget.id)}/block`), {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ reason: blockReason.trim(), orderId: blockTarget.blockedOrderId || '' })
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || tr('Could not block the account.', 'खाता ब्लॉक नहीं हो सका।'));
      setMessage({ text: data.message || tr('Account blocked.', 'खाता ब्लॉक हो गया।'), type: 'ok' });
      setBlockTarget(null);
      setBlockReason('');
      await loadTracking();
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : tr('Action failed.', 'कार्य विफल।'), type: 'error' });
    } finally {
      setBlockBusyId('');
    }
  };

  const toggleUserBlock = async (user: AdminTrackedUser) => {
    if (!user.blocked) {
      setBlockTarget(user);
      setBlockReason('');
      return;
    }
    setBlockBusyId(user.id);
    try {
      const res = await fetchWithRetry(adminApiUrl(`/api/admin/users/${encodeURIComponent(user.id)}/unblock`), {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ reason: tr('Admin review — block removed.', 'एडमिन समीक्षा के बाद ब्लॉक हटाया गया।') })
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || tr('Could not unblock the account.', 'खाता अनब्लॉक नहीं हो सका।'));
      setMessage({ text: data.message || tr('Account unblocked.', 'खाता अनब्लॉक हो गया।'), type: 'ok' });
      await loadTracking();
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : tr('Action failed.', 'कार्य विफल।'), type: 'error' });
    } finally {
      setBlockBusyId('');
    }
  };

  const filteredTrackedOrders = trackedOrders.filter(order => {
    const query = orderSearch.trim().toLowerCase();
    if (!query) return true;
    return [order.id, order.citizen.name, order.citizen.phone, order.operator.name, order.reason]
      .some(value => String(value || '').toLowerCase().includes(query));
  });

  const blockedSet = useMemo(() => new Set(summary?.blockedIpList || []), [summary]);

  const handleSaveUpi = async () => {
    setIsSavingUpi(true);
    try {
      const response = await fetchWithRetry(adminApiUrl('/api/admin/settings/upi'), {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ upiId: upiInput.trim(), payeeName: upiNameInput.trim() })
      });
      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not save the admin UPI.');
      setUpiSettings(data.settings as AdminUpiSettings);
      setMessage({ text: data.message || 'Admin UPI saved.', type: 'ok' });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Could not save the admin UPI.', type: 'error' });
    } finally {
      setIsSavingUpi(false);
    }
  };

  const handleClearUpi = async () => {
    setIsSavingUpi(true);
    try {
      const response = await fetchWithRetry(adminApiUrl('/api/admin/settings/upi'), {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ upiId: '', payeeName: '' })
      });
      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not clear the admin UPI.');
      setUpiSettings(data.settings as AdminUpiSettings);
      setUpiInput(data.settings?.upiId || '');
      setMessage({ text: data.message || 'Admin UPI cleared.', type: 'ok' });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Could not clear the admin UPI.', type: 'error' });
    } finally {
      setIsSavingUpi(false);
    }
  };

  const statCards = summary
    ? [
        { label: 'Requests (24h)', value: summary.last24hRequests, icon: Activity, tone: 'text-cyan-300' },
        { label: 'Blocked', value: summary.blocked, icon: ShieldAlert, tone: 'text-rose-300' },
        { label: 'Suspicious', value: summary.suspicious, icon: ShieldCheck, tone: 'text-amber-300' },
        { label: 'Via Cloudflare', value: summary.viaCloudflare, icon: Globe2, tone: 'text-emerald-300' },
        { label: 'Direct to origin', value: summary.directToOrigin, icon: Server, tone: 'text-orange-300' }
      ]
    : [];

  if (!isAdminConsoleAvailableLocally()) {
      return (
        <div className="min-h-screen bg-[#050914] text-white flex items-center justify-center p-6">
          <div className="max-w-md rounded-2xl border border-white/10 bg-[#0A1020] p-6 text-center">
            <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-rose-400" />
            <h1 className="text-lg font-black">Admin console is available only on localhost.</h1>
            <button onClick={onBack} className="mt-4 rounded-xl bg-white/[0.08] px-4 py-2 text-sm font-bold">
              Back
            </button>
          </div>
        </div>
      );
  }

  return (
    <LocalizedTree language={language}>
    <div className="min-h-screen bg-[#050914] text-white px-4 py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-7 h-7 text-rose-400" />
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight">Admin Security Console</h1>
              <p className="text-xs text-slate-400">Localhost-only controls • live website backend: {new URL(API_FALLBACK_ORIGIN).host}</p>
            </div>
          </div>
          <button
            onClick={onBack}
            className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-cyan-300 hover:text-white border border-white/10 text-xs font-bold transition"
          >
            Back
          </button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0A1020]/80 p-4 space-y-3">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-cyan-400" /> ADMIN_TOKEN
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              value={tokenInput}
              onChange={event => setTokenInput(event.target.value)}
              placeholder="Paste the ADMIN_TOKEN from the server env"
              className="flex-1 h-11 px-4 rounded-xl bg-[#090F1D] border border-white/10 focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-500/20 text-sm font-medium outline-none"
            />
            <button
              onClick={handleSaveToken}
              className="h-11 px-5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold transition"
            >
              Save & Load
            </button>
            <button
              onClick={() => void loadData()}
              disabled={isLoading}
              className="h-11 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-cyan-300 text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
          {message && (
            <p role="status" className={`text-xs font-semibold ${message.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'}`}>
              {message.text}
            </p>
          )}
        </div>

        <GovernmentNoticeSourcesAdmin token={token} />

        <section className="rounded-2xl border border-amber-400/20 bg-[#0A1020]/80 p-4 space-y-3" aria-live="polite">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div>
                <h2 className="text-sm font-black text-white">Areas needing a Jan Seva operator</h2>
                <p className="text-[11px] text-slate-400">Live requests refresh every 5 seconds. New requests stay here until you mark them handled.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleEnableBrowserNotifications()}
                disabled={notificationPermission === 'granted' || notificationPermission === 'unsupported'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-bold text-amber-200 disabled:opacity-50"
              >
                <Bell className="h-3.5 w-3.5" />
                {notificationPermission === 'granted' ? 'Desktop alerts enabled' : 'Enable desktop alerts'}
              </button>
              <button
                type="button"
                onClick={() => void loadLocalOperatorRequests(false)}
                disabled={isLoadingLocalRequests}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-bold text-slate-200 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoadingLocalRequests ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
          {localOperatorRequests.length === 0 ? (
            <p className="rounded-xl border border-white/5 bg-black/20 px-3 py-4 text-center text-xs text-slate-400">
              No open locality requests.
            </p>
          ) : (
            <div className="grid gap-2">
              {localOperatorRequests.map(request => (
                <article key={request.id} className="flex flex-col gap-3 rounded-xl border border-white/10 bg-black/20 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-bold text-white">{request.clientName} • {request.serviceName}</p>
                    <p className="flex items-center gap-1 text-xs text-amber-200">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {[request.city, request.district].filter(Boolean).join(', ') || 'Location not provided'}
                    </p>
                    <p className="flex items-center gap-1 text-[10px] text-slate-500">
                      <Clock className="h-3 w-3" />
                      {new Date(request.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleResolveLocalRequest(request)}
                    disabled={resolvingLocalRequestId === request.id}
                    className="shrink-0 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
                  >
                    {resolvingLocalRequestId === request.id ? 'Saving…' : 'Mark handled'}
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        {upiSettings && (
          <div className="rounded-2xl border border-white/10 bg-[#0A1020]/80 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-amber-300" />
              <h2 className="text-sm font-black text-white">Admin Fee UPI (platform commission)</h2>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Yeh UPI ID citizen ke &quot;Admin Fee&quot; QR me dikhti hai. Save karte hi turant apply ho jaati hai aur MongoDB me permanently save hoti hai — server restart ya redeploy par bhi nahi jaati.
              {!upiSettings.upiId && ' Abhi koi UPI set nahi hai, isliye citizen ko Admin Fee QR nahi dikh raha.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={upiInput}
                onChange={event => setUpiInput(event.target.value)}
                placeholder="admin upi id (e.g. digiseva@okaxis)"
                className="flex-1 h-10 px-3 rounded-xl bg-[#090F1D] border border-white/10 text-xs font-mono text-white outline-none focus:border-cyan-400/70"
                autoComplete="off"
              />
              <input
                value={upiNameInput}
                onChange={event => setUpiNameInput(event.target.value)}
                placeholder="Payee name"
                className="flex-1 h-10 px-3 rounded-xl bg-[#090F1D] border border-white/10 text-xs text-white outline-none focus:border-cyan-400/70"
                autoComplete="off"
              />
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <button
                onClick={() => void handleSaveUpi()}
                disabled={isSavingUpi}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-bold transition disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" /> Save Admin UPI
              </button>
              <button
                onClick={() => void handleClearUpi()}
                disabled={isSavingUpi}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-300 text-xs font-bold transition disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
              <span className="text-[10px] font-mono text-slate-500">
                Current: {upiSettings.upiId || '(not set)'} • source: {upiSettings.source}
              </span>
            </div>
          </div>
        )}

        {/* 🚫 Operator Management — list, suspend, unsuspend, audit trail */}
        <div className="rounded-2xl border border-white/10 bg-[#0A1020]/80 p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-cyan-300" />
              <div>
                <h2 className="text-sm font-black text-white">Operator Management</h2>
                <p className="text-[11px] text-slate-400">Suspend / unsuspend bids with proof-based reason &amp; audit trail.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-rose-300">
                {operators.filter(item => item.bidsSuspended).length} suspended
              </span>
              <button
                onClick={() => void loadOperators(operatorSearch)}
                disabled={operatorsLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/10 text-xs text-slate-300 hover:bg-white/[0.12] disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${operatorsLoading ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                value={operatorSearch}
                onChange={event => setOperatorSearch(event.target.value)}
                onKeyDown={event => { if (event.key === 'Enter') void loadOperators(operatorSearch); }}
                placeholder="Search by name, CSC ID, phone, email, district…"
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#090F1D] border border-white/10 text-xs text-white outline-none focus:border-cyan-400/70"
              />
            </div>
            <button
              onClick={() => void loadOperators(operatorSearch)}
              disabled={operatorsLoading}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold transition disabled:opacity-50"
            >
              Search
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="text-slate-400 uppercase tracking-wider">
                <tr className="border-b border-white/10">
                  <th className="py-2 pr-3">Operator</th>
                  <th className="py-2 pr-3">Contact</th>
                  <th className="py-2 pr-3">Location</th>
                  <th className="py-2 pr-3">Active</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {operators.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">
                      {operatorsLoading ? 'Loading operators…' : 'No operators found.'}
                    </td>
                  </tr>
                )}
                {operators.map(operator => (
                  <tr key={operator.id + (operator.accountId || '')} className="border-b border-white/5 align-top">
                    <td className="py-2 pr-3">
                      <p className="font-bold text-white">{operator.centerName || operator.name}</p>
                      <p className="text-[10px] text-slate-400">
                        {operator.name} • {operator.cscId || operator.id}
                        <span className={`ml-1.5 px-1.5 py-0.5 rounded font-bold ${operator.role === 'filler' ? 'bg-violet-500/20 text-violet-200' : 'bg-cyan-500/20 text-cyan-200'}`}>
                          {operator.role === 'filler' ? 'Form Expert' : 'Jan Seva'}
                        </span>
                      </p>
                    </td>
                    <td className="py-2 pr-3 text-slate-300">
                      <p className="font-mono">{operator.phone || '-'}</p>
                      <p className="text-[10px] text-slate-500 truncate max-w-[160px]" title={operator.email}>{operator.email || '-'}</p>
                    </td>
                    <td className="py-2 pr-3 text-slate-300">
                      <p>{operator.city || '-'}</p>
                      <p className="text-[10px] text-slate-500">{operator.district}{operator.state ? `, ${operator.state}` : ''}</p>
                    </td>
                    <td className="py-2 pr-3 font-mono text-cyan-300">{operator.activeBidCount}</td>
                    <td className="py-2 pr-3 max-w-[220px]">
                      {operator.bidsSuspended ? (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-200 border border-rose-400/30 font-bold">
                            <UserX className="w-3 h-3" /> Suspended
                          </span>
                          <p className="text-[10px] text-rose-200/80 break-words" title={operator.bidsSuspendedReason}>{operator.bidsSuspendedReason || 'No reason recorded.'}</p>
                          <p className="text-[10px] text-slate-400">
                            {operator.bidsSuspendedUntil
                              ? `Until ${new Date(operator.bidsSuspendedUntil).toLocaleString()}`
                              : 'Permanent'}
                          </p>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-200 border border-emerald-400/20 font-bold">
                          <UserCheck className="w-3 h-3" /> Active
                        </span>
                      )}
                    </td>
                    <td className="py-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {operator.bidsSuspended ? (
                          <button
                            onClick={() => void handleUnsuspend(operator)}
                            disabled={suspendBusy}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-[10px] font-bold hover:bg-emerald-500/25 disabled:opacity-50"
                          >
                            <UserCheck className="w-3 h-3" /> Unsuspend
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setSuspendTarget(operator);
                              setSuspendReason('');
                              setSuspendNote('');
                              setSuspendDays('7');
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-200 text-[10px] font-bold hover:bg-rose-500/25"
                          >
                            <UserX className="w-3 h-3" /> Suspend
                          </button>
                        )}
                        <button
                          onClick={() => setHistoryTarget(operator)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-slate-300 text-[10px] font-bold hover:bg-white/[0.12]"
                        >
                          <Clock className="w-3 h-3" /> History
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 🚫 Blocked / Flagged Users + All Orders tracking */}
        <div className="rounded-2xl border border-rose-500/20 bg-[#0A1020]/80 p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <Ban className="w-4 h-4 text-rose-300" />
              <div>
                <h2 className="text-sm font-black text-white">{tr('Blocked / Flagged Users', 'ब्लॉक / फ्लैग किए गए उपयोगकर्ता')}</h2>
                <p className="text-[11px] text-slate-400">
                  {tr('Citizen + operator accounts with full reason and order reference.', 'नागरिक + ऑपरेटर खाते, कारण और ऑर्डर संदर्भ सहित।')}
                </p>
              </div>
            </div>
            <button
              onClick={() => void loadTracking()}
              disabled={trackingLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/10 text-xs text-slate-300 hover:bg-white/[0.12] disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${trackingLoading ? 'animate-spin' : ''}`} /> {tr('Refresh', 'रिफ्रेश')}
            </button>
          </div>
          {trackedUsers.length === 0 ? (
            <p className="rounded-xl border border-white/5 bg-black/20 px-3 py-4 text-center text-xs text-slate-400">
              {tr('No blocked or flagged accounts.', 'कोई ब्लॉक या फ्लैग खाता नहीं है।')}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="text-slate-400 uppercase tracking-wider">
                  <tr className="border-b border-white/10">
                    <th className="py-2 pr-3">{tr('Name / Contact', 'नाम / संपर्क')}</th>
                    <th className="py-2 pr-3">{tr('Role', 'भूमिका')}</th>
                    <th className="py-2 pr-3">{tr('Order ID', 'ऑर्डर आईडी')}</th>
                    <th className="py-2 pr-3">{tr('Reason', 'कारण')}</th>
                    <th className="py-2">{tr('Action', 'कार्रवाई')}</th>
                  </tr>
                </thead>
                <tbody>
                  {trackedUsers.map(user => (
                    <tr key={user.id} className="border-b border-white/5 align-top">
                      <td className="py-2 pr-3">
                        <p className="font-bold text-white">{user.name || '-'}</p>
                        <p className="text-slate-400">{user.phone || '-'}</p>
                        <p className="text-slate-500">{user.email || '-'}</p>
                      </td>
                      <td className="py-2 pr-3 text-slate-300">{user.roleLabel}</td>
                      <td className="py-2 pr-3 font-mono text-cyan-300">{user.blockedOrderId || user.orderIds?.[0] || '-'}</td>
                      <td className="py-2 pr-3 text-rose-200">{user.blockReason || '-'}</td>
                      <td className="py-2">
                        <button
                          onClick={() => void toggleUserBlock(user)}
                          disabled={blockBusyId === user.id}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-bold disabled:opacity-50 ${
                            user.blocked
                              ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/25'
                              : 'bg-rose-500/15 border-rose-400/30 text-rose-200 hover:bg-rose-500/25'
                          }`}
                        >
                          {user.blocked ? <UserCheck className="w-3 h-3" /> : <UserX className="w-3 h-3" />}
                          {user.blocked ? tr('Unblock', 'अनब्लॉक') : tr('Block', 'ब्लॉक')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0A1020]/80 p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-cyan-300" />
              <div>
                <h2 className="text-sm font-black text-white">{tr('All Orders', 'सभी ऑर्डर')}</h2>
                <p className="text-[11px] text-slate-400">
                  {tr('Citizen, operator, reason and payment state in one table.', 'नागरिक, ऑपरेटर, कारण और भुगतान स्थिति एक ही तालिका में।')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
                <input
                  value={orderSearch}
                  onChange={event => setOrderSearch(event.target.value)}
                  placeholder={tr('Search order / citizen / operator', 'ऑर्डर / नागरिक / ऑपरेटर खोजें')}
                  className="h-9 w-56 pl-8 pr-3 rounded-xl bg-[#090F1D] border border-white/10 text-xs text-white outline-none focus:border-cyan-400/70"
                />
              </div>
              <button
                onClick={() => void loadTracking()}
                disabled={trackingLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/10 text-xs text-slate-300 hover:bg-white/[0.12] disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${trackingLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
          {filteredTrackedOrders.length === 0 ? (
            <p className="rounded-xl border border-white/5 bg-black/20 px-3 py-4 text-center text-xs text-slate-400">
              {tr('No orders found.', 'कोई ऑर्डर नहीं मिला।')}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="text-slate-400 uppercase tracking-wider">
                  <tr className="border-b border-white/10">
                    <th className="py-2 pr-3">{tr('Order ID', 'ऑर्डर आईडी')}</th>
                    <th className="py-2 pr-3">{tr('Citizen', 'नागरिक')}</th>
                    <th className="py-2 pr-3">{tr('Assigned Operator', 'असाइन ऑपरेटर')}</th>
                    <th className="py-2 pr-3">{tr('Reason', 'कारण')}</th>
                    <th className="py-2 pr-3">{tr('Payment', 'भुगतान')}</th>
                    <th className="py-2 pr-3">{tr('Citizen Toggle', 'नागरिक टॉगल')}</th>
                    <th className="py-2">{tr('Operator Toggle', 'ऑपरेटर टॉगल')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTrackedOrders.map(order => (
                    <tr key={order.id} className="border-b border-white/5 align-top">
                      <td className="py-2 pr-3 font-mono text-cyan-300">{order.id}</td>
                      <td className="py-2 pr-3">
                        <p className="font-bold text-white">{order.citizen.name || '-'}</p>
                        <p className="text-slate-400">{order.citizen.phone || '-'}</p>
                      </td>
                      <td className="py-2 pr-3">
                        <p className="font-bold text-white">{order.operator.name || tr('Not assigned', 'असाइन नहीं')}</p>
                        <p className="text-slate-400">{order.operator.roleLabel || '-'}</p>
                        <p className="text-slate-500 font-mono">{order.operator.id || '-'}</p>
                      </td>
                      <td className={`py-2 pr-3 ${order.reason ? 'text-rose-200' : 'text-slate-500'}`}>{order.reason || '-'}</td>
                      <td className="py-2 pr-3">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          order.isPaymentDoneInApp
                            ? 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/20'
                            : 'bg-amber-500/15 text-amber-200 border border-amber-400/20'
                        }`}>
                          {order.isPaymentDoneInApp ? tr('Paid', 'पेड') : tr('Unpaid', 'अनपेड')}
                        </span>
                        {order.paymentVerificationStatus === 'reported' && (
                          <p className="text-[10px] text-amber-300 mt-1">UTR reported — hold</p>
                        )}
                      </td>
                      <td className="py-2">
                        {order.citizen.accountId ? (
                          <button
                            onClick={() => {
                              const user = trackedUsers.find(item => item.id === order.citizen.accountId);
                              void toggleUserBlock(user || {
                                id: order.citizen.accountId,
                                name: order.citizen.name,
                                phone: order.citizen.phone,
                                email: order.citizen.email,
                                role: 'client',
                                roleLabel: tr('Citizen', 'नागरिक'),
                                blocked: order.citizen.blocked,
                                blockReason: order.citizen.blockReason,
                                blockedOrderId: order.id
                              });
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-bold ${
                              order.citizen.blocked
                                ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/25'
                                : 'bg-rose-500/15 border-rose-400/30 text-rose-200 hover:bg-rose-500/25'
                            }`}
                          >
                            {order.citizen.blocked ? <UserCheck className="w-3 h-3" /> : <UserX className="w-3 h-3" />}
                            {order.citizen.blocked ? tr('Unblock', 'अनब्लॉक') : tr('Block', 'ब्लॉक')}
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-500">-</span>
                        )}
                      </td>
                      <td className="py-2">
                        {order.operator.accountId ? (
                          <button
                            onClick={() => {
                              const user = trackedUsers.find(item => item.id === order.operator.accountId);
                              void toggleUserBlock(user || {
                                id: order.operator.accountId,
                                name: order.operator.name || tr('Operator', 'ऑपरेटर'),
                                phone: '',
                                email: '',
                                role: order.operator.roleLabel.includes('Expert') ? 'filler' : 'vle',
                                roleLabel: order.operator.roleLabel,
                                blocked: order.operator.blocked,
                                blockReason: order.operator.blockReason,
                                blockedOrderId: order.id
                              });
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-bold ${
                              order.operator.blocked
                                ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/25'
                                : 'bg-rose-500/15 border-rose-400/30 text-rose-200 hover:bg-rose-500/25'
                            }`}
                          >
                            {order.operator.blocked ? <UserCheck className="w-3 h-3" /> : <UserX className="w-3 h-3" />}
                            {order.operator.blocked ? tr('Unblock', 'अनब्लॉक') : tr('Block', 'ब्लॉक')}
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-500">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Block account modal */}
        {blockTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 overflow-y-auto">
            <div className="w-full max-w-lg rounded-2xl border border-rose-500/30 bg-[#0A1020] p-5 space-y-4 my-auto">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-white">{tr('Block Account', 'खाता ब्लॉक करें')}</h3>
                  <p className="text-[11px] text-slate-400">{blockTarget.name} • {blockTarget.phone || blockTarget.email}</p>
                </div>
                <button onClick={() => setBlockTarget(null)} className="text-slate-400 hover:text-white text-xs font-bold">✕</button>
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-slate-300">{tr('Reason (mandatory) *', 'कारण (अनिवार्य) *')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {USER_BLOCK_REASON_PRESETS.map(preset => (
                    <button
                      key={preset}
                      onClick={() => setBlockReason(preset)}
                      className={`text-left text-[10px] px-2 py-1 rounded-lg border transition ${
                        blockReason === preset
                          ? 'bg-rose-500/20 border-rose-400/50 text-rose-100'
                          : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/[0.08]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  value={blockReason}
                  onChange={event => setBlockReason(event.target.value)}
                  placeholder={tr('Ya apna reason likhein…', 'या अपना कारण लिखें…')}
                  className="w-full h-9 px-3 rounded-xl bg-[#090F1D] border border-white/10 text-xs text-white outline-none focus:border-rose-400/70"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button onClick={() => setBlockTarget(null)} className="px-4 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-slate-300 text-xs font-bold hover:bg-white/[0.12]">
                  {tr('Cancel', 'रद्द करें')}
                </button>
                <button
                  onClick={() => void confirmBlockUser()}
                  disabled={blockBusyId === blockTarget.id || blockReason.trim().length < 3}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white text-xs font-bold disabled:opacity-50"
                >
                  <UserX className="w-3.5 h-3.5" /> {tr('Confirm Block', 'ब्लॉक पक्का करें')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Suspend modal */}
        {suspendTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 overflow-y-auto">
            <div className="w-full max-w-lg rounded-2xl border border-rose-500/30 bg-[#0A1020] p-5 space-y-4 my-auto">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-white">Suspend Operator</h3>
                  <p className="text-[11px] text-slate-400">{suspendTarget.centerName || suspendTarget.name} • {suspendTarget.cscId || suspendTarget.id}</p>
                </div>
                <button onClick={() => setSuspendTarget(null)} className="text-slate-400 hover:text-white text-xs font-bold">✕</button>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-slate-300">Reason (proof-based) *</p>
                <div className="flex flex-wrap gap-1.5">
                  {SUSPENSION_REASON_PRESETS.map(preset => (
                    <button
                      key={preset}
                      onClick={() => setSuspendReason(preset)}
                      className={`text-left text-[10px] px-2 py-1 rounded-lg border transition ${
                        suspendReason === preset
                          ? 'bg-rose-500/20 border-rose-400/50 text-rose-100'
                          : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/[0.08]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <textarea
                  value={suspendReason}
                  onChange={event => setSuspendReason(event.target.value)}
                  rows={2}
                  placeholder="Ya apna reason likhein…"
                  className="w-full px-3 py-2 rounded-xl bg-[#090F1D] border border-white/10 text-xs text-white outline-none focus:border-rose-400/70"
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-slate-300">Duration</p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Permanent', value: '0' },
                    { label: '7 days', value: '7' },
                    { label: '15 days', value: '15' },
                    { label: '30 days', value: '30' }
                  ].map(option => (
                    <button
                      key={option.value}
                      onClick={() => setSuspendDays(option.value)}
                      className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold transition ${
                        suspendDays === option.value
                          ? 'bg-rose-500/20 border-rose-400/50 text-rose-100'
                          : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/[0.08]'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500">Temporary suspension khud expire ho jaati hai. Permanent sirf admin unsuspend kar sakta hai.</p>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-slate-300">Note (optional)</p>
                <input
                  value={suspendNote}
                  onChange={event => setSuspendNote(event.target.value)}
                  placeholder="Order ID, proof reference, complaint details…"
                  className="w-full h-9 px-3 rounded-xl bg-[#090F1D] border border-white/10 text-xs text-white outline-none focus:border-rose-400/70"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button onClick={() => setSuspendTarget(null)} className="px-4 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-slate-300 text-xs font-bold hover:bg-white/[0.12]">
                  Cancel
                </button>
                <button
                  onClick={() => void handleSuspend()}
                  disabled={suspendBusy || !suspendReason.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-bold transition disabled:opacity-50"
                >
                  <UserX className="w-3.5 h-3.5" /> {suspendBusy ? 'Suspending…' : 'Confirm Suspend'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* History modal */}
        {historyTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 overflow-y-auto">
            <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#0A1020] p-5 space-y-3 my-auto">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-white">Suspension History</h3>
                  <p className="text-[11px] text-slate-400">{historyTarget.centerName || historyTarget.name} • {historyTarget.cscId || historyTarget.id}</p>
                </div>
                <button onClick={() => setHistoryTarget(null)} className="text-slate-400 hover:text-white text-xs font-bold">✕</button>
              </div>
              {historyTarget.suspensionHistory.length === 0 ? (
                <p className="text-[11px] text-slate-500">No suspension history yet.</p>
              ) : (
                <ul className="space-y-2 max-h-[60vh] overflow-y-auto">
                  {[...historyTarget.suspensionHistory].reverse().map((entry, index) => (
                    <li key={`${entry.at}-${index}`} className="rounded-xl border border-white/10 bg-[#090F1D] p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          entry.action === 'suspend'
                            ? 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
                            : entry.action === 'unsuspend'
                              ? 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/20'
                              : 'bg-amber-500/15 text-amber-200 border border-amber-400/20'
                        }`}>
                          {entry.action === 'suspend' ? 'Suspended' : entry.action === 'unsuspend' ? 'Unsuspended' : 'Auto-expired'}
                        </span>
                        <span className="text-[10px] text-slate-500">{new Date(entry.at).toLocaleString()}</span>
                      </div>
                      <p className="text-[11px] text-slate-300">{entry.reason}</p>
                      {entry.days ? <p className="text-[10px] text-slate-400">Duration: {entry.days} day(s)</p> : null}
                      {entry.note ? <p className="text-[10px] text-slate-400">Note: {entry.note}</p> : null}
                      {entry.by ? <p className="text-[10px] text-slate-500">By: {entry.by}</p> : null}
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <button onClick={() => setHistoryTarget(null)} className="px-4 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-slate-300 text-xs font-bold hover:bg-white/[0.12]">
                  Close
                </button>
                {historyTarget.bidsSuspended && (
                  <button
                    onClick={() => void handleUnsuspend(historyTarget)}
                    disabled={suspendBusy}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold transition disabled:opacity-50"
                  >
                    <UserCheck className="w-3.5 h-3.5" /> Unsuspend
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {summary && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {statCards.map(card => (
                <div key={card.label} className="rounded-2xl border border-white/10 bg-[#0A1020]/80 p-4">
                  <card.icon className={`w-4 h-4 mb-2 ${card.tone}`} />
                  <p className="text-2xl font-black">{card.value}</p>
                  <p className="text-[11px] text-slate-400 font-semibold">{card.label}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <MiniList title="Top blocked IPs" items={summary.topBlockedIps} language={language} />
              <MiniList title="Top attacked paths" items={summary.topPaths} language={language} />
              <MiniList title="Traffic by country" items={summary.byCountry} language={language} />
            </div>

            {summary.blockedIpList.length > 0 && (
              <div className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.06] p-4">
                <p className="text-xs font-bold text-rose-300 mb-2">Manually blocked IPs ({summary.blockedIpList.length})</p>
                <div className="flex flex-wrap gap-2">
                  {summary.blockedIpList.map(ip => (
                    <button
                      key={ip}
                      onClick={() => void handleBlockIp(ip, 'unblock')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-200 text-[11px] font-mono hover:bg-rose-500/25 transition"
                    >
                      <Unlock className="w-3 h-3" /> {ip}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}


        <div className="rounded-2xl border border-white/10 bg-[#0A1020]/80 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-300" />
              <p className="text-sm font-bold text-white">Admin Payment Ledger (Auto-Verified)</p>
            </div>
            <button onClick={() => void loadLedger()} disabled={ledgerLoading} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/10 text-xs text-slate-300 hover:bg-white/[0.12]">
              <RefreshCw className={`w-3 h-3 ${ledgerLoading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
          <p className="text-[11px] text-slate-400">Auto entries created when citizen ticks Admin QR + operator confirms Govt &amp; Operator shares. Reconcile or Reverse from here.</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input value={ledgerNote} onChange={e => setLedgerNote(e.target.value)} placeholder="Note for reconcile/reverse (optional)" className="flex-1 h-9 px-3 rounded-xl bg-[#090F1D] border border-white/10 text-xs text-white outline-none" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="text-slate-400 uppercase tracking-wider">
                <tr className="border-b border-white/10">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Order ID</th>
                  <th className="py-2 pr-3">Citizen</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Source</th>
                  <th className="py-2 pr-3">Note</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {ledger.length === 0 && (
                  <tr><td colSpan={8} className="py-6 text-center text-slate-500">No ledger entries yet.</td></tr>
                )}
                {ledger.map((entry: any) => (
                  <tr key={entry.id} className="border-b border-white/5 align-top">
                    <td className="py-2 pr-3 text-slate-400 whitespace-nowrap">{entry.createdAt ? new Date(entry.createdAt).toLocaleString() : '-'}</td>
                    <td className="py-2 pr-3 font-mono text-cyan-300">{entry.orderId}</td>
                    <td className="py-2 pr-3 text-slate-300">{entry.citizenName || '-'}</td>
                    <td className="py-2 pr-3 font-mono text-emerald-300">₹{entry.amount}</td>
                    <td className="py-2 pr-3">
                      <span className={`px-2 py-0.5 rounded-md font-bold ${entry.status === 'Auto-Verified' ? 'bg-amber-500/20 text-amber-200 border border-amber-400/30' : entry.status === 'Reconciled' ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30' : 'bg-rose-500/20 text-rose-200 border border-rose-400/30'}`}>{entry.status}</span>
                    </td>
                    <td className="py-2 pr-3 text-slate-400 max-w-[200px] truncate" title={entry.source}>{entry.source}</td>
                    <td className="py-2 pr-3 text-slate-400 max-w-[200px] truncate" title={entry.note}>{entry.note || '-'}</td>
                    <td className="py-2 flex items-center gap-1.5">
                      {entry.status !== 'Reconciled' && (
                        <button onClick={() => void updateLedgerStatus(entry.id, 'Reconciled')} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-[10px] font-bold">
                          <CheckCircle className="w-3 h-3" /> Reconcile
                        </button>
                      )}
                      {entry.status !== 'Reversed' && (
                        <button onClick={() => void updateLedgerStatus(entry.id, 'Reversed')} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-200 text-[10px] font-bold">
                          <XCircle className="w-3 h-3" /> Reverse
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>


        <div className="rounded-2xl border border-white/10 bg-[#0A1020]/80 p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2 items-center">
            <select
              value={verdictFilter}
              onChange={event => setVerdictFilter(event.target.value as 'ALL' | SecurityVerdict)}
              className="h-10 px-3 rounded-xl bg-[#090F1D] border border-white/10 text-xs font-semibold outline-none"
            >
              <option value="ALL">All traffic</option>
              <option value="BLOCKED">Blocked only</option>
              <option value="SUSPICIOUS">Suspicious only</option>
              <option value="ALLOWED">Allowed only</option>
            </select>
            <input
              value={countryFilter}
              onChange={event => setCountryFilter(event.target.value)}
              placeholder="Filter by country code (e.g. IN)"
              className="h-10 px-3 rounded-xl bg-[#090F1D] border border-white/10 text-xs font-semibold outline-none flex-1"
            />
            <button
              onClick={() => void loadData()}
              className="h-10 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-cyan-300 text-xs font-bold transition"
            >
              Apply filter
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="text-slate-400 uppercase tracking-wider">
                <tr className="border-b border-white/10">
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">IP</th>
                  <th className="py-2 pr-3">Country</th>
                  <th className="py-2 pr-3">Path</th>
                  <th className="py-2 pr-3">Score</th>
                  <th className="py-2 pr-3">Verdict</th>
                  <th className="py-2 pr-3">Reasons</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {events.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-500">
                      No traffic captured yet.
                    </td>
                  </tr>
                )}
                {events.map(event => (
                  <tr key={event.id} className="border-b border-white/5 align-top">
                    <td className="py-2 pr-3 font-mono text-slate-400 whitespace-nowrap">
                      {new Date(event.time).toLocaleString()}
                    </td>
                    <td className="py-2 pr-3 font-mono text-cyan-300 whitespace-nowrap">{event.ip}</td>
                    <td className="py-2 pr-3 font-mono text-slate-300 whitespace-nowrap">
                      {event.country || 'XX'}
                    </td>
                    <td className="py-2 pr-3 font-mono text-slate-300 max-w-[240px] truncate" title={`${event.method} ${event.path}`}>
                      {event.method} {event.path}
                    </td>
                    <td className="py-2 pr-3 font-mono text-slate-300">{event.score}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold ${
                          event.verdict === 'BLOCKED'
                            ? 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
                            : event.verdict === 'SUSPICIOUS'
                              ? 'bg-amber-500/20 text-amber-200 border border-amber-400/30'
                              : 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/20'
                        }`}
                      >
                        {event.verdict}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-slate-400 max-w-[260px]">
                      <span className="break-words">{event.reasons.join(', ') || '—'}</span>
                    </td>
                    <td className="py-2">
                      {blockedSet.has(event.ip) ? (
                        <button
                          onClick={() => void handleBlockIp(event.ip, 'unblock')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-[10px] font-bold hover:bg-emerald-500/25 transition"
                        >
                          <Unlock className="w-3 h-3" /> Unblock
                        </button>
                      ) : (
                        <button
                          onClick={() => void handleBlockIp(event.ip, 'block')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-200 text-[10px] font-bold hover:bg-rose-500/25 transition"
                        >
                          <Ban className="w-3 h-3" /> Block
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
    </LocalizedTree>
  );
};

const MiniList: React.FC<{ title: string; items: { key: string; count: number }[]; language?: AppLanguage }> = ({ title, items, language = 'EN' }) => (
  <LocalizedTree language={language}>
  <div className="rounded-2xl border border-white/10 bg-[#0A1020]/80 p-4">
    <p className="text-xs font-bold text-slate-300 mb-2">{title}</p>
    {items.length === 0 && <p className="text-[11px] text-slate-500">No data yet.</p>}
    <ul className="space-y-1">
      {items.slice(0, 6).map(item => (
        <li key={item.key} className="flex items-center justify-between gap-3 text-[11px]">
          <span className="font-mono text-slate-400 truncate" title={item.key}>
            {item.key}
          </span>
          <span className="font-mono text-cyan-300 font-bold">{item.count}</span>
        </li>
      ))}
    </ul>
  </div>
  </LocalizedTree>
);

export default AdminSecurityPanel;
