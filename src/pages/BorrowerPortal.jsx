import React, { useEffect, useMemo, useState } from 'react';
import { login, logout, fetchSession } from '@/services/auth';
import { uploadTaskDocument, loadTaskStatuses, saveTaskStatuses } from '@/services/tasks';
import { BORROWER_TASKS } from '@/data/tasks';
import { useToast } from '@/components/ui/use-toast';

const CLOSED_STAGES = ['closedlost', 'closedwon'];

export default function BorrowerPortal() {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingTaskId, setUploadingTaskId] = useState(null);
  const [deals, setDeals] = useState([]);
  const [activeDealId, setActiveDealId] = useState(() => localStorage.getItem('demoDealId') || '');
  const [taskStatuses, setTaskStatuses] = useState({});
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);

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
    try {
      const response = await fetch(`/api/hubspot/deals?email=${encodeURIComponent(borrowerEmail)}`);
      const data = await response.json();
      if (!response.ok || !data?.success) {
        setDeals([]);
        setActiveDealId('');
        localStorage.removeItem('demoDealId');
        return;
      }

      const activeDeals =
        (data.data?.deals || []).filter(
          (deal) => !CLOSED_STAGES.includes((deal.stage || '').toLowerCase())
        ) || [];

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
    }
  }

  const handleLogin = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const result = await login({ email });
      setSession({ user: result.user, token: result.token });
      toast({ title: 'Welcome back', description: 'Borrower dashboard unlocked.' });
    } catch (error) {
      toast({
        title: 'Login failed',
        description: error.message || 'Please check your credentials.',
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
      await uploadTaskDocument({ taskId, file, dealId: activeDealId, email: borrowerEmail });

      const next = {
        ...previousStatuses,
        [taskId]: { status: 'completed', fileName: file.name, updatedAt: new Date().toISOString() }
      };
      setTaskStatuses(next);
      saveTaskStatuses(activeDealId, next);
      toast({ title: 'Document uploaded', description: `${file.name} sent to Commercial Lending Demo.` });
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

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFCFF] px-4">
      <div className="w-full max-w-2xl rounded-3xl border border-[#E5E7EB] bg-white p-8 shadow-xl shadow-blue-100">
        <PortalHeader email={session.user.email} />

        <div className="mb-4 flex justify-end">
          <button
            onClick={() => setIsRequestModalOpen(true)}
            className="rounded-full border border-[#3366CC] px-5 py-2 text-sm font-semibold text-[#3366CC] transition hover:bg-[#3366CC] hover:text-white"
          >
            + New funding request
          </button>
        </div>

        {deals.length > 0 ? (
          <>
            <ActiveDealSummary
              deals={deals}
              activeDeal={activeDeal}
              activeDealId={activeDealId}
              onChange={handleDealChange}
            />

            <div className="mt-6 space-y-4">
              {tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  disabled={uploadingTaskId === task.id}
                  onFileSelect={(files) => handleFileChange(task.id, files)}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="rounded-2xl border border-[#FCD34D] bg-[#FFFBEB] p-4 text-sm text-[#92400E]">
            No active funding requests yet. Start one below to begin uploading docs.
          </div>
        )}

        <button
          onClick={handleLogout}
          className="mt-6 w-full rounded-full border border-[#E5E7EB] px-6 py-3 text-sm font-semibold text-[#1B2E51] transition hover:bg-[#F3F4F6]"
        >
          Log out
        </button>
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

function AuthCard({ email, isSubmitting, onEmailChange, onSubmit }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFCFF] px-4">
      <div className="w-full max-w-md rounded-3xl border border-[#E5E7EB] bg-white p-8 shadow-xl shadow-blue-100">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#1B2E51] text-xl font-bold text-white">
            K
          </div>
          <h1 className="text-2xl font-bold text-[#1B2E51]">Borrower Portal</h1>
          <p className="mt-2 text-sm text-[#4B5563]">Sign in with your funding email.</p>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit(event);
          }}
          className="space-y-6"
        >
          <div className="text-left text-sm font-semibold text-[#1B2E51]">
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 text-sm text-[#111827] shadow-sm focus:border-[#3366CC] focus:outline-none focus:ring-2 focus:ring-[#E8EEFF]"
              placeholder="demo@example.com"
              autoComplete="email"
            />
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-[#3366CC] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:bg-[#2852A6] disabled:cursor-not-allowed disabled:bg-[#A5B4FC]"
          >
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
          <p className="text-center text-xs text-[#4B5563]">Use the prototype email from .env.local</p>
        </form>
      </div>
    </div>
  );
}

function PortalHeader({ email }) {
  return (
    <div className="mb-8 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#1B2E51] text-xl font-bold text-white">
        K
      </div>
      <h1 className="text-2xl font-bold text-[#1B2E51]">Borrower Portal</h1>
      <p className="mt-2 text-sm text-[#4B5563]">Signed in as {email}</p>
    </div>
  );
}

function ActiveDealSummary({ deals, activeDeal, activeDealId, onChange }) {
  if (!activeDeal) return null;

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-[#F6F9FF] p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#3366CC]">
            Funding Request
          </p>
          <p className="text-xl font-bold text-[#1B2E51]">{activeDeal.name || 'Untitled request'}</p>
          <p className="text-sm text-[#4B5563]">
            Stage: {formatStage(activeDeal.stage)} · Amount:{' '}
            {activeDeal.amount ? formatCurrency(activeDeal.amount) : 'TBD'}
          </p>
        </div>
        {deals.length > 1 && (
          <select
            value={activeDealId}
            onChange={onChange}
            className="rounded-full border border-[#CBD5F5] px-4 py-2 text-sm text-[#1B2E51]"
          >
            {deals.map((deal) => (
              <option key={deal.id} value={deal.id}>
                {deal.name || 'Request'} · {formatStage(deal.stage)}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
}

function TaskCard({ task, disabled, onFileSelect }) {
  const statusLabel =
    task.status === 'completed' ? 'Completed' : task.status === 'uploading' ? 'Uploading…' : 'Pending';

  return (
    <div className="rounded-2xl border border-[#E5E7EB] p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-semibold text-[#1B2E51]">{task.title}</p>
          <p className="text-sm text-[#4B5563]">{task.description}</p>
          {task.fileName && (
            <p className="mt-1 text-xs text-[#6B7280]">Last upload: {task.fileName}</p>
          )}
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            task.status === 'completed'
              ? 'bg-green-100 text-green-700'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {statusLabel}
        </span>
      </div>
      <div className="mt-4">
        <label className="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5F5] px-4 py-6 text-center text-sm text-[#4B5563] hover:bg-[#F8FAFF]">
          <input
            type="file"
            className="hidden"
            onChange={(event) => {
              onFileSelect(event.target.files);
              event.target.value = '';
            }}
            disabled={disabled}
          />
          <span className="font-semibold text-[#3366CC]">
            {disabled ? 'Uploading…' : 'Upload document'}
          </span>
          <span className="text-xs text-[#94A3B8]">PDF, PNG, or JPG up to 10MB</span>
        </label>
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
      const response = await fetch('/api/funding-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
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
  if (!stage) return 'In progress';
  return stage
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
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
