/**
 * @file Header.jsx
 * @description Top navigation bar featuring Solvago branding, active role badge,
 * Edit Profile button (for both Consumer & Vendor), Survey shortcut, and Logout button.
 */
import React, { useState } from 'react';
import { LogOut, ClipboardList, UserCog } from 'lucide-react';
import SolvagoLogo from '../assets/logo.png';

export default function Header({
  role,
  hideNavActions = false,
  onOpenProfile = () => {},
  onOpenSurvey = () => {},
  onLogout,
}) {
  const [logoError, setLogoError] = useState(false);

  return (
    <header className="bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-40 flex items-center justify-between">
      {/* Brand Identity */}
      <div className="flex items-center space-x-2">
        {!logoError && SolvagoLogo ? (
          <img
            src={SolvagoLogo}
            alt="Solvago Logo"
            className="w-8 h-8 rounded-lg object-contain"
            onError={() => setLogoError(true)}
          />
        ) : (
          <div className="w-8 h-8 rounded-lg bg-linear-to-br from-blue-600 to-teal-500 flex items-center justify-center text-white font-bold text-lg shadow-sm">
            S
          </div>
        )}
        <span className="font-bold text-lg tracking-tight text-slate-900">Solvago</span>
      </div>

      {/* Active Role Badge, Profile, Survey & Logout */}
      <div className="flex items-center space-x-1.5">
        <span
          className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
            role === 'consumer'
              ? 'bg-blue-50 text-blue-700 border border-blue-200'
              : 'bg-teal-50 text-teal-700 border border-teal-200'
          }`}
        >
          {role}
        </span>

        {!hideNavActions && (
          <>
            <button
              type="button"
              onClick={onOpenProfile}
              title="Edit Profile & Information"
              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            >
              <UserCog size={16} />
            </button>

            <button
              type="button"
              onClick={onOpenSurvey}
              title="User Feedback Survey"
              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            >
              <ClipboardList size={16} />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onLogout}
          title="Log Out"
          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}