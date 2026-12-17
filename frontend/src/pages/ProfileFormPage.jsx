/**
 * @file ProfileFormPage.jsx
 * @description Mandatory post-signup profile setup AND reusable profile editor
 * for both Consumers and Vendors. Persists directly to Cloud PostgreSQL.
 */
import React, { useState } from 'react';
import {
  User,
  Briefcase,
  Phone,
  MapPin,
  Wrench,
  DollarSign,
  Save,
  ChevronLeft,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { solvagoApi } from '../api/mockApi';

export default function ProfileFormPage({
  user,
  isOnboarding = false,
  onProfileSaved,
  onBack,
}) {
  const isVendor = user?.role === 'vendor';

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    address: user?.address || '',
    businessName: user?.businessName || '',
    serviceCategory: user?.serviceCategory || 'Plumbing',
    hourlyRate: (user?.hourlyRate || '45').replace(/[^0-9.]/g, '') || '45',
    bio: user?.bio || '',
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSavedSuccess(false);
    setSaving(true);

    try {
      const res = await solvagoApi.updateUserProfile({
        userId: user?.id || user?.userId,
        email: user?.email,
        role: user?.role,
        ...form,
      });
      setSaving(false);
      setSavedSuccess(true);
      onProfileSaved(res.user);
    } catch (err) {
      setSaving(false);
      setError(err.message || 'Failed to save profile details.');
    }
  };

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {!isOnboarding && onBack && (
            <button
              type="button"
              onClick={onBack}
              className="p-1 text-slate-600 hover:bg-slate-200 rounded-md transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <div>
            <h2 className="font-bold text-slate-900 text-base">
              {isOnboarding
                ? `Complete Your ${isVendor ? 'Vendor' : 'Consumer'} Profile`
                : `Edit ${isVendor ? 'Vendor' : 'Consumer'} Profile`}
            </h2>
            <p className="text-[11px] text-slate-500">
              {isOnboarding
                ? 'Please fill in your details before continuing to Solvago.'
                : 'Update your contact details, address, or service information anytime.'}
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3.5"
      >
        {/* Full Name */}
        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">
            {isVendor ? 'Owner / Representative Full Name' : 'Full Name'}
          </label>
          <div className="relative">
            <User size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="e.g., Isaiah Lee"
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Phone Number */}
        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">
            Contact Phone Number
          </label>
          <div className="relative">
            <Phone size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="e.g., +60 12-345 6789"
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Address / Coverage Area */}
        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">
            {isVendor ? 'Business Address / Service Coverage Area' : 'Home / Default Service Address'}
          </label>
          <div className="relative">
            <MapPin size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder={
                isVendor
                  ? 'e.g., Penampang & Kota Kinabalu, Sabah'
                  : 'e.g., No. 12, Taman Kepayan, Kota Kinabalu'
              }
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Vendor-Specific Business Fields */}
        {isVendor && (
          <div className="p-3 bg-teal-50/70 border border-teal-200 rounded-xl space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
              Vendor Service Listing Details
            </p>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Business / Company Name
              </label>
              <div className="relative">
                <Briefcase size={15} className="absolute left-3 top-2.5 text-teal-600" />
                <input
                  type="text"
                  required
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  placeholder="e.g., Sabah Pro Plumbing Services"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-teal-200 rounded-xl focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Type of Work
                </label>
                <div className="relative">
                  <Wrench size={14} className="absolute left-2.5 top-2.5 text-teal-600" />
                  <select
                    value={form.serviceCategory}
                    onChange={(e) => setForm({ ...form, serviceCategory: e.target.value })}
                    className="w-full pl-8 pr-2 py-2 text-xs bg-white border border-teal-200 rounded-xl focus:outline-none focus:border-teal-500"
                  >
                    <option value="Plumbing">Plumbing</option>
                    <option value="Electrical">Electrical</option>
                    <option value="Home Cleaning">Home Cleaning</option>
                    <option value="Painting">Painting</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Hourly Rate ($/hr)
                </label>
                <div className="relative">
                  <DollarSign size={14} className="absolute left-2.5 top-2.5 text-teal-600" />
                  <input
                    type="number"
                    min="10"
                    required
                    value={form.hourlyRate}
                    onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })}
                    className="w-full pl-8 pr-2 py-2 text-xs bg-white border border-teal-200 rounded-xl focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Service Description / Bio
              </label>
              <textarea
                rows={2}
                required
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Describe your experience, tools, and specialties..."
                className="w-full p-2.5 text-xs bg-white border border-teal-200 rounded-xl focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {savedSuccess && !isOnboarding && (
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
            <CheckCircle2 size={15} />
            <span>Profile saved to Cloud Database!</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className={`w-full py-3 rounded-xl text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition-colors ${
            isVendor
              ? 'bg-teal-600 hover:bg-teal-700'
              : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          <Save size={14} />
          {saving
            ? 'Saving to Database...'
            : isOnboarding
            ? 'Save Profile & Enter Solvago'
            : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}