import React, { useState } from 'react';
import solvagoApi from '../../api/mockApi';

export default function VendorDashboard({ job: initialJob, vendorName = 'Vendor Workplace' }) {
  const [job, setJob] = useState(initialJob);
  const [quoteInput, setQuoteInput] = useState('');
  const [messageText, setMessageText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!job) {
    return (
      <div className="max-w-2xl mx-auto p-6 text-center text-slate-500">
        No active service requests.
      </div>
    );
  }

  const jobId = job.id || job.job_id;
  const quoteAmount = Number(job.quoteAmount ?? job.quote_amount ?? 0);
  const quoteApproved = Boolean(job.quoteApproved ?? job.quote_approved);

  async function runAction(fn) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(err.message || 'Action failed.');
    } finally {
      setBusy(false);
    }
  }

  const handleSendQuote = (e) => {
    e.preventDefault();
    const parsed = Number(quoteInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Enter a valid quotation amount greater than 0.');
      return;
    }
    runAction(async () => {
      const updated = await solvagoApi.updateJobAction(jobId, 'send_quote', {
        quoteAmount: parsed,
      });
      setJob(updated);
      setQuoteInput('');
    });
  };

  const handleStartService = () =>
    runAction(async () => {
      const updated = await solvagoApi.updateJobAction(jobId, 'start_service');
      setJob(updated);
    });

  const handleCompleteJob = () =>
    runAction(async () => {
      const updated = await solvagoApi.updateJobAction(jobId, 'complete_job');
      setJob(updated);
    });

  const handleRejectRequest = () =>
    runAction(async () => {
      const updated = await solvagoApi.updateJobAction(jobId, 'reject_request');
      setJob(updated);
    });

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!messageText.trim()) return;
    runAction(async () => {
      const newMsg = await solvagoApi.sendMessage(jobId, 'vendor', messageText.trim());
      setJob((prev) => ({
        ...prev,
        messages: [...(prev.messages || []), newMsg],
      }));
      setMessageText('');
    });
  };

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{vendorName}</h1>
          <p className="text-xs text-slate-500">Job ID: {jobId}</p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
          {job.status}
        </span>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Request Details Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2 text-sm text-slate-700">
        <p className="font-bold text-base text-slate-900">{job.service} Request</p>
        <p><strong>Address:</strong> {job.address}</p>
        <p><strong>Time Slot:</strong> {job.scheduledSlot}</p>
        <p><strong>Issue:</strong> {job.description}</p>
        {quoteAmount > 0 && (
          <p>
            <strong>Current Quote:</strong> ${quoteAmount.toFixed(2)}{' '}
            {quoteApproved ? '(Approved by Consumer)' : '(Awaiting Consumer Approval)'}
          </p>
        )}
      </div>

      {/* Quotation Builder (Shown when Pending or after Consumer rejects a quote) */}
      {job.status === 'Pending' && (
        <form
          onSubmit={handleSendQuote}
          className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-2"
        >
          <label className="block text-sm font-semibold text-emerald-900">
            Quotation Builder ($)
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              min="1"
              step="0.01"
              value={quoteInput}
              onChange={(e) => setQuoteInput(e.target.value)}
              placeholder="Enter quote amount"
              className="flex-1 border border-emerald-300 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
            >
              Send Quotation
            </button>
          </div>
        </form>
      )}

      {/* Waiting for Consumer Decision */}
      {job.status === 'Quote Pending' && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-sm text-amber-800">
          Quotation of <strong>${quoteAmount.toFixed(2)}</strong> sent. Waiting for the consumer to accept before you can start work.
        </div>
      )}

      {/* Job Execution Controls */}
      <div className="flex gap-2">
        <button
          onClick={handleStartService}
          disabled={busy || !quoteApproved || job.status !== 'Approved'}
          className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Start Service
        </button>
        <button
          onClick={handleCompleteJob}
          disabled={busy || job.status !== 'In Progress'}
          className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Complete Job
        </button>
      </div>

      {/* Reject Request (Allowed only before job starts) */}
      {['Pending', 'Quote Pending'].includes(job.status) && (
        <button
          onClick={handleRejectRequest}
          disabled={busy}
          className="w-full py-2.5 rounded-xl border border-red-300 text-red-600 font-semibold hover:bg-red-50 disabled:opacity-50"
        >
          Reject Request
        </button>
      )}

      {/* Customer Chat */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-900 text-sm">Messages with Customer</h3>
        <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
          {(job.messages || []).length === 0 && (
            <p className="text-xs text-slate-400">No messages yet.</p>
          )}
          {(job.messages || []).map((m, idx) => (
            <div
              key={m.id || idx}
              className={`flex ${m.sender === 'vendor' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`px-3 py-2 rounded-xl text-sm max-w-[80%] ${
                  m.sender === 'vendor'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-800'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <input
            type="text"
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder="Reply with job updates..."
            className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            disabled={busy || !messageText.trim()}
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold disabled:opacity-40"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}