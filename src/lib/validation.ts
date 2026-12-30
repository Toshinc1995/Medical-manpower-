import type {
  AvailabilityOption,
  ContractType,
  FacilityType,
  ServiceType,
} from '../types';

export const ADMIN_EMAIL = 'mutongwawekesamwenya@gmail.com';

// Synchronized directly with firebase-blueprint.json constraints
export const LIMITS = {
  idMax: 128,
  displayNameMin: 2,
  displayNameMax: 120,
  orgNameMin: 2,
  orgNameMax: 160,
  emailMax: 200,
  phoneMax: 40,
  cityMax: 100,
  countryMax: 100,
  websiteMax: 240,
  licenseMax: 80,
  specialtyMax: 100,
  roleTitleMax: 120,
  locationMax: 120,
  bioMax: 1500,
  summaryMax: 1000,
  jobTitleMin: 3,
  jobTitleMax: 160,
  departmentMax: 100,
  shiftMax: 100,
  salaryMax: 100,
  experienceReqMax: 80,
  qualificationsMax: 1200,
  jobDescMin: 20,
  jobDescMax: 4000,
  coverLetterMax: 3000,
  notesMax: 1500,
  messageMin: 10,
  messageMax: 2000,
  fileNameMax: 180,
  maxCvBytes: 512000, // 500 KB raw (~683 KB base64)
  maxCvBase64Len: 700000,
} as const;

export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SPECIALTIES = [
  'Emergency Medicine',
  'Critical Care & ICU Nursing',
  'Cardiology',
  'General Surgery',
  'Anesthesiology',
  'Pediatrics & Neonatology',
  'Internal Medicine',
  'Obstetrics & Gynecology',
  'Radiology & Imaging',
  'Orthopedic Surgery',
  'Neurology',
  'Oncology',
  'Clinical Pharmacy',
  'Medical Laboratory Science',
  'Psychiatry & Mental Health',
  'Primary Care / Family Medicine',
] as const;

export const FACILITY_TYPES: FacilityType[] = [
  'Hospital',
  'Specialist Clinic',
  'Diagnostic Center',
  'Nursing & Care Home',
  'Telehealth Network',
  'Pharmaceutical & Research',
];

export const CONTRACT_TYPES: ContractType[] = [
  'Full-Time',
  'Part-Time',
  'Locum Tenens',
  'Contract',
  'Travel Assignment',
];

export const AVAILABILITY_OPTIONS: AvailabilityOption[] = [
  'Immediate',
  'Within 2 Weeks',
  'Within 30 Days',
  'Open to Offers',
];

export const SERVICE_TYPES: ServiceType[] = [
  'Permanent Physician Placement',
  'Nursing & Critical Care Staffing',
  'Locum Tenens Coverage',
  'Hospital Workforce Advisory',
  'International Credentialing',
  'Career Placement Inquiry',
];

export const ALLOWED_CV_EXTENSIONS = ['.pdf', '.doc', '.docx', '.txt'];

export function createSafeId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 12);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${random}`.slice(0, LIMITS.idMax);
}

export function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function isValidEmail(email: string): boolean {
  return email.trim().length >= 5 && email.trim().length <= LIMITS.emailMax && EMAIL_REGEX.test(email.trim());
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function formatTimestamp(ts?: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  try {
    return ts.toDate().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '—';
  }
}

export async function fileToBase64(file: File): Promise<{
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  contentBase64: string;
}> {
  const lower = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_CV_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    throw new Error('Please upload a PDF, DOC, DOCX, or TXT file.');
  }
  if (file.size <= 0) {
    throw new Error('The selected file appears to be empty.');
  }
  if (file.size > LIMITS.maxCvBytes) {
    throw new Error('CV file must be 500 KB or smaller for direct platform upload.');
  }

  const contentBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });

  if (contentBase64.length > LIMITS.maxCvBase64Len) {
    throw new Error('Encoded CV exceeds the storage limit. Please upload a smaller file.');
  }

  return {
    fileName: clampStr(file.name, LIMITS.fileNameMax),
    mimeType: clampStr(file.type || 'application/octet-stream', 120),
    sizeBytes: file.size,
    contentBase64,
  };
}

export function downloadBase64File(fileName: string, mimeType: string, contentBase64: string): void {
  const byteChars = atob(contentBase64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i += 1) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  const blob = new Blob([new Uint8Array(byteNumbers)], { type: mimeType || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
