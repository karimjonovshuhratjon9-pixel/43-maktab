import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type {
  AttendanceRecord,
  AttendanceSession,
  AuditLogEntry,
  BootstrapState,
  SchoolClass,
  SmartReport,
  StudentRecord,
  TeacherClassAssignment,
  User,
} from './types.ts';

let cachedAdminClient: SupabaseClient | null = null;

function getSupabaseEnv() {
  const url = process.env.SUPABASE_URL?.trim() || '';
  const anonKey = process.env.SUPABASE_ANON_KEY?.trim() || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  return { url, anonKey, serviceRoleKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, serviceRoleKey } = getSupabaseEnv();
  return Boolean(url && serviceRoleKey && url.startsWith('http'));
}

export function getSupabaseStatus() {
  const { url, anonKey, serviceRoleKey } = getSupabaseEnv();
  return {
    configured: isSupabaseConfigured(),
    hasUrl: Boolean(url),
    hasAnonKey: Boolean(anonKey),
    hasServiceRoleKey: Boolean(serviceRoleKey),
    mode: isSupabaseConfigured() ? 'dual-write (JSON + Supabase)' : 'local-json-fallback',
  };
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (cachedAdminClient) return cachedAdminClient;

  const { url, serviceRoleKey } = getSupabaseEnv();
  cachedAdminClient = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return cachedAdminClient;
}

async function safeSync(label: string, fn: (client: SupabaseClient) => Promise<void>) {
  const client = getSupabaseAdminClient();
  if (!client) return;
  try {
    await fn(client);
  } catch (err: any) {
    console.warn(`[Supabase sync warning:${label}]`, err?.message || err);
  }
}

export async function testSupabaseConnection(): Promise<{
  connected: boolean;
  schemaReady: boolean;
  error?: string;
}> {
  const client = getSupabaseAdminClient();
  if (!client) {
    return {
      connected: false,
      schemaReady: false,
      error: 'SUPABASE_URL yoki SUPABASE_SERVICE_ROLE_KEY .env faylida sozlanmagan.',
    };
  }
  try {
    const { error } = await client.from('profiles').select('id', { count: 'exact', head: true });
    if (error) {
      return {
        connected: true,
        schemaReady: false,
        error: error.message,
      };
    }
    return { connected: true, schemaReady: true };
  } catch (err: any) {
    return {
      connected: false,
      schemaReady: false,
      error: err?.message || 'Supabase ulanish xatoligi',
    };
  }
}

export const supabaseSync = {
  syncBootstrapState(state: BootstrapState) {
    void safeSync('bootstrap', async (client) => {
      await client.from('system_bootstrap_state').upsert({
        id: 1,
        is_bootstrapped: state.isBootstrapped,
        bootstrapped_profile_id: state.bootstrappedUserId || null,
        bootstrapped_username: state.bootstrappedUsername || null,
        bootstrapped_at: state.bootstrappedAt || null,
      });
    });
  },

  syncProfile(user: Omit<User, 'passwordHash'>) {
    void safeSync('profile', async (client) => {
      await client.from('profiles').upsert({
        id: user.id,
        username: user.username,
        full_name: user.fullName,
        role: user.role,
        status: user.status || 'active',
        class_name: user.className || null,
        subject: user.subject || null,
        phone: user.phone || null,
        email: user.email || null,
        bio: user.bio || null,
        created_at: user.createdAt,
        updated_at: new Date().toISOString(),
      });
    });
  },

  syncClasses(classes: SchoolClass[]) {
    void safeSync('classes', async (client) => {
      if (!classes.length) return;
      await client.from('classes').upsert(
        classes.map((c) => ({
          id: c.id,
          name: c.name,
          grade: c.grade,
          shift: c.shift || 1,
          room: c.room || null,
        }))
      );
    });
  },

  syncStudent(student: StudentRecord) {
    void safeSync('student', async (client) => {
      await client.from('students').upsert({
        id: student.id,
        profile_id: student.profileId || null,
        full_name: student.fullName,
        class_name: student.className,
        student_code: student.studentCode || null,
        parent_phone: student.parentPhone || null,
        status: student.status || 'active',
        created_at: student.createdAt,
      });
    });
  },

  syncTeacherClass(assignment: TeacherClassAssignment) {
    void safeSync('teacher_class', async (client) => {
      await client.from('teacher_classes').upsert({
        id: assignment.id,
        teacher_id: assignment.teacherId,
        class_name: assignment.className,
        subject: assignment.subject || null,
        is_homeroom: Boolean(assignment.isHomeroom),
        assigned_by: assignment.assignedBy || null,
        created_at: assignment.createdAt,
      });
    });
  },

  deleteTeacherClass(id: string) {
    void safeSync('delete_teacher_class', async (client) => {
      await client.from('teacher_classes').delete().eq('id', id);
    });
  },

  syncAttendanceSession(session: AttendanceSession, records: AttendanceRecord[]) {
    void safeSync('attendance_session', async (client) => {
      await client.from('attendance_sessions').upsert({
        id: session.id,
        class_name: session.className,
        session_date: session.sessionDate,
        lesson_number: session.lessonNumber,
        subject: session.subject || null,
        teacher_id: session.teacherId,
        notes: session.notes || null,
        created_at: session.createdAt,
        updated_at: session.updatedAt,
      });
      if (records.length > 0) {
        await client.from('attendance').upsert(
          records.map((r) => ({
            id: r.id,
            session_id: r.sessionId,
            student_id: r.studentId,
            class_name: r.className,
            session_date: r.sessionDate,
            lesson_number: r.lessonNumber,
            status: r.status,
            note: r.note || null,
            marked_by: r.markedBy,
            updated_at: r.updatedAt,
          }))
        );
      }
    });
  },

  syncReport(report: SmartReport) {
    void safeSync('report', async (client) => {
      await client.from('reports').upsert({
        id: report.id,
        user_id: report.userId,
        author_name: report.authorName,
        author_role: report.authorRole || 'student',
        class_name: report.className || null,
        title: report.title,
        description: report.description,
        category: report.category,
        location: report.location,
        image_url: report.imageUrl || null,
        status: report.status,
        admin_comment: report.adminComment || null,
        created_at: report.createdAt,
        updated_at: report.updatedAt,
      });
    });
  },

  syncAuditLog(entry: AuditLogEntry) {
    void safeSync('audit_log', async (client) => {
      await client.from('audit_logs').insert({
        id: entry.id,
        actor_id: entry.actorId,
        actor_username: entry.actorUsername,
        actor_role: entry.actorRole,
        action: entry.action,
        entity_type: entry.entityType,
        entity_id: entry.entityId || null,
        details: entry.details,
        metadata: entry.metadata || {},
        created_at: entry.createdAt,
      });
    });
  },
};
