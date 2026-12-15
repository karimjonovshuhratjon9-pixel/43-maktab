import fs from 'fs';
import path from 'path';
import {
  DatabaseSchema,
  ScheduleItem,
  ScheduleVersion,
  Teacher,
  NewsArticle,
  Announcement,
  GalleryItem,
  ContactMessage,
  SchoolClass,
  AdminActivityLog,
  User,
  UserRole,
  UserStatus,
  normalizeRole,
  StudentRecord,
  TeacherClassAssignment,
  AttendanceSession,
  AttendanceRecord,
  AttendanceStatus,
  AuditLogEntry,
  BootstrapState,
  SystemSettings,
  SchoolInfo,
  LeadershipPerson,
  SchoolAchievement,
  SchoolVideo,
  SchoolEvent,
  EventRegistration,
  SmartReport,
  SmartReportStatus,
  LibraryResource,
  StudentVoiceProposal,
  DigitalReport,
  EcosystemNotification,
  AiConversation,
} from './types.ts';
import { generateSeedData, generateInitialStudentsForClasses } from './seedData.ts';
import { calculateSchedulePeriods } from '../utils/scheduleCalculator.ts';
import { supabaseSync } from './supabaseClient.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'school_db.json');

class DatabaseService {
  private db: DatabaseSchema | null = null;
  private isInitialized = false;

  public async init(): Promise<void> {
    if (this.isInitialized && this.db) {
      return;
    }

    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        // Validate if legacy or unverified data present (e.g. mentions of Toshkent, fake teachers, or missing school info)
        const hasUnverified = 
          !parsed.school || 
          !parsed.leadership || 
          parsed.school.address?.includes('Toshkent') ||
          (Array.isArray(parsed.teachers) && parsed.teachers.some((t: any) => t.fullName?.includes('Rahmonova') || t.phone?.includes('234'))) ||
          (Array.isArray(parsed.classes) && parsed.classes.length < 15);

        if (hasUnverified) {
          console.log('Unverified or legacy database detected. Reseeding with verified data...');
          await this.reseed();
        } else {
          this.db = parsed;
          if (this.db) {
            let upgraded = false;
            if (!Array.isArray(this.db.achievements)) this.db.achievements = [];
            if (!Array.isArray(this.db.videos)) this.db.videos = [];
            if (!Array.isArray(this.db.events)) this.db.events = [];
            if (!Array.isArray(this.db.eventRegistrations)) this.db.eventRegistrations = [];
            if (!Array.isArray(this.db.smartReports)) this.db.smartReports = [];
            if (!Array.isArray(this.db.libraryResources)) this.db.libraryResources = [];
            if (!Array.isArray(this.db.studentVoice)) this.db.studentVoice = [];
            if (!Array.isArray(this.db.digitalReports)) this.db.digitalReports = [];
            if (!Array.isArray(this.db.notifications)) this.db.notifications = [];
            if (!Array.isArray(this.db.aiConversations)) this.db.aiConversations = [];
            if (!this.db.aiUsageStats) this.db.aiUsageStats = { totalQueries: 0 };

            // Normalize legacy roles non-destructively ('ADMIN' -> 'admin', 'STUDENT' -> 'student')
            if (Array.isArray(this.db.users)) {
              this.db.users = this.db.users.map((u: any) => {
                const normalized = normalizeRole(u.role);
                const status: UserStatus = u.status === 'suspended' ? 'suspended' : 'active';
                if (u.role !== normalized || u.status !== status) {
                  upgraded = true;
                }
                return { ...u, role: normalized, status };
              });
            }

            // Initialize RBAC, students & Smart Attendance collections non-destructively
            if (!Array.isArray(this.db.students) || this.db.students.length === 0) {
              this.db.students = generateInitialStudentsForClasses(this.db.classes || []);
              upgraded = true;
            }
            if (!Array.isArray(this.db.teacherClasses)) {
              this.db.teacherClasses = [];
              upgraded = true;
            }
            if (!Array.isArray(this.db.attendanceSessions)) {
              this.db.attendanceSessions = [];
              upgraded = true;
            }
            if (!Array.isArray(this.db.attendanceRecords)) {
              this.db.attendanceRecords = [];
              upgraded = true;
            }
            if (!Array.isArray(this.db.auditLogs)) {
              this.db.auditLogs = [];
              upgraded = true;
            }
            if (!this.db.bootstrapState) {
              const existingSuperAdmin = this.db.users?.find((u) => u.role === 'super_admin');
              this.db.bootstrapState = existingSuperAdmin
                ? {
                    isBootstrapped: true,
                    bootstrappedUserId: existingSuperAdmin.id,
                    bootstrappedUsername: existingSuperAdmin.username,
                    bootstrappedAt: existingSuperAdmin.createdAt,
                  }
                : { isBootstrapped: false };
              upgraded = true;
            }
            if (!this.db.systemSettings) {
              this.db.systemSettings = {
                attendanceEditWindowHours: 48,
                allowTeacherReportEditPendingOnly: true,
                smartAttendanceEnabled: true,
                academicYear: '2026-2027',
                currentTerm: 1,
                updatedAt: new Date().toISOString(),
                updatedBy: 'system',
              };
              upgraded = true;
            }

            // Ensure longBreakMinutes is 10
            if (this.db.school?.scheduleConfig) {
              this.db.school.scheduleConfig.longBreakMinutes = 10;
            }

            // Ensure Abdullayev Anvarjon is present in leadership
            if (Array.isArray(this.db.leadership)) {
              const hasAnvarjon = this.db.leadership.some(
                (l) => l.fullName.toLowerCase().includes('anvarjon') || l.fullName.toLowerCase().includes('abdullayev')
              );
              if (!hasAnvarjon) {
                this.db.leadership.push({
                  id: 'ldr-3',
                  role: 'Maktab psixologi',
                  fullName: 'Abdullayev Anvarjon',
                  bio: '43-umumiy o‘rta ta’lim maktabi amaliyotchi psixologi',
                });
                upgraded = true;
              }
            }

            if (upgraded) {
              this.save();
            }
          }
          console.log('✓ Database loaded from disk successfully.');
        }
      } catch (err) {
        console.error('Failed to parse database file, reseeding:', err);
        await this.reseed();
      }
    } else {
      console.log('Database file not found. Generating fresh verified seed data...');
      await this.reseed();
    }

    this.isInitialized = true;
  }

  public async reseed(): Promise<void> {
    this.db = await generateSeedData();
    this.save();
    console.log('✓ Database initialized and saved with verified school data.');
  }

  private save(): void {
    if (!this.db) return;
    try {
      const tempPath = `${DB_FILE}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.db, null, 2), 'utf-8');
      fs.renameSync(tempPath, DB_FILE);
    } catch (err) {
      console.error('Error saving database:', err);
    }
  }

  // --- School Info & Central Schedule Config ---
  public getSchoolInfo(): SchoolInfo {
    if (!this.db) throw new Error('DB not initialized');
    return this.db.school;
  }

  public updateSchoolInfo(updates: Partial<SchoolInfo>): SchoolInfo {
    if (!this.db) throw new Error('DB not initialized');
    this.db.school = {
      ...this.db.school,
      ...updates,
      scheduleConfig: {
        ...this.db.school.scheduleConfig,
        ...(updates.scheduleConfig || {}),
      },
    };

    // If scheduleConfig was updated, recalculate start/end times for all existing schedule items
    if (updates.scheduleConfig) {
      const calculatedPeriods = calculateSchedulePeriods(this.db.school.scheduleConfig);
      this.db.schedules = this.db.schedules.map((item) => {
        const p = calculatedPeriods.find((cp) => cp.period === item.period);
        if (p) {
          return {
            ...item,
            startTime: p.startTime,
            endTime: p.endTime,
          };
        }
        return item;
      });
    }

    this.save();
    return this.db.school;
  }

  // --- Leadership ---
  public getLeadership(): LeadershipPerson[] {
    return this.db?.leadership || [];
  }

  public updateLeadership(list: LeadershipPerson[]): LeadershipPerson[] {
    if (!this.db) throw new Error('DB not initialized');
    this.db.leadership = list;
    this.save();
    return this.db.leadership;
  }

  // --- Users, RBAC & Bootstrap ---
  public getUsers(): User[] {
    return this.db?.users || [];
  }

  public listUsersSafe(roleFilter?: UserRole): Omit<User, 'passwordHash'>[] {
    if (!this.db?.users) return [];
    return this.db.users
      .filter((u) => !roleFilter || u.role === roleFilter)
      .map(({ passwordHash: _, ...safe }) => ({
        ...safe,
        status: safe.status || 'active',
      }));
  }

  public findUserByUsername(username: string): User | undefined {
    return this.db?.users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase());
  }

  public findUserById(id: string): User | undefined {
    return this.db?.users.find((u) => u.id === id);
  }

  public createUser(user: User): User {
    if (!this.db) throw new Error('DB not initialized');
    const normalized: User = {
      ...user,
      role: normalizeRole(user.role),
      status: user.status || 'active',
    };
    this.db.users.push(normalized);
    this.save();
    const { passwordHash: _, ...safe } = normalized;
    supabaseSync.syncProfile(safe);
    return normalized;
  }

  public updateUserRoleAndStatus(
    userId: string,
    updates: { role?: UserRole; status?: UserStatus; subject?: string; phone?: string; fullName?: string; className?: string }
  ): Omit<User, 'passwordHash'> | null {
    if (!this.db) return null;
    const user = this.db.users.find((u) => u.id === userId);
    if (!user) return null;
    if (updates.role !== undefined) user.role = normalizeRole(updates.role);
    if (updates.status !== undefined) user.status = updates.status;
    if (updates.subject !== undefined) user.subject = updates.subject;
    if (updates.phone !== undefined) user.phone = updates.phone;
    if (updates.fullName !== undefined) user.fullName = updates.fullName;
    if (updates.className !== undefined) user.className = updates.className;
    this.save();
    const { passwordHash: _, ...safe } = user;
    supabaseSync.syncProfile(safe);
    return safe;
  }

  public getBootstrapState(): BootstrapState {
    return this.db?.bootstrapState || { isBootstrapped: false };
  }

  public isBootstrapped(): boolean {
    if (this.db?.bootstrapState?.isBootstrapped) return true;
    return Boolean(this.db?.users?.some((u) => u.role === 'super_admin'));
  }

  public completeSuperAdminBootstrap(user: User): Omit<User, 'passwordHash'> {
    if (!this.db) throw new Error('DB not initialized');
    if (this.isBootstrapped()) {
      throw new Error('Super Admin bootstrap allaqachon yakunlangan.');
    }
    const existingIdx = this.db.users.findIndex((u) => u.id === user.id || u.username.toLowerCase() === user.username.toLowerCase());
    const superUser: User = {
      ...user,
      role: 'super_admin',
      status: 'active',
    };
    if (existingIdx === -1) {
      this.db.users.push(superUser);
    } else {
      this.db.users[existingIdx] = superUser;
    }
    this.db.bootstrapState = {
      isBootstrapped: true,
      bootstrappedUserId: superUser.id,
      bootstrappedUsername: superUser.username,
      bootstrappedAt: new Date().toISOString(),
    };
    this.save();
    const { passwordHash: _, ...safe } = superUser;
    supabaseSync.syncProfile(safe);
    supabaseSync.syncBootstrapState(this.db.bootstrapState);
    return safe;
  }

  public updateUserPassword(userId: string, newPasswordHash: string): boolean {
    if (!this.db) return false;
    const user = this.db.users.find((u) => u.id === userId);
    if (!user) return false;
    user.passwordHash = newPasswordHash;
    this.save();
    return true;
  }

  public deleteUser(userId: string): boolean {
    if (!this.db) return false;
    const prevLen = this.db.users.length;
    this.db.users = this.db.users.filter((u) => u.id !== userId);
    if (this.db.users.length === prevLen) return false;
    if (this.db.teacherClasses) {
      this.db.teacherClasses = this.db.teacherClasses.filter((tc) => tc.teacherId !== userId);
    }
    this.save();
    return true;
  }

  public updateUserProfile(
    userId: string,
    updates: Partial<Pick<User, 'fullName' | 'className' | 'email' | 'bio' | 'phone' | 'subject' | 'preferences'>>
  ): Omit<User, 'passwordHash'> | null {
    if (!this.db) return null;
    const user = this.db.users.find((u) => u.id === userId);
    if (!user) return null;
    if (updates.fullName !== undefined) user.fullName = updates.fullName;
    if (updates.className !== undefined) user.className = updates.className;
    if (updates.email !== undefined) user.email = updates.email;
    if (updates.bio !== undefined) user.bio = updates.bio;
    if (updates.phone !== undefined) user.phone = updates.phone;
    if (updates.subject !== undefined) user.subject = updates.subject;
    if (updates.preferences !== undefined) {
      user.preferences = { ...(user.preferences || {}), ...updates.preferences };
    }
    this.save();
    const { passwordHash: _, ...safeUser } = user;
    supabaseSync.syncProfile(safeUser);
    return safeUser;
  }

  // --- Students Roster ---
  public getStudents(className?: string): StudentRecord[] {
    if (!this.db?.students) return [];
    let list = [...this.db.students];
    if (className) {
      const norm = className.trim().toUpperCase().replace(/[^0-9A-ZD]/g, '');
      list = list.filter((s) => s.className.trim().toUpperCase().replace(/[^0-9A-ZD]/g, '') === norm);
    }
    return list.sort((a, b) => a.fullName.localeCompare(b.fullName));
  }

  public getStudentById(id: string): StudentRecord | undefined {
    return this.db?.students?.find((s) => s.id === id);
  }

  public createStudent(student: StudentRecord): StudentRecord {
    if (!this.db) throw new Error('DB not initialized');
    if (!this.db.students) this.db.students = [];
    this.db.students.push(student);
    this.save();
    supabaseSync.syncStudent(student);
    return student;
  }

  public updateStudent(id: string, updates: Partial<StudentRecord>): StudentRecord | null {
    if (!this.db?.students) return null;
    const idx = this.db.students.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    this.db.students[idx] = { ...this.db.students[idx], ...updates };
    this.save();
    supabaseSync.syncStudent(this.db.students[idx]);
    return this.db.students[idx];
  }

  public deleteStudent(id: string): boolean {
    if (!this.db?.students) return false;
    const len = this.db.students.length;
    this.db.students = this.db.students.filter((s) => s.id !== id);
    if (this.db.students.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  // --- Teacher Class Assignments ---
  public getTeacherClasses(teacherId?: string): TeacherClassAssignment[] {
    if (!this.db?.teacherClasses) return [];
    if (!teacherId) return [...this.db.teacherClasses];
    return this.db.teacherClasses.filter((tc) => tc.teacherId === teacherId);
  }

  public getAssignedClassNamesForTeacher(teacherId: string): string[] {
    return Array.from(new Set(this.getTeacherClasses(teacherId).map((tc) => tc.className)));
  }

  public isTeacherAssignedToClass(teacherId: string, className: string): boolean {
    const norm = className.trim().toUpperCase().replace(/[^0-9A-ZD]/g, '');
    return this.getTeacherClasses(teacherId).some(
      (tc) => tc.className.trim().toUpperCase().replace(/[^0-9A-ZD]/g, '') === norm
    );
  }

  public assignTeacherClass(assignment: TeacherClassAssignment): TeacherClassAssignment {
    if (!this.db) throw new Error('DB not initialized');
    if (!this.db.teacherClasses) this.db.teacherClasses = [];
    const existing = this.db.teacherClasses.find(
      (tc) => tc.teacherId === assignment.teacherId && tc.className === assignment.className
    );
    if (existing) {
      if (assignment.subject !== undefined) existing.subject = assignment.subject;
      if (assignment.isHomeroom !== undefined) existing.isHomeroom = assignment.isHomeroom;
      this.save();
      supabaseSync.syncTeacherClass(existing);
      return existing;
    }
    this.db.teacherClasses.push(assignment);
    this.save();
    supabaseSync.syncTeacherClass(assignment);
    return assignment;
  }

  public removeTeacherClass(id: string): boolean {
    if (!this.db?.teacherClasses) return false;
    const len = this.db.teacherClasses.length;
    this.db.teacherClasses = this.db.teacherClasses.filter((tc) => tc.id !== id);
    if (this.db.teacherClasses.length !== len) {
      this.save();
      supabaseSync.deleteTeacherClass(id);
      return true;
    }
    return false;
  }

  // --- Smart Attendance MVP ---
  public getAttendanceSessionByKey(
    className: string,
    sessionDate: string,
    lessonNumber: number
  ): AttendanceSession | undefined {
    if (!this.db?.attendanceSessions) return undefined;
    const normClass = className.trim().toUpperCase();
    return this.db.attendanceSessions.find(
      (s) =>
        s.className.trim().toUpperCase() === normClass &&
        s.sessionDate === sessionDate &&
        s.lessonNumber === lessonNumber
    );
  }

  public getAttendanceSessionById(id: string): AttendanceSession | undefined {
    return this.db?.attendanceSessions?.find((s) => s.id === id);
  }

  public getAttendanceSessions(filters?: {
    className?: string;
    date?: string;
    lessonNumber?: number;
    teacherId?: string;
    allowedClasses?: string[];
  }): (AttendanceSession & {
    summary: { total: number; present: number; excused: number; unexcused: number; late: number };
  })[] {
    if (!this.db?.attendanceSessions) return [];
    let list = [...this.db.attendanceSessions];
    if (filters?.className) {
      const nc = filters.className.trim().toUpperCase();
      list = list.filter((s) => s.className.trim().toUpperCase() === nc);
    }
    if (filters?.date) {
      list = list.filter((s) => s.sessionDate === filters.date);
    }
    if (filters?.lessonNumber) {
      list = list.filter((s) => s.lessonNumber === filters.lessonNumber);
    }
    if (filters?.teacherId) {
      list = list.filter((s) => s.teacherId === filters.teacherId);
    }
    if (filters?.allowedClasses) {
      const allowed = new Set(filters.allowedClasses.map((c) => c.trim().toUpperCase()));
      list = list.filter((s) => allowed.has(s.className.trim().toUpperCase()));
    }

    return list
      .sort((a, b) => {
        const d = b.sessionDate.localeCompare(a.sessionDate);
        if (d !== 0) return d;
        return b.lessonNumber - a.lessonNumber;
      })
      .map((session) => {
        const records = this.getAttendanceRecordsBySession(session.id);
        return {
          ...session,
          summary: {
            total: records.length,
            present: records.filter((r) => r.status === 'present').length,
            excused: records.filter((r) => r.status === 'excused').length,
            unexcused: records.filter((r) => r.status === 'unexcused').length,
            late: records.filter((r) => r.status === 'late').length,
          },
        };
      });
  }

  public getAttendanceRecordsBySession(sessionId: string): AttendanceRecord[] {
    if (!this.db?.attendanceRecords) return [];
    return this.db.attendanceRecords
      .filter((r) => r.sessionId === sessionId)
      .sort((a, b) => a.studentName.localeCompare(b.studentName));
  }

  public createAttendanceSessionWithRecords(params: {
    className: string;
    sessionDate: string;
    lessonNumber: number;
    subject?: string;
    teacherId: string;
    teacherName: string;
    notes?: string;
    entries: { studentId: string; status: AttendanceStatus; note?: string }[];
  }): { session: AttendanceSession; records: AttendanceRecord[] } {
    if (!this.db) throw new Error('DB not initialized');
    if (!this.db.attendanceSessions) this.db.attendanceSessions = [];
    if (!this.db.attendanceRecords) this.db.attendanceRecords = [];

    const existing = this.getAttendanceSessionByKey(
      params.className,
      params.sessionDate,
      params.lessonNumber
    );
    if (existing) {
      const err: any = new Error(
        `${params.className} sinfi uchun ${params.sessionDate} sanasi ${params.lessonNumber}-dars davomati allaqachon kiritilgan.`
      );
      err.status = 409;
      throw err;
    }

    const now = new Date().toISOString();
    const session: AttendanceSession = {
      id: `att-ses-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      className: params.className.trim().toUpperCase(),
      sessionDate: params.sessionDate,
      lessonNumber: params.lessonNumber,
      subject: params.subject,
      teacherId: params.teacherId,
      teacherName: params.teacherName,
      notes: params.notes,
      createdAt: now,
      updatedAt: now,
    };

    const dedupMap = new Map<string, { studentId: string; status: AttendanceStatus; note?: string }>();
    params.entries.forEach((e) => {
      if (e.studentId && !dedupMap.has(e.studentId)) {
        dedupMap.set(e.studentId, e);
      }
    });

    const classStudents = this.getStudents(session.className);
    const studentLookup = new Map(classStudents.map((s) => [s.id, s]));

    const createdRecords: AttendanceRecord[] = [];
    dedupMap.forEach((entry, studentId) => {
      const student = studentLookup.get(studentId) || this.getStudentById(studentId);
      if (!student) return;
      createdRecords.push({
        id: `att-rec-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        sessionId: session.id,
        studentId: student.id,
        studentName: student.fullName,
        className: session.className,
        sessionDate: session.sessionDate,
        lessonNumber: session.lessonNumber,
        status: entry.status,
        note: entry.note,
        markedBy: params.teacherId,
        markedByName: params.teacherName,
        updatedAt: now,
      });
    });

    this.db.attendanceSessions.unshift(session);
    this.db.attendanceRecords.push(...createdRecords);
    this.save();
    supabaseSync.syncAttendanceSession(session, createdRecords);
    return { session, records: createdRecords };
  }

  public updateAttendanceSessionRecords(params: {
    sessionId: string;
    actorId: string;
    actorName: string;
    subject?: string;
    notes?: string;
    entries: { studentId: string; status: AttendanceStatus; note?: string }[];
  }): { session: AttendanceSession; records: AttendanceRecord[]; changesCount: number } | null {
    if (!this.db) return null;
    const session = this.db.attendanceSessions.find((s) => s.id === params.sessionId);
    if (!session) return null;

    const now = new Date().toISOString();
    if (params.subject !== undefined) session.subject = params.subject;
    if (params.notes !== undefined) session.notes = params.notes;
    session.updatedAt = now;

    const dedupMap = new Map<string, { studentId: string; status: AttendanceStatus; note?: string }>();
    params.entries.forEach((e) => {
      if (e.studentId) {
        dedupMap.set(e.studentId, e);
      }
    });

    let changesCount = 0;
    const classStudents = this.getStudents(session.className);
    const studentLookup = new Map(classStudents.map((s) => [s.id, s]));

    dedupMap.forEach((entry, studentId) => {
      const existing = this.db!.attendanceRecords.find(
        (r) => r.sessionId === session.id && r.studentId === studentId
      );
      if (existing) {
        if (existing.status !== entry.status || (existing.note || '') !== (entry.note || '')) {
          changesCount += 1;
        }
        existing.status = entry.status;
        existing.note = entry.note;
        existing.markedBy = params.actorId;
        existing.markedByName = params.actorName;
        existing.updatedAt = now;
      } else {
        const student = studentLookup.get(studentId) || this.getStudentById(studentId);
        if (!student) return;
        changesCount += 1;
        this.db!.attendanceRecords.push({
          id: `att-rec-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          sessionId: session.id,
          studentId: student.id,
          studentName: student.fullName,
          className: session.className,
          sessionDate: session.sessionDate,
          lessonNumber: session.lessonNumber,
          status: entry.status,
          note: entry.note,
          markedBy: params.actorId,
          markedByName: params.actorName,
          updatedAt: now,
        });
      }
    });

    this.save();
    const finalRecords = this.getAttendanceRecordsBySession(session.id);
    supabaseSync.syncAttendanceSession(session, finalRecords);
    return { session, records: finalRecords, changesCount };
  }

  public getAttendanceDashboardStats(date: string, allowedClasses?: string[]) {
    const allClasses = this.getClasses().map((c) => c.name);
    const scopedClasses = allowedClasses
      ? allClasses.filter((c) => allowedClasses.map((a) => a.toUpperCase()).includes(c.toUpperCase()))
      : allClasses;

    const todaySessions = this.getAttendanceSessions({
      date,
      allowedClasses: allowedClasses ? scopedClasses : undefined,
    });
    const markedSet = new Set(todaySessions.map((s) => s.className.toUpperCase()));
    const markedClasses = scopedClasses.filter((c) => markedSet.has(c.toUpperCase()));
    const unmarkedClasses = scopedClasses.filter((c) => !markedSet.has(c.toUpperCase()));

    const allScopedSessions = this.getAttendanceSessions({
      allowedClasses: allowedClasses ? scopedClasses : undefined,
    });

    const todayTotals = { present: 0, excused: 0, unexcused: 0, late: 0, total: 0 };
    todaySessions.forEach((s) => {
      todayTotals.present += s.summary.present;
      todayTotals.excused += s.summary.excused;
      todayTotals.unexcused += s.summary.unexcused;
      todayTotals.late += s.summary.late;
      todayTotals.total += s.summary.total;
    });

    const overallTotals = { present: 0, excused: 0, unexcused: 0, late: 0, total: 0 };
    allScopedSessions.forEach((s) => {
      overallTotals.present += s.summary.present;
      overallTotals.excused += s.summary.excused;
      overallTotals.unexcused += s.summary.unexcused;
      overallTotals.late += s.summary.late;
      overallTotals.total += s.summary.total;
    });

    const attendanceRate =
      todayTotals.total > 0
        ? Math.round(((todayTotals.present + todayTotals.late) / todayTotals.total) * 100)
        : 0;

    return {
      date,
      totalClasses: scopedClasses.length,
      markedCount: markedClasses.length,
      unmarkedCount: unmarkedClasses.length,
      markedClasses,
      unmarkedClasses,
      todayTotals,
      overallTotals,
      attendanceRate,
      todaySessionsCount: todaySessions.length,
      totalSessionsCount: allScopedSessions.length,
    };
  }

  // --- Immutable Audit Logs ---
  public logAudit(entry: Omit<AuditLogEntry, 'id' | 'createdAt'>): AuditLogEntry {
    if (!this.db) throw new Error('DB not initialized');
    if (!this.db.auditLogs) this.db.auditLogs = [];
    const created: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      ...entry,
      createdAt: new Date().toISOString(),
    };
    this.db.auditLogs.unshift(created);
    if (this.db.auditLogs.length > 1000) {
      this.db.auditLogs = this.db.auditLogs.slice(0, 1000);
    }
    this.save();
    supabaseSync.syncAuditLog(created);
    return created;
  }

  public getAuditLogs(filters?: {
    action?: string;
    role?: string;
    search?: string;
    limit?: number;
  }): AuditLogEntry[] {
    if (!this.db?.auditLogs) return [];
    let list = [...this.db.auditLogs];
    if (filters?.action && filters.action !== 'Hammasi') {
      list = list.filter((l) => l.action === filters.action);
    }
    if (filters?.role && filters.role !== 'Hammasi') {
      list = list.filter((l) => l.actorRole === filters.role);
    }
    if (filters?.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (l) =>
          l.actorUsername.toLowerCase().includes(q) ||
          l.details.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          (l.entityType || '').toLowerCase().includes(q)
      );
    }
    const limit = Math.min(Math.max(filters?.limit || 100, 1), 500);
    return list
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
  }

  // --- System Settings ---
  public getSystemSettings(): SystemSettings {
    return (
      this.db?.systemSettings || {
        attendanceEditWindowHours: 48,
        allowTeacherReportEditPendingOnly: true,
        smartAttendanceEnabled: true,
        academicYear: '2026-2027',
        currentTerm: 1,
        updatedAt: new Date().toISOString(),
      }
    );
  }

  public updateSystemSettings(updates: Partial<SystemSettings>, updatedBy: string): SystemSettings {
    if (!this.db) throw new Error('DB not initialized');
    this.db.systemSettings = {
      ...this.getSystemSettings(),
      ...updates,
      updatedAt: new Date().toISOString(),
      updatedBy,
    };
    this.save();
    return this.db.systemSettings;
  }

  // --- Classes ---
  public getClasses(): SchoolClass[] {
    return this.db?.classes || [];
  }

  public createClass(cls: SchoolClass): SchoolClass {
    if (!this.db) throw new Error('DB not initialized');
    this.db.classes.push(cls);
    this.save();
    return cls;
  }

  public updateClass(id: string, updates: Partial<SchoolClass>): SchoolClass | null {
    if (!this.db) return null;
    const idx = this.db.classes.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    this.db.classes[idx] = { ...this.db.classes[idx], ...updates };
    this.save();
    return this.db.classes[idx];
  }

  public deleteClass(id: string): boolean {
    if (!this.db) return false;
    const len = this.db.classes.length;
    this.db.classes = this.db.classes.filter((c) => c.id !== id);
    if (this.db.classes.length !== len) {
      this.db.schedules = this.db.schedules.filter((s) => s.classId !== id);
      this.save();
      return true;
    }
    return false;
  }

  // --- Schedules ---
  public getScheduleVersions(): ScheduleVersion[] {
    return this.db?.scheduleVersions || [];
  }

  public getActiveScheduleVersion(): ScheduleVersion | undefined {
    return this.db?.scheduleVersions.find((v) => v.isActive);
  }

  public createScheduleVersion(version: ScheduleVersion): ScheduleVersion {
    if (!this.db) throw new Error('DB not initialized');
    this.db.scheduleVersions.push(version);
    this.save();
    return version;
  }

  public setActiveScheduleVersion(versionId: string): boolean {
    if (!this.db) return false;
    this.db.scheduleVersions.forEach((v) => {
      v.isActive = v.id === versionId;
    });
    this.save();
    return true;
  }

  public getSchedules(className?: string, versionId?: string): ScheduleItem[] {
    if (!this.db) return [];
    const activeVersion = this.getActiveScheduleVersion();
    const targetVersionId = versionId || activeVersion?.id;

    return this.db.schedules.filter((item) => {
      const matchVersion = !targetVersionId || item.scheduleVersionId === targetVersionId;
      // Allow flexible class matching: '8A' matches '8A' or '8-A'
      const normInput = className ? className.trim().toUpperCase().replace(/[^0-9A-ZD]/g, '') : '';
      const normItem = item.className.trim().toUpperCase().replace(/[^0-9A-ZD]/g, '');
      const matchClass = !className || normItem === normInput;
      return matchVersion && matchClass;
    });
  }

  public createScheduleItem(item: ScheduleItem): ScheduleItem {
    if (!this.db) throw new Error('DB not initialized');
    this.db.schedules.push(item);
    this.save();
    return item;
  }

  public updateScheduleItem(id: string, updates: Partial<ScheduleItem>): ScheduleItem | null {
    if (!this.db) return null;
    const idx = this.db.schedules.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    this.db.schedules[idx] = { ...this.db.schedules[idx], ...updates };
    this.save();
    return this.db.schedules[idx];
  }

  public deleteScheduleItem(id: string): boolean {
    if (!this.db) return false;
    const initialLen = this.db.schedules.length;
    this.db.schedules = this.db.schedules.filter((s) => s.id !== id);
    if (this.db.schedules.length !== initialLen) {
      this.save();
      return true;
    }
    return false;
  }

  public bulkInsertSchedules(items: ScheduleItem[], newVersion: ScheduleVersion, replaceActive: boolean): void {
    if (!this.db) throw new Error('DB not initialized');

    if (replaceActive) {
      this.db.scheduleVersions.forEach((v) => {
        v.isActive = false;
      });
      newVersion.isActive = true;
    }

    this.db.scheduleVersions.push(newVersion);
    this.db.schedules.push(...items);
    this.save();
  }

  public replaceAllActiveSchedules(items: ScheduleItem[], newVersion: ScheduleVersion): void {
    if (!this.db) throw new Error('DB not initialized');

    const oldActiveVersion = this.getActiveScheduleVersion();
    if (oldActiveVersion) {
      oldActiveVersion.isActive = false;
      this.db.schedules = this.db.schedules.filter((s) => s.scheduleVersionId !== oldActiveVersion.id);
    }

    newVersion.isActive = true;
    this.db.scheduleVersions.push(newVersion);
    this.db.schedules.push(...items);
    this.save();
  }

  // --- Teachers ---
  public getTeachers(): Teacher[] {
    return this.db?.teachers || [];
  }

  public createTeacher(teacher: Teacher): Teacher {
    if (!this.db) throw new Error('DB not initialized');
    this.db.teachers.push(teacher);
    this.save();
    return teacher;
  }

  public updateTeacher(id: string, updates: Partial<Teacher>): Teacher | null {
    if (!this.db) return null;
    const idx = this.db.teachers.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    this.db.teachers[idx] = { ...this.db.teachers[idx], ...updates };
    this.save();
    return this.db.teachers[idx];
  }

  public deleteTeacher(id: string): boolean {
    if (!this.db) return false;
    const len = this.db.teachers.length;
    this.db.teachers = this.db.teachers.filter((t) => t.id !== id);
    if (this.db.teachers.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  // --- News ---
  public getNews(publishedOnly = false): NewsArticle[] {
    if (!this.db) return [];
    let list = [...this.db.news];
    if (publishedOnly) {
      list = list.filter((n) => n.isPublished);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getNewsBySlug(slug: string): NewsArticle | undefined {
    return this.db?.news.find((n) => n.slug === slug);
  }

  public createNews(article: NewsArticle): NewsArticle {
    if (!this.db) throw new Error('DB not initialized');
    this.db.news.unshift(article);
    this.save();
    return article;
  }

  public updateNews(id: string, updates: Partial<NewsArticle>): NewsArticle | null {
    if (!this.db) return null;
    const idx = this.db.news.findIndex((n) => n.id === id);
    if (idx === -1) return null;
    this.db.news[idx] = { ...this.db.news[idx], ...updates };
    this.save();
    return this.db.news[idx];
  }

  public deleteNews(id: string): boolean {
    if (!this.db) return false;
    const len = this.db.news.length;
    this.db.news = this.db.news.filter((n) => n.id !== id);
    if (this.db.news.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  // --- Announcements ---
  public getAnnouncements(activeOnly = false): Announcement[] {
    if (!this.db) return [];
    let list = [...this.db.announcements];
    if (activeOnly) {
      const now = new Date();
      list = list.filter((a) => {
        if (!a.isActive) return false;
        if (a.expiryDate && new Date(a.expiryDate) < now) return false;
        return true;
      });
    }
    return list.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  public createAnnouncement(ann: Announcement): Announcement {
    if (!this.db) throw new Error('DB not initialized');
    this.db.announcements.unshift(ann);
    this.save();
    return ann;
  }

  public updateAnnouncement(id: string, updates: Partial<Announcement>): Announcement | null {
    if (!this.db) return null;
    const idx = this.db.announcements.findIndex((a) => a.id === id);
    if (idx === -1) return null;
    this.db.announcements[idx] = { ...this.db.announcements[idx], ...updates };
    this.save();
    return this.db.announcements[idx];
  }

  public deleteAnnouncement(id: string): boolean {
    if (!this.db) return false;
    const len = this.db.announcements.length;
    this.db.announcements = this.db.announcements.filter((a) => a.id !== id);
    if (this.db.announcements.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  // --- Gallery ---
  public getGallery(): GalleryItem[] {
    return this.db?.gallery || [];
  }

  public createGalleryItem(item: GalleryItem): GalleryItem {
    if (!this.db) throw new Error('DB not initialized');
    this.db.gallery.unshift(item);
    this.save();
    return item;
  }

  public deleteGalleryItem(id: string): boolean {
    if (!this.db) return false;
    const len = this.db.gallery.length;
    this.db.gallery = this.db.gallery.filter((g) => g.id !== id);
    if (this.db.gallery.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  // --- Achievements (Maktabimiz Faxrlari) ---
  public getAchievements(visibleOnly = false): SchoolAchievement[] {
    if (!this.db || !this.db.achievements) return [];
    let list = [...this.db.achievements];
    if (visibleOnly) {
      list = list.filter((a) => a.isVisible !== false);
    }
    return list.sort((a, b) => {
      const orderA = a.order ?? 999;
      const orderB = b.order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  public getAchievementById(id: string): SchoolAchievement | undefined {
    return this.db?.achievements?.find((a) => a.id === id);
  }

  public createAchievement(item: SchoolAchievement): SchoolAchievement {
    if (!this.db) throw new Error('DB not initialized');
    if (!this.db.achievements) this.db.achievements = [];
    this.db.achievements.unshift(item);
    this.save();
    return item;
  }

  public updateAchievement(id: string, updates: Partial<SchoolAchievement>): SchoolAchievement | null {
    if (!this.db || !this.db.achievements) return null;
    const idx = this.db.achievements.findIndex((a) => a.id === id);
    if (idx === -1) return null;
    this.db.achievements[idx] = { ...this.db.achievements[idx], ...updates };
    this.save();
    return this.db.achievements[idx];
  }

  public deleteAchievement(id: string): boolean {
    if (!this.db || !this.db.achievements) return false;
    const len = this.db.achievements.length;
    this.db.achievements = this.db.achievements.filter((a) => a.id !== id);
    if (this.db.achievements.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  // --- Videos (Maktabimiz Videolari) ---
  public getVideos(visibleOnly = false): SchoolVideo[] {
    if (!this.db || !this.db.videos) return [];
    let list = [...this.db.videos];
    if (visibleOnly) {
      list = list.filter((v) => v.isVisible !== false);
    }
    return list.sort((a, b) => {
      const orderA = a.order ?? 999;
      const orderB = b.order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  public getVideoById(id: string): SchoolVideo | undefined {
    return this.db?.videos?.find((v) => v.id === id);
  }

  public createVideo(item: SchoolVideo): SchoolVideo {
    if (!this.db) throw new Error('DB not initialized');
    if (!this.db.videos) this.db.videos = [];
    this.db.videos.unshift(item);
    this.save();
    return item;
  }

  public updateVideo(id: string, updates: Partial<SchoolVideo>): SchoolVideo | null {
    if (!this.db || !this.db.videos) return null;
    const idx = this.db.videos.findIndex((v) => v.id === id);
    if (idx === -1) return null;
    this.db.videos[idx] = { ...this.db.videos[idx], ...updates };
    this.save();
    return this.db.videos[idx];
  }

  public deleteVideo(id: string): boolean {
    if (!this.db || !this.db.videos) return false;
    const len = this.db.videos.length;
    this.db.videos = this.db.videos.filter((v) => v.id !== id);
    if (this.db.videos.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  // --- Messages ---
  public getMessages(): ContactMessage[] {
    if (!this.db) return [];
    return [...this.db.messages].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public createMessage(msg: ContactMessage): ContactMessage {
    if (!this.db) throw new Error('DB not initialized');
    this.db.messages.unshift(msg);
    this.save();
    return msg;
  }

  public markMessageRead(id: string, isRead = true): boolean {
    if (!this.db) return false;
    const msg = this.db.messages.find((m) => m.id === id);
    if (msg) {
      msg.isRead = isRead;
      this.save();
      return true;
    }
    return false;
  }

  public deleteMessage(id: string): boolean {
    if (!this.db) return false;
    const len = this.db.messages.length;
    this.db.messages = this.db.messages.filter((m) => m.id !== id);
    if (this.db.messages.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  // --- Activity Logs ---
  public getActivityLogs(limit = 30): AdminActivityLog[] {
    if (!this.db) return [];
    return [...this.db.activityLogs]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  public logActivity(adminUsername: string, action: string, details: string): void {
    if (!this.db) return;
    this.db.activityLogs.unshift({
      id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      adminUsername,
      action,
      details,
      timestamp: new Date().toISOString(),
    });
    if (this.db.activityLogs.length > 200) {
      this.db.activityLogs = this.db.activityLogs.slice(0, 200);
    }
    this.save();
  }

  // --- Events & Registrations ---
  public getEvents(): SchoolEvent[] {
    if (!this.db?.events) return [];
    return [...this.db.events].sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  }

  public getEventById(id: string): SchoolEvent | undefined {
    return this.db?.events?.find((e) => e.id === id);
  }

  public createEvent(event: SchoolEvent): SchoolEvent {
    if (!this.db) throw new Error('DB not initialized');
    if (!this.db.events) this.db.events = [];
    this.db.events.unshift(event);
    this.save();
    return event;
  }

  public updateEvent(id: string, updates: Partial<SchoolEvent>): SchoolEvent | null {
    if (!this.db?.events) return null;
    const idx = this.db.events.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    this.db.events[idx] = { ...this.db.events[idx], ...updates };
    this.save();
    return this.db.events[idx];
  }

  public deleteEvent(id: string): boolean {
    if (!this.db?.events) return false;
    const len = this.db.events.length;
    this.db.events = this.db.events.filter((e) => e.id !== id);
    if (this.db.events.length !== len) {
      this.db.eventRegistrations = (this.db.eventRegistrations || []).filter((r) => r.eventId !== id);
      this.save();
      return true;
    }
    return false;
  }

  public getEventRegistrations(eventId?: string): EventRegistration[] {
    if (!this.db?.eventRegistrations) return [];
    if (!eventId) return this.db.eventRegistrations;
    return this.db.eventRegistrations.filter((r) => r.eventId === eventId);
  }

  public getUserEventRegistrations(userId: string): EventRegistration[] {
    if (!this.db?.eventRegistrations) return [];
    return this.db.eventRegistrations.filter((r) => r.userId === userId);
  }

  public registerForEvent(reg: EventRegistration): { registration: EventRegistration; alreadyRegistered: boolean } {
    if (!this.db) throw new Error('DB not initialized');
    if (!this.db.eventRegistrations) this.db.eventRegistrations = [];
    const existing = this.db.eventRegistrations.find(
      (r) => r.eventId === reg.eventId && r.userId === reg.userId
    );
    if (existing) {
      return { registration: existing, alreadyRegistered: true };
    }
    this.db.eventRegistrations.push(reg);
    this.save();
    return { registration: reg, alreadyRegistered: false };
  }

  public cancelEventRegistration(eventId: string, userId: string): boolean {
    if (!this.db?.eventRegistrations) return false;
    const len = this.db.eventRegistrations.length;
    this.db.eventRegistrations = this.db.eventRegistrations.filter(
      (r) => !(r.eventId === eventId && r.userId === userId)
    );
    if (this.db.eventRegistrations.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  // --- Smart School Reports ---
  public getSmartReports(userId?: string): SmartReport[] {
    if (!this.db?.smartReports) return [];
    let list = [...this.db.smartReports];
    if (userId) {
      list = list.filter((r) => r.userId === userId);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getSmartReportById(id: string): SmartReport | undefined {
    return this.db?.smartReports?.find((r) => r.id === id);
  }

  public createSmartReport(report: SmartReport): SmartReport {
    if (!this.db) throw new Error('DB not initialized');
    if (!this.db.smartReports) this.db.smartReports = [];
    this.db.smartReports.unshift(report);
    this.save();
    supabaseSync.syncReport(report);
    return report;
  }

  public updateSmartReportContent(
    id: string,
    updates: Partial<Pick<SmartReport, 'title' | 'description' | 'category' | 'location'>>
  ): SmartReport | null {
    if (!this.db?.smartReports) return null;
    const report = this.db.smartReports.find((r) => r.id === id);
    if (!report) return null;
    if (updates.title !== undefined) report.title = updates.title;
    if (updates.description !== undefined) report.description = updates.description;
    if (updates.category !== undefined) report.category = updates.category;
    if (updates.location !== undefined) report.location = updates.location;
    report.updatedAt = new Date().toISOString();
    this.save();
    supabaseSync.syncReport(report);
    return report;
  }

  public updateSmartReportStatus(
    id: string,
    status: SmartReportStatus,
    adminComment: string | undefined,
    changedBy: string
  ): SmartReport | null {
    if (!this.db?.smartReports) return null;
    const report = this.db.smartReports.find((r) => r.id === id);
    if (!report) return null;
    const now = new Date().toISOString();
    report.status = status;
    if (adminComment !== undefined) report.adminComment = adminComment;
    report.updatedAt = now;
    report.statusHistory = [
      ...(report.statusHistory || []),
      { status, note: adminComment, changedBy, changedAt: now },
    ];
    this.save();
    supabaseSync.syncReport(report);
    return report;
  }

  public deleteSmartReport(id: string): boolean {
    if (!this.db?.smartReports) return false;
    const len = this.db.smartReports.length;
    this.db.smartReports = this.db.smartReports.filter((r) => r.id !== id);
    if (this.db.smartReports.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  // --- Digital Library ---
  public getLibraryResources(): LibraryResource[] {
    if (!this.db?.libraryResources) return [];
    return [...this.db.libraryResources].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public getLibraryResourceById(id: string): LibraryResource | undefined {
    return this.db?.libraryResources?.find((r) => r.id === id);
  }

  public createLibraryResource(item: LibraryResource): LibraryResource {
    if (!this.db) throw new Error('DB not initialized');
    if (!this.db.libraryResources) this.db.libraryResources = [];
    this.db.libraryResources.unshift(item);
    this.save();
    return item;
  }

  public updateLibraryResource(id: string, updates: Partial<LibraryResource>): LibraryResource | null {
    if (!this.db?.libraryResources) return null;
    const idx = this.db.libraryResources.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    this.db.libraryResources[idx] = { ...this.db.libraryResources[idx], ...updates };
    this.save();
    return this.db.libraryResources[idx];
  }

  public deleteLibraryResource(id: string): boolean {
    if (!this.db?.libraryResources) return false;
    const len = this.db.libraryResources.length;
    this.db.libraryResources = this.db.libraryResources.filter((r) => r.id !== id);
    if (this.db.libraryResources.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  public incrementLibraryDownload(id: string): LibraryResource | null {
    if (!this.db?.libraryResources) return null;
    const item = this.db.libraryResources.find((r) => r.id === id);
    if (!item) return null;
    item.downloads = (item.downloads || 0) + 1;
    this.save();
    return item;
  }

  // --- Student Voice ---
  public getStudentVoiceProposals(includeHidden = false): StudentVoiceProposal[] {
    if (!this.db?.studentVoice) return [];
    let list = [...this.db.studentVoice];
    if (!includeHidden) {
      list = list.filter((p) => !p.isModeratedHidden);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getStudentVoiceById(id: string): StudentVoiceProposal | undefined {
    return this.db?.studentVoice?.find((p) => p.id === id);
  }

  public createStudentVoiceProposal(item: StudentVoiceProposal): StudentVoiceProposal {
    if (!this.db) throw new Error('DB not initialized');
    if (!this.db.studentVoice) this.db.studentVoice = [];
    this.db.studentVoice.unshift(item);
    this.save();
    return item;
  }

  public toggleStudentVoiceVote(id: string, userId: string): StudentVoiceProposal | null {
    if (!this.db?.studentVoice) return null;
    const item = this.db.studentVoice.find((p) => p.id === id);
    if (!item) return null;
    if (!Array.isArray(item.voterIds)) item.voterIds = [];
    if (item.voterIds.includes(userId)) {
      item.voterIds = item.voterIds.filter((v) => v !== userId);
    } else {
      item.voterIds.push(userId);
    }
    item.updatedAt = new Date().toISOString();
    this.save();
    return item;
  }

  public updateStudentVoiceProposal(
    id: string,
    updates: Partial<Pick<StudentVoiceProposal, 'status' | 'adminResponse' | 'isModeratedHidden'>>
  ): StudentVoiceProposal | null {
    if (!this.db?.studentVoice) return null;
    const item = this.db.studentVoice.find((p) => p.id === id);
    if (!item) return null;
    if (updates.status !== undefined) item.status = updates.status;
    if (updates.adminResponse !== undefined) item.adminResponse = updates.adminResponse;
    if (updates.isModeratedHidden !== undefined) item.isModeratedHidden = updates.isModeratedHidden;
    item.updatedAt = new Date().toISOString();
    this.save();
    return item;
  }

  public deleteStudentVoiceProposal(id: string): boolean {
    if (!this.db?.studentVoice) return false;
    const len = this.db.studentVoice.length;
    this.db.studentVoice = this.db.studentVoice.filter((p) => p.id !== id);
    if (this.db.studentVoice.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  // --- Digital Reports ---
  public getDigitalReports(includeAll = false): DigitalReport[] {
    if (!this.db?.digitalReports) return [];
    let list = [...this.db.digitalReports];
    if (!includeAll) {
      list = list.filter((r) => r.status === 'published');
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getDigitalReportById(id: string): DigitalReport | undefined {
    return this.db?.digitalReports?.find((r) => r.id === id);
  }

  public createDigitalReport(report: DigitalReport): DigitalReport {
    if (!this.db) throw new Error('DB not initialized');
    if (!this.db.digitalReports) this.db.digitalReports = [];
    this.db.digitalReports.unshift(report);
    this.save();
    return report;
  }

  public updateDigitalReport(id: string, updates: Partial<DigitalReport>): DigitalReport | null {
    if (!this.db?.digitalReports) return null;
    const idx = this.db.digitalReports.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    this.db.digitalReports[idx] = {
      ...this.db.digitalReports[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.save();
    return this.db.digitalReports[idx];
  }

  public deleteDigitalReport(id: string): boolean {
    if (!this.db?.digitalReports) return false;
    const len = this.db.digitalReports.length;
    this.db.digitalReports = this.db.digitalReports.filter((r) => r.id !== id);
    if (this.db.digitalReports.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  // --- Notifications ---
  public getNotificationsForUser(userId: string): (EcosystemNotification & { isRead: boolean })[] {
    if (!this.db?.notifications) return [];
    return this.db.notifications
      .filter((n) => !n.targetUserId || n.targetUserId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 50)
      .map((n) => ({
        ...n,
        isRead: Array.isArray(n.readByUserIds) && n.readByUserIds.includes(userId),
      }));
  }

  public createNotification(notif: Omit<EcosystemNotification, 'id' | 'readByUserIds' | 'createdAt'>): EcosystemNotification {
    if (!this.db) throw new Error('DB not initialized');
    if (!this.db.notifications) this.db.notifications = [];
    const created: EcosystemNotification = {
      id: `ntf-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      ...notif,
      readByUserIds: [],
      createdAt: new Date().toISOString(),
    };
    this.db.notifications.unshift(created);
    if (this.db.notifications.length > 200) {
      this.db.notifications = this.db.notifications.slice(0, 200);
    }
    this.save();
    return created;
  }

  public markNotificationRead(id: string, userId: string): boolean {
    if (!this.db?.notifications) return false;
    const n = this.db.notifications.find((item) => item.id === id);
    if (!n) return false;
    if (n.targetUserId && n.targetUserId !== userId) return false;
    if (!Array.isArray(n.readByUserIds)) n.readByUserIds = [];
    if (!n.readByUserIds.includes(userId)) {
      n.readByUserIds.push(userId);
      this.save();
    }
    return true;
  }

  public markAllNotificationsRead(userId: string): void {
    if (!this.db?.notifications) return;
    let changed = false;
    this.db.notifications.forEach((n) => {
      if (!n.targetUserId || n.targetUserId === userId) {
        if (!Array.isArray(n.readByUserIds)) n.readByUserIds = [];
        if (!n.readByUserIds.includes(userId)) {
          n.readByUserIds.push(userId);
          changed = true;
        }
      }
    });
    if (changed) this.save();
  }

  // --- AI Conversations & Usage ---
  public getAiConversations(userId: string): AiConversation[] {
    if (!this.db?.aiConversations) return [];
    return this.db.aiConversations
      .filter((c) => c.userId === userId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  public getAiConversationById(id: string, userId: string): AiConversation | undefined {
    return this.db?.aiConversations?.find((c) => c.id === id && c.userId === userId);
  }

  public saveAiConversation(conv: AiConversation): AiConversation {
    if (!this.db) throw new Error('DB not initialized');
    if (!this.db.aiConversations) this.db.aiConversations = [];
    const idx = this.db.aiConversations.findIndex((c) => c.id === conv.id && c.userId === conv.userId);
    if (idx === -1) {
      this.db.aiConversations.unshift(conv);
    } else {
      this.db.aiConversations[idx] = conv;
    }
    this.save();
    return conv;
  }

  public deleteAiConversation(id: string, userId: string): boolean {
    if (!this.db?.aiConversations) return false;
    const len = this.db.aiConversations.length;
    this.db.aiConversations = this.db.aiConversations.filter((c) => !(c.id === id && c.userId === userId));
    if (this.db.aiConversations.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  public incrementAiUsage(): void {
    if (!this.db) return;
    if (!this.db.aiUsageStats) this.db.aiUsageStats = { totalQueries: 0 };
    this.db.aiUsageStats.totalQueries += 1;
    this.db.aiUsageStats.lastQueryAt = new Date().toISOString();
    this.save();
  }

  // --- School Pulse & Global Search ---
  public getSchoolPulseStats() {
    if (!this.db) throw new Error('DB not initialized');
    const reports = this.db.smartReports || [];
    const events = this.db.events || [];
    const registrations = this.db.eventRegistrations || [];
    const library = this.db.libraryResources || [];
    const voice = (this.db.studentVoice || []).filter((v) => !v.isModeratedHidden);
    const digitalReports = (this.db.digitalReports || []).filter((d) => d.status === 'published');

    const reportStatusCounts: Record<string, number> = {
      Yuborildi: 0,
      'Ko\'rib chiqilmoqda': 0,
      Jarayonda: 0,
      'Hal qilindi': 0,
      'Rad etildi': 0,
    };
    const reportCategoryCounts: Record<string, number> = {};
    reports.forEach((r) => {
      reportStatusCounts[r.status] = (reportStatusCounts[r.status] || 0) + 1;
      reportCategoryCounts[r.category] = (reportCategoryCounts[r.category] || 0) + 1;
    });

    const libraryCategoryCounts: Record<string, number> = {};
    let totalLibraryDownloads = 0;
    library.forEach((item) => {
      libraryCategoryCounts[item.category] = (libraryCategoryCounts[item.category] || 0) + 1;
      totalLibraryDownloads += item.downloads || 0;
    });

    const voiceStatusCounts: Record<string, number> = {};
    voice.forEach((v) => {
      voiceStatusCounts[v.status] = (voiceStatusCounts[v.status] || 0) + 1;
    });

    const eventCategoryCounts: Record<string, number> = {};
    events.forEach((e) => {
      eventCategoryCounts[e.category] = (eventCategoryCounts[e.category] || 0) + 1;
    });

    return {
      overview: {
        totalClasses: this.db.classes.length,
        totalScheduleLessons: this.db.schedules.length,
        totalTeachers: this.db.teachers.length,
        totalNews: this.db.news.length,
        totalAnnouncements: this.db.announcements.length,
        totalEvents: events.length,
        totalEventRegistrations: registrations.length,
        totalReports: reports.length,
        resolvedReports: reportStatusCounts['Hal qilindi'] || 0,
        totalLibraryResources: library.length,
        totalLibraryDownloads,
        totalStudentVoice: voice.length,
        totalDigitalReports: digitalReports.length,
        totalAiQueries: this.db.aiUsageStats?.totalQueries || 0,
        lastAiQueryAt: this.db.aiUsageStats?.lastQueryAt || null,
      },
      reportStatusCounts,
      reportCategoryCounts,
      libraryCategoryCounts,
      voiceStatusCounts,
      eventCategoryCounts,
    };
  }

  public globalSearch(query: string, user?: { userId: string; role: string }) {
    if (!this.db) return [];
    const q = query.trim().toLowerCase();
    if (!q || q.length < 2) return [];

    const results: {
      id: string;
      type: 'news' | 'event' | 'library' | 'teacher' | 'voice' | 'report' | 'digital-report';
      title: string;
      subtitle: string;
      module: string;
    }[] = [];

    this.db.news
      .filter((n) => n.isPublished && (n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)))
      .slice(0, 5)
      .forEach((n) => {
        results.push({ id: n.id, type: 'news', title: n.title, subtitle: n.category || 'Yangilik', module: `news/${n.slug}` });
      });

    (this.db.events || [])
      .filter((e) => e.title.toLowerCase().includes(q) || e.description.toLowerCase().includes(q))
      .slice(0, 5)
      .forEach((e) => {
        results.push({ id: e.id, type: 'event', title: e.title, subtitle: `${e.eventDate} · ${e.category}`, module: 'events' });
      });

    (this.db.libraryResources || [])
      .filter((l) => l.title.toLowerCase().includes(q) || l.description.toLowerCase().includes(q) || l.category.toLowerCase().includes(q))
      .slice(0, 5)
      .forEach((l) => {
        results.push({ id: l.id, type: 'library', title: l.title, subtitle: `${l.category} · ${l.resourceType}`, module: 'library' });
      });

    this.db.teachers
      .filter((t) => t.fullName.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q))
      .slice(0, 5)
      .forEach((t) => {
        results.push({ id: t.id, type: 'teacher', title: t.fullName, subtitle: t.subject, module: 'teachers' });
      });

    (this.db.studentVoice || [])
      .filter((v) => !v.isModeratedHidden && (v.title.toLowerCase().includes(q) || v.description.toLowerCase().includes(q)))
      .slice(0, 5)
      .forEach((v) => {
        results.push({ id: v.id, type: 'voice', title: v.title, subtitle: `Taklif · ${v.status}`, module: 'voice' });
      });

    (this.db.digitalReports || [])
      .filter((d) => d.status === 'published' && (d.title.toLowerCase().includes(q) || d.summary.toLowerCase().includes(q)))
      .slice(0, 4)
      .forEach((d) => {
        results.push({ id: d.id, type: 'digital-report', title: d.title, subtitle: `${d.reportType} · ${d.periodLabel}`, module: 'digital-reports' });
      });

    if (user) {
      const canSeeAllReports = user.role === 'admin' || user.role === 'super_admin';
      (this.db.smartReports || [])
        .filter((r) => (canSeeAllReports || r.userId === user.userId) && (r.title.toLowerCase().includes(q) || r.location.toLowerCase().includes(q)))
        .slice(0, 5)
        .forEach((r) => {
          results.push({ id: r.id, type: 'report', title: r.title, subtitle: `Report · ${r.status}`, module: 'reports' });
        });
    }

    return results.slice(0, 20);
  }

  // --- Stats ---
  public getAdminStats() {
    return {
      totalClasses: this.db?.classes.length || 0,
      totalTeachers: this.db?.teachers.length || 0,
      activeScheduleVersion: this.getActiveScheduleVersion()?.title || 'Jadval kiritilmagan',
      totalNews: this.db?.news.length || 0,
      totalAnnouncements: this.db?.announcements.length || 0,
      totalGallery: this.db?.gallery.length || 0,
      totalAchievements: this.db?.achievements?.length || 0,
      totalVideos: this.db?.videos?.length || 0,
      totalEvents: this.db?.events?.length || 0,
      totalReports: this.db?.smartReports?.length || 0,
      pendingReports: this.db?.smartReports?.filter((r) => r.status === 'Yuborildi' || r.status === 'Ko\'rib chiqilmoqda').length || 0,
      totalLibrary: this.db?.libraryResources?.length || 0,
      totalStudentVoice: this.db?.studentVoice?.length || 0,
      totalDigitalReports: this.db?.digitalReports?.length || 0,
      totalAiQueries: this.db?.aiUsageStats?.totalQueries || 0,
      unreadMessages: this.db?.messages.filter((m) => !m.isRead).length || 0,
      totalMessages: this.db?.messages.length || 0,
      firstLessonStartTime: this.db?.school.scheduleConfig.firstLessonStartTime || '08:00',
    };
  }
}

export const dbService = new DatabaseService();
