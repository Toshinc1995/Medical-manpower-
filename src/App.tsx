import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type {
  AppView,
  AuthModalMode,
  EmployerProfile,
  JobVacancy,
  ProfessionalProfile,
  UserAccount,
  UserRole,
} from './types';
import { auth, signOutUser } from './lib/firebase';
import {
  checkIsDelegatedAdmin,
  getEmployerProfile,
  getProfessionalProfile,
  getUserAccount,
  listActiveJobs,
} from './lib/firestoreService';
import { ADMIN_EMAIL } from './lib/validation';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { HomePage } from './components/HomePage';
import { VacanciesBoard } from './components/VacanciesBoard';
import { EmployerPortal } from './components/EmployerPortal';
import { ProfessionalPortal } from './components/ProfessionalPortal';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { ApplyModal } from './components/ApplyModal';
import { Footer } from './components/Footer';

function AppContent() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [employerProfile, setEmployerProfile] = useState<EmployerProfile | null>(null);
  const [professionalProfile, setProfessionalProfile] = useState<ProfessionalProfile | null>(null);

  const [currentView, setCurrentView] = useState<AppView>('home');
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>(null);
  const [selectedJob, setSelectedJob] = useState<JobVacancy | null>(null);

  const [activeJobs, setActiveJobs] = useState<JobVacancy[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    try {
      const list = await listActiveJobs();
      setActiveJobs(list);
    } catch (err) {
      console.error('Could not load active vacancies:', err);
      setActiveJobs([]);
    } finally {
      setJobsLoading(false);
    }
  }, []);

  const hydrateUser = useCallback(async (user: User | null) => {
    if (!user) {
      setIsAdmin(false);
      setUserAccount(null);
      setEmployerProfile(null);
      setProfessionalProfile(null);
      return;
    }

    const emailMatch = Boolean(user.emailVerified && user.email === ADMIN_EMAIL);
    const delegated = emailMatch ? false : await checkIsDelegatedAdmin(user.uid);
    setIsAdmin(emailMatch || delegated);

    try {
      const account = await getUserAccount(user.uid);
      setUserAccount(account);
      if (account?.role === 'employer') {
        const emp = await getEmployerProfile(user.uid);
        setEmployerProfile(emp);
        setProfessionalProfile(null);
      } else if (account?.role === 'professional') {
        const pro = await getProfessionalProfile(user.uid);
        setProfessionalProfile(pro);
        setEmployerProfile(null);
      } else {
        setEmployerProfile(null);
        setProfessionalProfile(null);
      }
    } catch (err) {
      console.error('Failed to hydrate user profile:', err);
    }
  }, []);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      void hydrateUser(user).finally(() => setAuthReady(true));
    });
    return unsubscribe;
  }, [hydrateUser]);

  function handleNavigate(view: AppView, anchorId?: string) {
    setCurrentView(view);
    if (anchorId) {
      setTimeout(() => {
        const el = document.getElementById(anchorId);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleOpenAuth(role: UserRole, intent: 'login' | 'register') {
    setAuthModalMode({ role, intent });
  }

  async function handleAuthComplete(role: UserRole) {
    const current = auth.currentUser;
    if (current) {
      await hydrateUser(current);
      const account = await getUserAccount(current.uid);
      if (account?.role === 'employer') {
        setAuthModalMode(null);
        handleNavigate('employer-portal');
        return;
      }
      if (account?.role === 'professional') {
        setAuthModalMode(null);
        handleNavigate('professional-portal');
        return;
      }
      // If signed in via Google login without profile yet, keep modal open on registration step
      setAuthModalMode({ role, intent: 'register' });
    }
  }

  async function handleSignOut() {
    await signOutUser();
    setCurrentView('home');
  }

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await hydrateUser(auth.currentUser);
    }
  }, [hydrateUser]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopBar
        currentView={currentView}
        onNavigate={handleNavigate}
        isSignedIn={Boolean(firebaseUser)}
        isAdmin={isAdmin}
        userEmail={firebaseUser?.email || null}
        userAccount={userAccount}
        onOpenAuth={handleOpenAuth}
        onSignOut={() => void handleSignOut()}
      />

      <div className="flex-1">
        {!authReady ? (
          <div className="max-w-[1240px] mx-auto px-6 py-24 text-sm text-slate-500">
            Loading Medical Manpower platform...
          </div>
        ) : (
          <>
            {currentView === 'home' && (
              <HomePage
                featuredJobs={activeJobs}
                onNavigate={handleNavigate}
                onOpenAuth={handleOpenAuth}
                onSelectJob={(job) => setSelectedJob(job)}
              />
            )}

            {currentView === 'vacancies' && (
              <VacanciesBoard
                jobs={activeJobs}
                loading={jobsLoading}
                onRefresh={() => void loadJobs()}
                onSelectJob={(job) => setSelectedJob(job)}
              />
            )}

            {currentView === 'employer-portal' &&
              (employerProfile ? (
                <EmployerPortal
                  profile={employerProfile}
                  onProfileUpdated={refreshProfile}
                />
              ) : (
                <main className="max-w-lg mx-auto px-6 py-24 text-center space-y-4">
                  <h1 className="font-display text-2xl font-bold text-[#0B1E36]">
                    Employer Portal
                  </h1>
                  <p className="text-sm text-slate-600">
                    Sign in or register your hospital or clinic organization to post vacancies and
                    review applicants.
                  </p>
                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleOpenAuth('employer', 'register')}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1E36] rounded-md"
                    >
                      Register Organization
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAuth('employer', 'login')}
                      className="px-4 py-2 text-xs font-semibold text-[#0B1E36] border border-slate-300 rounded-md"
                    >
                      Employer Sign In
                    </button>
                  </div>
                </main>
              ))}

            {currentView === 'professional-portal' &&
              (professionalProfile ? (
                <ProfessionalPortal
                  profile={professionalProfile}
                  onProfileUpdated={refreshProfile}
                  onBrowseVacancies={() => handleNavigate('vacancies')}
                />
              ) : (
                <main className="max-w-lg mx-auto px-6 py-24 text-center space-y-4">
                  <h1 className="font-display text-2xl font-bold text-[#0B1E36]">
                    Medical Professional Portal
                  </h1>
                  <p className="text-sm text-slate-600">
                    Sign in or create your clinician profile to upload your CV and track online job
                    applications.
                  </p>
                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleOpenAuth('professional', 'register')}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md"
                    >
                      Register as Clinician
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAuth('professional', 'login')}
                      className="px-4 py-2 text-xs font-semibold text-[#0B1E36] border border-slate-300 rounded-md"
                    >
                      Professional Sign In
                    </button>
                  </div>
                </main>
              ))}

            {currentView === 'admin-dashboard' && (
              <AdminDashboard
                isAdmin={isAdmin}
                adminUid={firebaseUser?.uid || null}
                userEmail={firebaseUser?.email || null}
                onPublicJobsChanged={loadJobs}
              />
            )}
          </>
        )}
      </div>

      {currentView !== 'admin-dashboard' && (
        <Footer onNavigate={handleNavigate} onOpenAuth={handleOpenAuth} />
      )}

      <AuthModal
        mode={authModalMode}
        firebaseUser={firebaseUser}
        userAccount={userAccount}
        onClose={() => setAuthModalMode(null)}
        onSwitchMode={(next) => setAuthModalMode(next)}
        onAuthComplete={handleAuthComplete}
      />

      <ApplyModal
        job={selectedJob}
        firebaseUser={firebaseUser}
        userAccount={userAccount}
        professionalProfile={professionalProfile}
        onClose={() => setSelectedJob(null)}
        onRequireAuth={() => handleOpenAuth('professional', 'login')}
        onSuccess={() => {
          void loadJobs();
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
