import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, FileText, Upload } from 'lucide-react';
import type {
  AvailabilityOption,
  CandidateCV,
  JobApplication,
  ProfessionalProfile,
} from '../types';
import {
  getCandidateCV,
  listApplicantApplications,
  updateProfessionalProfile,
  uploadCandidateMasterCV,
} from '../lib/firestoreService';
import {
  AVAILABILITY_OPTIONS,
  downloadBase64File,
  fileToBase64,
  formatBytes,
  formatTimestamp,
  LIMITS,
  SPECIALTIES,
} from '../lib/validation';
import { StatusLabel } from './StatusLabel';

interface ProfessionalPortalProps {
  profile: ProfessionalProfile;
  onProfileUpdated: () => Promise<void>;
  onBrowseVacancies: () => void;
}

type ProTab = 'applications' | 'cv' | 'profile';

export function ProfessionalPortal({
  profile,
  onProfileUpdated,
  onBrowseVacancies,
}: ProfessionalPortalProps) {
  const [tab, setTab] = useState<ProTab>('applications');
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [masterCv, setMasterCv] = useState<CandidateCV | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Editable profile fields
  const [fullName, setFullName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [specialty, setSpecialty] = useState(profile.specialty);
  const [roleTitle, setRoleTitle] = useState(profile.roleTitle);
  const [licenseNumber, setLicenseNumber] = useState(profile.licenseNumber);
  const [yearsExperience, setYearsExperience] = useState(String(profile.yearsExperience));
  const [location, setLocation] = useState(profile.location);
  const [availability, setAvailability] = useState<AvailabilityOption>(profile.availability);
  const [bio, setBio] = useState(profile.bio);
  const [cvSummary, setCvSummary] = useState('');

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const [apps, cv] = await Promise.all([
        listApplicantApplications(profile.uid),
        getCandidateCV(profile.uid),
      ]);
      setApplications(apps);
      setMasterCv(cv);
      if (cv) setCvSummary(cv.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load candidate portal.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, [profile.uid]);

  function flash(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 4000);
  }

  async function handleCvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const parsed = await fileToBase64(file);
      await uploadCandidateMasterCV(profile.uid, {
        ...parsed,
        summary: cvSummary || `${profile.roleTitle} · ${profile.specialty}`,
      });
      await Promise.all([loadData(), onProfileUpdated()]);
      flash('Master CV uploaded and attached to your profile.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CV upload failed.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await updateProfessionalProfile(profile.uid, {
        fullName,
        email,
        phone,
        specialty,
        roleTitle,
        licenseNumber,
        yearsExperience: Number(yearsExperience) || 0,
        location,
        availability,
        bio,
      });
      await onProfileUpdated();
      flash('Professional profile saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-[1240px] mx-auto px-6 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Medical Professional Portal <span aria-hidden="true">·</span> {profile.specialty}{' '}
            <span aria-hidden="true">·</span> <StatusLabel status={profile.verificationStatus} />
          </p>
          <h1 className="font-display text-3xl font-bold text-[#0B1E36] mt-1">
            {profile.fullName}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            {profile.roleTitle}
            {profile.licenseNumber ? ` · License ${profile.licenseNumber}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onBrowseVacancies}
          className="px-4 py-2.5 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] whitespace-nowrap self-start md:self-auto"
        >
          Browse Open Vacancies
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200 overflow-x-auto text-sm font-medium">
        {(
          [
            ['applications', `My Applications (${applications.length})`],
            ['cv', 'CV & Credentials'],
            ['profile', 'Profile Settings'],
          ] as Array<[ProTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`pb-3 border-b-2 whitespace-nowrap shrink-0 transition-colors ${
              tab === key
                ? 'border-[#0F766E] text-[#0B1E36]'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="p-3.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
          {error}
        </div>
      )}

      {tab === 'applications' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {loading ? (
            <div className="p-8 text-xs text-slate-500">Loading applications...</div>
          ) : applications.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-900">No applications submitted yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Browse active hospital vacancies and submit your CV in one click.
              </p>
              <button
                type="button"
                onClick={onBrowseVacancies}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md"
              >
                Explore Vacancies
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Position</th>
                    <th className="py-3 px-4 font-semibold">Hospital / Employer</th>
                    <th className="py-3 px-4 font-semibold">Submitted</th>
                    <th className="py-3 px-4 font-semibold">CV Attached</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{app.jobTitle}</p>
                        <p className="text-slate-500">{app.specialty}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{app.employerName}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                        {formatTimestamp(app.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {app.hasAttachment ? app.cvFileName : 'None'}
                      </td>
                      <td className="py-3 px-4">
                        <StatusLabel status={app.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'cv' && (
        <div className="bg-white border border-slate-200 rounded-lg p-7 max-w-2xl space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1E36]">
              Master Curriculum Vitae
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Store your latest CV privately so it can be attached when applying to medical vacancies.
              Only you and the platform administrator can access your master copy.
            </p>
          </div>

          {masterCv ? (
            <div className="p-5 bg-[#F8FAFC] border border-slate-200 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <FileText className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {masterCv.fileName}
                  </p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                    {formatBytes(masterCv.sizeBytes)} · Uploaded {formatTimestamp(masterCv.uploadedAt)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadBase64File(masterCv.fileName, masterCv.mimeType, masterCv.contentBase64)
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B1E36] bg-white border border-slate-300 rounded-md hover:bg-slate-50 shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
          ) : (
            <div className="p-5 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900">
              No master CV uploaded yet. Upload a PDF, DOC, DOCX, or TXT file (max 500 KB) below.
            </div>
          )}

          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Optional CV Summary Headline
              </label>
              <input
                maxLength={LIMITS.summaryMax}
                value={cvSummary}
                onChange={(e) => setCvSummary(e.target.value)}
                placeholder="e.g., ACLS-certified ICU Nurse with 6 yrs tertiary trauma experience"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] cursor-pointer">
              <Upload className="w-4 h-4" />
              {busy ? 'Uploading...' : masterCv ? 'Replace Master CV' : 'Upload CV (max 500 KB)'}
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                disabled={busy}
                onChange={handleCvUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-slate-200 rounded-lg p-7 max-w-3xl space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#0B1E36] pb-2 border-b border-slate-100">
            Clinical Profile & Credentials
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Clinical Title</label>
              <input
                required
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Specialty</label>
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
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
                License / Registration No.
              </label>
              <input
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Availability</label>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value as AvailabilityOption)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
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
            <label className="block text-xs font-medium text-slate-700 mb-1">Bio</label>
            <textarea
              rows={3}
              maxLength={LIMITS.bioMax}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
