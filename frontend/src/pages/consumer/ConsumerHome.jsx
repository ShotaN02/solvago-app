/**
 * @file ConsumerHome.jsx
 * @description Consumer home screen displaying saved profile info, service categories
 * with live database vendor counts, and active service request status card.
 */
import React, { useState } from 'react';
import {
  Search,
  Wrench,
  Zap,
  Sparkles,
  Paintbrush,
  ArrowRight,
  MapPin,
  UserCog,
} from 'lucide-react';

const ICON_MAP = {
  Wrench,
  Zap,
  Sparkles,
  Paintbrush,
};

export default function ConsumerHome({
  user,
  services = [],
  job,
  onSelectService,
  onTrackJob,
  onOpenProfile = () => {},
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredServices = services.filter((srv) =>
    srv.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-4 space-y-5 animate-fade-in">
      {/* Consumer Greeting & Saved Address Banner */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-slate-800">
            Hi, {user?.fullName || 'Customer'}
          </p>
          <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
            <MapPin size={11} className="text-blue-600 shrink-0" />
            <span>{user?.address || 'Set your default service address'}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenProfile}
          className="text-[11px] font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
        >
          <UserCog size={12} /> Edit Info
        </button>
      </div>

      {/* Hero Greeting & Search */}
      <div className="bg-linear-to-br from-blue-600 to-teal-600 rounded-2xl p-5 text-white shadow-md">
        <h1 className="text-xl font-bold leading-snug">
          What do you need help with today?
        </h1>
        <p className="text-blue-100 text-xs mt-1">
          Find verified local home pros from our live marketplace.
        </p>

        <div className="mt-4 relative flex items-center">
          <Search size={16} className="absolute left-3 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search plumbing, cleaning, electrical..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white text-slate-800 text-xs placeholder:text-slate-400 focus:outline-none shadow-sm"
          />
        </div>
      </div>

      {/* Active Service Request Banner */}
      {job && (
        <div
          onClick={onTrackJob}
          className="bg-white border border-blue-100 rounded-xl p-3.5 shadow-sm flex items-center justify-between cursor-pointer hover:border-blue-300 transition-colors"
        >
          <div>
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                job.status === 'Cancelled' || job.status === 'Rejected'
                  ? 'text-rose-700 bg-rose-50'
                  : 'text-blue-600 bg-blue-50'
              }`}
            >
              {job.status} • {job.id}
            </span>
            <p className="font-semibold text-sm text-slate-800 mt-1">
              {job.service} — {job.vendorName}
            </p>
            <p className="text-xs text-slate-500">{job.date}</p>
          </div>
          <ArrowRight size={18} className="text-blue-600 shrink-0" />
        </div>
      )}

      {/* Service Categories Grid */}
      <div>
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-bold text-slate-800 text-sm">Browse Services</h2>
          <span className="text-xs text-slate-400">{filteredServices.length} Categories</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {filteredServices.map((srv) => {
            const IconComponent = ICON_MAP[srv.iconName] || Wrench;
            return (
              <button
                key={srv.id}
                type="button"
                onClick={() => onSelectService(srv)}
                className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-blue-300 transition-all text-left flex flex-col justify-between group"
              >
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <IconComponent size={20} />
                </div>
                <div className="mt-3">
                  <p className="font-semibold text-slate-800 text-sm">{srv.name}</p>
                  <p className="text-xs text-slate-400">{srv.count}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}