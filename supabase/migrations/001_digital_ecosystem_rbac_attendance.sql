-- ============================================================================
-- 43-MAKTAB DIGITAL ECOSYSTEM
-- Migration 001: RBAC (super_admin, admin, teacher, student),
-- Classes, Students, Teacher-Class Assignments, Smart Attendance, Reports & Audit Logs
-- Safe & Idempotent (non-destructive) + Recursion-Free RLS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. System Bootstrap State (atomic single-row lock preventing bootstrap reuse)
CREATE TABLE IF NOT EXISTS public.system_bootstrap_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  is_bootstrapped BOOLEAN NOT NULL DEFAULT FALSE,
  bootstrapped_profile_id TEXT,
  bootstrapped_username TEXT,
  bootstrapped_at TIMESTAMPTZ
);

INSERT INTO public.system_bootstrap_state (id, is_bootstrapped)
VALUES (1, FALSE)
ON CONFLICT (id) DO NOTHING;

-- 2. Profiles (app user directory & canonical RBAC roles)
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  username TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('super_admin', 'admin', 'teacher', 'student')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  class_name TEXT,
  subject TEXT,
  phone TEXT,
  email TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(status);
CREATE INDEX IF NOT EXISTS idx_profiles_auth_user_id ON public.profiles(auth_user_id);

-- 3. Classes
CREATE TABLE IF NOT EXISTS public.classes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  grade INTEGER NOT NULL CHECK (grade BETWEEN 1 AND 12),
  shift INTEGER NOT NULL DEFAULT 1,
  room TEXT,
  class_teacher_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Students Roster
CREATE TABLE IF NOT EXISTS public.students (
  id TEXT PRIMARY KEY,
  profile_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  class_name TEXT NOT NULL REFERENCES public.classes(name) ON UPDATE CASCADE ON DELETE CASCADE,
  student_code TEXT,
  parent_phone TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'transferred')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_students_class_name ON public.students(class_name);

-- 5. Teacher -> Class Assignments
CREATE TABLE IF NOT EXISTS public.teacher_classes (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  class_name TEXT NOT NULL REFERENCES public.classes(name) ON UPDATE CASCADE ON DELETE CASCADE,
  subject TEXT,
  is_homeroom BOOLEAN NOT NULL DEFAULT FALSE,
  assigned_by TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (teacher_id, class_name)
);

CREATE INDEX IF NOT EXISTS idx_teacher_classes_teacher ON public.teacher_classes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_classes_class ON public.teacher_classes(class_name);

-- 6. Smart Attendance Sessions
-- Strict duplicate protection: max 1 session per (class_name, session_date, lesson_number)
CREATE TABLE IF NOT EXISTS public.attendance_sessions (
  id TEXT PRIMARY KEY,
  class_name TEXT NOT NULL REFERENCES public.classes(name) ON UPDATE CASCADE ON DELETE CASCADE,
  session_date DATE NOT NULL,
  lesson_number INTEGER NOT NULL CHECK (lesson_number BETWEEN 1 AND 8),
  subject TEXT,
  teacher_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (class_name, session_date, lesson_number)
);

CREATE INDEX IF NOT EXISTS idx_attendance_sessions_date ON public.attendance_sessions(session_date);
CREATE INDEX IF NOT EXISTS idx_attendance_sessions_teacher ON public.attendance_sessions(teacher_id);

-- 7. Smart Attendance Records
-- Strict duplicate protection: max 1 status row per (session_id, student_id)
CREATE TABLE IF NOT EXISTS public.attendance (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES public.attendance_sessions(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  class_name TEXT NOT NULL,
  session_date DATE NOT NULL,
  lesson_number INTEGER NOT NULL CHECK (lesson_number BETWEEN 1 AND 8),
  status TEXT NOT NULL CHECK (status IN ('present', 'excused', 'unexcused', 'late')),
  note TEXT,
  marked_by TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_attendance_session_id ON public.attendance(session_id);
CREATE INDEX IF NOT EXISTS idx_attendance_student_id ON public.attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date_class ON public.attendance(session_date, class_name);

-- 8. Reports (Smart School Reports & Teacher Reports)
CREATE TABLE IF NOT EXISTS public.reports (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL DEFAULT 'student',
  class_name TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  image_url TEXT,
  status TEXT NOT NULL DEFAULT 'Yuborildi',
  admin_comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_user_id ON public.reports(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);

-- 9. Immutable Audit Logs (append-only security & activity ledger)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  actor_username TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs(actor_id);

-- ============================================================================
-- SECURITY DEFINER HELPERS (Prevent RLS recursion on profiles & teacher_classes)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id
  FROM public.profiles
  WHERE auth_user_id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.profiles
  WHERE auth_user_id = auth.uid()
    AND status = 'active'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() = 'super_admin', FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_super()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() IN ('super_admin', 'admin'), FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_teacher_of_class(target_class TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.teacher_classes tc
    JOIN public.profiles p ON p.id = tc.teacher_id
    WHERE p.auth_user_id = auth.uid()
      AND p.status = 'active'
      AND p.role IN ('teacher', 'admin', 'super_admin')
      AND tc.class_name = target_class
  );
$$;

-- ============================================================================
-- ROLE ESCALATION & SUPER ADMIN PROTECTION TRIGGER
-- Prevents non-super_admin DB clients from altering roles or touching super_admin
-- ============================================================================

CREATE OR REPLACE FUNCTION public.prevent_unauthorized_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role TEXT;
BEGIN
  -- Allow trusted backend/service-role connections (auth.uid() IS NULL)
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  caller_role := public.current_user_role();

  IF TG_OP = 'UPDATE' THEN
    IF OLD.role = 'super_admin' AND caller_role <> 'super_admin' THEN
      RAISE EXCEPTION 'Only super_admin can modify a super_admin account';
    END IF;

    IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.status IS DISTINCT FROM OLD.status)
       AND caller_role <> 'super_admin' THEN
      RAISE EXCEPTION 'Unauthorized role or status modification blocked';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF OLD.role = 'super_admin' THEN
      RAISE EXCEPTION 'Super Admin account cannot be deleted';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_role_guard ON public.profiles;
CREATE TRIGGER trg_profiles_role_guard
  BEFORE UPDATE OR DELETE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_unauthorized_role_escalation();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.system_bootstrap_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- system_bootstrap_state: strictly locked to server service_role / super_admin read
DROP POLICY IF EXISTS "bootstrap_super_admin_read" ON public.system_bootstrap_state;
CREATE POLICY "bootstrap_super_admin_read" ON public.system_bootstrap_state
  FOR SELECT USING (public.is_super_admin());

-- profiles
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
CREATE POLICY "profiles_select_policy" ON public.profiles
  FOR SELECT USING (
    auth.uid() = auth_user_id
    OR public.is_super_admin()
    OR (public.is_admin_or_super() AND role IN ('admin', 'teacher', 'student'))
  );

DROP POLICY IF EXISTS "profiles_update_self_or_super" ON public.profiles;
CREATE POLICY "profiles_update_self_or_super" ON public.profiles
  FOR UPDATE USING (
    auth.uid() = auth_user_id OR public.is_super_admin()
  )
  WITH CHECK (
    auth.uid() = auth_user_id OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "profiles_super_admin_insert" ON public.profiles;
CREATE POLICY "profiles_super_admin_insert" ON public.profiles
  FOR INSERT WITH CHECK (public.is_super_admin());

-- classes
DROP POLICY IF EXISTS "classes_select_authenticated" ON public.classes;
CREATE POLICY "classes_select_authenticated" ON public.classes
  FOR SELECT USING (
    public.is_admin_or_super()
    OR public.is_teacher_of_class(name)
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.auth_user_id = auth.uid() AND p.class_name = classes.name)
  );

DROP POLICY IF EXISTS "classes_admin_write" ON public.classes;
CREATE POLICY "classes_admin_write" ON public.classes
  FOR ALL USING (public.is_admin_or_super())
  WITH CHECK (public.is_admin_or_super());

-- students
DROP POLICY IF EXISTS "students_select_scoped" ON public.students;
CREATE POLICY "students_select_scoped" ON public.students
  FOR SELECT USING (
    public.is_admin_or_super()
    OR public.is_teacher_of_class(class_name)
    OR profile_id = public.current_profile_id()
  );

DROP POLICY IF EXISTS "students_admin_write" ON public.students;
CREATE POLICY "students_admin_write" ON public.students
  FOR ALL USING (public.is_admin_or_super())
  WITH CHECK (public.is_admin_or_super());

-- teacher_classes
DROP POLICY IF EXISTS "teacher_classes_select_scoped" ON public.teacher_classes;
CREATE POLICY "teacher_classes_select_scoped" ON public.teacher_classes
  FOR SELECT USING (
    public.is_admin_or_super()
    OR teacher_id = public.current_profile_id()
  );

DROP POLICY IF EXISTS "teacher_classes_super_admin_write" ON public.teacher_classes;
CREATE POLICY "teacher_classes_super_admin_write" ON public.teacher_classes
  FOR ALL USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- attendance_sessions
DROP POLICY IF EXISTS "attendance_sessions_select_scoped" ON public.attendance_sessions;
CREATE POLICY "attendance_sessions_select_scoped" ON public.attendance_sessions
  FOR SELECT USING (
    public.is_admin_or_super()
    OR public.is_teacher_of_class(class_name)
  );

DROP POLICY IF EXISTS "attendance_sessions_insert_scoped" ON public.attendance_sessions;
CREATE POLICY "attendance_sessions_insert_scoped" ON public.attendance_sessions
  FOR INSERT WITH CHECK (
    public.is_admin_or_super()
    OR (public.is_teacher_of_class(class_name) AND teacher_id = public.current_profile_id())
  );

DROP POLICY IF EXISTS "attendance_sessions_update_scoped" ON public.attendance_sessions;
CREATE POLICY "attendance_sessions_update_scoped" ON public.attendance_sessions
  FOR UPDATE USING (
    public.is_admin_or_super()
    OR public.is_teacher_of_class(class_name)
  )
  WITH CHECK (
    public.is_admin_or_super()
    OR public.is_teacher_of_class(class_name)
  );

-- attendance
DROP POLICY IF EXISTS "attendance_select_scoped" ON public.attendance;
CREATE POLICY "attendance_select_scoped" ON public.attendance
  FOR SELECT USING (
    public.is_admin_or_super()
    OR public.is_teacher_of_class(class_name)
    OR EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = attendance.student_id AND s.profile_id = public.current_profile_id()
    )
  );

DROP POLICY IF EXISTS "attendance_insert_scoped" ON public.attendance;
CREATE POLICY "attendance_insert_scoped" ON public.attendance
  FOR INSERT WITH CHECK (
    public.is_admin_or_super()
    OR (public.is_teacher_of_class(class_name) AND marked_by = public.current_profile_id())
  );

DROP POLICY IF EXISTS "attendance_update_scoped" ON public.attendance;
CREATE POLICY "attendance_update_scoped" ON public.attendance
  FOR UPDATE USING (
    public.is_admin_or_super()
    OR public.is_teacher_of_class(class_name)
  )
  WITH CHECK (
    public.is_admin_or_super()
    OR public.is_teacher_of_class(class_name)
  );

-- reports
DROP POLICY IF EXISTS "reports_select_scoped" ON public.reports;
CREATE POLICY "reports_select_scoped" ON public.reports
  FOR SELECT USING (
    public.is_admin_or_super()
    OR user_id = public.current_profile_id()
  );

DROP POLICY IF EXISTS "reports_insert_own" ON public.reports;
CREATE POLICY "reports_insert_own" ON public.reports
  FOR INSERT WITH CHECK (user_id = public.current_profile_id());

DROP POLICY IF EXISTS "reports_update_scoped" ON public.reports;
CREATE POLICY "reports_update_scoped" ON public.reports
  FOR UPDATE USING (
    public.is_admin_or_super()
    OR (user_id = public.current_profile_id() AND status = 'Yuborildi')
  );

-- audit_logs: immutable read-only for super_admin, insert via backend service role or authenticated logger
DROP POLICY IF EXISTS "audit_logs_super_admin_select" ON public.audit_logs;
CREATE POLICY "audit_logs_super_admin_select" ON public.audit_logs
  FOR SELECT USING (public.is_super_admin());

DROP POLICY IF EXISTS "audit_logs_insert_authenticated" ON public.audit_logs;
CREATE POLICY "audit_logs_insert_authenticated" ON public.audit_logs
  FOR INSERT WITH CHECK (actor_id = public.current_profile_id() OR public.is_super_admin());
-- Explicitly NO UPDATE or DELETE policies on audit_logs (immutable ledger)
