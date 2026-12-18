import React, { useEffect, useMemo, useState } from 'react';
import { login, logout, fetchSession, forgotPassword, resetPassword, completeNewPassword } from '@/services/auth';
import { uploadTaskDocument, loadTaskStatuses, saveTaskStatuses } from '@/services/tasks';
import { BORROWER_TASKS } from '@/data/tasks';
import { useToast } from '@commercial-lending-demo/ui/components/use-toast';
import { apiFetch } from '@/lib/apiClient';
import { hubspotApiFetch } from '@/lib/hubspotApiClient';

const BORROWER_PIPELINE_ID = '847949121';
const BORROWER_STAGE_LABELS = [
  'Application Received',
  'Collecting Documents',
  'Reviewing Offers',
  'Offer accepted'
];
const normalizeStageLabel = (label) => String(label || '').trim().toLowerCase();
const getLogoUrl = () => {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}logo.svg`;
};
const LOGO_URL = getLogoUrl();
const BORROWER_STAGE_PHRASES = BORROWER_STAGE_LABELS.map(normalizeStageLabel);
const isBorrowerStageLabel = (label) => {
  const normalized = normalizeStageLabel(label);
  if (!normalized) return false;
  return BORROWER_STAGE_PHRASES.some((phrase) => normalized.includes(phrase));
};

export default function BorrowerPortal() {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authView, setAuthView] = useState('login');
  const [uploadingTaskId, setUploadingTaskId] = useState(null);
  const [deals, setDeals] = useState([]);
  const [pipelineResolved, setPipelineResolved] = useState(true);
  const [isLoadingDeals, setIsLoadingDeals] = useState(false);
  const [activeDealId, setActiveDealId] = useState(() => localStorage.getItem('demoDealId') || '');
  const [taskStatuses, setTaskStatuses] = useState({});
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [newPasswordChallenge, setNewPasswordChallenge] = useState(null); // Store challenge info
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const firstName = useMemo(() => getFirstName(session?.user, email), [session, email]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const existing = await fetchSession();
      if (mounted) {
        setSession(existing);
        setIsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (activeDealId) {
      setTaskStatuses(loadTaskStatuses(activeDealId));
    } else {
      setTaskStatuses({});
    }
  }, [activeDealId]);

  useEffect(() => {
    if (!session?.user?.email) {
      setDeals([]);
      setActiveDealId('');
      return;
    }

    localStorage.setItem('demoBorrowerEmail', session.user.email);
    fetchDealsForEmail(session.user.email);
  }, [session]);

  const activeDeal = useMemo(
    () => deals.find((deal) => deal.id === activeDealId) || null,
    [deals, activeDealId]
  );

  const borrowerEmail = session?.user?.email || localStorage.getItem('demoBorrowerEmail');

  async function fetchDealsForEmail(borrowerEmail) {
    setIsLoadingDeals(true);
    try {
      // Email is now extracted from JWT token by backend, no need to send in query params
      const response = await hubspotApiFetch('/deals');
      const data = await response.json();
      if (!response.ok || !data?.success) {
        setDeals([]);
        setActiveDealId('');
        setPipelineResolved(true);
        localStorage.removeItem('demoDealId');
        return;
      }

      const pipelineResolvedFlag = data.data?.pipelineResolved;
      setPipelineResolved(pipelineResolvedFlag ?? true);
      const activeDeals =
        (data.data?.deals || []).filter((deal) => {
          if (deal.pipeline && String(deal.pipeline) !== BORROWER_PIPELINE_ID) {
            return false;
          }
          if (pipelineResolvedFlag === undefined) {
            return true;
          }
          const rawStage = String(deal.stage || '');
          const label = normalizeStageLabel(deal.stageLabel || formatStage(deal.stage));
          const shouldCheckLabel = Boolean(deal.stageLabel) || /[a-zA-Z]/.test(rawStage);
          return shouldCheckLabel ? isBorrowerStageLabel(label) : true;
        }) || [];

      setDeals(activeDeals);

      if (activeDeals.length > 0) {
        const stored = localStorage.getItem('demoDealId');
        const selected = activeDeals.find((deal) => deal.id === stored) || activeDeals[0];
        setActiveDealId(selected.id);
        localStorage.setItem('demoDealId', selected.id);
      } else {
        setActiveDealId('');
        localStorage.removeItem('demoDealId');
      }
    } catch (error) {
      console.error('Failed to fetch deals:', error);
      setDeals([]);
      setActiveDealId('');
      localStorage.removeItem('demoDealId');
    } finally {
      setIsLoadingDeals(false);
    }
  }

  const handleLogin = async (event, credentials) => {
    event.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const result = await login({ email: credentials.email, password: credentials.password });

      // Check if new password is required (first-time login)
      if (result.challengeName === 'NEW_PASSWORD_REQUIRED') {
        setNewPasswordChallenge(result);
        setAuthView('newPassword');
        toast({
          title: 'Password change required',
          description: 'Please set a new password to continue.'
        });
      } else {
        setSession({ user: result.user, token: result.token });
        setAuthView('login');
        toast({ title: 'Welcome back', description: 'Borrower dashboard unlocked.' });
      }
    } catch (error) {
      console.error('Login error in BorrowerPortal:', error);
      console.error('Showing toast with message:', error.message);
      toast({
        title: 'Login failed',
        description: error.message || 'Please check your credentials.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async (targetEmail) => {
    if (!targetEmail) {
      toast({ title: 'Email required', description: 'Enter the email associated with your account.', variant: 'destructive' });
      return;
    }
    setIsSubmitting(true);

    try {
      await forgotPassword({ email: targetEmail });
      toast({
        title: 'Reset code sent',
        description: 'Check your email for the verification code.'
      });
      setAuthView('reset');
    } catch (error) {
      toast({
        title: 'Request failed',
        description: error.message || 'Try again in a moment.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async ({ email: resetEmail, code, newPassword }) => {
    if (!resetEmail || !code || !newPassword) {
      toast({
        title: 'Missing information',
        description: 'Email, reset code, and new password are required.',
        variant: 'destructive'
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await resetPassword({ email: resetEmail, code, newPassword });
      toast({
        title: 'Password updated',
        description: 'You can now sign in with your new password.'
      });
      setAuthView('login');
    } catch (error) {
      toast({
        title: 'Reset failed',
        description: error.message || 'Please double-check the code.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteNewPassword = async (newPassword) => {
    if (!newPassword) {
      toast({
        title: 'Password required',
        description: 'Please enter a new password.',
        variant: 'destructive'
      });
      return;
    }

    if (!newPasswordChallenge) {
      toast({
        title: 'Session expired',
        description: 'Please log in again.',
        variant: 'destructive'
      });
      setAuthView('login');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await completeNewPassword({
        cognitoUser: newPasswordChallenge.cognitoUser,
        newPassword,
        userAttributes: newPasswordChallenge.userAttributes
      });

      setSession({ user: result.user, token: result.token });
      setNewPasswordChallenge(null);
      setAuthView('login');
      toast({
        title: 'Password set successfully',
        description: 'Welcome! Your account is now ready.'
      });
    } catch (error) {
      toast({
        title: 'Password change failed',
        description: error.message || 'Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setSession(null);
    setEmail('');
    setDeals([]);
    setActiveDealId('');
    localStorage.removeItem('demoDealId');
    toast({ title: 'Signed out', description: 'You have been logged out.' });
  };

  const handleDealChange = (event) => {
    const nextId = event.target.value;
    setActiveDealId(nextId);
    localStorage.setItem('demoDealId', nextId);
  };

  const formatDocType = (type) => {
    const labels = {
      bank_statement: 'Bank Statement',
      incorporation_doc: 'Incorporation Document',
      government_id: 'Government ID',
      loan_statement: 'Loan Statement',
      tax_return: 'Tax Return',
      invalid_document: 'Invalid Document',
      other: 'Supporting Document'
    };
    return labels[type] || 'Document';
  };

  const handleFileChange = async (taskId, fileList) => {
    const file = fileList?.[0];
    if (!file) return;
    if (!activeDealId) {
      toast({
        title: 'Funding request missing',
        description: 'Start a funding request before uploading documents.',
        variant: 'destructive'
      });
      return;
    }

    const previousStatuses = { ...taskStatuses };
    setUploadingTaskId(taskId);
    const tempStatuses = {
      ...previousStatuses,
      [taskId]: { ...(previousStatuses[taskId] || {}), status: 'uploading' }
    };
    setTaskStatuses(tempStatuses);
    try {
      const result = await uploadTaskDocument({ taskId, file, dealId: activeDealId });

      const isGenericTask = taskId === 'additional-documents';
      const detectedType = result.detectedDocType;
      const isInvalidDocument = detectedType === 'invalid_document';
      const isImageFallbackInvalid =
        !detectedType && isGenericTask && file.type?.startsWith('image/');
      const nextStatus = (isGenericTask || isInvalidDocument || isImageFallbackInvalid) ? 'pending' : 'completed';

      const next = {
        ...previousStatuses,
        [taskId]: {
          status: nextStatus,
          fileName: file.name,
          updatedAt: new Date().toISOString(),
          lastDetectedType: result.detectedDocType
        }
      };
      setTaskStatuses(next);
      saveTaskStatuses(activeDealId, next);

      // Show detected type in toast (if available)
      const typeLabel = detectedType ? formatDocType(detectedType) : null;
      if (isInvalidDocument || isImageFallbackInvalid) {
        toast({
          title: 'Invalid document',
          description: `${file.name} is not a supported document type.`,
          variant: 'destructive'
        });
      } else {
        toast({
          title: 'Document uploaded',
          description: typeLabel
            ? `${file.name} identified as ${typeLabel}`
            : `${file.name} sent to Commercial Lending Demo.`
        });
      }
    } catch (error) {
      toast({
        title: 'Upload failed',
        description: error.message || 'Please try again.',
        variant: 'destructive'
      });
      setTaskStatuses(previousStatuses);
      saveTaskStatuses(activeDealId, previousStatuses);
    } finally {
      setUploadingTaskId(null);
    }
  };

  const handleNewRequestCreated = () => {
    setIsRequestModalOpen(false);
    fetchDealsForEmail(session.user.email);
    toast({
      title: 'Funding request submitted',
      description: 'We have started processing your new request.'
    });
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFCFF] text-[#1B2E51]">
        <p className="text-sm text-[#4B5563]">Loading portal…</p>
      </div>
    );
  }

  if (!session) {
    return (
      <AuthCard
        email={email}
        isSubmitting={isSubmitting}
        onEmailChange={setEmail}
        onSubmit={handleLogin}
        onForgotPassword={handleForgotPassword}
        onResetPassword={handleResetPassword}
        onCompleteNewPassword={handleCompleteNewPassword}
        authView={authView}
        onAuthViewChange={setAuthView}
        newPasswordChallenge={newPasswordChallenge}
      />
    );
  }

  const tasks = BORROWER_TASKS.map((task) => {
    const status = taskStatuses[task.id] || {};
    return {
      ...task,
      status: status.status || 'pending',
      fileName: status.fileName
    };
  });

  const requiredTasks = tasks.filter((task) => task.id !== 'additional-documents');
  const requiredPendingTasks = requiredTasks.filter((task) => task.status !== 'completed');
  const requiredCompletedTasks = requiredTasks.filter((task) => task.status === 'completed');
  const supportingTask = tasks.find((task) => task.id === 'additional-documents');

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      <PortalTopBar
        onLogout={handleLogout}
        onNewRequest={() => setIsRequestModalOpen(true)}
        isUserMenuOpen={isUserMenuOpen}
        setIsUserMenuOpen={setIsUserMenuOpen}
        firstName={firstName}
      />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 sm:px-6 lg:px-8 py-8">

        {isLoadingDeals ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[#E5E7EB] border-t-[#3366CC]"></div>
              <p className="text-sm text-[#6B7280]">Loading your funding requests...</p>
            </div>
          ) : deals.length > 0 ? (
            <>
              {!pipelineResolved && (
                <div className="rounded-2xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
                  Pipeline check: unable to resolve the borrower deal stages in HubSpot. Display is limited.
                </div>
              )}
              <ActiveDealSummary
                activeDeal={activeDeal}
                firstName={firstName}
              />

              <section className="mt-8 space-y-4">
                <h2 className="text-xl font-bold mb-4" style={{ color: '#0F2A47' }}>Required Documents</h2>
                <div className="space-y-4">
                  {requiredPendingTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      disabled={uploadingTaskId === task.id}
                      onFileSelect={(files) => handleFileChange(task.id, files)}
                    />
                  ))}
                  {supportingTask && (
                    <div className="rounded-2xl border border-dashed border-[#CBD5F5] bg-[#F8FAFF] p-4">
                      <TaskCard
                        task={supportingTask}
                        disabled={uploadingTaskId === supportingTask.id}
                        onFileSelect={(files) => handleFileChange(supportingTask.id, files)}
                      />
                    </div>
                  )}
                </div>

                {requiredCompletedTasks.length > 0 && (
                  <div className="mt-8">
                    <h3 className="mb-4 text-sm font-semibold text-[#6B7280]">Completed</h3>
                    <div className="space-y-4">
                      {requiredCompletedTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          disabled={uploadingTaskId === task.id}
                          onFileSelect={(files) => handleFileChange(task.id, files)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </>
          ) : (
            <>
              <div className="rounded-2xl border border-[#E1E7F5] bg-[#F6FAFF] px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[#7ECFD3]">
                  Welcome back, {firstName}!
                </p>
                <p className="mt-2 text-sm text-[#5B6B84]">
                  No active funding requests. Start a new request to unlock document uploads.
                </p>
              </div>
              <div className="rounded-3xl border border-[#CBD5F5] bg-[#F8FAFF] p-6 text-sm text-[#1B2E51]">
              {!pipelineResolved && (
                <p className="mb-2 text-xs font-semibold text-[#B45309]">
                  Pipeline check failed. Unable to resolve borrower stages in HubSpot.
                </p>
              )}
              <p className="mt-2 text-sm text-[#5B6B84]">
                Start a new request to unlock document uploads and status tracking.
              </p>
              <p className="mt-3 text-xs text-[#5B6B84]">
                Showing stages: {BORROWER_STAGE_LABELS.join(', ')}
              </p>
              </div>
            </>
          )}
      </div>

      {isRequestModalOpen && (
        <FundingRequestModal
          email={session.user.email}
          onClose={() => setIsRequestModalOpen(false)}
          onCreated={handleNewRequestCreated}
        />
      )}
    </div>
  );
}

function AuthCard({
  email,
  isSubmitting,
  onEmailChange,
  onSubmit,
  onForgotPassword,
  onResetPassword,
  onCompleteNewPassword,
  authView,
  onAuthViewChange,
  newPasswordChallenge
}) {
  const currentView = authView || 'login';
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [resetCode, setResetCode] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [showNewPassword, setShowNewPassword] = React.useState(false);

  const handleBackToHome = () => {
    const homeUrl = process.env.NODE_ENV === 'production' ? 'https://example.com/' : 'http://localhost:3002';
    window.location.href = homeUrl;
  };

  React.useEffect(() => {
    if (currentView === 'login') {
      setResetCode('');
      setNewPassword('');
      setShowNewPassword(false);
    }
  }, [currentView]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (currentView === 'login') {
      onSubmit(event, { email, password });
    } else if (currentView === 'forgot') {
      onForgotPassword(email);
    } else if (currentView === 'reset') {
      onResetPassword({ email, code: resetCode, newPassword });
    } else if (currentView === 'newPassword') {
      onCompleteNewPassword(newPassword);
    }
  };

  const isLoginView = currentView === 'login';
  const isForgotView = currentView === 'forgot';
  const isResetView = currentView === 'reset';
  const isNewPasswordView = currentView === 'newPassword';

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFCFF]">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex-shrink-0">
              <a href="/" className="text-2xl font-bold" style={{ color: '#0F2A47' }}>
                Commercial Lending Demo
              </a>
            </div>

            {/* No desktop CTAs needed - user is logged into client dashboard */}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 min-h-[calc(100vh-64px)] items-center justify-center px-4">
        <div className="w-full max-w-md rounded-3xl border border-[#E5E7EB] bg-white p-8 shadow-xl shadow-blue-100">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#E5E7EB] bg-white shadow-sm">
              <img src={LOGO_URL} alt="Commercial Lending Demo" className="h-7 w-auto" />
            </div>
            <h1 className="text-2xl font-bold text-[#1B2E51]">
              {isLoginView && 'Business Funding Dashboard'}
              {isForgotView && 'Reset your password'}
              {isResetView && 'Enter reset code'}
              {isNewPasswordView && 'Set your password'}
            </h1>
            <p className="mt-2 text-sm text-[#4B5563]">
              {isLoginView && 'Sign in to access your funding dashboard'}
              {isForgotView && "We'll email a verification code to reset your password"}
              {isResetView && 'Use the emailed code to set a new password'}
              {isNewPasswordView && 'Choose a secure password for your account'}
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
          {!isNewPasswordView && (
            <div className="text-left text-sm font-semibold text-[#1B2E51]">
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => onEmailChange(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 text-sm text-[#111827] shadow-sm focus:border-[#3366CC] focus:outline-none focus:ring-2 focus:ring-[#E8EEFF]"
                placeholder="your.email@company.com"
                autoComplete="email"
                required
              />
            </div>
          )}

          {isLoginView && (
            <div className="text-left text-sm font-semibold text-[#1B2E51]">
              Password
              <div className="relative mt-2">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 pr-12 text-sm text-[#111827] shadow-sm focus:border-[#3366CC] focus:outline-none focus:ring-2 focus:ring-[#E8EEFF]"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#3366CC]"
                >
                  {showPassword ? (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          )}

          {isResetView && (
            <div className="space-y-4 text-left text-sm font-semibold text-[#1B2E51]">
              <div>
                Reset code
                <input
                  type="text"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  className="mt-2 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 text-sm text-[#111827] shadow-sm focus:border-[#3366CC] focus:outline-none focus:ring-2 focus:ring-[#E8EEFF]"
                  placeholder="Enter the 6-digit code"
                  required
                />
              </div>
              <div>
                New password
                <div className="relative mt-2">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 pr-12 text-sm text-[#111827] shadow-sm focus:border-[#3366CC] focus:outline-none focus:ring-2 focus:ring-[#E8EEFF]"
                    placeholder="Choose a new password"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#3366CC]"
                  >
                    {showNewPassword ? (
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    ) : (
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {isNewPasswordView && (
            <div className="text-left text-sm font-semibold text-[#1B2E51]">
              <div className="mb-4 rounded-lg bg-blue-50 p-3 text-xs text-blue-800">
                Welcome! Please choose a secure password for your account.
              </div>
              New password
              <div className="relative mt-2">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 pr-12 text-sm text-[#111827] shadow-sm focus:border-[#3366CC] focus:outline-none focus:ring-2 focus:ring-[#E8EEFF]"
                  placeholder="Choose a secure password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#3366CC]"
                >
                  {showNewPassword ? (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
              <p className="mt-2 text-xs text-[#6B7280]">Must be at least 8 characters</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-[#3366CC] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:bg-[#2852A6] disabled:cursor-not-allowed disabled:bg-[#A5B4FC]"
          >
            {isLoginView && (isSubmitting ? 'Signing in…' : 'Sign in')}
            {isForgotView && (isSubmitting ? 'Sending…' : 'Send reset code')}
            {isResetView && (isSubmitting ? 'Updating…' : 'Update password')}
            {isNewPasswordView && (isSubmitting ? 'Setting password…' : 'Set password')}
          </button>
          <div className="flex items-center justify-between text-xs">
            {isLoginView ? (
              <button
                type="button"
                className="text-[#3366CC] hover:underline"
                onClick={() => onAuthViewChange('forgot')}
              >
                Forgot password?
              </button>
            ) : (
              <button
                type="button"
                className="text-[#3366CC] hover:underline"
                onClick={() => onAuthViewChange('login')}
              >
                Back to sign in
              </button>
            )}
            {!isLoginView && (
              <span className="text-[#6B7280]">
                {isForgotView ? 'We’ll email a 6-digit code.' : 'Check your inbox for the code.'}
              </span>
            )}
          </div>
          </form>

          {isLoginView && (
          <>
            <div className="flex items-center justify-center text-xs gap-3 my-6">
              <div className="flex-1 border-t border-[#E5E7EB]"></div>
              <span className="text-[#6B7280]">or</span>
              <div className="flex-1 border-t border-[#E5E7EB]"></div>
            </div>

            <div className="rounded-lg border-2 border-dashed p-4 text-center" style={{ borderColor: '#7ECFD3' }}>
              <p className="text-sm font-semibold mb-1" style={{ color: '#0F2A47' }}>
                Don't have an account yet?
              </p>
              <p className="text-xs text-gray-600 mb-3">Get pre-qualified in minutes and access funding for your business</p>
              <button
                type="button"
                className="w-full rounded-full font-semibold text-white hover:opacity-90 py-3 px-4 transition"
                style={{ backgroundColor: '#7ECFD3', color: '#0F2A47' }}
                onClick={() => {
                  if (typeof window !== 'undefined' && window.heap) {
                    window.heap.track('login_page_apply_cta_click')
                  }
                  window.location.href = '/apply'
                }}
              >
                Apply for funding
              </button>
            </div>
          </>
          )}
        </div>
      </div>
    </div>
  );
}

function PortalTopBar({ onLogout, onNewRequest, isUserMenuOpen, setIsUserMenuOpen, firstName }) {
  return (
    <header className="border-b border-gray-200 bg-white shadow-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo and Branding */}
        <div className="flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white shadow-sm">
            <img src={LOGO_URL} alt="Commercial Lending Demo" className="h-6 w-auto" />
          </div>
          <div>
            <h1 className="font-bold text-[#0F2A47]">Business Funding Dashboard</h1>
          </div>
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={onNewRequest}
            className="hidden sm:flex items-center justify-center gap-2 rounded-full border border-[#7ECFD3] bg-[#7ECFD3] px-5 py-2 text-sm font-semibold text-[#0F2A47] transition hover:opacity-90"
          >
            + New funding request
          </button>

          {/* User Menu Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-50 hover:bg-gray-100 transition"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[#0F2A47]">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              <span className="text-sm font-medium hidden sm:inline text-[#0F2A47]">{firstName}</span>
            </button>

            {/* Dropdown Menu */}
            {isUserMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-lg border border-gray-200 bg-white shadow-lg z-50">
                <button
                  onClick={() => {
                    onLogout();
                    setIsUserMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition rounded-lg"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                    <polyline points="16 17 21 12 16 7"></polyline>
                    <line x1="21" x2="9" y1="12" y2="12"></line>
                  </svg>
                  <span>Log out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

function ActiveDealSummary({ activeDeal, firstName }) {
  if (!activeDeal) return null;

  const verifiedRevValue = Number(activeDeal.verifiedRev ?? activeDeal.statedRev);
  const preapprovalValue = Number(activeDeal.preapprovalAmount);
  const verifiedRevLabel = Number.isNaN(verifiedRevValue) ? 'Pending' : formatCurrency(verifiedRevValue);
  const requestedAmountValue = Number(activeDeal.amount);
  const cappedPreapprovalValue =
    !Number.isNaN(preapprovalValue) && requestedAmountValue > 0
      ? Math.min(preapprovalValue, requestedAmountValue)
      : preapprovalValue;
  const preapprovalLabel = Number.isNaN(cappedPreapprovalValue) ? 'Pending' : formatCurrency(cappedPreapprovalValue);
  const submittedDate = activeDeal.createdAt ? new Date(activeDeal.createdAt).toLocaleDateString() : 'Unknown';

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <p className="text-sm font-semibold uppercase tracking-wide mb-1" style={{ color: '#7ECFD3' }}>
          Welcome back, {firstName}!
        </p>
        <h1 className="text-3xl font-bold" style={{ color: '#0F2A47' }}>
          {activeDeal.name || 'Untitled request'}
        </h1>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
        <div>
          <p className="text-sm text-gray-600">Requested Amount</p>
          <p className="text-xl font-bold" style={{ color: '#0F2A47' }}>
            {activeDeal.amount ? formatCurrency(activeDeal.amount) : 'TBD'}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Submitted</p>
          <p className="text-xl font-bold" style={{ color: '#0F2A47' }}>
            {submittedDate}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Verified Revenue</p>
          <p className="text-xl font-bold" style={{ color: '#0F2A47' }}>
            {verifiedRevLabel}
          </p>
        </div>
      </div>

      {/* Application Progress Section */}
      <div className="mb-4 pb-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold" style={{ color: '#0F2A47' }}>Step 2 of 4</span>
          <span className="text-sm font-semibold" style={{ color: '#7ECFD3' }}>50%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
          <div className="h-2 rounded-full transition-all duration-300" style={{ width: '50%', backgroundColor: '#7ECFD3' }}></div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center flex-1">
            <div className="flex flex-col items-center flex-1">
              <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs mb-1 bg-[#7ECFD3] text-white">✓</div>
              <span className="text-xs font-medium text-center text-[#0F2A47]">Applied</span>
            </div>
            <div className="flex-1 h-0.5 bg-gray-200 mx-1 mt-[-20px]">
              <div className="h-full transition-all duration-300" style={{ width: '100%', backgroundColor: '#7ECFD3' }}></div>
            </div>
          </div>

          <div className="flex items-center flex-1">
            <div className="flex flex-col items-center flex-1">
              <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs mb-1 bg-[#0F2A47] text-white">2</div>
              <span className="text-xs font-medium text-center text-[#0F2A47]">Documents</span>
            </div>
            <div className="flex-1 h-0.5 bg-gray-200 mx-1 mt-[-20px]">
              <div className="h-full transition-all duration-300" style={{ width: '0%', backgroundColor: '#7ECFD3' }}></div>
            </div>
          </div>

          <div className="flex items-center flex-1">
            <div className="flex flex-col items-center flex-1">
              <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs mb-1 bg-gray-300 text-gray-600">3</div>
              <span className="text-xs font-medium text-center text-gray-500">Review</span>
            </div>
            <div className="flex-1 h-0.5 bg-gray-200 mx-1 mt-[-20px]">
              <div className="h-full transition-all duration-300" style={{ width: '0%', backgroundColor: '#7ECFD3' }}></div>
            </div>
          </div>

          <div className="flex items-center flex-1">
            <div className="flex flex-col items-center flex-1">
              <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs mb-1 bg-gray-300 text-gray-600">4</div>
              <span className="text-xs font-medium text-center text-gray-500">Funding</span>
            </div>
          </div>
        </div>
      </div>

      {/* Pre-approval Banner */}
      <div className="flex items-center gap-2 p-4 rounded-lg" style={{ backgroundColor: '#f0f9fa' }}>
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#7ECFD3' }}>
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
          <path d="m9 11 3 3L22 4"></path>
        </svg>
        <div>
          <p className="text-sm font-semibold" style={{ color: '#0F2A47' }}>
            Pre-approval: {preapprovalLabel}
          </p>
          <p className="text-xs text-gray-600">Complete document upload to finalize your offer</p>
        </div>
      </div>
    </div>
  );
}

function TaskCard({ task, disabled, onFileSelect }) {
  const statusLabel =
    task.status === 'completed' ? 'Completed' : task.status === 'uploading' ? 'Uploading…' : 'Pending';
  const statusColor =
    task.status === 'completed'
      ? '#10B981'
      : task.status === 'uploading'
        ? '#3B82F6'
        : '#F59E0B';
  const taskIcon = getTaskIcon(task.id);

  return (
    <div className="rounded-xl shadow-sm border-2 p-4 lg:p-5 border-gray-200 bg-white">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center flex-shrink-0 bg-gray-100" style={{ color: '#6b7280' }}>
            {taskIcon}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 mb-1">
              <h3 className="font-bold text-sm sm:text-base" style={{ color: '#0F2A47' }}>
                {task.title}
              </h3>
              <span className="inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-medium w-fit whitespace-nowrap text-white flex-shrink-0" style={{ backgroundColor: statusColor }}>
                {statusLabel}
              </span>
            </div>
            <p className="text-sm text-gray-600 mb-2">
              {task.description}
            </p>
            {task.fileName && (
              <p className="text-xs text-gray-500 break-words mb-1">Last upload: {task.fileName}</p>
            )}
            {task.supportedFormats && task.status !== 'completed' && (
              <p className="text-xs text-gray-500 mt-2">Supported: {task.supportedFormats}</p>
            )}
          </div>
        </div>
        {task.status !== 'completed' && (
          <label className="justify-center rounded-md text-sm transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive bg-primary hover:bg-primary/90 h-9 px-3 sm:px-4 py-2 text-white font-semibold hover:opacity-90 flex items-center gap-2 flex-shrink-0 cursor-pointer whitespace-nowrap" style={{ backgroundColor: '#7ECFD3', color: '#0F2A47' }}>
            <input
              type="file"
              className="hidden"
              onChange={(event) => {
                onFileSelect(event.target.files);
                event.target.value = '';
              }}
              disabled={disabled}
            />
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="17 8 12 3 7 8"></polyline>
              <line x1="12" x2="12" y1="3" y2="15"></line>
            </svg>
            <span className="hidden sm:inline">{disabled ? 'Uploading…' : 'Upload'}</span>
            <span className="sm:hidden">{disabled ? 'Loading' : 'Upload'}</span>
          </label>
        )}
      </div>
    </div>
  );
}

function FundingRequestModal({ email, onClose, onCreated }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-[#1B2E51]">Start a new funding request</p>
            <p className="text-xs text-[#6B7280]">
              We’ll open a new deal in HubSpot and assign fresh tasks.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full border border-[#E5E7EB] px-3 py-1 text-sm text-[#1B2E51] transition hover:bg-[#F3F4F6]"
          >
            Close
          </button>
        </div>
        <FundingRequestForm email={email} onCreated={onCreated} />
      </div>
    </div>
  );
}

function FundingRequestForm({ email, onCreated }) {
  const { toast } = useToast();
  const [values, setValues] = useState({ name: '', amount: '', notes: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const response = await hubspotApiFetch('/funding-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.name,
          amount: values.amount,
          notes: values.notes
        })
      });

      const data = await response.json();
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || 'Unable to submit funding request.');
      }

      onCreated(data.data);
      setValues({ name: '', amount: '', notes: '' });
    } catch (error) {
      toast({
        title: 'Unable to submit',
        description: error.message || 'Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="text-sm font-semibold text-[#1B2E51]">
        Request Name
        <input
          name="name"
          value={values.name}
          onChange={handleChange}
          className="mt-2 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 text-sm text-[#111827] shadow-sm focus:border-[#3366CC] focus:outline-none focus:ring-2 focus:ring-[#E8EEFF]"
          placeholder="Line of credit for Q4"
          required
        />
      </div>
      <div className="text-sm font-semibold text-[#1B2E51]">
        Requested Amount
        <input
          name="amount"
          type="number"
          value={values.amount}
          onChange={handleChange}
          className="mt-2 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 text-sm text-[#111827] shadow-sm focus:border-[#3366CC] focus:outline-none focus:ring-2 focus:ring-[#E8EEFF]"
          placeholder="50000"
        />
      </div>
      <div className="text-sm font-semibold text-[#1B2E51]">
        Notes (optional)
        <textarea
          name="notes"
          value={values.notes}
          onChange={handleChange}
          className="mt-2 h-24 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 text-sm text-[#111827] shadow-sm focus:border-[#3366CC] focus:outline-none focus:ring-2 focus:ring-[#E8EEFF]"
          placeholder="Working capital, equipment, etc."
        />
      </div>
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-full bg-[#1B2E51] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#152541] disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {isSubmitting ? 'Submitting…' : 'Submit request'}
      </button>
    </form>
  );
}

function formatStage(stage) {
  if (!stage) return 'In Progress';

  // Map HubSpot stage UUIDs to readable descriptions
  const stageMap = {
    'application received': 'Application Received',
    'collecting documents': 'Collecting Documents',
    'reviewing offers': 'Reviewing Offers',
    'offer accepted': 'Offer accepted',
    'new': 'New Request',
    'request_received': 'Request Received',
    'document_collection': 'Document Collection',
    'document_upload': 'Document Upload',
    'underwriting_review': 'Underwriting Review',
    'funding_prep': 'Funding Prep',
    'funded': 'Funded',
    'appointmentscheduled': 'Appointment Scheduled',
    'qualifiedtobuy': 'Qualified to Buy',
    'presentationscheduled': 'Presentation Scheduled',
    'decisionmakersmeeting': 'Decision Makers Meeting',
    'contractsent': 'Contract Sent',
    'negotiation': 'Negotiation',
    'closedwon': 'Closed Won',
    'closedlost': 'Closed Lost',
  };

  const lowerStage = stage.toLowerCase();
  if (stageMap[lowerStage]) {
    return stageMap[lowerStage];
  }

  // Fallback: format UUID or unknown stage as title case
  return stage
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getStageDisplay(deal) {
  if (!deal) return 'In Progress';
  return deal.stageLabel || formatStage(deal.stage);
}

function getStageMeta(stage) {
  const normalized = normalizeStageLabel(stage);

  if (!normalized) {
    return {
      label: 'In progress',
      description: 'We are reviewing your request details.',
      progress: 10,
      badgeClass: 'bg-slate-100 text-slate-600'
    };
  }

  if (normalized === normalizeStageLabel('Application Received')) {
    return {
      label: 'Application received',
      description: 'We have your application and are preparing your file.',
      progress: 20,
      badgeClass: 'bg-blue-100 text-blue-700'
    };
  }

  if (normalized === normalizeStageLabel('Collecting Documents')) {
    return {
      label: 'Collecting documents',
      description: 'Upload the requested documents to keep things moving.',
      progress: 45,
      badgeClass: 'bg-amber-100 text-amber-700'
    };
  }

  if (normalized === normalizeStageLabel('Reviewing Offers')) {
    return {
      label: 'Reviewing offers',
      description: 'We are reviewing and finalizing your offer options.',
      progress: 75,
      badgeClass: 'bg-blue-100 text-blue-700'
    };
  }

  if (normalized === normalizeStageLabel('Offer accepted')) {
    return {
      label: 'Offer accepted',
      description: 'Your offer is accepted. Funding prep is underway.',
      progress: 100,
      badgeClass: 'bg-emerald-100 text-emerald-700'
    };
  }

  if (normalized.includes('closedwon') || normalized.includes('funded')) {
    return {
      label: 'Funded',
      description: 'Funding has been approved and scheduled.',
      progress: 100,
      badgeClass: 'bg-emerald-100 text-emerald-700'
    };
  }

  if (normalized.includes('closedlost')) {
    return {
      label: 'Closed',
      description: 'This request is closed.',
      progress: 100,
      badgeClass: 'bg-slate-200 text-slate-700'
    };
  }

  if (normalized.includes('document') || normalized.includes('upload') || normalized.includes('intake')) {
    return {
      label: 'Document collection',
      description: 'Upload the requested documents to proceed.',
      progress: 50,
      badgeClass: 'bg-amber-100 text-amber-700'
    };
  }

  if (normalized.includes('underwriting') || normalized.includes('review') || normalized.includes('analysis')) {
    return {
      label: 'Underwriting',
      description: 'Our team is reviewing your documents.',
      progress: 75,
      badgeClass: 'bg-blue-100 text-blue-700'
    };
  }

  if (normalized.includes('contract') || normalized.includes('fund') || normalized.includes('closing')) {
    return {
      label: 'Funding prep',
      description: 'Finalizing your funding details.',
      progress: 90,
      badgeClass: 'bg-emerald-100 text-emerald-700'
    };
  }

  return {
    label: formatStage(stage),
    description: 'We are moving your request forward.',
    progress: 35,
    badgeClass: 'bg-slate-100 text-slate-600'
  };
}

function getTaskIcon(taskId) {
  const iconClass = 'h-6 w-6';

  switch (taskId) {
    case 'bank-statements':
      return (
        <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16M4 17h16M6 3h12a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2z" />
        </svg>
      );
    case 'incorporation-docs':
      return (
        <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 17h18M8 7v10M16 7v10" />
        </svg>
      );
    case 'government-id':
      return (
        <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <rect x="3" y="6" width="18" height="12" rx="2" strokeWidth={2} />
          <circle cx="9" cy="12" r="2.5" strokeWidth={2} />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h5M14 14h5" />
        </svg>
      );
    default:
      return (
        <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4h7l5 5v11a2 2 0 01-2 2H7a2 2 0 01-2-2V6a2 2 0 012-2z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 4v5h5" />
        </svg>
      );
  }
}

function formatCurrency(value) {
  const amount = Number(value);
  if (Number.isNaN(amount) || amount <= 0) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(amount);
}

function getFirstName(user, fallbackEmail) {
  const rawName = user?.given_name || user?.firstName || user?.name;
  const derivedFromName = typeof rawName === 'string' && rawName.trim() ? rawName.trim().split(' ')[0] : '';
  const emailSource = user?.email || fallbackEmail || '';
  const emailPrefix = typeof emailSource === 'string' && emailSource.includes('@') ? emailSource.split('@')[0] : '';
  const cleaned = (derivedFromName || emailPrefix || 'there').replace(/[^a-zA-Z]/g, ' ').trim().split(' ')[0] || 'there';

  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}
