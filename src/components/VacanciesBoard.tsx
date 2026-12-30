import { useMemo, useState } from 'react';
import { MapPin, RefreshCw, Search } from 'lucide-react';
import type { JobVacancy } from '../types';
import { CONTRACT_TYPES, formatTimestamp, SPECIALTIES } from '../lib/validation';

interface VacanciesBoardProps {
  jobs: JobVacancy[];
  loading: boolean;
  onRefresh: () => void;
  onSelectJob: (job: JobVacancy) => void;
}

export function VacanciesBoard({
  jobs,
  loading,
  onRefresh,
  onSelectJob,
}: VacanciesBoardProps) {
  const [searchText, setSearchText] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [contractFilter, setContractFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return jobs.filter((job) => {
      if (specialtyFilter !== 'all' && job.specialty !== specialtyFilter) return false;
      if (contractFilter !== 'all' && job.contractType !== contractFilter) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.employerName.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        job.specialty.toLowerCase().includes(q)
      );
    });
  }, [jobs, searchText, specialtyFilter, contractFilter]);

  return (
    <main className="max-w-[1240px] mx-auto px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold text-[#0F766E] mb-2">Clinical Opportunities</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1E36]">
            Medical Vacancies
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Browse verified roles approved by Medical Manpower Consultancy Agency.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Listings
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="grid md:grid-cols-12 gap-3 bg-white border border-slate-200 rounded-lg p-4">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search role title, hospital, or city..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
          />
        </div>
        <div className="md:col-span-4">
          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            aria-label="Filter by specialty"
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
          >
            <option value="all">All Clinical Specialties</option>
            {SPECIALTIES.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            value={contractFilter}
            onChange={(e) => setContractFilter(e.target.value)}
            aria-label="Filter by contract type"
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#0F766E] focus:outline-none"
          >
            <option value="all">All Contract Types</option>
            {CONTRACT_TYPES.map((ct) => (
              <option key={ct} value={ct}>
                {ct}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span className="font-mono tabular-nums">
          {filtered.length} {filtered.length === 1 ? 'vacancy' : 'vacancies'} matching filters
        </span>
        {(searchText || specialtyFilter !== 'all' || contractFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearchText('');
              setSpecialtyFilter('all');
              setContractFilter('all');
            }}
            className="font-semibold text-[#0F766E] hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Job Listings */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
          <p className="text-sm font-semibold text-slate-900">No vacancies match your search</p>
          <p className="text-xs text-slate-500 mt-1">
            Try clearing filters or check back as employers post newly approved roles.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((job) => (
            <article
              key={job.id}
              className="bg-white border border-slate-200 rounded-lg p-6 hover:border-slate-300 transition-colors"
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="font-medium text-[#0F766E]">{job.specialty}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.contractType}</span>
                    <span aria-hidden="true">·</span>
                    <span>Posted {formatTimestamp(job.createdAt)}</span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#0B1E36]">
                    <button
                      type="button"
                      onClick={() => onSelectJob(job)}
                      className="text-left hover:text-[#0F766E] transition-colors"
                    >
                      {job.title}
                    </button>
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    <span className="font-medium text-slate-800">{job.employerName}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {job.location}
                    </span>
                    {job.shiftPattern && (
                      <>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span>{job.shiftPattern}</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-3xl line-clamp-2 pt-1">
                    {job.description}
                  </p>
                </div>

                <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0 lg:min-w-[180px] pt-2 lg:pt-0">
                  <div className="text-left lg:text-right">
                    <p className="font-mono text-sm font-semibold text-[#0B1E36] tabular-nums">
                      {job.salaryRange || 'Competitive'}
                    </p>
                    {job.deadline && (
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        Closes {job.deadline}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectJob(job)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] transition-colors whitespace-nowrap"
                  >
                    View & Apply
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
