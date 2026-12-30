import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2, FileText, Stethoscope, Upload, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AuthModalMode,
  AvailabilityOption,
  FacilityType,
  UserAccount,
  UserRole,
} from '../types';
import { signInWithGoogle } from '../lib/firebase';
import {
  registerEmployerAccount,
  registerProfessionalAccount,
} from '../lib/firestoreService';
import {
  AVAILABILITY_OPTIONS,
  FACILITY_TYPES,
  fileToBase64,
  formatBytes,
  isValidEmail,
  LIMITS,
  SPECIALTIES,
} from '../lib/validation';

interface AuthModalProps {
  mode: AuthModalMode;
  firebaseUser: User | null;
  userAccount: UserAccount | null;
  onClose: () => void;
  onSwitchMode: (mode: NonNullable<AuthModalMode>) => void;
  onAuthComplete: (role: UserRole) => Promise<void>;
}

export function AuthModal({
  mode,
  firebaseUser,
  userAccount,
  onClose,
  onSwitchMode,
  onAuthComplete,
}: AuthModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Employer form fields
  const [orgName, setOrgName] = useState('');
  const [facilityType, setFacilityType] = useState<FacilityType>('Hospital');
  const [accreditationNumber, setAccreditationNumber] = useState('');
  const [contactName, setContactName] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [website, setWebsite] = useState('');
  const [empDescription, setEmpDescription] = useState('');

  // Professional form fields
  const [fullName, setFullName] = useState('');
  const [proPhone, setProPhone] = useState('');
  const [specialty, setSpecialty] = useState<string>(SPECIALTIES[0]);
  const [roleTitle, setRoleTitle] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [yearsExperience, setYearsExperience] = useState('3');
  const [location, setLocation] = useState('');
  const [availability, setAvailability] = useState<AvailabilityOption>('Within 30 Days');
  const [bio, setBio] = useState('');
  const [cvFile, setCvFile] = useState<{
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    contentBase64: string;
  } | null>(null);

  useEffect(() => {
    if (!mode) return;
    setError('');
    setSuccessMsg('');
    if (firebaseUser) {
      if (!contactName && firebaseUser.displayName) setContactName(firebaseUser.displayName);
      if (!fullName && firebaseUser.displayName) setFullName(firebaseUser.displayName);
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mode, firebaseUser, onClose]);

  if (!mode) return null;

  const isEmployer = mode.role === 'employer';
  const needsProfileCompletion = Boolean(firebaseUser && !userAccount);
  const alreadyHasOtherRole = Boolean(userAccount && userAccount.role !== mode.role);

  async function handleGoogleAuth(nextIntent: 'login' | 'register') {
    setError('');
    setBusy(true);
    try {
      const cred = await signInWithGoogle();
      if (nextIntent === 'login') {
        await onAuthComplete(mode!.role);
      } else {
        setContactName((prev) => prev || cred.user.displayName || '');
        setFullName((prev) => prev || cred.user.displayName || '');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was canceled or failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCvSelection(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const parsed = await fileToBase64(file);
      setCvFile(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid CV file.');
      e.target.value = '';
    }
  }

  async function handleEmployerSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !firebaseUser.email) {
      setError('Please verify your account with Google first.');
      return;
    }
    if (!isValidEmail(firebaseUser.email)) {
      setError('Your signed-in account does not provide a valid email address.');
      return;
    }
    if (orgName.trim().length < LIMITS.orgNameMin) {
      setError('Please enter your hospital or organization name.');
      return;
    }
    if (contactName.trim().length < LIMITS.displayNameMin) {
      setError('Please enter the primary hiring contact name.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await registerEmployerAccount({
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        organizationName: orgName,
        facilityType,
        accreditationNumber,
        contactName,
        phone: empPhone,
        city,
        country,
        website,
        description: empDescription,
      });
      setSuccessMsg('Employer organization registered. Opening your Employer Portal...');
      await onAuthComplete('employer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete employer registration.');
    } finally {
      setBusy(false);
    }
  }

  async function handleProfessionalSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !firebaseUser.email) {
      setError('Please verify your account with Google first.');
      return;
    }
    if (fullName.trim().length < LIMITS.displayNameMin) {
      setError('Please enter your full legal name.');
      return;
    }
    if (roleTitle.trim().length < 2) {
      setError('Please enter your clinical title (e.g., Consultant Cardiologist, ICU Nurse).');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await registerProfessionalAccount({
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        fullName,
        phone: proPhone,
        specialty,
        roleTitle,
        licenseNumber,
        yearsExperience: Number(yearsExperience) || 0,
        location,
        availability,
        bio,
        cvPayload: cvFile
          ? {
              ...cvFile,
              summary: `${roleTitle} · ${specialty} · ${yearsExperience} yrs experience`,
            }
          : null,
      });
      setSuccessMsg('Medical professional profile created. Opening your Candidate Portal...');
      await onAuthComplete('professional');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete registration.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E36]/60 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-2xl bg-white rounded-lg border border-slate-200 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4 bg-[#F8FAFC]">
          <div>
            <h2 id="auth-modal-title" className="font-display text-xl font-bold text-[#0B1E36]">
              {isEmployer ? 'Employer Portal Access' : 'Medical Professional Portal Access'}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {isEmployer
                ? 'Register your hospital or clinic to post vacancies and review verified applicants.'
                : 'Create your clinician profile, upload your CV, and apply directly to medical roles.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-200/60 transition-colors"
            aria-label="Close authentication modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Role & Intent Selectors */}
        <div className="px-6 pt-4 pb-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
          <div className="inline-flex p-1 bg-slate-100 rounded-md w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onSwitchMode({ role: 'professional', intent: mode.intent })}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                !isEmployer
                  ? 'bg-white text-[#0B1E36] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              Medical Professional
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode({ role: 'employer', intent: mode.intent })}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                isEmployer
                  ? 'bg-white text-[#0B1E36] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              Employer / Hospital
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold">
            <button
              type="button"
              onClick={() => onSwitchMode({ role: mode.role, intent: 'login' })}
              className={`pb-1 border-b-2 transition-colors whitespace-nowrap ${
                mode.intent === 'login'
                  ? 'border-[#0F766E] text-[#0B1E36]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode({ role: mode.role, intent: 'register' })}
              className={`pb-1 border-b-2 transition-colors whitespace-nowrap ${
                mode.intent === 'register'
                  ? 'border-[#0F766E] text-[#0B1E36]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Register
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md leading-relaxed">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="p-3.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {alreadyHasOtherRole && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900 space-y-2">
              <p className="font-semibold">
                This Google account is registered as a{' '}
                {userAccount?.role === 'employer' ? 'Healthcare Employer' : 'Medical Professional'}.
              </p>
              <p>
                Open your existing portal below, or sign out from the header menu to register a separate{' '}
                {isEmployer ? 'employer' : 'medical professional'} account.
              </p>
              <button
                type="button"
                onClick={() => onAuthComplete(userAccount!.role)}
                className="inline-flex items-center px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1E36] rounded-md hover:bg-[#132C4D]"
              >
                Go to {userAccount?.role === 'employer' ? 'Employer Portal' : 'Candidate Portal'}
              </button>
            </div>
          )}

          {/* Step 1: Google Sign-In Gate */}
          {!firebaseUser && (
            <div className="space-y-5 py-2">
              <div className="p-5 border border-slate-200 rounded-md bg-[#F8FAFC]">
                <h3 className="text-sm font-semibold text-[#0B1E36]">
                  {mode.intent === 'login'
                    ? `Sign in to your ${isEmployer ? 'Employer' : 'Medical Professional'} account`
                    : `Step 1 of 2: Verify your email for ${isEmployer ? 'Employer' : 'Professional'} registration`}
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  We use verified Google authentication to protect applicant credentials, CVs, and
                  hospital recruitment records. After verification,{' '}
                  {mode.intent === 'login'
                    ? 'you will be taken straight to your portal.'
                    : `complete your ${isEmployer ? 'organization' : 'clinical profile & CV'} details.`}
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleGoogleAuth(mode.intent)}
                  className="mt-4 w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] disabled:opacity-60 transition-colors"
                >
                  {busy ? 'Opening Google Sign-In...' : 'Continue with Google'}
                </button>
              </div>
              <div className="text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <span>
                  {mode.intent === 'login'
                    ? `New ${isEmployer ? 'healthcare employer' : 'medical professional'}?`
                    : 'Already have an account?'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onSwitchMode({
                      role: mode.role,
                      intent: mode.intent === 'login' ? 'register' : 'login',
                    })
                  }
                  className="font-semibold text-[#0F766E] hover:underline"
                >
                  {mode.intent === 'login'
                    ? `Register as ${isEmployer ? 'an Employer' : 'a Professional'}`
                    : 'Switch to Sign In'}
                </button>
              </div>
            </div>
          )}

          {/* Signed in + Already Registered in this role */}
          {firebaseUser && userAccount && userAccount.role === mode.role && (
            <div className="p-5 border border-slate-200 rounded-md bg-[#F8FAFC] space-y-3">
              <p className="text-sm font-semibold text-[#0B1E36]">
                Welcome back, {userAccount.displayName}
              </p>
              <p className="text-xs text-slate-600">
                Signed in as {firebaseUser.email}. Your {isEmployer ? 'Employer' : 'Medical Professional'} portal is ready.
              </p>
              <button
                type="button"
                onClick={() => onAuthComplete(mode.role)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59]"
              >
                Open {isEmployer ? 'Employer Portal' : 'Candidate Portal'}
              </button>
            </div>
          )}

          {/* Step 2: Employer Registration Form */}
          {needsProfileCompletion && isEmployer && (
            <form onSubmit={handleEmployerSubmit} className="space-y-4">
              <div className="text-xs text-slate-600 pb-2 border-b border-slate-100">
                Verified email: <span className="font-medium text-slate-900">{firebaseUser?.email}</span>
                <span className="mx-2 text-slate-300">·</span>
                <span>Step 2 of 2: Organization details</span>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Organization Name *
                  </label>
                  <input
                    required
                    maxLength={LIMITS.orgNameMax}
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="e.g., St. Jude Regional Medical Centre"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Facility Type *
                  </label>
                  <select
                    value={facilityType}
                    onChange={(e) => setFacilityType(e.target.value as FacilityType)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:border-[#0F766E] focus:outline-none"
                  >
                    {FACILITY_TYPES.map((ft) => (
                      <option key={ft} value={ft}>
                        {ft}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Primary Contact Name *
                  </label>
                  <input
                    required
                    maxLength={LIMITS.displayNameMax}
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="HR Director or Medical Lead"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Accreditation / License ID
                  </label>
                  <input
                    maxLength={LIMITS.licenseMax}
                    value={accreditationNumber}
                    onChange={(e) => setAccreditationNumber(e.target.value)}
                    placeholder="e.g., HFA-2026-4410"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    maxLength={LIMITS.phoneMax}
                    value={empPhone}
                    onChange={(e) => setEmpPhone(e.target.value)}
                    placeholder="+44 20 7946 0000"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                  <input
                    maxLength={LIMITS.cityMax}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="London"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Country</label>
                  <input
                    maxLength={LIMITS.countryMax}
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="United Kingdom"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Website</label>
                <input
                  maxLength={LIMITS.websiteMax}
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://hospital-example.org"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Facility Overview
                </label>
                <textarea
                  rows={3}
                  maxLength={LIMITS.bioMax}
                  value={empDescription}
                  onChange={(e) => setEmpDescription(e.target.value)}
                  placeholder="Bed capacity, core clinical departments, and typical hiring priorities..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] disabled:opacity-60"
                >
                  {busy ? 'Creating Account...' : 'Complete Employer Registration'}
                </button>
              </div>
            </form>
          )}

          {/* Step 2: Medical Professional Registration Form */}
          {needsProfileCompletion && !isEmployer && (
            <form onSubmit={handleProfessionalSubmit} className="space-y-4">
              <div className="text-xs text-slate-600 pb-2 border-b border-slate-100">
                Verified email: <span className="font-medium text-slate-900">{firebaseUser?.email}</span>
                <span className="mx-2 text-slate-300">·</span>
                <span>Step 2 of 2: Clinical credentials & CV</span>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    maxLength={LIMITS.displayNameMax}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Dr. Sarah Okafor"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Clinical Title *
                  </label>
                  <input
                    required
                    maxLength={LIMITS.roleTitleMax}
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder="e.g., Senior ICU Nurse, Emergency Physician"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Primary Specialty *
                  </label>
                  <select
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:border-[#0F766E] focus:outline-none"
                  >
                    {SPECIALTIES.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    License / Council Registration No.
                  </label>
                  <input
                    maxLength={LIMITS.licenseMax}
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder="e.g., GMC-7142910"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Years Experience
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={70}
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
                  <input
                    maxLength={LIMITS.locationMax}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Nairobi, Kenya"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Availability
                  </label>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value as AvailabilityOption)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:border-[#0F766E] focus:outline-none"
                  >
                    {AVAILABILITY_OPTIONS.map((av) => (
                      <option key={av} value={av}>
                        {av}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                <input
                  maxLength={LIMITS.phoneMax}
                  value={proPhone}
                  onChange={(e) => setProPhone(e.target.value)}
                  placeholder="+254 700 000 000"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Clinical Summary
                </label>
                <textarea
                  rows={2}
                  maxLength={LIMITS.bioMax}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Key procedures, ICU/ward settings, fellowships, and certifications..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              {/* CV Upload Dropzone */}
              <div className="p-4 border border-dashed border-slate-300 rounded-md bg-[#F8FAFC]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-slate-900">
                      Upload CV / Curriculum Vitae (Optional)
                    </p>
                    <p className="text-xs text-slate-500">
                      PDF, DOC, DOCX, or TXT · Maximum 500 KB
                    </p>
                  </div>
                  <label className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#0B1E36] bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    Choose File
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.txt"
                      onChange={handleCvSelection}
                      className="sr-only"
                    />
                  </label>
                </div>
                {cvFile && (
                  <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 text-slate-800 font-medium truncate">
                      <FileText className="w-4 h-4 text-[#0F766E] shrink-0" />
                      <span className="truncate">{cvFile.fileName}</span>
                      <span className="text-slate-500 font-mono tabular-nums">
                        {formatBytes(cvFile.sizeBytes)}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setCvFile(null)}
                      className="text-red-700 hover:underline font-medium shrink-0 ml-2"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] disabled:opacity-60"
                >
                  {busy ? 'Creating Profile...' : 'Complete Registration'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
