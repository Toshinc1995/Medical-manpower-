import { Timestamp } from 'firebase/firestore';

export type UserRole = 'employer' | 'professional';
export type AccountStatus = 'active' | 'pending' | 'suspended';
export type VerificationStatus = 'pending' | 'verified' | 'suspended';
export type JobStatus = 'pending' | 'active' | 'closed' | 'rejected';
export type ApplicationStatus =
  | 'submitted'
  | 'under_review'
  | 'shortlisted'
  | 'interview'
  | 'offered'
  | 'rejected';
export type InquiryStatus = 'new' | 'contacted' | 'resolved';

export type FacilityType =
  | 'Hospital'
  | 'Specialist Clinic'
  | 'Diagnostic Center'
  | 'Nursing & Care Home'
  | 'Telehealth Network'
  | 'Pharmaceutical & Research';

export type ContractType =
  | 'Full-Time'
  | 'Part-Time'
  | 'Locum Tenens'
  | 'Contract'
  | 'Travel Assignment';

export type AvailabilityOption =
  | 'Immediate'
  | 'Within 2 Weeks'
  | 'Within 30 Days'
  | 'Open to Offers';

export type ServiceType =
  | 'Permanent Physician Placement'
  | 'Nursing & Critical Care Staffing'
  | 'Locum Tenens Coverage'
  | 'Hospital Workforce Advisory'
  | 'International Credentialing'
  | 'Career Placement Inquiry';

export interface UserAccount {
  uid: string;
  role: UserRole;
  displayName: string;
  status: AccountStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface EmployerProfile {
  uid: string;
  organizationName: string;
  facilityType: FacilityType;
  accreditationNumber: string;
  contactName: string;
  contactEmail: string;
  phone: string;
  city: string;
  country: string;
  website: string;
  description: string;
  verificationStatus: VerificationStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ProfessionalProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  specialty: string;
  roleTitle: string;
  licenseNumber: string;
  yearsExperience: number;
  location: string;
  availability: AvailabilityOption;
  bio: string;
  cvFileName: string;
  cvSizeBytes: number;
  hasCv: boolean;
  verificationStatus: VerificationStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CandidateCV {
  uid: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  contentBase64: string;
  summary: string;
  uploadedAt: Timestamp;
}

export interface JobVacancy {
  id: string;
  employerUid: string;
  employerName: string;
  facilityType: string;
  title: string;
  specialty: string;
  department: string;
  location: string;
  contractType: ContractType;
  shiftPattern: string;
  salaryRange: string;
  experienceRequired: string;
  qualifications: string;
  description: string;
  deadline: string;
  status: JobStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  employerUid: string;
  employerName: string;
  applicantUid: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  specialty: string;
  licenseNumber: string;
  yearsExperience: number;
  availability: string;
  coverLetter: string;
  cvFileName: string;
  cvMimeType: string;
  cvSizeBytes: number;
  hasAttachment: boolean;
  status: ApplicationStatus;
  employerNotes: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ApplicationCV {
  applicationId: string;
  applicantUid: string;
  employerUid: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  contentBase64: string;
  createdAt: Timestamp;
}

export interface AgencyInquiry {
  id: string;
  name: string;
  email: string;
  organization: string;
  phone: string;
  serviceType: ServiceType;
  message: string;
  status: InquiryStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type AppView =
  | 'home'
  | 'vacancies'
  | 'employer-portal'
  | 'professional-portal'
  | 'admin-dashboard';

export type AuthModalMode =
  | null
  | {
      role: UserRole;
      intent: 'login' | 'register';
    };
