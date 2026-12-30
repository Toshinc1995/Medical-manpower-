import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, Menu, ShieldCheck, User, X } from 'lucide-react';
import type { AppView, UserAccount } from '../types';

interface TopBarProps {
  currentView: AppView;
  onNavigate: (view: AppView, anchorId?: string) => void;
  isSignedIn: boolean;
  isAdmin: boolean;
  userEmail: string | null;
  userAccount: UserAccount | null;
  onOpenAuth: (role: 'employer' | 'professional', intent: 'login' | 'register') => void;
  onSignOut: () => void;
}

export function TopBar({
  currentView,
  onNavigate,
  isSignedIn,
  isAdmin,
  userEmail,
  userAccount,
  onOpenAuth,
  onSignOut,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navItems: Array<{ label: string; active: boolean; action: () => void }> = [
    { label: 'Services', active: currentView === 'home', action: () => onNavigate('home', 'services') },
    { label: 'Vacancies', active: currentView === 'vacancies', action: () => onNavigate('vacancies') },
    {
      label: 'Employers',
      active: currentView === 'employer-portal',
      action: () =>
        userAccount?.role === 'employer'
          ? onNavigate('employer-portal')
          : onOpenAuth('employer', isSignedIn ? 'register' : 'login'),
    },
    {
      label: 'Professionals',
      active: currentView === 'professional-portal',
      action: () =>
        userAccount?.role === 'professional'
          ? onNavigate('professional-portal')
          : onOpenAuth('professional', isSignedIn ? 'register' : 'login'),
    },
    {
      label: 'Admin',
      active: currentView === 'admin-dashboard',
      action: () => onNavigate('admin-dashboard'),
    },
  ];

  const primaryPortalLabel = isAdmin
    ? 'Admin Console'
    : userAccount?.role === 'employer'
      ? 'Employer Portal'
      : userAccount?.role === 'professional'
        ? 'Candidate Portal'
        : 'Account';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1240px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display text-lg font-bold tracking-tight text-[#0B1E36] whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          Medical Manpower
        </button>

        {/* Zone 2: 5 clean single-line text links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Primary navigation">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
                item.active
                  ? 'text-[#0B1E36] border-[#0F766E]'
                  : 'border-transparent hover:text-[#0B1E36] hover:border-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {!isSignedIn ? (
            <button
              type="button"
              onClick={() => onOpenAuth('professional', 'login')}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          ) : (
            <div className="relative hidden sm:block" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1E36] rounded-md hover:bg-[#132C4D] transition-colors whitespace-nowrap shrink-0"
                aria-expanded={menuOpen}
              >
                <span className="max-w-[140px] truncate">{primaryPortalLabel}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-md shadow-lg py-1.5 z-50">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {userAccount?.displayName || (isAdmin ? 'Platform Administrator' : 'Signed In')}
                    </p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{userEmail}</p>
                  </div>
                  {userAccount?.role === 'employer' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigate('employer-portal');
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <User className="w-3.5 h-3.5 text-slate-500" />
                      Employer Portal
                    </button>
                  )}
                  {userAccount?.role === 'professional' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigate('professional-portal');
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <User className="w-3.5 h-3.5 text-slate-500" />
                      Medical Professional Portal
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigate('admin-dashboard');
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E]" />
                      Administrator Dashboard
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-red-700 hover:bg-red-50 flex items-center gap-2 border-t border-slate-100 mt-1"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-slate-700 rounded-md hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-6 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setMobileOpen(false);
                item.action();
              }}
              className="block w-full text-left py-2.5 text-sm font-medium text-slate-700 hover:text-[#0B1E36] border-b border-slate-100 last:border-b-0"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 flex flex-col gap-2">
            {!isSignedIn ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('professional', 'login');
                }}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#0F766E] rounded-md"
              >
                Sign In
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
                className="w-full py-2.5 text-sm font-semibold text-red-700 border border-red-200 rounded-md"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
