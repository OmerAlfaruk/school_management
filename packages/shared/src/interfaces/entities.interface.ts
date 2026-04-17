import { UserRole, AttendanceStatus, PaymentStatus, StudentStatus, AnnouncementPriority, AssetCondition } from '../enums';
import { IAddress, IContactInfo, IPersonalInfo, IEmergencyContact } from './common.interface';

export interface ISchool {
  _id: string;
  name: string;
  code: string;
  address: IAddress;
  contactInfo: IContactInfo;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IBranch {
  _id: string;
  schoolId: string;
  name: string;
  code: string;
  address: IAddress;
  contactInfo: IContactInfo;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUser {
  _id: string;
  branchId?: string;
  email: string;
  role: UserRole;
  profile: IPersonalInfo;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IEnrollmentRecord {
  classId: string;
  branchId: string;
  fromDate: Date;
  toDate?: Date;
  reason?: string;
}

export interface IStudent {
  _id: string;
  branchId: string;
  studentId: string;
  userId?: string;
  classId: string;
  parentIds: string[];
  personalInfo: IPersonalInfo;
  enrollmentHistory: IEnrollmentRecord[];
  status: StudentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface IParent {
  _id: string;
  userId: string;
  studentIds: string[];
  contactInfo: IContactInfo;
  emergencyContacts: IEmergencyContact[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ITeacher {
  _id: string;
  branchId: string;
  userId: string;
  employeeId: string;
  subjectIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IClass {
  _id: string;
  branchId: string;
  name: string;
  section: string;
  academicYear: string;
  classTeacherId?: string;
  capacity: number;
  currentEnrollment: number;
  subjectIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ISubject {
  _id: string;
  name: string;
  code: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAttendance {
  _id: string;
  branchId: string;
  date: Date;
  type: 'student' | 'teacher';
  entityId: string;
  classId?: string;
  status: AttendanceStatus;
  lateTimestamp?: Date;
  markedBy: string;
  correctedBy?: string;
  correctionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IExam {
  _id: string;
  branchId: string;
  classId: string;
  subjectId: string;
  name: string;
  term: string;
  academicYear: string;
  date: Date;
  maxMarks: number;
  passingMarks: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IExamResult {
  _id: string;
  examId: string;
  studentId: string;
  marksObtained: number;
  grade: string;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IFeeCategory {
  name: string;
  amount: number;
  dueDate: Date;
}

export interface IFeeStructure {
  _id: string;
  branchId: string;
  classId: string;
  academicYear: string;
  categories: IFeeCategory[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IFeePayment {
  _id: string;
  studentId: string;
  feeStructureId: string;
  amount: number;
  paidAmount: number;
  discount?: number;
  fine?: number;
  status: PaymentStatus;
  paymentMethod: string;
  transactionId?: string;
  receiptNumber: string;
  dueDate: Date;
  paidDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITimetableSlot {
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';
  period: number;
  startTime: string;
  endTime: string;
  subjectId: string;
  teacherId: string;
}

export interface ITimetable {
  _id: string;
  branchId: string;
  classId: string;
  academicYear: string;
  slots: ITimetableSlot[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IAnnouncement {
  _id: string;
  branchId?: string;
  title: string;
  content: string;
  targetRoles: UserRole[];
  priority: AnnouncementPriority;
  scheduledAt?: Date;
  sentAt?: Date;
  status: 'draft' | 'scheduled' | 'sent';
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IBus {
  _id: string;
  registrationNumber: string;
  capacity: number;
  routeId?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IRouteStop {
  name: string;
  time: string;
  order: number;
}

export interface IRoute {
  _id: string;
  name: string;
  stops: IRouteStop[];
  busId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAsset {
  _id: string;
  branchId: string;
  assetId: string;
  name: string;
  category: string;
  condition: AssetCondition;
  purchaseDate?: Date;
  purchasePrice?: number;
  location: string;
  createdAt: Date;
  updatedAt: Date;
}
