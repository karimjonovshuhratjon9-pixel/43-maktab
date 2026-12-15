export type UserRole = 'super_admin' | 'admin' | 'teacher' | 'student';
export type UserStatus = 'active' | 'suspended';

export interface SchoolInfo {
  name: string;
  fullName: string;
  address: string;
  creator: string;
  phone?: string;
  email?: string;
  telegramChannel?: string;
  scheduleConfig?: {
    firstLessonStartTime: string;
    lessonDurationMinutes: number;
    shortBreakMinutes: number;
    longBreakMinutes: number;
    longBreakInterval: number;
    totalPeriods: number;
  };
}

export interface User {
  id: string;
  username: string;
  role: UserRole;
  status?: UserStatus;
  fullName: string;
  className?: string;
  subject?: string;
  email?: string;
  bio?: string;
  phone?: string;
  avatarUrl?: string;
  assignedClasses?: TeacherClassAssignment[];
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
  teacherName?: string;
  teacherUsername?: string;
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
  summary?: {
    total: number;
    present: number;
    excused: number;
    unexcused: number;
    late: number;
  };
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

export interface AttendanceDashboardStats {
  date: string;
  totalClasses: number;
  markedCount: number;
  unmarkedCount: number;
  markedClasses: string[];
  unmarkedClasses: string[];
  todayTotals: { present: number; excused: number; unexcused: number; late: number; total: number };
  overallTotals: { present: number; excused: number; unexcused: number; late: number; total: number };
  attendanceRate: number;
  todaySessionsCount: number;
  totalSessionsCount: number;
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

export interface StudentProfile {
  id: string;
  userId: string;
  studentId: string;
  className: string;
  fullName: string;
  parentPhone?: string;
  address?: string;
}

export interface Teacher {
  id: string;
  fullName: string;
  subject: string;
  roleTitle: string;
  experienceYears: number;
  bio: string;
  imageUrl: string;
  phone?: string;
  email?: string;
  isFeatured?: boolean;
}

export interface SchoolClass {
  id: string;
  name: string;
  grade: number;
  letter: string;
  shift: number;
  room?: string;
  classTeacher?: string;
}

export type WeekDay = 'Du' | 'Se' | 'Ch' | 'Pa' | 'Ju' | 'Sh';

export interface ScheduleItem {
  id: string;
  classId: string;
  className: string;
  day: WeekDay;
  period: number;
  startTime: string;
  endTime: string;
  subject: string;
  teacherName?: string;
  room?: string;
  scheduleVersionId: string;
  status?: 'past' | 'current' | 'upcoming';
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
  summary: string;
  content: string;
  coverImage: string;
  category: string;
  author: string;
  isPublished: boolean;
  views: number;
  publishedAt: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: string;
  isPinned: boolean;
  isActive: boolean;
  targetAudience: 'all' | 'students' | 'parents' | 'teachers';
  expiryDate?: string;
  createdAt: string;
}

export type EventCategory = 'IT' | 'AI' | 'Zakovat' | "Ta'lim" | 'Sport' | 'Maktab tadbirlari' | 'Boshqa';

export interface SchoolEvent {
  id: string;
  title: string;
  description: string;
  eventDate: string;
  startTime: string;
  endTime?: string;
  location: string;
  category: EventCategory | string;
  imageUrl?: string;
  maxParticipants?: number;
  participantsCount?: number;
  isRegistered?: boolean;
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

export interface Achievement {
  id: string;
  studentName: string;
  fullName?: string;
  className: string;
  contest: string;
  title?: string;
  place: string;
  year: number;
  imageUrl: string;
  description: string;
  achievementDetails?: string;
  category?: string;
  isVisible?: boolean;
  order?: number;
  createdAt: string;
}

export type SchoolAchievement = Achievement;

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

export interface GalleryItem {
  id: string;
  title: string;
  category: 'Maktab' | 'Tadbirlar' | 'Sport' | 'Olimpiadalar' | "O'quv jarayoni";
  imageUrl: string;
  description?: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AdminStats {
  totalStudents?: number;
  totalTeachers: number;
  totalTeacherUsers?: number;
  attendanceRateToday?: number;
  markedClassesToday?: number;
  totalClasses: number;
  activeScheduleVersion: string;
  totalNews: number;
  totalAnnouncements: number;
  totalGallery?: number;
  totalEvents?: number;
  totalReports?: number;
  pendingReports?: number;
  totalLibrary?: number;
  totalStudentVoice?: number;
  totalDigitalReports?: number;
  totalAiQueries?: number;
  totalAchievements?: number;
  totalVideos?: number;
  unreadMessages: number;
  totalMessages: number;
  firstLessonStartTime?: string;
}

export interface ActivityLog {
  id: string;
  adminUsername: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface ExcelPreview {
  totalRows: number;
  detectedClasses: string[];
  detectedDays: string[];
  detectedPeriods: number[];
  validLessonsCount: number;
  sampleItems: {
    className: string;
    day: string;
    period: number;
    time: string;
    subject: string;
  }[];
  parsedItems: Omit<ScheduleItem, 'id' | 'scheduleVersionId'>[];
}

// --- Digital Ecosystem Frontend Types ---

export type SmartReportCategory = 'IT' | 'Internet' | 'Texnik qurilmalar' | 'Maktab infratuzilmasi' | 'Boshqa';
export type SmartReportStatus = 'Yuborildi' | "Ko'rib chiqilmoqda" | 'Jarayonda' | 'Hal qilindi' | 'Rad etildi';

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
  | "Qo'llanmalar";

export type LibraryResourceType = 'PDF' | 'Video' | 'Maqola' | "Qo'llanma" | 'Taqdimot';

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

export type VoiceCategory = 'IT' | "Ta'lim" | 'Maktab infratuzilmasi' | 'Tadbirlar' | 'Innovatsiya' | 'Boshqa';
export type VoiceStatus = 'Yangi' | "Ko'rib chiqilmoqda" | 'Qabul qilindi' | 'Amalga oshirilmoqda' | 'Yakunlandi' | 'Rad etildi';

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
  votesCount: number;
  hasVoted: boolean;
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
  targetUserId?: string;
  isRead: boolean;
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

export interface SchoolPulseData {
  overview: {
    totalClasses: number;
    totalScheduleLessons: number;
    totalTeachers: number;
    totalNews: number;
    totalAnnouncements: number;
    totalEvents: number;
    totalEventRegistrations: number;
    totalReports: number;
    resolvedReports: number;
    totalLibraryResources: number;
    totalLibraryDownloads: number;
    totalStudentVoice: number;
    totalDigitalReports: number;
    totalAiQueries: number;
    lastAiQueryAt: string | null;
  };
  reportStatusCounts: Record<string, number>;
  reportCategoryCounts: Record<string, number>;
  libraryCategoryCounts: Record<string, number>;
  voiceStatusCounts: Record<string, number>;
  eventCategoryCounts: Record<string, number>;
  recentEvents?: SchoolEvent[];
  recentNews?: { id: string; slug: string; title: string; category?: string; publishedAt: string }[];
  recentLibrary?: LibraryResource[];
  recentVoice?: { id: string; title: string; category: string; status: string; votesCount: number; createdAt: string }[];
}

export interface GlobalSearchResult {
  id: string;
  type: 'news' | 'event' | 'library' | 'teacher' | 'voice' | 'report' | 'digital-report';
  title: string;
  subtitle: string;
  module: string;
}
