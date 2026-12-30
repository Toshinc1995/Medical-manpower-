import type {
  ApplicationStatus,
  InquiryStatus,
  JobStatus,
  VerificationStatus,
} from '../types';

type AnyStatus = VerificationStatus | JobStatus | ApplicationStatus | InquiryStatus;

const STATUS_MAP: Record<AnyStatus, { label: string; colorClass: string }> = {
  pending: { label: 'Pending Review', colorClass: 'text-amber-700' },
  verified: { label: 'Verified', colorClass: 'text-emerald-700' },
  suspended: { label: 'Suspended', colorClass: 'text-red-700' },
  active: { label: 'Active', colorClass: 'text-emerald-700' },
  closed: { label: 'Closed', colorClass: 'text-slate-600' },
  rejected: { label: 'Rejected', colorClass: 'text-red-700' },
  submitted: { label: 'Submitted', colorClass: 'text-slate-700' },
  under_review: { label: 'Under Review', colorClass: 'text-amber-700' },
  shortlisted: { label: 'Shortlisted', colorClass: 'text-blue-700' },
  interview: { label: 'Interview', colorClass: 'text-teal-700' },
  offered: { label: 'Offered', colorClass: 'text-emerald-700' },
  new: { label: 'New Inquiry', colorClass: 'text-blue-700' },
  contacted: { label: 'Contacted', colorClass: 'text-amber-700' },
  resolved: { label: 'Resolved', colorClass: 'text-emerald-700' },
};

export function StatusLabel({ status }: { status: AnyStatus }) {
  const entry = STATUS_MAP[status] || { label: status, colorClass: 'text-slate-700' };
  return (
    <span className={`text-xs font-medium whitespace-nowrap ${entry.colorClass}`}>
      {entry.label}
    </span>
  );
}
