import { FormEvent, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { DIRECTOR_CONTACT } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  PortalAccessRequestResponse,
  PortalAuthResponse,
  PortalScope,
  PortalStatusResponse,
} from '../utils/clientPortalTypes';
import { getClientPortalCopy } from './clientPortalCopy';
import { ClientPortalWorkspace } from './ClientPortalWorkspace';

export interface ClientPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthStateChange?: (isAuthenticated: boolean) => void;
}

interface InMemorySession {
  token: string;
  expiresAtIso: string;
}

function scorePasscodeStrength(value: string): number {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/[0-9]/.test(value) && /[^A-Za-z0-9]/.test(value)) score += 1;
  return score;
}

export function ClientPortalModal({
  isOpen,
  onClose,
  onAuthStateChange,
}: ClientPortalModalProps) {
  const { language } = useLanguage();
  const copy = useMemo(() => getClientPortalCopy(language), [language]);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const titleId = useId();
  const isRtl = language === 'ar';

  // Bearer session token is kept strictly in React memory (never localStorage/sessionStorage)
  const [session, setSession] = useState<InMemorySession | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [portalStatus, setPortalStatus] = useState<PortalStatusResponse | null>(null);
  const [authTab, setAuthTab] = useState<'signin' | 'request'>('signin');

  // First-run setup form
  const [setupName, setSetupName] = useState('Mohammad Imran');
  const [setupOrg, setSetupOrg] = useState('Mahi Group · Najmat Group LLC');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPasscode, setSetupPasscode] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [showSetupPass, setShowSetupPass] = useState(false);

  // Sign-in form
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);

  // Access request form
  const [reqCompany, setReqCompany] = useState('');
  const [reqContact, setReqContact] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqContractRef, setReqContractRef] = useState('');
  const [reqScopes, setReqScopes] = useState<PortalScope[]>([
    'manpower',
    'vehicle-shipping',
    'escrow',
  ]);
  const [requestReceipt, setRequestReceipt] = useState<PortalAccessRequestResponse | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const firstInputRef = useRef<HTMLInputElement | null>(null);
  const submittingRef = useRef(false);
  submittingRef.current = submitting;

  useEffect(() => {
    onAuthStateChange?.(Boolean(session));
  }, [session, onAuthStateChange]);

  const fetchPortalStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/portal/status', {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return;
      const data = (await res.json()) as PortalStatusResponse;
      setPortalStatus(data);
      if (data.needsInitialSetup && data.suggestedAdminEmail) {
        setSetupEmail((prev) => prev || data.suggestedAdminEmail);
      }
    } catch {
      // Fall back gracefully; login handler will report connectivity error on submit
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (!session) {
      void fetchPortalStatus();
    }
  }, [isOpen, session, fetchPortalStatus]);

  // Auto-expire in-memory session when server deadline passes
  useEffect(() => {
    if (!session) return;
    const msLeft = new Date(session.expiresAtIso).getTime() - Date.now();
    if (!Number.isFinite(msLeft) || msLeft <= 0) {
      setSession(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setSession(null);
      setFormError('Your portal session expired after 60 minutes. Please sign in again.');
    }, msLeft);
    return () => window.clearTimeout(timer);
  }, [session]);

  // Body scroll lock & Escape handler while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submittingRef.current) {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || session) return;
    const timer = window.setTimeout(() => firstInputRef.current?.focus(), 110);
    return () => window.clearTimeout(timer);
  }, [isOpen, session, authTab, portalStatus?.needsInitialSetup]);

  const handleInitialSetup = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (setupPasscode.length < 8) {
      setFormError('Passcode must be at least 8 characters long.');
      return;
    }
    if (setupPasscode !== setupConfirm) {
      setFormError('Passcode confirmation does not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/portal/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: setupName.trim(),
          organization: setupOrg.trim(),
          email: setupEmail.trim(),
          passcode: setupPasscode,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | PortalAuthResponse
        | { error?: string }
        | null;
      if (!res.ok || !data || !('token' in data)) {
        setFormError(
          (data && 'error' in data && data.error) || 'Could not complete initial portal setup.'
        );
        if (res.status === 409) {
          void fetchPortalStatus();
        }
        return;
      }
      setSetupPasscode('');
      setSetupConfirm('');
      setPortalStatus((prev) =>
        prev ? { ...prev, authConfigured: true, needsInitialSetup: false } : prev
      );
      setSession({ token: data.token, expiresAtIso: data.expiresAtIso });
    } catch {
      setFormError('Unable to reach the authentication server. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignIn = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/portal/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          passcode,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | PortalAuthResponse
        | { error?: string; needsInitialSetup?: boolean }
        | null;
      if (!res.ok || !data || !('token' in data)) {
        if (data && 'needsInitialSetup' in data && data.needsInitialSetup) {
          void fetchPortalStatus();
        }
        setFormError(
          (data && 'error' in data && data.error) || 'Invalid email address or passcode.'
        );
        return;
      }
      setPasscode('');
      setSession({ token: data.token, expiresAtIso: data.expiresAtIso });
    } catch {
      setFormError('Unable to reach the authentication server. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestAccess = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (reqScopes.length === 0) {
      setFormError('Select at least one tracking module.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/portal/request-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: reqCompany.trim(),
          contactName: reqContact.trim(),
          email: reqEmail.trim(),
          phone: reqPhone.trim(),
          contractRef: reqContractRef.trim(),
          requestedScopes: reqScopes,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | PortalAccessRequestResponse
        | { error?: string }
        | null;
      if (!res.ok || !data || !('referenceId' in data)) {
        setFormError(
          (data && 'error' in data && data.error) || 'Could not submit access request.'
        );
        return;
      }
      setRequestReceipt(data);
    } catch {
      setFormError('Unable to reach the server. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSessionExpired = useCallback(
    (msg?: string) => {
      setSession(null);
      setFormError(msg || 'Your portal session expired. Please sign in again.');
      void fetchPortalStatus();
    },
    [fetchPortalStatus]
  );

  const handleSignedOut = useCallback(() => {
    setSession(null);
    setPasscode('');
    setFormError(null);
    void fetchPortalStatus();
  }, [fetchPortalStatus]);

  const strength = scorePasscodeStrength(setupPasscode);
  const strengthLabel =
    strength <= 1
      ? 'Weak'
      : strength === 2
        ? 'Fair'
        : strength === 3
          ? 'Strong'
          : 'Very strong';

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          {/* Scrim Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.2 }}
            onClick={() => {
              if (!submitting) onClose();
            }}
            aria-hidden="true"
            className="fixed inset-0 bg-[#0B0D10]/72 backdrop-blur-xs"
          />

          {/* Modal Surface */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.975, y: 12 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.98, y: 8 }
            }
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.24,
              ease: [0.16, 1, 0.3, 1],
            }}
            className={`relative z-10 w-full rounded-xl border border-[#D9D8D0] dark:border-[#2A2E35] bg-white dark:bg-[#101318] shadow-[0_32px_80px_-20px_rgba(0,0,0,0.55)] overflow-hidden ${
              session ? 'max-w-[1160px]' : 'max-w-[920px]'
            }`}
          >
            <h2 id={titleId} className="sr-only">
              {copy.modalTitle}
            </h2>

            {session ? (
              <ClientPortalWorkspace
                token={session.token}
                expiresAtIso={session.expiresAtIso}
                copy={copy}
                onSessionExpired={handleSessionExpired}
                onSignedOut={handleSignedOut}
                onClose={onClose}
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 max-h-[90vh] overflow-y-auto">
                {/* Left Obsidian Brand & Capabilities Panel */}
                <div className="lg:col-span-5 bg-[#0E1115] text-[#F7F7F4] p-6 sm:p-8 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-e border-[#22262E]">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-full overflow-hidden bg-black border border-[#D69E56] shrink-0">
                          <img
                            src="/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg"
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover scale-110"
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="font-display text-sm font-bold tracking-tight text-[#F7F7F4] truncate">
                            Mahi Group
                          </div>
                          <div className="text-[11px] text-[#A8AFB9] truncate">
                            {copy.brandSubtitle}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onClose}
                        aria-label={copy.closeLabel}
                        className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md text-[#CBD1DB] hover:bg-white/10 cursor-pointer"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-balance leading-snug text-[#F7F7F4]">
                        {copy.editorialHeadline}
                      </h3>
                      <p className="text-xs sm:text-[13px] leading-relaxed text-[#B6BDC8]">
                        {copy.editorialLead}
                      </p>
                    </div>

                    <ol className="space-y-4 pt-2 border-t border-[#22262E]">
                      {copy.pillars.map((pillar) => (
                        <li key={pillar.index} className="space-y-0.5">
                          <div className="text-xs font-semibold text-[#F7F7F4]">
                            <span className="font-mono text-[#D69E56] me-1.5">
                              {pillar.index}
                            </span>
                            {pillar.title}
                          </div>
                          <p className="text-[11.5px] leading-relaxed text-[#9BA2AE] ps-6">
                            {pillar.detail}
                          </p>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="pt-4 border-t border-[#22262E] flex items-center gap-2 text-[10.5px] font-mono text-[#8C94A1]">
                    <Lock className="w-3.5 h-3.5 text-[#D69E56] shrink-0" aria-hidden="true" />
                    <span>{copy.complianceLine}</span>
                  </div>
                </div>

                {/* Right Secure Authentication Panel */}
                <div className="lg:col-span-7 p-6 sm:p-8 bg-white dark:bg-[#101318] flex flex-col justify-between gap-6">
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-3">
                      {!portalStatus?.needsInitialSetup ? (
                        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F3F2ED] dark:bg-[#161A21]">
                          <button
                            type="button"
                            onClick={() => {
                              setAuthTab('signin');
                              setFormError(null);
                              setRequestReceipt(null);
                            }}
                            className={`px-3.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                              authTab === 'signin'
                                ? 'bg-white dark:bg-[#232833] text-[#121417] dark:text-[#F2B766] shadow-xs'
                                : 'text-[#525866] dark:text-[#A4ABB6] hover:text-[#121417] dark:hover:text-white'
                            }`}
                          >
                            {copy.tabSignIn}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAuthTab('request');
                              setFormError(null);
                            }}
                            className={`px-3.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                              authTab === 'request'
                                ? 'bg-white dark:bg-[#232833] text-[#121417] dark:text-[#F2B766] shadow-xs'
                                : 'text-[#525866] dark:text-[#A4ABB6] hover:text-[#121417] dark:hover:text-white'
                            }`}
                          >
                            {copy.tabRequestAccess}
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766]">
                          <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{copy.setupKicker}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={onClose}
                        aria-label={copy.closeLabel}
                        className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-md text-[#525866] dark:text-[#A4ABB6] hover:bg-[#F3F2ED] dark:hover:bg-[#1D222B] hover:text-[#121417] dark:hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    {formError && (
                      <div
                        role="alert"
                        className="p-3 rounded-md bg-[#FEF2F2] dark:bg-[#2A1215] border border-[#FECACA] dark:border-[#5C232A] text-xs text-[#991B1B] dark:text-[#FCA5A5] flex items-start gap-2"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{formError}</span>
                      </div>
                    )}

                    {statusLoading && !portalStatus ? (
                      <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#525866] dark:text-[#A4ABB6]">
                        <Loader2 className="w-4 h-4 animate-spin text-[#9A5B13]" aria-hidden="true" />
                        <span>Checking portal security status…</span>
                      </div>
                    ) : portalStatus?.needsInitialSetup ? (
                      /* FIRST-RUN ADMIN SETUP / CLAIM FORM */
                      <form onSubmit={(e) => void handleInitialSetup(e)} className="space-y-4">
                        <div className="space-y-1">
                          <h3 className="font-display text-lg font-bold text-[#121417] dark:text-[#F7F7F4]">
                            {copy.setupTitle}
                          </h3>
                          <p className="text-xs text-[#525866] dark:text-[#A4ABB6] leading-relaxed">
                            {copy.setupSubtitle}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label
                              htmlFor="portal-setup-name"
                              className="block text-xs font-medium text-[#374151] dark:text-[#CBD1DB]"
                            >
                              {copy.fullNameLabel}
                            </label>
                            <input
                              id="portal-setup-name"
                              ref={firstInputRef}
                              type="text"
                              required
                              minLength={2}
                              maxLength={100}
                              value={setupName}
                              onChange={(e) => setSetupName(e.target.value)}
                              className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-[#FAF9F5] dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                            />
                          </div>
                          <div className="space-y-1">
                            <label
                              htmlFor="portal-setup-org"
                              className="block text-xs font-medium text-[#374151] dark:text-[#CBD1DB]"
                            >
                              {copy.orgLabel}
                            </label>
                            <input
                              id="portal-setup-org"
                              type="text"
                              required
                              minLength={2}
                              maxLength={120}
                              value={setupOrg}
                              onChange={(e) => setSetupOrg(e.target.value)}
                              className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-[#FAF9F5] dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor="portal-setup-email"
                            className="block text-xs font-medium text-[#374151] dark:text-[#CBD1DB]"
                          >
                            {copy.emailLabel}
                          </label>
                          <input
                            id="portal-setup-email"
                            type="email"
                            required
                            autoComplete="email"
                            maxLength={160}
                            value={setupEmail}
                            onChange={(e) => setSetupEmail(e.target.value)}
                            placeholder={copy.emailPlaceholder}
                            className="w-full px-3 py-2.5 min-h-[42px] text-sm font-mono rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-[#FAF9F5] dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label
                              htmlFor="portal-setup-pass"
                              className="block text-xs font-medium text-[#374151] dark:text-[#CBD1DB]"
                            >
                              {copy.passcodeLabel}
                            </label>
                            <div className="relative">
                              <input
                                id="portal-setup-pass"
                                type={showSetupPass ? 'text' : 'password'}
                                required
                                autoComplete="new-password"
                                minLength={8}
                                maxLength={128}
                                value={setupPasscode}
                                onChange={(e) => setSetupPasscode(e.target.value)}
                                placeholder="Min. 8 characters"
                                className="w-full ps-3 pe-10 py-2.5 min-h-[42px] text-sm rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-[#FAF9F5] dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                              />
                              <button
                                type="button"
                                onClick={() => setShowSetupPass((prev) => !prev)}
                                aria-label={
                                  showSetupPass ? copy.hidePasscode : copy.showPasscode
                                }
                                className="absolute end-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6A707C] hover:text-[#121417] dark:hover:text-white cursor-pointer"
                              >
                                {showSetupPass ? (
                                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                                ) : (
                                  <Eye className="w-4 h-4" aria-hidden="true" />
                                )}
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label
                              htmlFor="portal-setup-confirm"
                              className="block text-xs font-medium text-[#374151] dark:text-[#CBD1DB]"
                            >
                              {copy.confirmPasscodeLabel}
                            </label>
                            <input
                              id="portal-setup-confirm"
                              type={showSetupPass ? 'text' : 'password'}
                              required
                              autoComplete="new-password"
                              minLength={8}
                              maxLength={128}
                              value={setupConfirm}
                              onChange={(e) => setSetupConfirm(e.target.value)}
                              placeholder="Re-enter passcode"
                              className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-[#FAF9F5] dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                            />
                          </div>
                        </div>

                        {setupPasscode.length > 0 && (
                          <div className="space-y-1">
                            <div className="grid grid-cols-4 gap-1.5">
                              {[1, 2, 3, 4].map((bar) => (
                                <span
                                  key={bar}
                                  className={`h-1 rounded-full transition-colors ${
                                    strength >= bar
                                      ? strength >= 3
                                        ? 'bg-[#126032] dark:bg-[#34D399]'
                                        : 'bg-[#9A5B13] dark:bg-[#D69E56]'
                                      : 'bg-[#E3E2DC] dark:bg-[#2A2E35]'
                                  }`}
                                />
                              ))}
                            </div>
                            <div className="text-[11px] font-mono text-[#525866] dark:text-[#9BA2AE]">
                              Passcode strength: {strengthLabel}
                            </div>
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={submitting}
                          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-md bg-[#121417] dark:bg-[#D69E56] hover:bg-[#9A5B13] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13]"
                        >
                          {submitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                          )}
                          <span>{submitting ? copy.setupWorking : copy.setupButton}</span>
                        </button>

                        <p className="text-[11px] leading-relaxed text-[#6A707C] dark:text-[#8E96A4]">
                          {copy.setupNotice}
                        </p>
                      </form>
                    ) : authTab === 'signin' ? (
                      /* PARTNER SIGN-IN FORM */
                      <form onSubmit={(e) => void handleSignIn(e)} className="space-y-4">
                        <div className="space-y-1">
                          <h3 className="font-display text-lg font-bold text-[#121417] dark:text-[#F7F7F4]">
                            {copy.signInTitle}
                          </h3>
                          <p className="text-xs text-[#525866] dark:text-[#A4ABB6]">
                            {copy.signInSubtitle}
                          </p>
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor="portal-login-email"
                            className="block text-xs font-medium text-[#374151] dark:text-[#CBD1DB]"
                          >
                            {copy.emailLabel}
                          </label>
                          <input
                            id="portal-login-email"
                            ref={firstInputRef}
                            type="email"
                            required
                            autoComplete="email"
                            maxLength={160}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder={copy.emailPlaceholder}
                            className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-[#FAF9F5] dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#7E8591] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                          />
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor="portal-login-passcode"
                            className="block text-xs font-medium text-[#374151] dark:text-[#CBD1DB]"
                          >
                            {copy.passcodeLabel}
                          </label>
                          <div className="relative">
                            <input
                              id="portal-login-passcode"
                              type={showPasscode ? 'text' : 'password'}
                              required
                              autoComplete="current-password"
                              maxLength={128}
                              value={passcode}
                              onChange={(e) => setPasscode(e.target.value)}
                              placeholder={copy.passcodePlaceholder}
                              className="w-full ps-3.5 pe-11 py-2.5 min-h-[44px] text-sm rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-[#FAF9F5] dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#7E8591] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPasscode((prev) => !prev)}
                              aria-label={showPasscode ? copy.hidePasscode : copy.showPasscode}
                              className="absolute end-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#6A707C] hover:text-[#121417] dark:hover:text-white cursor-pointer rounded"
                            >
                              {showPasscode ? (
                                <EyeOff className="w-4 h-4" aria-hidden="true" />
                              ) : (
                                <Eye className="w-4 h-4" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={submitting}
                          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-md bg-[#121417] dark:bg-[#D69E56] hover:bg-[#9A5B13] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13]"
                        >
                          {submitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <>
                              <span>{copy.signInButton}</span>
                              <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                            </>
                          )}
                          {submitting && <span>{copy.signingIn}</span>}
                        </button>
                      </form>
                    ) : requestReceipt ? (
                      /* ACCESS REQUEST CONFIRMATION */
                      <div className="py-4 space-y-4">
                        <div className="inline-flex items-center gap-2 text-[#126032] dark:text-[#6EE7A8] font-semibold text-sm">
                          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                          <span>{copy.requestSuccessTitle}</span>
                        </div>
                        <p className="text-xs leading-relaxed text-[#4B515C] dark:text-[#CBD1DB]">
                          {copy.requestSuccessBody}
                        </p>
                        <div className="p-4 rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#14171C] space-y-1">
                          <div className="text-[11px] text-[#525866] dark:text-[#9BA2AE]">
                            {copy.requestRefLabel}
                          </div>
                          <div className="font-mono text-base font-bold tabular-nums text-[#9A5B13] dark:text-[#F2B766]">
                            {requestReceipt.referenceId}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setRequestReceipt(null);
                            setAuthTab('signin');
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-md border border-[#D9D8D0] dark:border-[#2E3440] text-xs font-semibold hover:border-[#9A5B13] cursor-pointer"
                        >
                          {copy.backToSignIn}
                        </button>
                      </div>
                    ) : (
                      /* REQUEST VERIFIED ACCESS FORM */
                      <form onSubmit={(e) => void handleRequestAccess(e)} className="space-y-3.5">
                        <div className="space-y-1">
                          <h3 className="font-display text-lg font-bold text-[#121417] dark:text-[#F7F7F4]">
                            {copy.requestTitle}
                          </h3>
                          <p className="text-xs text-[#525866] dark:text-[#A4ABB6] leading-relaxed">
                            {copy.requestSubtitle}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label
                              htmlFor="portal-req-company"
                              className="block text-xs font-medium text-[#374151] dark:text-[#CBD1DB]"
                            >
                              {copy.companyLabel}
                            </label>
                            <input
                              id="portal-req-company"
                              ref={firstInputRef}
                              type="text"
                              required
                              minLength={2}
                              maxLength={120}
                              value={reqCompany}
                              onChange={(e) => setReqCompany(e.target.value)}
                              className="w-full px-3 py-2 min-h-[40px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-[#FAF9F5] dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                            />
                          </div>
                          <div className="space-y-1">
                            <label
                              htmlFor="portal-req-contact"
                              className="block text-xs font-medium text-[#374151] dark:text-[#CBD1DB]"
                            >
                              {copy.contactNameLabel}
                            </label>
                            <input
                              id="portal-req-contact"
                              type="text"
                              required
                              minLength={2}
                              maxLength={100}
                              value={reqContact}
                              onChange={(e) => setReqContact(e.target.value)}
                              className="w-full px-3 py-2 min-h-[40px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-[#FAF9F5] dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label
                              htmlFor="portal-req-email"
                              className="block text-xs font-medium text-[#374151] dark:text-[#CBD1DB]"
                            >
                              {copy.emailLabel}
                            </label>
                            <input
                              id="portal-req-email"
                              type="email"
                              required
                              maxLength={160}
                              value={reqEmail}
                              onChange={(e) => setReqEmail(e.target.value)}
                              className="w-full px-3 py-2 min-h-[40px] text-xs font-mono rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-[#FAF9F5] dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                            />
                          </div>
                          <div className="space-y-1">
                            <label
                              htmlFor="portal-req-phone"
                              className="block text-xs font-medium text-[#374151] dark:text-[#CBD1DB]"
                            >
                              {copy.phoneLabel}
                            </label>
                            <input
                              id="portal-req-phone"
                              type="tel"
                              required
                              maxLength={30}
                              value={reqPhone}
                              onChange={(e) => setReqPhone(e.target.value)}
                              placeholder="+971 / +91 …"
                              className="w-full px-3 py-2 min-h-[40px] text-xs font-mono rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-[#FAF9F5] dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor="portal-req-ref"
                            className="block text-xs font-medium text-[#374151] dark:text-[#CBD1DB]"
                          >
                            {copy.contractRefLabel}{' '}
                            <span className="text-[#7E8591] font-normal">
                              ({copy.contractRefOptional})
                            </span>
                          </label>
                          <input
                            id="portal-req-ref"
                            type="text"
                            maxLength={48}
                            value={reqContractRef}
                            onChange={(e) => setReqContractRef(e.target.value)}
                            placeholder="e.g. ME-MOB-2026-412 or DLD-ESC-..."
                            className="w-full px-3 py-2 min-h-[40px] text-xs font-mono rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-[#FAF9F5] dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                          />
                        </div>

                        <fieldset className="space-y-1.5">
                          <legend className="text-xs font-medium text-[#374151] dark:text-[#CBD1DB]">
                            {copy.modulesLabel}
                          </legend>
                          <div className="flex flex-wrap gap-4 text-xs text-[#121417] dark:text-[#F7F7F4]">
                            {(
                              [
                                ['manpower', copy.scopeManpower],
                                ['vehicle-shipping', copy.scopeShipping],
                                ['escrow', copy.scopeEscrow],
                              ] as const
                            ).map(([scopeKey, label]) => {
                              const checked = reqScopes.includes(scopeKey);
                              return (
                                <label
                                  key={scopeKey}
                                  className="inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      setReqScopes((prev) =>
                                        checked
                                          ? prev.filter((s) => s !== scopeKey)
                                          : [...prev, scopeKey]
                                      )
                                    }
                                    className="accent-[#9A5B13]"
                                  />
                                  <span>{label}</span>
                                </label>
                              );
                            })}
                          </div>
                        </fieldset>

                        <button
                          type="submit"
                          disabled={submitting}
                          className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-md bg-[#121417] dark:bg-[#D69E56] hover:bg-[#9A5B13] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {submitting && (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          )}
                          <span>
                            {submitting ? copy.submittingRequest : copy.submitRequest}
                          </span>
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Desk support footer */}
                  <div className="pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] text-[11.5px] text-[#525866] dark:text-[#9BA2AE] leading-relaxed">
                    {copy.supportNote}{' '}
                    <a
                      href={`mailto:${DIRECTOR_CONTACT.email}`}
                      className="font-mono font-medium text-[#9A5B13] dark:text-[#F2B766] hover:underline underline-offset-2"
                    >
                      {DIRECTOR_CONTACT.email}
                    </a>{' '}
                    ·{' '}
                    <a
                      href={DIRECTOR_CONTACT.phoneHref}
                      dir="ltr"
                      className="font-mono font-medium text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] tabular-nums"
                    >
                      {DIRECTOR_CONTACT.phoneDisplay}
                    </a>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
