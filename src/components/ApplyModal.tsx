import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileText, MapPin, Upload, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AvailabilityOption,
  CandidateCV,
  JobVacancy,
  ProfessionalProfile,
  UserAccount,
} from '../types';
import { getCandidateCV, submitJobApplication } from '../lib/firestoreService';
import {
  AVAILABILITY_OPTIONS,
  fileToBase64,
  formatBytes,
  LIMITS,
} from '../lib/validation';

interface ApplyModalProps {
  job: JobVacancy | null;
  firebaseUser: User | null;
  userAccount: UserAccount | null;
  professionalProfile: ProfessionalProfile | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onSuccess: () => void;
}

export function ApplyModal({
  job,
  firebaseUser,
  userAccount,
  professionalProfile,
  onClose,
  onRequireAuth,
  onSuccess,
}: ApplyModalProps) {
  const [applicantName, setApplicantName] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [yearsExperience, setYearsExperience] = useState('0');
  const [availability, setAvailability] = useState<AvailabilityOption>('Within 30 Days');
  const [coverLetter, setCoverLetter] = useState('');
  const [masterCv, setMasterCv] = useState<CandidateCV | null>(null);
  const [useMasterCv, setUseMasterCv] = useState(true);
  const [uploadedCv, setUploadedCv] = useState<{
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    contentBase64: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!job) return;
    setError('');
    setDone(false);
    setCoverLetter('');
    setUploadedCv(null);

    if (professionalProfile) {
      setApplicantName(professionalProfile.fullName);
      setApplicantPhone(professionalProfile.phone);
      setSpecialty(professionalProfile.specialty);
      setLicenseNumber(professionalProfile.licenseNumber);
      setYearsExperience(String(professionalProfile.yearsExperience));
      setAvailability(professionalProfile.availability);
    } else if (firebaseUser) {
      setApplicantName(firebaseUser.displayName || '');
      setSpecialty(job.specialty);
    }

    if (firebaseUser && userAccount?.role === 'professional') {
      void getCandidateCV(firebaseUser.uid)
        .then((cv) => {
          setMasterCv(cv);
          setUseMasterCv(Boolean(cv));
        })
        .catch(() => setMasterCv(null));
    } else {
      setMasterCv(null);
    }
  }, [job, firebaseUser, userAccount, professionalProfile]);

  if (!job) return null;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const parsed = await fileToBase64(file);
      setUploadedCv(parsed);
      setUseMasterCv(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid CV file.');
      e.target.value = '';
    }
  }

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !firebaseUser.email || !job) return;
    if (applicantName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    const activeCv = uploadedCv
      ? uploadedCv
      : useMasterCv && masterCv
        ? {
            fileName: masterCv.fileName,
            mimeType: masterCv.mimeType,
            sizeBytes: masterCv.sizeBytes,
            contentBase64: masterCv.contentBase64,
          }
        : null;

    setBusy(true);
    setError('');
    try {
      await submitJobApplication({
        job,
        applicantUid: firebaseUser.uid,
        applicantName,
        applicantEmail: firebaseUser.email,
        applicantPhone,
        specialty: specialty || job.specialty,
        licenseNumber,
        yearsExperience: Number(yearsExperience) || 0,
        availability,
        coverLetter,
        cvPayload: activeCv,
      });
      setDone(true);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit application.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E36]/60 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="px-6 py-5 bg-[#F8FAFC] border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#0F766E]">
              {job.specialty} · {job.contractType}
            </p>
            <h2 className="font-display text-xl font-bold text-[#0B1E36]">{job.title}</h2>
            <p className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium text-slate-800">{job.employerName}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {job.location}
              </span>
              {job.salaryRange && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{job.salaryRange}</span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-200/60"
            aria-label="Close vacancy details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Job Details */}
          <div className="space-y-4 pb-6 border-b border-slate-200 text-sm text-slate-700 leading-relaxed">
            <div>
              <h3 className="text-xs font-semibold text-slate-900 mb-1.5">Role Description</h3>
              <p className="whitespace-pre-line">{job.description}</p>
            </div>
            {job.qualifications && (
              <div>
                <h3 className="text-xs font-semibold text-slate-900 mb-1.5">
                  Required Qualifications
                </h3>
                <p className="whitespace-pre-line">{job.qualifications}</p>
              </div>
            )}
            <div className="grid sm:grid-cols-3 gap-4 pt-2 text-xs">
              <div>
                <span className="text-slate-500 block">Department</span>
                <span className="font-medium text-slate-900">{job.department || 'General'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Experience</span>
                <span className="font-medium text-slate-900">
                  {job.experienceRequired || 'As specified'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Application Deadline</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {job.deadline || 'Open until filled'}
                </span>
              </div>
            </div>
          </div>

          {/* Application Section */}
          {done ? (
            <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-md space-y-2">
              <div className="flex items-center gap-2 text-emerald-800">
                <CheckCircle2 className="w-5 h-5" />
                <h3 className="font-display text-base font-semibold">Application submitted</h3>
              </div>
              <p className="text-xs text-emerald-900/90 leading-relaxed">
                Your application and CV have been delivered to {job.employerName}. Track status
                updates inside your Medical Professional Portal.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-800 rounded-md hover:bg-emerald-900"
              >
                Close Window
              </button>
            </div>
          ) : !firebaseUser ? (
            <div className="p-5 bg-[#F8FAFC] border border-slate-200 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-[#0B1E36]">
                  Ready to apply for this position?
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Sign in or register as a Medical Professional to submit your CV online.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequireAuth();
                }}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] whitespace-nowrap"
              >
                Sign In to Apply
              </button>
            </div>
          ) : (
            <form onSubmit={handleApply} className="space-y-4">
              <h3 className="font-display text-base font-bold text-[#0B1E36]">
                Submit Online Application
              </h3>
              {error && (
                <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
                  {error}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    maxLength={LIMITS.displayNameMax}
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    maxLength={LIMITS.phoneMax}
                    value={applicantPhone}
                    onChange={(e) => setApplicantPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    License Number
                  </label>
                  <input
                    maxLength={LIMITS.licenseMax}
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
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
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Availability
                  </label>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value as AvailabilityOption)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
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
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Cover Note / Clinical Statement
                </label>
                <textarea
                  rows={3}
                  maxLength={LIMITS.coverLetterMax}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Highlight relevant procedures, ward settings, and why you fit this role..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              {/* CV Attachment Selector */}
              <div className="p-4 border border-slate-200 rounded-md bg-[#F8FAFC] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">Attach CV</span>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1E36] bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer self-start">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Different CV (max 500 KB)
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.txt"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>

                {uploadedCv && (
                  <div className="flex items-center justify-between text-xs bg-white border border-slate-200 rounded px-3 py-2">
                    <span className="inline-flex items-center gap-2 font-medium text-slate-900 truncate">
                      <FileText className="w-4 h-4 text-[#0F766E] shrink-0" />
                      <span className="truncate">{uploadedCv.fileName}</span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {formatBytes(uploadedCv.sizeBytes)}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedCv(null);
                        setUseMasterCv(Boolean(masterCv));
                      }}
                      className="text-red-700 hover:underline shrink-0 ml-2"
                    >
                      Remove
                    </button>
                  </div>
                )}

                {!uploadedCv && masterCv && (
                  <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useMasterCv}
                      onChange={(e) => setUseMasterCv(e.target.checked)}
                      className="accent-[#0F766E]"
                    />
                    <span>
                      Use saved CV:{' '}
                      <span className="font-medium text-slate-900">{masterCv.fileName}</span> (
                      <span className="font-mono tabular-nums">
                        {formatBytes(masterCv.sizeBytes)}
                      </span>
                      )
                    </span>
                  </label>
                )}

                {!uploadedCv && !masterCv && (
                  <p className="text-xs text-slate-500">
                    Optional, though attaching a PDF or DOCX CV significantly strengthens your
                    application.
                  </p>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-3">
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
                  {busy ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
