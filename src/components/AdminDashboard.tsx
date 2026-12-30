import { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Inbox,
  LayoutDashboard,
  Lock,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  AgencyInquiry,
  EmployerProfile,
  InquiryStatus,
  JobApplication,
  JobStatus,
  JobVacancy,
  ProfessionalProfile,
  VerificationStatus,
} from '../types';
import { signInWithGoogle } from '../lib/firebase';
import {
  deleteJobVacancy,
  getApplicationCV,
  getCandidateCV,
  listAllApplicationsAdmin,
  listAllEmployersAdmin,
  listAllInquiriesAdmin,
  listAllJobsAdmin,
  listAllProfessionalsAdmin,
  seedSampleVacancies,
  updateApplicationReview,
  updateEmployerVerification,
  updateInquiryStatus,
  updateJobStatus,
  updateProfessionalVerification,
} from '../lib/firestoreService';
import { ADMIN_EMAIL, downloadBase64File, formatBytes, formatTimestamp } from '../lib/validation';
import { StatusLabel } from './StatusLabel';

interface AdminDashboardProps {
  isAdmin: boolean;
  adminUid: string | null;
  userEmail: string | null;
  onPublicJobsChanged: () => Promise<void>;
}

type AdminSection =
  | 'overview'
  | 'jobs'
  | 'applicants'
  | 'employers'
  | 'applications'
  | 'inquiries';

export function AdminDashboard({
  isAdmin,
  adminUid,
  userEmail,
  onPublicJobsChanged,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [jobs, setJobs] = useState<JobVacancy[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalProfile[]>([]);
  const [employers, setEmployers] = useState<EmployerProfile[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [inquiries, setInquiries] = useState<AgencyInquiry[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [jobFilter, setJobFilter] = useState<'all' | JobStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  async function loadAll() {
    if (!isAdmin) return;
    setLoading(true);
    setError('');
    try {
      const [j, p, e, a, i] = await Promise.all([
        listAllJobsAdmin(),
        listAllProfessionalsAdmin(),
        listAllEmployersAdmin(),
        listAllApplicationsAdmin(),
        listAllInquiriesAdmin(),
      ]);
      setJobs(j);
      setProfessionals(p);
      setEmployers(e);
      setApplications(a);
      setInquiries(i);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load administrator records.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isAdmin) {
      void loadAll();
    }
  }, [isAdmin]);

  function flash(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 4000);
  }

  const pendingJobs = useMemo(() => jobs.filter((j) => j.status === 'pending'), [jobs]);
  const activeJobs = useMemo(() => jobs.filter((j) => j.status === 'active'), [jobs]);
  const newInquiries = useMemo(() => inquiries.filter((i) => i.status === 'new'), [inquiries]);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((j) => {
      if (jobFilter !== 'all' && j.status !== jobFilter) return false;
      if (!q) return true;
      return (
        j.title.toLowerCase().includes(q) ||
        j.employerName.toLowerCase().includes(q) ||
        j.specialty.toLowerCase().includes(q)
      );
    });
  }, [jobs, jobFilter, searchQuery]);

  const filteredProfessionals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return professionals;
    return professionals.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.specialty.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.licenseNumber.toLowerCase().includes(q),
    );
  }, [professionals, searchQuery]);

  const filteredEmployers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return employers;
    return employers.filter(
      (emp) =>
        emp.organizationName.toLowerCase().includes(q) ||
        emp.contactName.toLowerCase().includes(q) ||
        emp.contactEmail.toLowerCase().includes(q),
    );
  }, [employers, searchQuery]);

  // Restricted View for non-admins
  if (!isAdmin) {
    return (
      <main className="max-w-xl mx-auto px-6 py-24">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-4">
          <div className="w-11 h-11 rounded-md bg-slate-100 text-[#0B1E36] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B1E36]">
            Administrator Access Required
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            The administrator dashboard is restricted to verified agency administrators so applicant
            records, CVs, and employer data remain strictly protected.
          </p>
          {userEmail && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
              Currently signed in as <span className="font-medium">{userEmail}</span>. Please switch
              to the authorized administrator account ({ADMIN_EMAIL}).
            </p>
          )}
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1E36] rounded-md hover:bg-[#132C4D] transition-colors"
          >
            Sign In with Administrator Google Account
          </button>
        </div>
      </main>
    );
  }

  async function handleJobStatus(jobId: string, status: JobStatus) {
    setBusyId(jobId);
    setError('');
    try {
      await updateJobStatus(jobId, status);
      await Promise.all([loadAll(), onPublicJobsChanged()]);
      flash(`Job vacancy updated to ${status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update vacancy.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteJob(jobId: string) {
    setBusyId(jobId);
    setError('');
    try {
      await deleteJobVacancy(jobId);
      await Promise.all([loadAll(), onPublicJobsChanged()]);
      flash('Job vacancy deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete vacancy.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleEmployerStatus(uid: string, status: VerificationStatus) {
    setBusyId(uid);
    setError('');
    try {
      await updateEmployerVerification(uid, status);
      await loadAll();
      flash(`Employer status updated to ${status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update employer.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleProfessionalStatus(uid: string, status: VerificationStatus) {
    setBusyId(uid);
    setError('');
    try {
      await updateProfessionalVerification(uid, status);
      await loadAll();
      flash(`Applicant verification updated to ${status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update applicant.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDownloadCandidateMasterCV(uid: string) {
    setError('');
    try {
      const cv = await getCandidateCV(uid);
      if (!cv) {
        setError('This applicant has not uploaded a master CV.');
        return;
      }
      downloadBase64File(cv.fileName, cv.mimeType, cv.contentBase64);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not retrieve CV.');
    }
  }

  async function handleDownloadAppCV(appId: string) {
    setError('');
    try {
      const cv = await getApplicationCV(appId);
      if (!cv) {
        setError('No CV file attached to this application.');
        return;
      }
      downloadBase64File(cv.fileName, cv.mimeType, cv.contentBase64);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not download attachment.');
    }
  }

  async function handleInquiryStatus(id: string, status: InquiryStatus) {
    setBusyId(id);
    try {
      await updateInquiryStatus(id, status);
      await loadAll();
      flash('Inquiry status updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update inquiry.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleSeedJobs() {
    if (!adminUid) return;
    setBusyId('seed');
    setError('');
    try {
      const count = await seedSampleVacancies(adminUid);
      await Promise.all([loadAll(), onPublicJobsChanged()]);
      flash(`Published ${count} sample clinical vacancies to the live job board.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish sample vacancies.');
    } finally {
      setBusyId(null);
    }
  }

  const sidebarItems: Array<{
    id: AdminSection;
    label: string;
    count?: number;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'jobs', label: 'Job Postings', count: pendingJobs.length || undefined, icon: Briefcase },
    { id: 'applicants', label: 'Registered Applicants', count: professionals.length, icon: Users },
    { id: 'employers', label: 'Employers', count: employers.length, icon: Building2 },
    { id: 'applications', label: 'Applications', count: applications.length, icon: FileSpreadsheet },
    { id: 'inquiries', label: 'Inquiries', count: newInquiries.length || undefined, icon: Inbox },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row bg-[#F8FAFC]">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-[#0B1E36] text-slate-200 lg:min-h-[calc(100vh-4rem)] border-b lg:border-b-0 lg:border-r border-slate-800">
        <div className="p-5 border-b border-slate-800">
          <p className="text-xs font-semibold text-teal-300">Administrator Console</p>
          <p className="text-xs text-slate-400 truncate mt-1">{userEmail}</p>
        </div>
        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSearchQuery('');
                }}
                className={`flex items-center justify-between gap-3 px-3 py-2.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0F766E] text-white'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-teal-100' : 'text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-8 space-y-6 min-w-0">
        {/* Contextual Top Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="text-xs text-slate-500">
              Admin Dashboard <span aria-hidden="true">/</span>{' '}
              <span className="capitalize text-slate-800 font-medium">
                {section === 'applicants' ? 'Registered Applicants' : section}
              </span>
            </p>
            <h1 className="font-display text-2xl font-bold text-[#0B1E36] mt-1">
              {section === 'overview' && 'Platform Operations Overview'}
              {section === 'jobs' && 'Job Posting Moderation'}
              {section === 'applicants' && 'Registered Medical Applicants'}
              {section === 'employers' && 'Registered Healthcare Employers'}
              {section === 'applications' && 'All Online Applications'}
              {section === 'inquiries' && 'Agency Service Inquiries'}
            </h1>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {jobs.length === 0 && (
              <button
                type="button"
                disabled={busyId === 'seed'}
                onClick={handleSeedJobs}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {busyId === 'seed' ? 'Publishing...' : 'Publish Sample Vacancies'}
              </button>
            )}
            <button
              type="button"
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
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

        {/* OVERVIEW */}
        {section === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
              {[
                { label: 'Registered Applicants', value: professionals.length },
                { label: 'Employers', value: employers.length },
                { label: 'Active Vacancies', value: activeJobs.length },
                { label: 'Pending Jobs', value: pendingJobs.length },
                { label: 'Applications', value: applications.length },
                { label: 'New Inquiries', value: newInquiries.length },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white border border-slate-200 rounded-lg p-4">
                  <p className="text-xs text-slate-500 leading-tight">{kpi.label}</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#0B1E36] tabular-nums">
                    {loading ? '—' : kpi.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid xl:grid-cols-2 gap-6">
              {/* Pending Job Postings Queue */}
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-base font-bold text-[#0B1E36]">
                    Pending Job Postings ({pendingJobs.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSection('jobs')}
                    className="text-xs font-semibold text-[#0F766E] hover:underline"
                  >
                    Manage all
                  </button>
                </div>
                {pendingJobs.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    All submitted vacancies have been reviewed.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {pendingJobs.slice(0, 5).map((job) => (
                      <div key={job.id} className="py-3.5 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {job.title}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {job.employerName} · {job.specialty} · {job.location}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={busyId === job.id}
                            onClick={() => handleJobStatus(job.id, 'active')}
                            className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded hover:bg-[#115E59]"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === job.id}
                            onClick={() => handleJobStatus(job.id, 'rejected')}
                            className="px-2.5 py-1.5 text-xs font-semibold text-red-700 border border-red-200 rounded hover:bg-red-50"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Latest Registered Applicants */}
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-base font-bold text-[#0B1E36]">
                    Newest Registered Applicants
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSection('applicants')}
                    className="text-xs font-semibold text-[#0F766E] hover:underline"
                  >
                    View directory
                  </button>
                </div>
                {professionals.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    No medical professionals registered yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {professionals.slice(0, 5).map((p) => (
                      <div key={p.uid} className="py-3.5 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {p.fullName}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {p.roleTitle} · {p.specialty}
                          </p>
                        </div>
                        <StatusLabel status={p.verificationStatus} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* JOBS MODERATION */}
        {section === 'jobs' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex p-1 bg-slate-200/70 rounded-md overflow-x-auto">
                {(['all', 'pending', 'active', 'closed', 'rejected'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setJobFilter(st)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded capitalize whitespace-nowrap ${
                      jobFilter === st ? 'bg-white text-[#0B1E36] shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search postings..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              {filteredJobs.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm font-semibold text-slate-900">No job postings found</p>
                  {jobs.length === 0 && (
                    <button
                      type="button"
                      onClick={handleSeedJobs}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md"
                    >
                      Publish 6 Sample Vacancies
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Vacancy</th>
                        <th className="py-3 px-4 font-semibold">Employer</th>
                        <th className="py-3 px-4 font-semibold">Specialty</th>
                        <th className="py-3 px-4 font-semibold">Posted</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        <th className="py-3 px-4 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredJobs.map((job) => (
                        <tr key={job.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">{job.title}</p>
                            <p className="text-slate-500">
                              {job.location} · {job.contractType}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-slate-700">{job.employerName}</td>
                          <td className="py-3 px-4 text-slate-700">{job.specialty}</td>
                          <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                            {formatTimestamp(job.createdAt)}
                          </td>
                          <td className="py-3 px-4">
                            <StatusLabel status={job.status} />
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2.5">
                              {job.status !== 'active' && (
                                <button
                                  type="button"
                                  disabled={busyId === job.id}
                                  onClick={() => handleJobStatus(job.id, 'active')}
                                  className="font-semibold text-emerald-700 hover:underline"
                                >
                                  Approve
                                </button>
                              )}
                              {job.status === 'pending' && (
                                <button
                                  type="button"
                                  disabled={busyId === job.id}
                                  onClick={() => handleJobStatus(job.id, 'rejected')}
                                  className="font-semibold text-red-700 hover:underline"
                                >
                                  Reject
                                </button>
                              )}
                              {job.status === 'active' && (
                                <button
                                  type="button"
                                  disabled={busyId === job.id}
                                  onClick={() => handleJobStatus(job.id, 'closed')}
                                  className="font-semibold text-slate-600 hover:underline"
                                >
                                  Close
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={busyId === job.id}
                                onClick={() => handleDeleteJob(job.id)}
                                className="text-red-700 hover:text-red-900"
                                aria-label={`Delete ${job.title}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* REGISTERED APPLICANTS */}
        {section === 'applicants' && (
          <div className="space-y-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, specialty, email, or license..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              />
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              {filteredProfessionals.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  No registered medical professionals match your search.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Applicant</th>
                        <th className="py-3 px-4 font-semibold">Specialty / License</th>
                        <th className="py-3 px-4 font-semibold text-right">Exp</th>
                        <th className="py-3 px-4 font-semibold">CV</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        <th className="py-3 px-4 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredProfessionals.map((pro) => (
                        <tr key={pro.uid} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">{pro.fullName}</p>
                            <p className="text-slate-500">{pro.email}</p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-slate-800">{pro.specialty}</p>
                            <p className="font-mono text-slate-500">
                              {pro.licenseNumber || 'Unlisted'}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                            {pro.yearsExperience} yr
                          </td>
                          <td className="py-3 px-4">
                            {pro.hasCv ? (
                              <button
                                type="button"
                                onClick={() => handleDownloadCandidateMasterCV(pro.uid)}
                                className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline"
                              >
                                <Download className="w-3.5 h-3.5" />
                                {formatBytes(pro.cvSizeBytes)}
                              </button>
                            ) : (
                              <span className="text-slate-400">None</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <StatusLabel status={pro.verificationStatus} />
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-2.5">
                            {pro.verificationStatus !== 'verified' && (
                              <button
                                type="button"
                                disabled={busyId === pro.uid}
                                onClick={() => handleProfessionalStatus(pro.uid, 'verified')}
                                className="font-semibold text-emerald-700 hover:underline"
                              >
                                Verify
                              </button>
                            )}
                            {pro.verificationStatus !== 'suspended' && (
                              <button
                                type="button"
                                disabled={busyId === pro.uid}
                                onClick={() => handleProfessionalStatus(pro.uid, 'suspended')}
                                className="font-semibold text-red-700 hover:underline"
                              >
                                Suspend
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* REGISTERED EMPLOYERS */}
        {section === 'employers' && (
          <div className="space-y-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search organization or contact..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              />
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              {filteredEmployers.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  No employers registered yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Organization</th>
                        <th className="py-3 px-4 font-semibold">Type / Location</th>
                        <th className="py-3 px-4 font-semibold">Primary Contact</th>
                        <th className="py-3 px-4 font-semibold">Accreditation</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        <th className="py-3 px-4 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredEmployers.map((emp) => (
                        <tr key={emp.uid} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            {emp.organizationName}
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            {emp.facilityType}
                            <span className="block text-slate-500">
                              {[emp.city, emp.country].filter(Boolean).join(', ') || '—'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            {emp.contactName}
                            <span className="block text-slate-500">{emp.contactEmail}</span>
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-600">
                            {emp.accreditationNumber || '—'}
                          </td>
                          <td className="py-3 px-4">
                            <StatusLabel status={emp.verificationStatus} />
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-2.5">
                            {emp.verificationStatus !== 'verified' && (
                              <button
                                type="button"
                                disabled={busyId === emp.uid}
                                onClick={() => handleEmployerStatus(emp.uid, 'verified')}
                                className="font-semibold text-emerald-700 hover:underline"
                              >
                                Verify
                              </button>
                            )}
                            {emp.verificationStatus !== 'suspended' && (
                              <button
                                type="button"
                                disabled={busyId === emp.uid}
                                onClick={() => handleEmployerStatus(emp.uid, 'suspended')}
                                className="font-semibold text-red-700 hover:underline"
                              >
                                Suspend
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* APPLICATIONS PIPELINE */}
        {section === 'applications' && (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            {applications.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                No online applications submitted yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Applicant</th>
                      <th className="py-3 px-4 font-semibold">Vacancy / Employer</th>
                      <th className="py-3 px-4 font-semibold">Submitted</th>
                      <th className="py-3 px-4 font-semibold">CV</th>
                      <th className="py-3 px-4 font-semibold">Stage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {applications.map((app) => (
                      <tr key={app.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{app.applicantName}</p>
                          <p className="text-slate-500">{app.applicantEmail}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900">{app.jobTitle}</p>
                          <p className="text-slate-500">{app.employerName}</p>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                          {formatTimestamp(app.createdAt)}
                        </td>
                        <td className="py-3 px-4">
                          {app.hasAttachment ? (
                            <button
                              type="button"
                              onClick={() => handleDownloadAppCV(app.id)}
                              className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline"
                            >
                              <Download className="w-3.5 h-3.5" />
                              CV
                            </button>
                          ) : (
                            <span className="text-slate-400">None</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={app.status}
                            onChange={async (e) => {
                              await updateApplicationReview(
                                app.id,
                                e.target.value as JobApplication['status'],
                                app.employerNotes,
                              );
                              await loadAll();
                              flash('Application stage updated.');
                            }}
                            className="px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                          >
                            {['submitted', 'under_review', 'shortlisted', 'interview', 'offered', 'rejected'].map(
                              (st) => (
                                <option key={st} value={st}>
                                  {st.replace('_', ' ')}
                                </option>
                              ),
                            )}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* INQUIRIES */}
        {section === 'inquiries' && (
          <div className="space-y-3">
            {inquiries.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-xs text-slate-500">
                No consultancy inquiries logged yet.
              </div>
            ) : (
              inquiries.map((inq) => (
                <article
                  key={inq.id}
                  className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#0B1E36]">
                        {inq.name}
                        {inq.organization ? ` · ${inq.organization}` : ''}
                      </p>
                      <p className="text-xs text-slate-500">
                        {inq.email}
                        {inq.phone ? ` · ${inq.phone}` : ''} · {inq.serviceType} ·{' '}
                        {formatTimestamp(inq.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <StatusLabel status={inq.status} />
                      <select
                        value={inq.status}
                        onChange={(e) =>
                          handleInquiryStatus(inq.id, e.target.value as InquiryStatus)
                        }
                        className="px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{inq.message}</p>
                </article>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
