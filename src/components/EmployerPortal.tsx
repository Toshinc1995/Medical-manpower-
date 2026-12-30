import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Download,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  ApplicationStatus,
  ContractType,
  EmployerProfile,
  FacilityType,
  JobApplication,
  JobVacancy,
} from '../types';
import {
  createJobVacancy,
  deleteJobVacancy,
  getApplicationCV,
  listEmployerApplications,
  listEmployerJobs,
  updateApplicationReview,
  updateEmployerProfile,
  updateJobStatus,
} from '../lib/firestoreService';
import {
  CONTRACT_TYPES,
  downloadBase64File,
  FACILITY_TYPES,
  formatBytes,
  formatTimestamp,
  LIMITS,
  SPECIALTIES,
} from '../lib/validation';
import { StatusLabel } from './StatusLabel';

interface EmployerPortalProps {
  profile: EmployerProfile;
  onProfileUpdated: () => Promise<void>;
}

type EmployerTab = 'overview' | 'vacancies' | 'post' | 'applicants' | 'profile';

const REVIEW_STATUSES: ApplicationStatus[] = [
  'submitted',
  'under_review',
  'shortlisted',
  'interview',
  'offered',
  'rejected',
];

export function EmployerPortal({ profile, onProfileUpdated }: EmployerPortalProps) {
  const [tab, setTab] = useState<EmployerTab>('overview');
  const [jobs, setJobs] = useState<JobVacancy[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // New Job form
  const [title, setTitle] = useState('');
  const [specialty, setSpecialty] = useState<string>(SPECIALTIES[0]);
  const [department, setDepartment] = useState('');
  const [location, setLocation] = useState(
    [profile.city, profile.country].filter(Boolean).join(', '),
  );
  const [contractType, setContractType] = useState<ContractType>('Full-Time');
  const [shiftPattern, setShiftPattern] = useState('');
  const [salaryRange, setSalaryRange] = useState('');
  const [experienceRequired, setExperienceRequired] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');

  // Profile edit form
  const [orgName, setOrgName] = useState(profile.organizationName);
  const [facilityType, setFacilityType] = useState<FacilityType>(profile.facilityType);
  const [accreditationNumber, setAccreditationNumber] = useState(profile.accreditationNumber);
  const [contactName, setContactName] = useState(profile.contactName);
  const [contactEmail, setContactEmail] = useState(profile.contactEmail);
  const [phone, setPhone] = useState(profile.phone);
  const [city, setCity] = useState(profile.city);
  const [country, setCountry] = useState(profile.country);
  const [website, setWebsite] = useState(profile.website);
  const [orgDescription, setOrgDescription] = useState(profile.description);

  // Selected application note editor
  const [activeAppId, setActiveAppId] = useState<string | null>(null);
  const [reviewStatus, setReviewStatus] = useState<ApplicationStatus>('under_review');
  const [reviewNotes, setReviewNotes] = useState('');

  async function loadPortalData() {
    setLoading(true);
    setError('');
    try {
      const [jobsRes, appsRes] = await Promise.all([
        listEmployerJobs(profile.uid),
        listEmployerApplications(profile.uid),
      ]);
      setJobs(jobsRes);
      setApplications(appsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load employer portal data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPortalData();
  }, [profile.uid]);

  function flash(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 4000);
  }

  async function handlePostJob(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (profile.verificationStatus === 'suspended') {
      setError('Your organization account is currently suspended and cannot post new vacancies.');
      return;
    }
    if (description.trim().length < LIMITS.jobDescMin) {
      setError('Please write a role description of at least 20 characters.');
      return;
    }
    setBusy(true);
    try {
      await createJobVacancy({
        employerUid: profile.uid,
        employerName: profile.organizationName,
        facilityType: profile.facilityType,
        title,
        specialty,
        department,
        location: location || 'Not specified',
        contractType,
        shiftPattern,
        salaryRange,
        experienceRequired,
        qualifications,
        description,
        deadline,
        status: 'pending',
      });
      setTitle('');
      setDepartment('');
      setShiftPattern('');
      setSalaryRange('');
      setExperienceRequired('');
      setQualifications('');
      setDescription('');
      setDeadline('');
      await loadPortalData();
      setTab('vacancies');
      flash('Vacancy submitted for administrator approval.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post vacancy.');
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleJobClose(job: JobVacancy) {
    const next = job.status === 'active' ? 'closed' : 'active';
    setError('');
    try {
      await updateJobStatus(job.id, next);
      await loadPortalData();
      flash(next === 'closed' ? 'Vacancy closed.' : 'Vacancy reopened.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update vacancy status.');
    }
  }

  async function handleDeleteJob(jobId: string) {
    setError('');
    try {
      await deleteJobVacancy(jobId);
      await loadPortalData();
      flash('Vacancy deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete vacancy.');
    }
  }

  async function handleDownloadCV(app: JobApplication) {
    setError('');
    try {
      const cv = await getApplicationCV(app.id);
      if (!cv) {
        setError('No CV attachment found for this application.');
        return;
      }
      downloadBase64File(cv.fileName, cv.mimeType, cv.contentBase64);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not download CV.');
    }
  }

  async function handleSaveReview(app: JobApplication) {
    setBusy(true);
    setError('');
    try {
      await updateApplicationReview(app.id, reviewStatus, reviewNotes);
      setActiveAppId(null);
      await loadPortalData();
      flash('Applicant review updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update application status.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await updateEmployerProfile(profile.uid, {
        organizationName: orgName,
        facilityType,
        accreditationNumber,
        contactName,
        contactEmail,
        phone,
        city,
        country,
        website,
        description: orgDescription,
      });
      await onProfileUpdated();
      flash('Organization profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setBusy(false);
    }
  }

  const activeCount = jobs.filter((j) => j.status === 'active').length;
  const pendingCount = jobs.filter((j) => j.status === 'pending').length;
  const shortlistedCount = applications.filter((a) =>
    ['shortlisted', 'interview', 'offered'].includes(a.status),
  ).length;

  return (
    <div className="max-w-[1240px] mx-auto px-6 py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Employer Portal <span aria-hidden="true">·</span> {profile.facilityType}{' '}
            <span aria-hidden="true">·</span> <StatusLabel status={profile.verificationStatus} />
          </p>
          <h1 className="font-display text-3xl font-bold text-[#0B1E36] mt-1">
            {profile.organizationName}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setTab('post')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] whitespace-nowrap self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          Post Job Vacancy
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200 overflow-x-auto text-sm font-medium">
        {(
          [
            ['overview', 'Overview'],
            ['vacancies', `Vacancies (${jobs.length})`],
            ['post', 'Post Vacancy'],
            ['applicants', `Applicants (${applications.length})`],
            ['profile', 'Organization Profile'],
          ] as Array<[EmployerTab, string]>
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

      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Active Vacancies', value: activeCount },
              { label: 'Pending Approval', value: pendingCount },
              { label: 'Total Applicants', value: applications.length },
              { label: 'Shortlisted / Interview', value: shortlistedCount },
            ].map((stat) => (
              <div key={stat.label} className="bg-white border border-slate-200 rounded-lg p-5">
                <p className="text-xs text-slate-500">{stat.label}</p>
                <p className="mt-2 font-mono text-3xl font-semibold text-[#0B1E36] tabular-nums">
                  {loading ? '—' : stat.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-bold text-[#0B1E36] flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#0F766E]" />
                  Recent Vacancies
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('vacancies')}
                  className="text-xs font-semibold text-[#0F766E] hover:underline"
                >
                  Manage all
                </button>
              </div>
              {jobs.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  No vacancies posted yet. Click &ldquo;Post Job Vacancy&rdquo; to submit your first role.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {jobs.slice(0, 4).map((job) => (
                    <div key={job.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{job.title}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {job.specialty} · {job.contractType}
                        </p>
                      </div>
                      <StatusLabel status={job.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-bold text-[#0B1E36] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#0F766E]" />
                  Recent Applications
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('applicants')}
                  className="text-xs font-semibold text-[#0F766E] hover:underline"
                >
                  Review all
                </button>
              </div>
              {applications.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  Applications from medical professionals will appear here once roles are approved.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {applications.slice(0, 4).map((app) => (
                    <div key={app.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {app.applicantName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{app.jobTitle}</p>
                      </div>
                      <StatusLabel status={app.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'vacancies' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {jobs.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-900">No vacancies posted</p>
              <button
                type="button"
                onClick={() => setTab('post')}
                className="text-xs font-semibold text-[#0F766E] underline"
              >
                Post your first vacancy
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Role</th>
                    <th className="py-3 px-4 font-semibold">Specialty</th>
                    <th className="py-3 px-4 font-semibold">Contract</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Applicants</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jobs.map((job) => {
                    const count = applications.filter((a) => a.jobId === job.id).length;
                    return (
                      <tr key={job.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{job.title}</p>
                          <p className="text-slate-500">{job.location}</p>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{job.specialty}</td>
                        <td className="py-3 px-4 text-slate-700">{job.contractType}</td>
                        <td className="py-3 px-4">
                          <StatusLabel status={job.status} />
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                          {count}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-3">
                            {(job.status === 'active' || job.status === 'closed') && (
                              <button
                                type="button"
                                onClick={() => handleToggleJobClose(job)}
                                className="font-semibold text-[#0F766E] hover:underline whitespace-nowrap"
                              >
                                {job.status === 'active' ? 'Close' : 'Reopen'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteJob(job.id)}
                              className="text-red-700 hover:text-red-900"
                              aria-label={`Delete ${job.title}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'post' && (
        <form
          onSubmit={handlePostJob}
          className="bg-white border border-slate-200 rounded-lg p-7 space-y-5 max-w-3xl"
        >
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1E36]">
              Publish a Medical Vacancy
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              New postings enter the Administrator approval queue before appearing on the public job board.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Job Title *</label>
              <input
                required
                maxLength={LIMITS.jobTitleMax}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Consultant Cardiologist"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Specialty *</label>
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
              >
                {SPECIALTIES.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <input
                maxLength={LIMITS.departmentMax}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="ICU / Surgery"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Location *</label>
              <input
                required
                maxLength={LIMITS.locationMax}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, Country"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Contract Type *
              </label>
              <select
                value={contractType}
                onChange={(e) => setContractType(e.target.value as ContractType)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
              >
                {CONTRACT_TYPES.map((ct) => (
                  <option key={ct} value={ct}>
                    {ct}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Salary / Rate Range
              </label>
              <input
                maxLength={LIMITS.salaryMax}
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
                placeholder="$110,000 – $140,000 / yr"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Shift Pattern</label>
              <input
                maxLength={LIMITS.shiftMax}
                value={shiftPattern}
                onChange={(e) => setShiftPattern(e.target.value)}
                placeholder="Rotating 12-hr / On-call"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Experience Required
            </label>
            <input
              maxLength={LIMITS.experienceReqMax}
              value={experienceRequired}
              onChange={(e) => setExperienceRequired(e.target.value)}
              placeholder="e.g., 4+ years post-residency"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Required Qualifications & Licensing
            </label>
            <textarea
              rows={3}
              maxLength={LIMITS.qualificationsMax}
              value={qualifications}
              onChange={(e) => setQualifications(e.target.value)}
              placeholder="Board certification, active registration, ACLS/ATLS, sub-specialty skills..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Role Description *
            </label>
            <textarea
              required
              rows={5}
              maxLength={LIMITS.jobDescMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe clinical responsibilities, team structure, facilities, and benefits..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setTab('vacancies')}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] disabled:opacity-60"
            >
              {busy ? 'Submitting...' : 'Submit for Approval'}
            </button>
          </div>
        </form>
      )}

      {tab === 'applicants' && (
        <div className="space-y-4">
          {applications.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <p className="text-sm font-semibold text-slate-900">No applications received yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Once candidates apply to your active vacancies, you can inspect credentials and download CVs here.
              </p>
            </div>
          ) : (
            applications.map((app) => {
              const isTerminal = app.status === 'offered' || app.status === 'rejected';
              const isEditing = activeAppId === app.id;
              return (
                <article
                  key={app.id}
                  className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                        <span className="font-semibold text-[#0B1E36]">{app.jobTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span>Applied {formatTimestamp(app.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <StatusLabel status={app.status} />
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#0B1E36]">
                        {app.applicantName}
                      </h3>
                      <p className="text-xs text-slate-600">
                        {app.specialty} ·{' '}
                        <span className="font-mono tabular-nums">{app.yearsExperience} yrs</span> ·{' '}
                        License: <span className="font-mono">{app.licenseNumber || 'Not listed'}</span>{' '}
                        · {app.availability}
                      </p>
                      <p className="text-xs text-slate-500">
                        {app.applicantEmail}
                        {app.applicantPhone ? ` · ${app.applicantPhone}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {app.hasAttachment && (
                        <button
                          type="button"
                          onClick={() => handleDownloadCV(app)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B1E36] bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                        >
                          <Download className="w-3.5 h-3.5" />
                          CV ({formatBytes(app.cvSizeBytes)})
                        </button>
                      )}
                      {!isTerminal && !isEditing && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveAppId(app.id);
                            setReviewStatus(app.status);
                            setReviewNotes(app.employerNotes);
                          }}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1E36] rounded-md hover:bg-[#132C4D]"
                        >
                          Update Status
                        </button>
                      )}
                    </div>
                  </div>

                  {app.coverLetter && (
                    <p className="text-xs text-slate-700 leading-relaxed bg-[#F8FAFC] border border-slate-200 rounded-md p-3.5">
                      {app.coverLetter}
                    </p>
                  )}

                  {isEditing && (
                    <div className="p-4 border border-slate-200 bg-[#F8FAFC] rounded-md space-y-3">
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Review Stage
                          </label>
                          <select
                            value={reviewStatus}
                            onChange={(e) => setReviewStatus(e.target.value as ApplicationStatus)}
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                          >
                            {REVIEW_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st.replace('_', ' ')}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Internal Hiring Notes
                          </label>
                          <input
                            maxLength={LIMITS.notesMax}
                            value={reviewNotes}
                            onChange={(e) => setReviewNotes(e.target.value)}
                            placeholder="Interview panel date or credential note..."
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveAppId(null)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-300 rounded-md bg-white"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleSaveReview(app)}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-md"
                        >
                          Save Decision
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-slate-200 rounded-lg p-7 space-y-4 max-w-3xl"
        >
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Building2 className="w-4 h-4 text-[#0F766E]" />
            <h2 className="font-display text-lg font-bold text-[#0B1E36]">Organization Profile</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Organization Name
              </label>
              <input
                required
                maxLength={LIMITS.orgNameMax}
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Facility Type</label>
              <select
                value={facilityType}
                onChange={(e) => setFacilityType(e.target.value as FacilityType)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Contact Name</label>
              <input
                required
                maxLength={LIMITS.displayNameMax}
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Accreditation ID
              </label>
              <input
                maxLength={LIMITS.licenseMax}
                value={accreditationNumber}
                onChange={(e) => setAccreditationNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                required
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Website</label>
              <input
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Country</label>
              <input
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Overview</label>
            <textarea
              rows={3}
              maxLength={LIMITS.bioMax}
              value={orgDescription}
              onChange={(e) => setOrgDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Save Organization Profile'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
