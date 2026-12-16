/**
 * @file VendorList.jsx
 * @description Displays live database vendors for the selected service category
 * with side-by-side comparison selection.
 */
import React from 'react';
import { ChevronLeft, Star, CheckCircle2, ArrowRight } from 'lucide-react';

export default function VendorList({
  category,
  vendors = [],
  compareList = [],
  onToggleCompare,
  onOpenCompare,
  onSelectVendor,
  onBack,
}) {
  return (
    <div className="p-4 space-y-4 animate-fade-in">
      {/* Navigation Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onBack}
            className="p-1 text-slate-600 hover:bg-slate-200 rounded-md transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <h2 className="font-bold text-slate-800 text-base">
              {category?.name || 'Available'} Vendors
            </h2>
            <p className="text-[11px] text-slate-500">
              Live database providers • Compare up to 2 pros
            </p>
          </div>
        </div>

        {compareList.length > 0 && (
          <button
            type="button"
            onClick={onOpenCompare}
            className="bg-teal-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm hover:bg-teal-700 transition-colors"
          >
            Compare ({compareList.length}/2)
          </button>
        )}
      </div>

      {/* Empty State if no vendors registered in this category yet */}
      {vendors.length === 0 ? (
        <div className="bg-white p-6 rounded-xl border border-slate-200 text-center space-y-2">
          <p className="font-bold text-slate-800 text-sm">
            No Vendors Registered in {category?.name} Yet
          </p>
          <p className="text-xs text-slate-500">
            Sign up as a Vendor and select <strong>{category?.name}</strong> as your Type of Work to appear here live.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {vendors.map((v) => {
            const isSelected = Boolean(compareList.find((c) => c.id === v.id));
            return (
              <div
                key={v.id}
                className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="font-bold text-slate-900 text-sm">{v.name}</h3>
                      {v.badge && (
                        <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded font-semibold">
                          {v.badge}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      <span className="flex items-center text-amber-500 font-semibold">
                        <Star size={13} className="fill-amber-400 mr-0.5" /> {v.rating}
                      </span>
                      <span>({v.reviews} reviews)</span>
                      <span>• {v.baseRate}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleCompare(v)}
                    className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 transition-colors ${
                      isSelected
                        ? 'bg-teal-50 border-teal-500 text-teal-700 font-semibold'
                        : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    <CheckCircle2 size={14} /> {isSelected ? 'Added' : 'Compare'}
                  </button>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2">{v.bio}</p>

                <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
                  <span className="text-[11px] text-slate-400">
                    Responds in {v.responseTime}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectVendor(v)}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                  >
                    View & Book <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}