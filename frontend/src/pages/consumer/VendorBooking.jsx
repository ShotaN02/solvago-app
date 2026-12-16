/**
 * @file VendorBooking.jsx
 * @description Selected vendor profile, service details form prefilled with the Consumer's
 * saved profile address, time slot selector, and live POST /api/jobs submission.
 */
import React, { useState } from 'react';
import { ChevronLeft, ShieldCheck, Clock, MapPin, Calendar } from 'lucide-react';
import { solvagoApi } from '../../api/mockApi';

const TIME_SLOTS = [
  'Tomorrow, 10:00 AM',
  'Tomorrow, 02:00 PM',
  'Tomorrow, 05:00 PM',
];

export default function VendorBooking({
  user,
  category,
  vendor,
  onJobCreated,
  onBack,
}) {
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
  const [address, setAddress] = useState(user?.address || '12 Green Street, Kota Kinabalu');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const createdJob = await solvagoApi.createJob({
        consumerId: user?.id || null,
        vendorId: vendor.id,
        service: category?.name || 'Plumbing',
        address,
        description,
        date: selectedSlot,
      });
      onJobCreated(createdJob);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 space-y-5 animate-fade-in">
      {/* Screen Header */}
      <div className="flex items-center space-x-2">
        <button
          type="button"
          onClick={onBack}
          className="p-1 text-slate-600 hover:bg-slate-200 rounded-md transition-colors"
        >
          <ChevronLeft size={20} />
        </button>
        <h2 className="font-bold text-slate-800 text-lg">Vendor Profile & Booking</h2>
      </div>

      {/* Vendor Profile Card */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2 shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-teal-50 text-teal-700 px-2 py-0.5 rounded">
              {vendor.badge || 'Verified Pro'}
            </span>
            <h3 className="font-bold text-slate-900 text-base mt-1">{vendor.name}</h3>
          </div>
          <span className="font-bold text-blue-600 text-sm">{vendor.baseRate}</span>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">{vendor.bio}</p>

        <div className="flex items-center gap-4 text-xs font-medium text-slate-500 pt-2 border-t border-slate-100">
          <span className="flex items-center gap-1">
            <ShieldCheck size={14} className="text-blue-600" /> Verified Pro
          </span>
          <span className="flex items-center gap-1">
            <Clock size={14} className="text-slate-400" /> {vendor.responseTime}
          </span>
        </div>
      </div>

      {/* Service Request Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white p-4 rounded-xl border border-slate-200 space-y-4 shadow-sm"
      >
        <h4 className="font-semibold text-xs text-slate-700 uppercase tracking-wide">
          Schedule & Job Details
        </h4>

        <div>
          <label className="text-xs font-medium text-slate-600 block mb-1">
            Service Address
          </label>
          <div className="relative">
            <MapPin size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter service location..."
              className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-slate-600 block mb-1">
            Issue Description
          </label>
          <textarea
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the repair or maintenance needed..."
            className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50"
            rows={3}
          />
        </div>

        <div>
          <label className="text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1">
            <Calendar size={13} className="text-blue-600" /> Preferred Time Slot
          </label>
          <div className="grid grid-cols-1 gap-2">
            {TIME_SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setSelectedSlot(slot)}
                className={`py-2 px-3 rounded-lg border text-xs text-left transition-all ${
                  selectedSlot === slot
                    ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-sm transition-colors"
        >
          {submitting ? 'Submitting to Cloud DB...' : 'Submit Service Request'}
        </button>
      </form>
    </div>
  );
}