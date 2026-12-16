/**
 * @file VendorDashboard.jsx
 * @description Vendor workplace showing live Vendor Profile details, Edit Profile shortcut,
 * incoming service requests with Reject Request & Delete Record options, Quotation Builder, and live chat.
 */
import React, { useState } from 'react';
import {
  Briefcase,
  Clock,
  MapPin,
  FileText,
  Play,
  CheckCircle2,
  MessageSquare,
  Send,
  UserCog,
  XCircle,
  Trash2,
} from 'lucide-react';

export default function VendorDashboard({
  user,
  job,
  onOpenProfile = () => {},
  onUpdateJob = () => {},
  onDeleteJob = () => {},
  onSendMessage = () => {},
}) {
  const [chatInput, setChatInput] = useState('');
  const [quoteSentNotice, setQuoteSentNotice] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSendQuote = async () => {
    await onUpdateJob({ status: 'Quote Pending', quoteApproved: false });
    setQuoteSentNotice(true);
    setTimeout(() => setQuoteSentNotice(false), 2500);
  };

  const handleRejectRequest = async () => {
    await onUpdateJob({ status: 'Rejected' });
    await onSendMessage('vendor', 'Sorry, we are unable to accept this service request at the moment.');
  };

  const handleDeleteJob = async () => {
    if (!job?.id) return;
    setDeleting(true);
    try {
      await onDeleteJob(job.id);
    } finally {
      setDeleting(false);
    }
  };

  const handleSend = (e) => {
    e?.preventDefault();
    if (!chatInput.trim()) return;
    onSendMessage('vendor', chatInput.trim());
    setChatInput('');
  };

  const isClosed = job?.status === 'Cancelled' || job?.status === 'Rejected';

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      {/* Vendor Profile Header */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center border border-teal-100">
              <Briefcase size={18} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-sm">
                {user?.businessName || 'Vendor Workplace'}
              </h2>
              <p className="text-[11px] text-slate-500">
                {user?.serviceCategory || 'Plumbing'} • {user?.hourlyRate || '$45/hr'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] bg-teal-100 text-teal-800 font-bold px-2 py-0.5 rounded-full">
              Online
            </span>
            <button
              type="button"
              onClick={onOpenProfile}
              className="text-[11px] font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors"
            >
              <UserCog size={12} /> Edit Info
            </button>
          </div>
        </div>

        <p className="text-[11px] text-slate-600 flex items-center gap-1">
          <MapPin size={12} className="text-teal-600 shrink-0" />
          <span>Coverage Area: {user?.address || 'Kota Kinabalu, Sabah'}</span>
        </p>
      </div>

      {/* Incoming Service Request Card */}
      {!job ? (
        <div className="bg-white p-6 rounded-xl border border-slate-200 text-center space-y-1">
          <p className="font-bold text-slate-800 text-sm">No Active Service Requests</p>
          <p className="text-xs text-slate-500">
            New bookings submitted by consumers will appear here automatically.
          </p>
        </div>
      ) : (
        <>
          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[11px] font-mono font-bold text-slate-500">
                  Job ID: {job.id}
                </span>
                <h3 className="font-bold text-slate-900 text-sm mt-0.5">
                  {job.service} Service Request
                </h3>
              </div>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                  isClosed
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-blue-50 text-blue-700 border-blue-100'
                }`}
              >
                {job.status}
              </span>
            </div>

            {/* Consumer & Issue Summary */}
            <div className="bg-slate-50 p-3 rounded-lg text-xs space-y-1.5 text-slate-700 border border-slate-100">
              <p>
                <strong>Customer:</strong> {job.consumerName || 'Jane Doe'}
              </p>
              <p className="flex items-center gap-1">
                <MapPin size={12} className="text-slate-400 shrink-0" />
                <span>{job.address}</span>
              </p>
              <p className="flex items-center gap-1">
                <Clock size={12} className="text-slate-400 shrink-0" />
                <span>{job.date}</span>
              </p>
              <p className="pt-1 border-t border-slate-200/70">
                <strong>Issue:</strong> {job.description}
              </p>
            </div>

            {isClosed ? (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 space-y-2.5">
                <p className="text-xs text-rose-700 font-medium">
                  {job.status === 'Cancelled'
                    ? 'This request was cancelled by the consumer.'
                    : 'You rejected this service request.'}
                </p>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteJob}
                  className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                >
                  <Trash2 size={13} />
                  {deleting ? 'Deleting from Database...' : `Delete ${job.id} from Dashboard & Database`}
                </button>
              </div>
            ) : (
              <>
                {/* Quotation Preparation Tool */}
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                    <FileText size={13} className="text-teal-600" /> Quotation Builder ($)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      step="5"
                      value={job.quoteAmount}
                      onChange={(e) =>
                        onUpdateJob({ quoteAmount: parseFloat(e.target.value) || 0 })
                      }
                      className="w-24 text-xs p-2 border border-slate-300 rounded-lg bg-slate-50 font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleSendQuote}
                      className="flex-1 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
                    >
                      Send Quotation
                    </button>
                  </div>
                  {quoteSentNotice && (
                    <p className="text-[11px] text-teal-700 font-medium">
                      Quotation of ${Number(job.quoteAmount || 0).toFixed(2)} sent to customer.
                    </p>
                  )}
                </div>

                {/* Job Status Execution Controls + Reject Request */}
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <span className="text-xs font-bold text-slate-700 block">
                    Job Execution Controls
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={handleRejectRequest}
                      className="py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                    >
                      <XCircle size={13} /> Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateJob({ status: 'In Progress' })}
                      className="py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors shadow-sm"
                    >
                      <Play size={13} /> Start
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateJob({ status: 'Completed' })}
                      className="py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors shadow-sm"
                    >
                      <CheckCircle2 size={13} /> Complete
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Synchronized Chat With Consumer */}
          <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col h-52 shadow-sm">
            <span className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1">
              <MessageSquare size={14} className="text-teal-600" /> Messages with Customer
            </span>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {(job.messages || []).map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.sender === 'vendor' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`p-2 rounded-lg text-xs max-w-[80%] ${
                      m.sender === 'vendor'
                        ? 'bg-teal-600 text-white'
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
                placeholder="Reply with job updates..."
                className="flex-1 text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-teal-500 bg-slate-50"
              />
              <button
                type="submit"
                className="p-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg transition-colors shadow-sm"
              >
                <Send size={14} />
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}