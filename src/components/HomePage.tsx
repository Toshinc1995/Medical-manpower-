import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, FileText, MapPin } from 'lucide-react';
import type { AppView, JobVacancy, ServiceType } from '../types';
import { submitAgencyInquiry } from '../lib/firestoreService';
import { isValidEmail, LIMITS, SERVICE_TYPES } from '../lib/validation';

interface HomePageProps {
  featuredJobs: JobVacancy[];
  onNavigate: (view: AppView, anchorId?: string) => void;
  onOpenAuth: (role: 'employer' | 'professional', intent: 'login' | 'register') => void;
  onSelectJob: (job: JobVacancy) => void;
}

const SERVICES = [
  {
    number: '01',
    title: 'Permanent Physician & Consultant Search',
    outcome: 'Board-certified specialists placed into tertiary hospitals and specialty clinics with primary-source credential verification.',
    detail: 'Emergency Medicine · Cardiology · Surgery · Anesthesiology · Radiology',
  },
  {
    number: '02',
    title: 'Critical Care & Ward Nursing Deployment',
    outcome: 'Pre-screened ICU, theatre, neonatal, and acute inpatient nurses matched to shift patterns and unit acuity levels.',
    detail: 'OSCE & council readiness · Relocation support · Banded contracts',
  },
  {
    number: '03',
    title: 'Rapid Locum Tenens Coverage',
    outcome: 'Licensed clinicians mobilized for short-term leave coverage, seasonal surges, and newly commissioned operating suites.',
    detail: '7-day shortlisting · Flexible 2–12 week blocks · Compliance tracked',
  },
  {
    number: '04',
    title: 'Hospital Workforce Advisory & Credentialing',
    outcome: 'Structured headcount forecasting, licensing coordination, and retention benchmarking for multi-site healthcare networks.',
    detail: 'Audit-ready dossiers · International transfer planning · Executive search',
  },
];

const METRICS = [
  { value: '1,420+', label: 'Clinicians placed across acute hospitals since 2019' },
  { value: '96.4%', label: '12-month permanent placement retention rate' },
  { value: '14 Days', label: 'Median time from vacancy brief to verified shortlist' },
  { value: '38', label: 'Accredited hospital & diagnostic partners worldwide' },
];

export function HomePage({
  featuredJobs,
  onNavigate,
  onOpenAuth,
  onSelectJob,
}: HomePageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceType, setServiceType] = useState<ServiceType>('Permanent Physician Placement');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSubmitted, setFormSubmitted] = useState(false);

  async function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (name.trim().length < 2) {
      setFormError('Please provide your full name.');
      return;
    }
    if (!isValidEmail(email)) {
      setFormError('Please provide a valid work email address.');
      return;
    }
    if (message.trim().length < LIMITS.messageMin) {
      setFormError('Please describe your staffing need in at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await submitAgencyInquiry({
        name,
        email,
        organization,
        phone,
        serviceType,
        message,
      });
      setFormSubmitted(true);
      setName('');
      setEmail('');
      setOrganization('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to send inquiry right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      {/* Hero Section */}
      <section className="bg-[#0B1E36] text-white">
        <div className="max-w-[1240px] mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-teal-300 mb-4">
              Clinical Staffing & Healthcare Recruitment
            </p>
            <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-white">
              Verified medical talent for hospitals that cannot afford delays
            </h1>
            <p className="mt-6 text-base text-slate-300 leading-relaxed max-w-xl">
              Medical Manpower Consultancy Agency connects accredited hospitals, specialist clinics,
              and diagnostic centers with licensed physicians, nurses, and allied health professionals
              through one structured recruitment platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('vacancies')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] transition-colors whitespace-nowrap"
              >
                Browse Open Vacancies
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('employer', 'register')}
                className="inline-flex items-center px-5 py-3 text-sm font-semibold text-slate-100 border border-slate-600 rounded-md hover:border-slate-300 hover:text-white transition-colors whitespace-nowrap"
              >
                Register as Employer
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="relative w-full min-h-[280px] lg:min-h-[420px] rounded-lg overflow-hidden bg-slate-800 border border-slate-700/60">
              <img
                src="/src/assets/images/hero_medical_team.jpg"
                alt="Senior physicians and specialist nurses walking through a modern teaching hospital atrium"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1E36]/75 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-xs text-slate-200 flex items-center justify-between gap-4">
                <span>International Licensing & Placement Desk</span>
                <span className="font-mono tabular-nums text-teal-200">Est. 2019</span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column proof strip */}
        <div className="border-t border-slate-800 bg-[#08172A]">
          <div className="max-w-[1240px] mx-auto px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-8">
            {METRICS.map((item) => (
              <div key={item.value}>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
                  {item.value}
                </p>
                <p className="mt-1.5 text-xs text-slate-400 leading-relaxed max-w-[240px]">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Consultancy Services */}
      <section id="services" className="max-w-[1240px] mx-auto px-6 py-20 lg:py-24">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold text-[#0F766E] mb-3">Advisory & Placement</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1E36] leading-tight">
              Structured manpower services built for clinical governance
            </h2>
            <p className="mt-4 text-sm text-slate-600 leading-relaxed">
              Every placement passes license verification, specialty competency review, and direct
              hiring-manager coordination before onboarding.
            </p>
            <div className="mt-8 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
              <img
                src="/src/assets/images/hospital_consulting.jpg"
                alt="Hospital directors reviewing clinical workforce staffing plans with a consultant"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 divide-y divide-slate-200 border-t border-b border-slate-200">
            {SERVICES.map((service) => (
              <div key={service.number} className="py-7 grid sm:grid-cols-12 gap-4 items-start">
                <span className="sm:col-span-2 font-mono text-sm font-semibold text-[#0F766E] tabular-nums pt-0.5">
                  {service.number}.
                </span>
                <div className="sm:col-span-10 space-y-2">
                  <h3 className="font-display text-lg font-semibold text-[#0B1E36]">
                    {service.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{service.outcome}</p>
                  <p className="text-xs text-slate-500 pt-1">{service.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dual Platform Portals Split */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-[1240px] mx-auto px-6 py-20 lg:py-24">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold text-[#0F766E] mb-3">Interactive Recruitment Platform</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1E36]">
              Dedicated portals for employers and clinicians
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <article className="border border-slate-200 rounded-lg overflow-hidden bg-[#F8FAFC] flex flex-col">
              <div className="aspect-[4/3] bg-slate-200 overflow-hidden">
                <img
                  src="/src/assets/images/surgical_specialists.jpg"
                  alt="Surgeons and theatre nurse conferring outside an operating suite"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-7 flex flex-col flex-1">
                <h3 className="font-display text-xl font-bold text-[#0B1E36]">
                  For Hospitals & Healthcare Employers
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed flex-1">
                  Register your facility, publish medical vacancies for admin approval, review
                  incoming applications, download verified CVs, and manage interview stages.
                </p>
                <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('employer', 'register')}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1E36] rounded-md hover:bg-[#132C4D] transition-colors"
                  >
                    Register Organization
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('employer', 'login')}
                    className="px-4 py-2 text-xs font-semibold text-[#0B1E36] border border-slate-300 rounded-md hover:bg-white transition-colors"
                  >
                    Employer Sign In
                  </button>
                </div>
              </div>
            </article>

            <article className="border border-slate-200 rounded-lg overflow-hidden bg-[#F8FAFC] flex flex-col">
              <div className="aspect-[4/3] bg-slate-200 overflow-hidden">
                <img
                  src="/src/assets/images/nursing_excellence.jpg"
                  alt="Senior charge nurse reviewing shift records on a tablet in a sunlit ward"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-7 flex flex-col flex-1">
                <h3 className="font-display text-xl font-bold text-[#0B1E36]">
                  For Medical Professionals
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed flex-1">
                  Register your specialty profile and license credentials, upload your CV once,
                  apply to active roles in minutes, and track review statuses in real time.
                </p>
                <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('professional', 'register')}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] transition-colors"
                  >
                    Register as Clinician
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('professional', 'login')}
                    className="px-4 py-2 text-xs font-semibold text-[#0B1E36] border border-slate-300 rounded-md hover:bg-white transition-colors"
                  >
                    Professional Sign In
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Latest Live Vacancies Preview */}
      <section className="max-w-[1240px] mx-auto px-6 py-20 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#0F766E] mb-2">Open Positions</p>
            <h2 className="font-display text-3xl font-bold text-[#0B1E36]">
              Active clinical vacancies
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('vacancies')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:text-[#115E59] whitespace-nowrap"
          >
            View all vacancies
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {featuredJobs.length === 0 ? (
          <div className="border border-slate-200 bg-white rounded-lg p-10 text-center">
            <FileText className="w-6 h-6 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-900">
              No active vacancies published yet
            </p>
            <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
              Registered healthcare employers can post new roles for approval, or the platform
              administrator can publish sample vacancies from the Admin Dashboard.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 border-t border-b border-slate-200 bg-white rounded-lg px-6">
            {featuredJobs.slice(0, 4).map((job) => (
              <div
                key={job.id}
                className="py-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectJob(job)}
                    className="font-display text-base font-semibold text-[#0B1E36] hover:text-[#0F766E] text-left transition-colors"
                  >
                    {job.title}
                  </button>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                    <span>{job.employerName}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span>{job.specialty}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {job.location}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span>{job.contractType}</span>
                  </div>
                </div>
                <div className="flex items-center gap-5 shrink-0">
                  <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
                    {job.salaryRange || 'Competitive'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectJob(job)}
                    className="px-4 py-2 text-xs font-semibold text-[#0B1E36] border border-slate-300 rounded-md hover:border-[#0F766E] hover:text-[#0F766E] transition-colors whitespace-nowrap"
                  >
                    Review & Apply
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Interactive Consultation Inquiry Section */}
      <section id="contact" className="bg-white border-t border-slate-200">
        <div className="max-w-[1240px] mx-auto px-6 py-20 lg:py-24 grid lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-semibold text-[#0F766E]">Consultancy Desk</p>
            <h2 className="font-display text-3xl font-bold text-[#0B1E36] leading-tight">
              Request a staffing briefing or career placement review
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Submit your department vacancy forecast, urgent locum request, or international
              licensing question. Inquiries route directly to the agency Administrator Dashboard for
              follow-up within one business day.
            </p>
            <div className="pt-4 border-t border-slate-200 space-y-2 text-xs text-slate-600">
              <p>
                <span className="font-semibold text-slate-900">Placement Desk:</span>{' '}
                placements@medicalmanpower.agency
              </p>
              <p>
                <span className="font-semibold text-slate-900">Employer Advisory:</span>{' '}
                +44 (0) 20 7946 0820
              </p>
              <p>
                <span className="font-semibold text-slate-900">Hours:</span>{' '}
                Monday – Friday, 08:00 – 18:00 GMT
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            {formSubmitted ? (
              <div className="border border-emerald-200 bg-emerald-50 rounded-lg p-8 space-y-3">
                <div className="flex items-center gap-2 text-emerald-800">
                  <CheckCircle2 className="w-5 h-5" />
                  <h3 className="font-display text-lg font-semibold">Inquiry received</h3>
                </div>
                <p className="text-sm text-emerald-900/90 leading-relaxed">
                  Thank you for contacting Medical Manpower Consultancy Agency. Our staffing desk has
                  logged your request and will respond shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setFormSubmitted(false)}
                  className="text-xs font-semibold text-emerald-900 underline pt-1"
                >
                  Submit another inquiry
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleInquirySubmit}
                className="border border-slate-200 bg-[#F8FAFC] rounded-lg p-7 space-y-4"
              >
                {formError && (
                  <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
                    {formError}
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
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Dr. David Kimani"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Email Address *
                    </label>
                    <input
                      required
                      type="email"
                      maxLength={LIMITS.emailMax}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="director@hospital.org"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Hospital / Organization
                    </label>
                    <input
                      maxLength={LIMITS.orgNameMax}
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Organization name"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                    <input
                      maxLength={LIMITS.phoneMax}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+254 / +44 / +1"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Service Needed
                  </label>
                  <select
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value as ServiceType)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                  >
                    {SERVICE_TYPES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Project or Staffing Brief *
                  </label>
                  <textarea
                    required
                    rows={4}
                    maxLength={LIMITS.messageMax}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share required specialties, headcount, location, and target start timeline..."
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] disabled:opacity-60 transition-colors"
                  >
                    {submitting ? 'Sending Brief...' : 'Send Consultancy Inquiry'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
