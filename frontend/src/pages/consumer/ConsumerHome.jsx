import React, { useState, useEffect } from 'react';
import solvagoApi from '../../api/mockApi';

const DEFAULT_SERVICES = [
  { id: 'plumbing', name: 'Plumbing', pros: '18 pros' },
  { id: 'electrical', name: 'Electrical', pros: '24 pros' },
  { id: 'cleaning', name: 'Home Cleaning', pros: '32 pros' },
  { id: 'painting', name: 'Painting', pros: '12 pros' },
];

export default function ConsumerHome({
  user,
  activeJob: initialActiveJob = null,
  onSelectCategory,
  onOpenActiveJob,
}) {
  const [services, setServices] = useState(DEFAULT_SERVICES);
  const [activeJob, setActiveJob] = useState(initialActiveJob);

  // Sync if parent updates activeJob
  useEffect(() => {
    setActiveJob(initialActiveJob);
  }, [initialActiveJob]);

  // Load service categories on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await solvagoApi.getServices();
        if (mounted && Array.isArray(data) && data.length > 0) {
          setServices(
            data.map((s) => ({
              id: s.service_id || s.id,
              name: s.name,
              pros: s.pro_count_label || s.pros || 'Available',
            }))
          );
        }
      } catch {
        // Keep fallback categories if backend is waking up
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Background polling: keep the Active Request status badge synced every 5 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const jobs = await solvagoApi.getJobs();
        if (Array.isArray(jobs) && jobs.length > 0) {
          setActiveJob(jobs[0]);
        } else {
          setActiveJob(null);
        }
      } catch {
        // Ignore transient errors during background polling
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const displayName = user?.fullName || user?.full_name || 'Guest';

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-5">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-linear-to-r from-blue-700 to-indigo-600 p-5 text-white shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-blue-100">
          Hi, {displayName}
        </p>
        <h1 className="mt-1 text-xl font-bold">What can we help you solve today?</h1>
      </div>

      {/* Service Categories Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Select Service</h2>
        <div className="grid grid-cols-2 gap-3">
          {services.map((service) => (
            <button
              key={service.id}
              type="button"
              onClick={() => onSelectCategory && onSelectCategory(service)}
              className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-blue-400 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <p className="font-bold text-slate-900">{service.name}</p>
              <p className="mt-1 text-xs text-slate-500">{service.pros}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Live Active Request Card */}
      {activeJob && (
        <button
          type="button"
          onClick={() => onOpenActiveJob && onOpenActiveJob(activeJob)}
          className="w-full rounded-2xl border border-blue-200 bg-blue-50 p-4 text-left shadow-sm transition hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <div className="flex items-center justify-between">
            <div>
              <span className="inline-block rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-700">
                Active Request
              </span>
              <p className="mt-1 font-bold text-slate-900">
                {activeJob.service} Service
              </p>
              <p className="text-xs text-slate-600">
                Status:{' '}
                <span className="font-semibold text-blue-700">
                  {activeJob.status}
                </span>
              </p>
            </div>
            <span className="text-xl font-bold text-blue-700">→</span>
          </div>
        </button>
      )}
    </div>
  );
}