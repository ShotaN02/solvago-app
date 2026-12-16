/**
 * @file CompareModal.jsx
 * @description Bottom-sheet modal allowing consumers to compare two selected vendors side-by-side.
 */

import React from 'react';

export default function CompareModal({ compareList, onClose, onSelectVendor }) {
  if (!compareList || compareList.length < 2) return null;

  return (
    <div className="absolute inset-0 bg-black/50 z-50 flex items-end">
      <div className="bg-white w-full rounded-t-2xl p-4 space-y-4 max-w-md animate-slide-up shadow-2xl">
        <div className="flex justify-between items-center border-b pb-2">
          <h3 className="font-bold text-slate-900 text-sm">Compare Vendors</h3>
          <button
            onClick={onClose}
            className="text-xs text-slate-500 hover:text-slate-800 font-bold p-1"
          >
            Close
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          {compareList.map((vendor) => (
            <div
              key={vendor.id}
              className="p-3 bg-slate-50 rounded-xl space-y-2 border border-slate-200 shadow-sm relative"
            >
              <span className="absolute top-2 right-2 text-[8px] font-bold tracking-wider px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded">
                Pro
              </span>
              <h4 className="font-bold text-slate-900 pr-6">{vendor.name}</h4>
              <p className="text-blue-600 font-bold text-sm">{vendor.baseRate}</p>
              <p className="text-slate-600">
                ⭐ {vendor.rating} ({vendor.reviews})
              </p>
              <p className="text-slate-600">⏱ {vendor.responseTime}</p>
              <button
                onClick={() => onSelectVendor(vendor)}
                className="w-full py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold mt-2 shadow-sm transition-colors"
              >
                Choose
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}