import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  AgencyInquiry,
  ApplicationCV,
  ApplicationStatus,
  AvailabilityOption,
  CandidateCV,
  ContractType,
  EmployerProfile,
  FacilityType,
  InquiryStatus,
  JobApplication,
  JobStatus,
  JobVacancy,
  ProfessionalProfile,
  ServiceType,
  UserAccount,
  VerificationStatus,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';
import { clampStr, createSafeId, LIMITS } from './validation';

// --- Account & Auth Reads ---
export async function checkIsDelegatedAdmin(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function getUserAccount(uid: string): Promise<UserAccount | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserAccount) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getEmployerProfile(uid: string): Promise<EmployerProfile | null> {
  const path = `employers/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'employers', uid));
    return snap.exists() ? (snap.data() as EmployerProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getProfessionalProfile(uid: string): Promise<ProfessionalProfile | null> {
  const path = `professionals/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'professionals', uid));
    return snap.exists() ? (snap.data() as ProfessionalProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getCandidateCV(uid: string): Promise<CandidateCV | null> {
  const path = `users/${uid}/cv/current`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'cv', 'current'));
    return snap.exists() ? (snap.data() as CandidateCV) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getApplicationCV(applicationId: string): Promise<ApplicationCV | null> {
  const path = `applications/${applicationId}/attachment/cv`;
  try {
    const snap = await getDoc(doc(db, 'applications', applicationId, 'attachment', 'cv'));
    return snap.exists() ? (snap.data() as ApplicationCV) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// --- Registration Writes (Atomic Batches) ---
export interface EmployerRegistrationInput {
  uid: string;
  email: string;
  organizationName: string;
  facilityType: FacilityType;
  accreditationNumber: string;
  contactName: string;
  phone: string;
  city: string;
  country: string;
  website: string;
  description: string;
}

export async function registerEmployerAccount(input: EmployerRegistrationInput): Promise<void> {
  const path = `employers/${input.uid}`;
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(doc(db, 'users', input.uid), {
      uid: input.uid,
      role: 'employer',
      displayName: clampStr(input.organizationName, LIMITS.displayNameMax),
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'users', input.uid, 'private', 'info'), {
      uid: input.uid,
      email: clampStr(input.email, LIMITS.emailMax),
      phone: clampStr(input.phone, LIMITS.phoneMax),
      city: clampStr(input.city, LIMITS.cityMax),
      country: clampStr(input.country, LIMITS.countryMax),
      updatedAt: now,
    });

    batch.set(doc(db, 'employers', input.uid), {
      uid: input.uid,
      organizationName: clampStr(input.organizationName, LIMITS.orgNameMax),
      facilityType: input.facilityType,
      accreditationNumber: clampStr(input.accreditationNumber, LIMITS.licenseMax),
      contactName: clampStr(input.contactName, LIMITS.displayNameMax),
      contactEmail: clampStr(input.email, LIMITS.emailMax),
      phone: clampStr(input.phone, LIMITS.phoneMax),
      city: clampStr(input.city, LIMITS.cityMax),
      country: clampStr(input.country, LIMITS.countryMax),
      website: clampStr(input.website, LIMITS.websiteMax),
      description: clampStr(input.description, LIMITS.bioMax),
      verificationStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface ProfessionalRegistrationInput {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  specialty: string;
  roleTitle: string;
  licenseNumber: string;
  yearsExperience: number;
  location: string;
  availability: AvailabilityOption;
  bio: string;
  cvPayload?: {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    contentBase64: string;
    summary?: string;
  } | null;
}

export async function registerProfessionalAccount(input: ProfessionalRegistrationInput): Promise<void> {
  const path = `professionals/${input.uid}`;
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(doc(db, 'users', input.uid), {
      uid: input.uid,
      role: 'professional',
      displayName: clampStr(input.fullName, LIMITS.displayNameMax),
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'users', input.uid, 'private', 'info'), {
      uid: input.uid,
      email: clampStr(input.email, LIMITS.emailMax),
      phone: clampStr(input.phone, LIMITS.phoneMax),
      city: clampStr(input.location, LIMITS.cityMax),
      country: '',
      updatedAt: now,
    });

    batch.set(doc(db, 'professionals', input.uid), {
      uid: input.uid,
      fullName: clampStr(input.fullName, LIMITS.displayNameMax),
      email: clampStr(input.email, LIMITS.emailMax),
      phone: clampStr(input.phone, LIMITS.phoneMax),
      specialty: clampStr(input.specialty, LIMITS.specialtyMax),
      roleTitle: clampStr(input.roleTitle, LIMITS.roleTitleMax),
      licenseNumber: clampStr(input.licenseNumber, LIMITS.licenseMax),
      yearsExperience: Math.max(0, Math.min(70, Number(input.yearsExperience) || 0)),
      location: clampStr(input.location, LIMITS.locationMax),
      availability: input.availability,
      bio: clampStr(input.bio, LIMITS.bioMax),
      cvFileName: input.cvPayload ? clampStr(input.cvPayload.fileName, LIMITS.fileNameMax) : '',
      cvSizeBytes: input.cvPayload ? input.cvPayload.sizeBytes : 0,
      hasCv: Boolean(input.cvPayload),
      verificationStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    });

    if (input.cvPayload) {
      batch.set(doc(db, 'users', input.uid, 'cv', 'current'), {
        uid: input.uid,
        fileName: clampStr(input.cvPayload.fileName, LIMITS.fileNameMax),
        mimeType: clampStr(input.cvPayload.mimeType, 120),
        sizeBytes: input.cvPayload.sizeBytes,
        contentBase64: input.cvPayload.contentBase64,
        summary: clampStr(input.cvPayload.summary || '', LIMITS.summaryMax),
        uploadedAt: now,
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateEmployerProfile(
  uid: string,
  updates: Pick<
    EmployerProfile,
    | 'organizationName'
    | 'facilityType'
    | 'accreditationNumber'
    | 'contactName'
    | 'contactEmail'
    | 'phone'
    | 'city'
    | 'country'
    | 'website'
    | 'description'
  >,
): Promise<void> {
  const path = `employers/${uid}`;
  try {
    await updateDoc(doc(db, 'employers', uid), {
      organizationName: clampStr(updates.organizationName, LIMITS.orgNameMax),
      facilityType: updates.facilityType,
      accreditationNumber: clampStr(updates.accreditationNumber, LIMITS.licenseMax),
      contactName: clampStr(updates.contactName, LIMITS.displayNameMax),
      contactEmail: clampStr(updates.contactEmail, LIMITS.emailMax),
      phone: clampStr(updates.phone, LIMITS.phoneMax),
      city: clampStr(updates.city, LIMITS.cityMax),
      country: clampStr(updates.country, LIMITS.countryMax),
      website: clampStr(updates.website, LIMITS.websiteMax),
      description: clampStr(updates.description, LIMITS.bioMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProfessionalProfile(
  uid: string,
  updates: Pick<
    ProfessionalProfile,
    | 'fullName'
    | 'email'
    | 'phone'
    | 'specialty'
    | 'roleTitle'
    | 'licenseNumber'
    | 'yearsExperience'
    | 'location'
    | 'availability'
    | 'bio'
  >,
): Promise<void> {
  const path = `professionals/${uid}`;
  try {
    await updateDoc(doc(db, 'professionals', uid), {
      fullName: clampStr(updates.fullName, LIMITS.displayNameMax),
      email: clampStr(updates.email, LIMITS.emailMax),
      phone: clampStr(updates.phone, LIMITS.phoneMax),
      specialty: clampStr(updates.specialty, LIMITS.specialtyMax),
      roleTitle: clampStr(updates.roleTitle, LIMITS.roleTitleMax),
      licenseNumber: clampStr(updates.licenseNumber, LIMITS.licenseMax),
      yearsExperience: Math.max(0, Math.min(70, Number(updates.yearsExperience) || 0)),
      location: clampStr(updates.location, LIMITS.locationMax),
      availability: updates.availability,
      bio: clampStr(updates.bio, LIMITS.bioMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function uploadCandidateMasterCV(
  uid: string,
  cvPayload: {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    contentBase64: string;
    summary: string;
  },
): Promise<void> {
  const path = `users/${uid}/cv/current`;
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(doc(db, 'users', uid, 'cv', 'current'), {
      uid,
      fileName: clampStr(cvPayload.fileName, LIMITS.fileNameMax),
      mimeType: clampStr(cvPayload.mimeType, 120),
      sizeBytes: cvPayload.sizeBytes,
      contentBase64: cvPayload.contentBase64,
      summary: clampStr(cvPayload.summary, LIMITS.summaryMax),
      uploadedAt: now,
    });

    batch.update(doc(db, 'professionals', uid), {
      cvFileName: clampStr(cvPayload.fileName, LIMITS.fileNameMax),
      cvSizeBytes: cvPayload.sizeBytes,
      hasCv: true,
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Job Vacancies ---
export async function listActiveJobs(): Promise<JobVacancy[]> {
  const path = 'jobs';
  try {
    const q = query(
      collection(db, 'jobs'),
      where('status', '==', 'active'),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as JobVacancy)
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listEmployerJobs(employerUid: string): Promise<JobVacancy[]> {
  const path = 'jobs';
  try {
    const q = query(
      collection(db, 'jobs'),
      where('employerUid', '==', employerUid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as JobVacancy)
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllJobsAdmin(): Promise<JobVacancy[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as JobVacancy);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreateJobInput {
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
  status?: JobStatus;
}

export async function createJobVacancy(input: CreateJobInput): Promise<string> {
  const id = createSafeId('job');
  const path = `jobs/${id}`;
  try {
    const now = serverTimestamp();
    await setDoc(doc(db, 'jobs', id), {
      id,
      employerUid: input.employerUid,
      employerName: clampStr(input.employerName, LIMITS.orgNameMax),
      facilityType: clampStr(input.facilityType, 80),
      title: clampStr(input.title, LIMITS.jobTitleMax),
      specialty: clampStr(input.specialty, LIMITS.specialtyMax),
      department: clampStr(input.department, LIMITS.departmentMax),
      location: clampStr(input.location, LIMITS.locationMax),
      contractType: input.contractType,
      shiftPattern: clampStr(input.shiftPattern, LIMITS.shiftMax),
      salaryRange: clampStr(input.salaryRange, LIMITS.salaryMax),
      experienceRequired: clampStr(input.experienceRequired, LIMITS.experienceReqMax),
      qualifications: clampStr(input.qualifications, LIMITS.qualificationsMax),
      description: clampStr(input.description, LIMITS.jobDescMax),
      deadline: clampStr(input.deadline, 32),
      status: input.status ?? 'pending',
      createdAt: now,
      updatedAt: now,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateJobStatus(jobId: string, status: JobStatus): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteJobVacancy(jobId: string): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await deleteDoc(doc(db, 'jobs', jobId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Job Applications ---
export interface SubmitApplicationInput {
  job: JobVacancy;
  applicantUid: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  specialty: string;
  licenseNumber: string;
  yearsExperience: number;
  availability: string;
  coverLetter: string;
  cvPayload?: {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    contentBase64: string;
  } | null;
}

export async function submitJobApplication(input: SubmitApplicationInput): Promise<string> {
  const id = createSafeId('app');
  const path = `applications/${id}`;
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(doc(db, 'applications', id), {
      id,
      jobId: input.job.id,
      jobTitle: clampStr(input.job.title, LIMITS.jobTitleMax),
      employerUid: input.job.employerUid,
      employerName: clampStr(input.job.employerName, LIMITS.orgNameMax),
      applicantUid: input.applicantUid,
      applicantName: clampStr(input.applicantName, LIMITS.displayNameMax),
      applicantEmail: clampStr(input.applicantEmail, LIMITS.emailMax),
      applicantPhone: clampStr(input.applicantPhone, LIMITS.phoneMax),
      specialty: clampStr(input.specialty, LIMITS.specialtyMax),
      licenseNumber: clampStr(input.licenseNumber, LIMITS.licenseMax),
      yearsExperience: Math.max(0, Math.min(70, Number(input.yearsExperience) || 0)),
      availability: clampStr(input.availability, 60),
      coverLetter: clampStr(input.coverLetter, LIMITS.coverLetterMax),
      cvFileName: input.cvPayload ? clampStr(input.cvPayload.fileName, LIMITS.fileNameMax) : '',
      cvMimeType: input.cvPayload ? clampStr(input.cvPayload.mimeType, 120) : '',
      cvSizeBytes: input.cvPayload ? input.cvPayload.sizeBytes : 0,
      hasAttachment: Boolean(input.cvPayload),
      status: 'submitted',
      employerNotes: '',
      createdAt: now,
      updatedAt: now,
    });

    if (input.cvPayload) {
      batch.set(doc(db, 'applications', id, 'attachment', 'cv'), {
        applicationId: id,
        applicantUid: input.applicantUid,
        employerUid: input.job.employerUid,
        fileName: clampStr(input.cvPayload.fileName, LIMITS.fileNameMax),
        mimeType: clampStr(input.cvPayload.mimeType, 120),
        sizeBytes: input.cvPayload.sizeBytes,
        contentBase64: input.cvPayload.contentBase64,
        createdAt: now,
      });
    }

    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listApplicantApplications(applicantUid: string): Promise<JobApplication[]> {
  const path = 'applications';
  try {
    const q = query(
      collection(db, 'applications'),
      where('applicantUid', '==', applicantUid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as JobApplication)
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listEmployerApplications(employerUid: string): Promise<JobApplication[]> {
  const path = 'applications';
  try {
    const q = query(
      collection(db, 'applications'),
      where('employerUid', '==', employerUid),
      limit(80),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as JobApplication)
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllApplicationsAdmin(): Promise<JobApplication[]> {
  const path = 'applications';
  try {
    const q = query(collection(db, 'applications'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as JobApplication);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateApplicationReview(
  applicationId: string,
  status: ApplicationStatus,
  employerNotes: string,
): Promise<void> {
  const path = `applications/${applicationId}`;
  try {
    await updateDoc(doc(db, 'applications', applicationId), {
      status,
      employerNotes: clampStr(employerNotes, LIMITS.notesMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Admin Directory Management ---
export async function listAllEmployersAdmin(): Promise<EmployerProfile[]> {
  const path = 'employers';
  try {
    const q = query(collection(db, 'employers'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EmployerProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllProfessionalsAdmin(): Promise<ProfessionalProfile[]> {
  const path = 'professionals';
  try {
    const q = query(collection(db, 'professionals'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ProfessionalProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateEmployerVerification(
  employerUid: string,
  verificationStatus: VerificationStatus,
): Promise<void> {
  const path = `employers/${employerUid}`;
  try {
    await updateDoc(doc(db, 'employers', employerUid), {
      verificationStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProfessionalVerification(
  professionalUid: string,
  verificationStatus: VerificationStatus,
): Promise<void> {
  const path = `professionals/${professionalUid}`;
  try {
    await updateDoc(doc(db, 'professionals', professionalUid), {
      verificationStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Inquiries ---
export interface CreateInquiryInput {
  name: string;
  email: string;
  organization: string;
  phone: string;
  serviceType: ServiceType;
  message: string;
}

export async function submitAgencyInquiry(input: CreateInquiryInput): Promise<string> {
  const id = createSafeId('inq');
  const path = `inquiries/${id}`;
  try {
    const now = serverTimestamp();
    await setDoc(doc(db, 'inquiries', id), {
      id,
      name: clampStr(input.name, LIMITS.displayNameMax),
      email: clampStr(input.email, LIMITS.emailMax),
      organization: clampStr(input.organization, LIMITS.orgNameMax),
      phone: clampStr(input.phone, LIMITS.phoneMax),
      serviceType: input.serviceType,
      message: clampStr(input.message, LIMITS.messageMax),
      status: 'new',
      createdAt: now,
      updatedAt: now,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listAllInquiriesAdmin(): Promise<AgencyInquiry[]> {
  const path = 'inquiries';
  try {
    const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AgencyInquiry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateInquiryStatus(inquiryId: string, status: InquiryStatus): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Explicit Admin Sample Seeding (<= 6 vacancies, triggered only by user click) ---
export async function seedSampleVacancies(adminUid: string): Promise<number> {
  const samples: Array<Omit<CreateJobInput, 'employerUid' | 'status'>> = [
    {
      employerName: 'St. Jude Regional Medical Centre',
      facilityType: 'Hospital',
      title: 'Consultant Emergency Physician',
      specialty: 'Emergency Medicine',
      department: 'Accident & Emergency',
      location: 'Nairobi, Kenya',
      contractType: 'Full-Time',
      shiftPattern: 'Rotating 12-hour shifts',
      salaryRange: '$95,000 – $128,000 / yr',
      experienceRequired: '5+ years post-residency',
      qualifications: 'MBChB/MD, board certification or fellowship in Emergency Medicine, valid ACLS/ATLS, active national medical council license.',
      description: 'Lead acute trauma and emergency resuscitation teams in a 420-bed tertiary referral hospital. Collaborate with critical care, cardiology, and surgical services while mentoring junior medical officers and directing quality improvement protocols.',
      deadline: '2027-02-28',
    },
    {
      employerName: 'Harbourview Cardiac Institute',
      facilityType: 'Specialist Clinic',
      title: 'Senior ICU Registered Nurse',
      specialty: 'Critical Care & ICU Nursing',
      department: 'Cardiothoracic Intensive Care',
      location: 'London, United Kingdom',
      contractType: 'Full-Time',
      shiftPattern: '3 × 12-hour days/week',
      salaryRange: '£48,000 – £56,500 / yr',
      experienceRequired: '3+ years adult ICU',
      qualifications: 'BSN/RN with active NMC registration (or eligible for OSCE), CCRN preferred, invasive hemodynamic monitoring and ventilator competency.',
      description: 'Deliver specialist bedside nursing for post-operative cardiac surgery and acute heart failure patients inside a 24-bed monitored unit. Supported by structured clinical education, relocation sponsorship, and clear career progression to Band 7.',
      deadline: '2027-02-15',
    },
    {
      employerName: 'Northbridge Diagnostic Partners',
      facilityType: 'Diagnostic Center',
      title: 'Consultant Interventional Radiologist',
      specialty: 'Radiology & Imaging',
      department: 'Diagnostic & Interventional Imaging',
      location: 'Dubai, UAE',
      contractType: 'Contract',
      shiftPattern: 'Sunday – Thursday, on-call rotation',
      salaryRange: '$180,000 – $225,000 tax-free',
      experienceRequired: '6+ years sub-specialty',
      qualifications: 'FRCR, ABR, or equivalent board certification; DHA eligibility letter; proven proficiency in image-guided vascular and oncology procedures.',
      description: 'Join a modern multi-modality imaging hub equipped with 3T MRI, dual-source CT, and hybrid angiography suites. Responsibilities encompass diagnostic reporting, multidisciplinary tumor boards, and minimally invasive vascular interventions.',
      deadline: '2027-03-10',
    },
    {
      employerName: 'Mercy General Teaching Hospital',
      facilityType: 'Hospital',
      title: 'Locum Anesthesiologist (Surgical Suite)',
      specialty: 'Anesthesiology',
      department: 'Perioperative Services',
      location: 'Toronto, Canada',
      contractType: 'Locum Tenens',
      shiftPattern: '4-week renewable block',
      salaryRange: '$2,100 / day',
      experienceRequired: '4+ years independent practice',
      qualifications: 'FRCPC or equivalent anesthesia certification, active provincial registration, clean malpractice history, and obstetric anesthesia readiness.',
      description: 'Provide flexible locum perioperative coverage across eight main operating theatres covering orthopedic, general, ENT, and emergency obstetric surgeries. Accommodation and travel stipend are included for out-of-province specialists.',
      deadline: '2027-01-31',
    },
    {
      employerName: 'Lakeside Maternal & Children Hospital',
      facilityType: 'Hospital',
      title: 'Pediatric & NICU Medical Officer',
      specialty: 'Pediatrics & Neonatology',
      department: 'Neonatal Intensive Care',
      location: 'Kampala, Uganda',
      contractType: 'Full-Time',
      shiftPattern: 'Day duty with shared weekend call',
      salaryRange: '$54,000 – $72,000 / yr',
      experienceRequired: '2+ years pediatrics',
      qualifications: 'MBChB plus MMed Pediatrics (or equivalent residency), current NRP certification, and experience managing premature neonatal ventilation.',
      description: 'Care for critically ill newborns and pediatric inpatients inside a dedicated regional referral center. Lead daily rounds, coordinate maternal-fetal transfers, and support nurse-led neonatal stabilization training.',
      deadline: '2027-02-20',
    },
    {
      employerName: 'Crestline Healthcare Group',
      facilityType: 'Hospital',
      title: 'Lead Clinical Pharmacist',
      specialty: 'Clinical Pharmacy',
      department: 'Inpatient Pharmacy & Stewardship',
      location: 'Dublin, Ireland',
      contractType: 'Full-Time',
      shiftPattern: 'Monday – Friday, 08:30 – 17:00',
      salaryRange: '€74,000 – €88,000 / yr',
      experienceRequired: '5+ years hospital pharmacy',
      qualifications: 'MPharm with PSI registration, postgraduate diploma in clinical pharmacy, and antimicrobial stewardship leadership experience.',
      description: 'Direct medication safety, oncology reconstitution oversight, and multidisciplinary antimicrobial stewardship across three acute inpatient sites. Partner with medical directors to standardize formulary protocols and electronic prescribing workflows.',
      deadline: '2027-03-05',
    },
  ];

  const batch = writeBatch(db);
  const now = serverTimestamp();

  samples.forEach((sample, idx) => {
    const id = `seed_job_${idx + 1}`;
    batch.set(doc(db, 'jobs', id), {
      id,
      employerUid: adminUid,
      employerName: sample.employerName,
      facilityType: sample.facilityType,
      title: sample.title,
      specialty: sample.specialty,
      department: sample.department,
      location: sample.location,
      contractType: sample.contractType,
      shiftPattern: sample.shiftPattern,
      salaryRange: sample.salaryRange,
      experienceRequired: sample.experienceRequired,
      qualifications: sample.qualifications,
      description: sample.description,
      deadline: sample.deadline,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });
  });

  await batch.commit();
  return samples.length;
}
