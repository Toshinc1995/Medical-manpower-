import type { AppView } from '../types';

interface FooterProps {
  onNavigate: (view: AppView, anchorId?: string) => void;
  onOpenAuth: (role: 'employer' | 'professional', intent: 'login' | 'register') => void;
}

export function Footer({ onNavigate, onOpenAuth }: FooterProps) {
  return (
    <footer className="bg-[#0B1E36] text-slate-300 border-t border-slate-800">
      <div className="max-w-[1240px] mx-auto px-6 py-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-3 lg:col-span-2">
          <p className="font-display text-lg font-bold text-white tracking-tight">
            Medical Manpower Consultancy Agency
          </p>
          <p className="text-xs text-slate-400 leading-relaxed max-w-md">
            Specialist healthcare staffing, credential verification, and permanent/locum clinical
            recruitment serving acute hospitals, specialist clinics, and diagnostic networks.
          </p>
        </div>

        <div className="space-y-2.5 text-xs">
          <p className="font-semibold text-white mb-3">Platform</p>
          <button
            type="button"
            onClick={() => onNavigate('home', 'services')}
            className="block text-slate-400 hover:text-white transition-colors"
          >
            Consultancy Services
          </button>
          <button
            type="button"
            onClick={() => onNavigate('vacancies')}
            className="block text-slate-400 hover:text-white transition-colors"
          >
            Browse Vacancies
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home', 'contact')}
            className="block text-slate-400 hover:text-white transition-colors"
          >
            Request Briefing
          </button>
        </div>

        <div className="space-y-2.5 text-xs">
          <p className="font-semibold text-white mb-3">Portals</p>
          <button
            type="button"
            onClick={() => onOpenAuth('employer', 'register')}
            className="block text-slate-400 hover:text-white transition-colors"
          >
            Employer Registration
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth('professional', 'register')}
            className="block text-slate-400 hover:text-white transition-colors"
          >
            Clinician Registration
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin-dashboard')}
            className="block text-slate-400 hover:text-white transition-colors"
          >
            Administrator Console
          </button>
        </div>
      </div>

      <div className="border-t border-slate-800">
        <div className="max-w-[1240px] mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© 2026 Medical Manpower Consultancy Agency. All rights reserved.</span>
          <span>placements@medicalmanpower.agency</span>
        </div>
      </div>
    </footer>
  );
}
