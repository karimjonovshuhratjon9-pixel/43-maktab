import { SchoolScheduleConfig } from '../utils/scheduleCalculator.ts';

export type UserRole = 'super_admin' | 'admin' | 'teacher' | 'student';
export type UserStatus = 'active' | 'suspended';

export function normalizeRole(raw?: string | null): UserRole {
  const value = String(raw || '').trim().toLowerCase();
  if (value === 'super_admin' || value === 'superadmin') return 'super_admin';
  if (value === 'admin') return 'admin';
  if (value === 'teacher') return 'teacher';
  return 'student';
}

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  role: UserRole;
  status?: UserStatus;
  fullName: string;
  className?: string;
  subject?: string;
  phone?: string;
  email?: string;
  bio?: string;
  avatarUrl?: string;
  preferences?: {
    compactSidebar?: boolean;
    notificationsEnabled?: boolean;
  };
  createdAt: string;
}

export interface StudentRecord {
  id: string;
  profileId?: string;
  fullName: string;
  className: string;
  studentCode?: string;
  parentPhone?: string;
  status: 'active' | 'inactive' | 'transferred';
  createdAt: string;
}

export interface TeacherClassAssignment {
  id: string;
  teacherId: string;
  className: string;
  subject?: string;
  isHomeroom?: boolean;
  assignedBy?: string;
  createdAt: string;
}

export type AttendanceStatus = 'present' | 'excused' | 'unexcused' | 'late';

export interface AttendanceSession {
  id: string;
  className: string;
  sessionDate: string;
  lessonNumber: number;
  subject?: string;
  teacherId: string;
  teacherName: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  studentName: string;
  className: string;
  sessionDate: string;
  lessonNumber: number;
  status: AttendanceStatus;
  note?: string;
  markedBy: string;
  markedByName: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorUsername: string;
  actorRole: UserRole | 'system';
  action: string;
  entityType: string;
  entityId?: string;
  details: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface BootstrapState {
  isBootstrapped: boolean;
  bootstrappedUserId?: string;
  bootstrappedUsername?: string;
  bootstrappedAt?: string;
}

export interface SystemSettings {
  attendanceEditWindowHours: number;
  allowTeacherReportEditPendingOnly: boolean;
  smartAttendanceEnabled: boolean;
  academicYear: string;
  currentTerm: number;
  updatedAt: string;
  updatedBy?: string;
}

export interface SchoolInfo {
  name: string;
  fullName: string;
  address: string;
  creator: string;
  phone?: string;
  email?: string;
  telegramChannel?: string;
  scheduleConfig: SchoolScheduleConfig;
}

export interface LeadershipPerson {
  id: string;
  role: string;
  fullName: string;
  bio?: string;
  phone?: string;
  email?: string;
  imageUrl?: string;
}

export interface Teacher {
  id: string;
  fullName: string;
  subject: string;
  roleTitle?: string;
  experienceYears?: number;
  bio?: string;
  phone?: string;
  email?: string;
  imageUrl?: string;
  isFeatured?: boolean;
}

export interface SchoolClass {
  id: string;
  name: string; // e.g. '1A', '1B', '1D', ..., '8A', ..., '11A'
  grade: number;
  shift?: number;
  room?: string;
  classTeacher?: string;
}

export type WeekDay = 'Du' | 'Se' | 'Ch' | 'Pa' | 'Ju' | 'Sh';

export interface ScheduleItem {
  id: string;
  classId: string;
  className: string;
  day: WeekDay;
  period: number; // 1 to 7
  startTime: string;
  endTime: string;
  subject: string;
  teacherName?: string;
  room?: string;
  scheduleVersionId: string;
}

export interface ScheduleVersion {
  id: string;
  title: string;
  academicYear: string;
  term: number;
  isActive: boolean;
  createdAt: string;
  uploadedBy?: string;
  fileName?: string;
}

export interface NewsArticle {
  id: string;
  slug: string;
  title: string;
  summary?: string;
  content: string;
  coverImage?: string;
  category?: string;
  author?: string;
  isPublished: boolean;
  views?: number;
  publishedAt: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category?: string;
  targetAudience?: 'all' | 'students' | 'parents' | 'teachers';
  isPinned: boolean;
  isActive: boolean;
  expiryDate?: string;
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  imageUrl: string;
  category?: string;
  description?: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  fullName: string;
  phone?: string;
  email?: string;
  subject?: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AdminActivityLog {
  id: string;
  adminUsername: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface SchoolAchievement {
  id: string;
  fullName: string;
  studentName?: string;
  title: string;
  contest?: string;
  place: string;
  year: number;
  className?: string;
  category?: string;
  imageUrl: string;
  achievementDetails: string;
  description?: string;
  isVisible: boolean;
  order: number;
  createdAt: string;
}

export interface SchoolVideo {
  id: string;
  title: string;
  description: string;
  videoType: 'upload' | 'instagram';
  videoUrl: string;
  thumbnailUrl?: string;
  instagramUrl?: string;
  duration?: string;
  isVisible: boolean;
  order: number;
  createdAt: string;
}

// --- Digital Ecosystem Modules ---

export type EventCategory = 'IT' | 'AI' | 'Zakovat' | 'Ta\'lim' | 'Sport' | 'Maktab tadbirlari' | 'Boshqa';

export interface SchoolEvent {
  id: string;
  title: string;
  description: string;
  eventDate: string; // YYYY-MM-DD
  startTime: string;
  endTime?: string;
  location: string;
  category: EventCategory | string;
  imageUrl?: string;
  maxParticipants?: number;
  createdAt: string;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  userId: string;
  username: string;
  fullName: string;
  className?: string;
  createdAt: string;
}

export type SmartReportCategory = 'IT' | 'Internet' | 'Texnik qurilmalar' | 'Maktab infratuzilmasi' | 'Boshqa';
export type SmartReportStatus = 'Yuborildi' | 'Ko\'rib chiqilmoqda' | 'Jarayonda' | 'Hal qilindi' | 'Rad etildi';

export interface SmartReportHistoryEntry {
  status: SmartReportStatus;
  note?: string;
  changedBy: string;
  changedAt: string;
}

export interface SmartReport {
  id: string;
  userId: string;
  authorName: string;
  authorUsername: string;
  authorRole?: UserRole;
  className?: string;
  title: string;
  description: string;
  category: SmartReportCategory;
  location: string;
  imageUrl?: string;
  status: SmartReportStatus;
  adminComment?: string;
  statusHistory: SmartReportHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export type LibraryCategory =
  | 'IT'
  | 'AI'
  | 'Dasturlash'
  | 'Informatika'
  | 'Fanlar'
  | 'Elektron kitoblar'
  | 'Video darslar'
  | 'Qo\'llanmalar';

export type LibraryResourceType = 'PDF' | 'Video' | 'Maqola' | 'Qo\'llanma' | 'Taqdimot';

export interface LibraryResource {
  id: string;
  title: string;
  description: string;
  category: LibraryCategory;
  resourceType: LibraryResourceType;
  author: string;
  fileUrl?: string;
  externalUrl?: string;
  previewText?: string;
  fileSize?: string;
  downloads: number;
  createdAt: string;
}

export type VoiceCategory = 'IT' | 'Ta\'lim' | 'Maktab infratuzilmasi' | 'Tadbirlar' | 'Innovatsiya' | 'Boshqa';
export type VoiceStatus = 'Yangi' | 'Ko\'rib chiqilmoqda' | 'Qabul qilindi' | 'Amalga oshirilmoqda' | 'Yakunlandi' | 'Rad etildi';

export interface StudentVoiceProposal {
  id: string;
  userId: string;
  authorName: string;
  className?: string;
  title: string;
  description: string;
  category: VoiceCategory;
  status: VoiceStatus;
  adminResponse?: string;
  voterIds: string[];
  isModeratedHidden?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DigitalReportType = "Ta'lim faoliyati" | 'Maktab hayoti' | 'Tadbirlar' | 'Digital initiatives' | 'IT faoliyati' | 'AI faoliyati';
export type DigitalReportPeriod = 'Oylik' | 'Choraklik';
export type DigitalReportStatus = 'published' | 'draft' | 'archived';

export interface DigitalReport {
  id: string;
  title: string;
  reportType: DigitalReportType;
  periodType: DigitalReportPeriod;
  periodLabel: string;
  summary: string;
  activities: string[];
  achievements: string[];
  challenges: string[];
  nextSteps: string[];
  supportingUrl?: string;
  status: DigitalReportStatus;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export type NotificationType = 'event' | 'report' | 'voice' | 'announcement' | 'library';

export interface EcosystemNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  linkModule?: string;
  targetUserId?: string; // undefined => visible to all authenticated users
  readByUserIds: string[];
  createdAt: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface AiConversation {
  id: string;
  userId: string;
  title: string;
  messages: AiChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface AiUsageStats {
  totalQueries: number;
  lastQueryAt?: string;
}

export interface DatabaseSchema {
  school: SchoolInfo;
  leadership: LeadershipPerson[];
  users: User[];
  teachers: Teacher[];
  classes: SchoolClass[];
  students: StudentRecord[];
  teacherClasses: TeacherClassAssignment[];
  attendanceSessions: AttendanceSession[];
  attendanceRecords: AttendanceRecord[];
  auditLogs: AuditLogEntry[];
  bootstrapState: BootstrapState;
  systemSettings: SystemSettings;
  schedules: ScheduleItem[];
  scheduleVersions: ScheduleVersion[];
  news: NewsArticle[];
  announcements: Announcement[];
  gallery: GalleryItem[];
  achievements: SchoolAchievement[];
  videos: SchoolVideo[];
  messages: ContactMessage[];
  activityLogs: AdminActivityLog[];
  // Digital Ecosystem tables
  events: SchoolEvent[];
  eventRegistrations: EventRegistration[];
  smartReports: SmartReport[];
  libraryResources: LibraryResource[];
  studentVoice: StudentVoiceProposal[];
  digitalReports: DigitalReport[];
  notifications: EcosystemNotification[];
  aiConversations: AiConversation[];
  aiUsageStats: AiUsageStats;
}
