import React, { useState, useEffect } from 'react';
import solvagoApi from '../../api/mockApi';

const STATUS_PROGRESS = {
  Pending: 20,
  'Quote Pending': 45,
  Approved: 60,
  'In Progress': 80,
  Completed: 100,
  Rejected: 100,
};

export default function ServiceTracking({ job: initialJob, onBack, onCancelled }) {
  const [job, setJob] = useState(initialJob);
  const [messageText, setMessageText] = useState('');
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(Boolean(initialJob?.rating));

  const jobId = job?.id || job?.job_id;

  // Keep local state in sync if parent passes a different job
  useEffect(() => {
    setJob(initialJob);
    setReviewSubmitted(Boolean(initialJob?.rating));
  }, [initialJob]);

  // Background polling: auto-refresh quotes, status & chat every 4 seconds
  useEffect(() => {
    if (!jobId) return;

    const interval = setInterval(async () => {
      if (busy) return; // Pause while an action is in flight
      try {
        const latest = await solvagoApi.getJobById(jobId);
        if (latest) {
          setJob(latest);
        }
      } catch {
        // Ignore transient network errors during background polling
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [jobId, busy]);

  if (!job) {
    return (
      <div className="p-6 text-center text-slate-600">
        No active service request found.
      </div>
    );
  }

  const quoteAmount = Number(job.quoteAmount ?? job.quote_amount ?? 0);
  const progress = STATUS_PROGRESS[job.status] ?? 20;
  const hasPendingQuote =
    String(job.status || '').trim().toLowerCase() === 'quote pending';

  async function runAction(fn) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  const handleAcceptQuote = () =>
    runAction(async () => {
      const updated = await solvagoApi.updateJobAction(jobId, 'accept_quote');
      setJob(updated);
    });

  const handleRejectQuote = () =>
    runAction(async () => {
      const updated = await solvagoApi.updateJobAction(jobId, 'reject_quote');
      setJob(updated);
    });

  const handleCancelRequest = () =>
    runAction(async () => {
      await solvagoApi.cancelJob(jobId);
      if (onCancelled) onCancelled(jobId);
      else if (onBack) onBack();
    });

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!messageText.trim()) return;
    runAction(async () => {
      const newMsg = await solvagoApi.sendMessage(jobId, 'consumer', messageText.trim());
      setJob((prev) => ({
        ...prev,
        messages: [...(prev.messages || []), newMsg],
      }));
      setMessageText('');
    });
  };

  const handleSubmitReview = (e) => {
    e.preventDefault();
    if (rating < 1) {
      setError('Please select at least 1 star.');
      return;
    }
    runAction(async () => {
      const updated = await solvagoApi.updateJobAction(jobId, 'submit_review', {
        rating,
        feedback: feedback.trim(),
      });
      setJob(updated);
      setReviewSubmitted(true);
    });
  };

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back
        </button>
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
          {jobId}
        </span>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Status Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{job.service}</h2>
            <p className="text-sm text-slate-500">
              {job.vendorName || 'Assigned Vendor'} • {job.scheduledSlot}
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              job.status === 'Rejected'
                ? 'bg-red-100 text-red-700'
                : job.status === 'Completed'
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-blue-100 text-blue-700'
            }`}
          >
            {job.status}
          </span>
        </div>

        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              job.status === 'Rejected' ? 'bg-red-500' : 'bg-blue-600'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex justify-between text-[11px] font-medium text-slate-500">
          <span>Pending</span>
          <span>Quote Pending</span>
          <span>Approved</span>
          <span>In Progress</span>
          <span>Completed</span>
        </div>
      </div>

      {/* Waiting for Vendor Quotation */}
      {job.status === 'Pending' && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm text-blue-800">
          Waiting for the vendor to review your request and send a quotation.
        </div>
      )}

      {/* Review Quotation Card */}
      {hasPendingQuote && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">
          <div>
            <h3 className="font-bold text-slate-900">Review Quotation</h3>
            <p className="text-sm text-slate-600">
              You must accept this quotation before the vendor can start work.
            </p>
          </div>
          <div className="flex items-center justify-between text-base font-bold text-slate-900">
            <span>Total Estimated Cost</span>
            <span className="text-blue-700">${quoteAmount.toFixed(2)}</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleRejectQuote}
              disabled={busy}
              className="flex-1 py-2.5 rounded-xl border border-amber-600 text-amber-800 font-semibold hover:bg-amber-100 disabled:opacity-50"
            >
              Reject Quote
            </button>
            <button
              onClick={handleAcceptQuote}
              disabled={busy}
              className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50"
            >
              Accept Quotation
            </button>
          </div>
        </div>
      )}

      {/* Quote Approved */}
      {job.status === 'Approved' && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-sm text-emerald-800">
          Quotation of <strong>${quoteAmount.toFixed(2)}</strong> accepted. The vendor can now start service.
        </div>
      )}

      {/* Request Rejected by Vendor */}
      {job.status === 'Rejected' && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-sm text-red-700">
          This service request was rejected by the vendor.
        </div>
      )}

      {/* Cancel Request (Allowed before job starts) */}
      {['Pending', 'Quote Pending', 'Approved'].includes(job.status) && (
        <button
          onClick={handleCancelRequest}
          disabled={busy}
          className="w-full py-2.5 rounded-xl border border-red-300 text-red-600 font-semibold hover:bg-red-50 disabled:opacity-50"
        >
          Cancel Request
        </button>
      )}

      {/* Chat Thread */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-900 text-sm">Messages with Vendor</h3>
        <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
          {(job.messages || []).length === 0 && (
            <p className="text-xs text-slate-400">No messages yet.</p>
          )}
          {(job.messages || []).map((m, idx) => (
            <div
              key={m.id || idx}
              className={`flex ${m.sender === 'consumer' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`px-3 py-2 rounded-xl text-sm max-w-[80%] ${
                  m.sender === 'consumer'
                    ? 'bg-blue-600 text-white'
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
            placeholder="Type message to vendor..."
            className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={busy || !messageText.trim()}
            className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold disabled:opacity-40"
          >
            Send
          </button>
        </form>
      </div>

      {/* Review Card (Completed Only) */}
      {job.status === 'Completed' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
          <h3 className="font-bold text-slate-900">Rate & Review Vendor</h3>
          {reviewSubmitted ? (
            <p className="text-sm text-emerald-700 font-medium">
              Review submitted. Thank you for your feedback!
            </p>
          ) : (
            <form onSubmit={handleSubmitReview} className="space-y-3">
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`text-2xl ${
                      star <= rating ? 'text-amber-400' : 'text-slate-300'
                    }`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Share your experience..."
                className="w-full border border-slate-300 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-semibold disabled:opacity-50"
              >
                Submit Review
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}