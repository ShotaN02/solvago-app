/**
 * @file ServiceTracking.jsx
 * @description Live service status tracker with Consumer Cancel Request capability,
 * quotation review/approval, two-way chat, and post-service star rating.
 */
import React, { useState } from 'react';
import {
  ChevronLeft,
  FileText,
  MessageSquare,
  Send,
  ThumbsUp,
  Star,
  CheckCircle,
  ClipboardList,
  XCircle,
} from 'lucide-react';

const STATUS_STEPS = ['Pending', 'Quote Pending', 'In Progress', 'Completed'];

export default function ServiceTracking({
  job,
  onUpdateJob,
  onSendMessage,
  onOpenSurvey,
  onBack,
}) {
  const [chatInput, setChatInput] = useState('');

  if (!job) {
    return (
      <div className="p-4 text-center space-y-3">
        <p className="text-xs text-slate-500">No active service request found.</p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const handleSend = (e) => {
    e?.preventDefault();
    if (!chatInput.trim()) return;
    onSendMessage('consumer', chatInput.trim());
    setChatInput('');
  };

  const handleRequestRevision = () => {
    onSendMessage(
      'consumer',
      'Hi, could you please share an itemized breakdown or revised quote before we proceed?'
    );
  };

  const handleCancelRequest = async () => {
    await onUpdateJob({ status: 'Cancelled' });
    await onSendMessage('consumer', 'I have cancelled this service request.');
  };

  const isClosed = job.status === 'Cancelled' || job.status === 'Rejected';
  const currentStepIndex = Math.max(STATUS_STEPS.indexOf(job.status), 0);
  const progressWidth = isClosed
    ? '100%'
    : job.status === 'Completed'
    ? '100%'
    : job.status === 'In Progress'
    ? '70%'
    : job.status === 'Quote Pending'
    ? '45%'
    : '20%';

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onBack}
            className="p-1 text-slate-600 hover:bg-slate-200 rounded-md transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <h2 className="font-bold text-slate-800 text-base">Service Progress</h2>
        </div>
        <span className="text-xs font-mono font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
          {job.id}
        </span>
      </div>

      {/* Progress Status Card */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-sm">
        <div className="flex justify-between items-center text-xs">
          <div>
            <p className="font-bold text-slate-900">{job.service} Service</p>
            <p className="text-[11px] text-slate-500">
              {job.vendorName} • {job.date}
            </p>
          </div>
          <span
            className={`font-bold px-2 py-0.5 rounded ${
              isClosed
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'text-blue-600 bg-blue-50'
            }`}
          >
            {job.status}
          </span>
        </div>

        {/* Dynamic Bar */}
        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
          <div
            className={`h-2 transition-all duration-500 ${
              isClosed ? 'bg-rose-500' : 'bg-blue-600'
            }`}
            style={{ width: progressWidth }}
          />
        </div>

        {/* Step Labels */}
        {!isClosed ? (
          <div className="grid grid-cols-4 text-[10px] text-center gap-1">
            {STATUS_STEPS.map((step, idx) => (
              <span
                key={step}
                className={
                  idx <= currentStepIndex ? 'font-bold text-blue-600' : 'text-slate-400'
                }
              >
                {step}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-rose-600 font-medium">
            {job.status === 'Rejected'
              ? 'This request was declined by the vendor. You may book another provider from Home.'
              : 'You cancelled this service request.'}
          </p>
        )}

        {/* Consumer Cancel Button (Available while Pending or Quote Pending) */}
        {(job.status === 'Pending' || job.status === 'Quote Pending') && (
          <div className="pt-2 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={handleCancelRequest}
              className="text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
            >
              <XCircle size={13} /> Cancel Request
            </button>
          </div>
        )}

        {/* Consumer Completion Confirmation */}
        {job.status === 'In Progress' && (
          <div className="pt-2 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => onUpdateJob({ status: 'Completed' })}
              className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
            >
              <CheckCircle size={13} /> Confirm Service Completed
            </button>
          </div>
        )}
      </div>

      {/* Quotation Review Card */}
      {job.status === 'Quote Pending' && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl space-y-3 shadow-sm">
          <div className="flex items-center gap-2 text-amber-800 font-bold text-sm">
            <FileText size={18} /> Review Quotation
          </div>
          <p className="text-xs text-amber-900">
            The vendor reviewed your request and prepared a formal cost estimate for parts & labor.
          </p>
          <div className="flex justify-between items-center text-sm font-bold text-slate-800 py-1.5 border-t border-b border-amber-200">
            <span>Total Estimated Cost</span>
            <span className="text-blue-600 font-mono">
              ${Number(job.quoteAmount || 0).toFixed(2)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleRequestRevision}
              className="py-2 bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 font-semibold text-xs rounded-lg transition-colors"
            >
              Ask in Chat
            </button>
            <button
              type="button"
              onClick={() => onUpdateJob({ status: 'In Progress', quoteApproved: true })}
              className="py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg transition-colors"
            >
              Approve Quotation
            </button>
          </div>
        </div>
      )}

      {/* Two-Way Communication Feed */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col h-56 shadow-sm">
        <span className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1">
          <MessageSquare size={14} className="text-blue-600" /> Messages with Vendor
        </span>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {(job.messages || []).map((m, idx) => (
            <div
              key={idx}
              className={`flex ${m.sender === 'consumer' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`p-2 rounded-lg text-xs max-w-[80%] ${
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

        <form onSubmit={handleSend} className="flex gap-1.5 mt-2 pt-2 border-t border-slate-100">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Type message to vendor..."
            className="flex-1 text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500 bg-slate-50"
          />
          <button
            type="submit"
            className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Send size={14} />
          </button>
        </form>
      </div>

      {/* Post-Service Rating & Review Module */}
      {job.status === 'Completed' && (
        <div className="bg-white p-4 rounded-xl border border-emerald-200 space-y-3 shadow-md animate-fade-in">
          <h4 className="font-bold text-slate-800 text-xs uppercase flex items-center gap-1">
            <ThumbsUp size={14} className="text-emerald-600" /> Rate and Review Vendor
          </h4>

          {job.reviewSubmitted ? (
            <div className="space-y-3">
              <p className="text-xs text-emerald-700 font-medium">
                Thank you! Your {job.rating}-star review has been published.
              </p>
              {onOpenSurvey && (
                <button
                  type="button"
                  onClick={onOpenSurvey}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                >
                  <ClipboardList size={14} /> Complete App Feedback Survey
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateJob({ rating: st })}
                    className="p-1 rounded hover:bg-amber-50 transition-colors"
                  >
                    <Star
                      size={22}
                      className={
                        job.rating >= st ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                      }
                    />
                  </button>
                ))}
              </div>

              <textarea
                placeholder="Write your review about punctuality, pricing, and quality..."
                value={job.feedback}
                onChange={(e) => onUpdateJob({ feedback: e.target.value })}
                className="w-full text-xs p-2.5 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:border-emerald-500"
                rows={2}
              />

              <button
                type="button"
                onClick={() => onUpdateJob({ reviewSubmitted: true })}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-lg transition-colors"
              >
                Submit Review
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}