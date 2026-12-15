import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { AddressInfo } from 'node:net';
import { createApp } from '../server.ts';

const DB_PATH = path.resolve(process.cwd(), 'data', 'school_db.json');
const BACKUP_PATH = path.resolve(process.cwd(), 'data', 'school_db.json.testbak');
const MIGRATION_PATH = path.resolve(
  process.cwd(),
  'supabase',
  'migrations',
  '001_digital_ecosystem_rbac_attendance.sql'
);

let server: http.Server;
let baseUrl = '';
let hadExistingDb = false;

async function api(
  urlPath: string,
  options: RequestInit & { token?: string } = {}
): Promise<{ status: number; json: any; buffer: Buffer; headers: Headers }> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${baseUrl}${urlPath}`, {
    ...options,
    headers,
  });
  const arrayBuf = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  let json: any = null;
  const text = buffer.toString('utf-8');
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, json, buffer, headers: res.headers };
}

describe('43-MAKTAB Digital Ecosystem RBAC & Smart Attendance API Tests', () => {
  let studentAToken = '';
  let studentBToken = '';
  let adminToken = '';
  let superAdminToken = '';
  let teacherToken = '';
  let teacherId = '';

  before(async () => {
    if (fs.existsSync(DB_PATH)) {
      hadExistingDb = true;
      fs.copyFileSync(DB_PATH, BACKUP_PATH);
      fs.unlinkSync(DB_PATH);
    }

    const app = await createApp({ attachVite: false });
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    if (hadExistingDb && fs.existsSync(BACKUP_PATH)) {
      fs.copyFileSync(BACKUP_PATH, DB_PATH);
      fs.unlinkSync(BACKUP_PATH);
    }
  });

  it('serves health check and verified school metadata', async () => {
    const health = await api('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.status, 'ok');
    assert.equal(health.json.ecosystem, '43-MAKTAB DIGITAL ECOSYSTEM');

    const school = await api('/api/school');
    assert.equal(school.status, 200);
    assert.ok(school.json.school.telegramChannel.includes('oltiariq_43_maktab'));
    const deputy = school.json.leadership.find((p: any) =>
      String(p.fullName).includes('Boymatov')
    );
    assert.ok(deputy);
    assert.equal(deputy.role, 'Direktor o‘rinbosari');

    const classes = await api('/api/classes');
    assert.equal(classes.status, 200);
    assert.ok(Array.isArray(classes.json) && classes.json.length >= 23);
  });

  it('rejects unauthenticated requests to protected routes with 401', async () => {
    const r1 = await api('/api/reports');
    assert.equal(r1.status, 401);

    const r2 = await api('/api/admin/stats');
    assert.equal(r2.status, 401);

    const r3 = await api('/api/super-admin/dashboard');
    assert.equal(r3.status, 401);

    const r4 = await api('/api/attendance/dashboard');
    assert.equal(r4.status, 401);

    const r5 = await api('/api/voice', {
      method: 'POST',
      body: JSON.stringify({ title: 'Test taklif', description: 'Kamida onta belgi bor', category: 'IT' }),
    });
    assert.equal(r5.status, 401);
  });

  it('enforces one-time secure Super Admin bootstrap and locks repeat attempts', async () => {
    const statusBefore = await api('/api/auth/bootstrap-status');
    assert.equal(statusBefore.status, 200);
    assert.equal(statusBefore.json.bootstrapped, false);

    const boot = await api('/api/auth/bootstrap-super-admin', {
      method: 'POST',
      body: JSON.stringify({
        username: `superadmin_test_${Date.now()}`,
        password: 'SuperPassword123!',
        fullName: 'Asosiy Super Admin',
        bootstrapSecret: process.env.SUPER_ADMIN_BOOTSTRAP_SECRET || undefined,
      }),
    });
    assert.equal(boot.status, 201);
    assert.equal(boot.json.user.role, 'super_admin');
    assert.ok(boot.json.token);
    superAdminToken = boot.json.token;

    const statusAfter = await api('/api/auth/bootstrap-status');
    assert.equal(statusAfter.status, 200);
    assert.equal(statusAfter.json.bootstrapped, true);

    const secondAttempt = await api('/api/auth/bootstrap-super-admin', {
      method: 'POST',
      body: JSON.stringify({
        username: `rogue_super_${Date.now()}`,
        password: 'RoguePassword123!',
        fullName: 'Rogue Attempt',
      }),
    });
    assert.equal(secondAttempt.status, 409);
  });

  it('rejects public student registration (403) and lets admin manage student accounts', async () => {
    const suffix = Date.now();

    // Public self-registration must be disabled
    const publicReg = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: `public_blocked_${suffix}`,
        password: 'password123',
        fullName: 'Bloklangan Royxat',
        className: '9A',
      }),
    });
    assert.equal(publicReg.status, 403);

    // Log in Admin to create student login accounts
    const adminUsername = process.env.ADMIN_USERNAME || 'ShuhratjonDEV';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin2011';
    const login = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: adminUsername, password: adminPassword }),
    });
    assert.equal(login.status, 200);
    assert.equal(login.json.user.role, 'admin');
    adminToken = login.json.token;

    // Create Student A & Student B via Admin endpoint
    const userAName = `test_talaba_a_${suffix}`;
    const userBName = `test_talaba_b_${suffix}`;
    const tempUserName = `test_talaba_tmp_${suffix}`;

    const createA = await api('/api/admin/students-users', {
      method: 'POST',
      token: adminToken,
      body: JSON.stringify({
        username: userAName,
        password: 'password123',
        fullName: 'Test Talaba A',
        className: '9A',
      }),
    });
    assert.equal(createA.status, 201);
    assert.equal(createA.json.role, 'student');

    const createB = await api('/api/admin/students-users', {
      method: 'POST',
      token: adminToken,
      body: JSON.stringify({
        username: userBName,
        password: 'password123',
        fullName: 'Test Talaba B',
        className: '10A',
      }),
    });
    assert.equal(createB.status, 201);
    assert.equal(createB.json.role, 'student');

    // Create, block, reset password, and delete a temporary student account
    const createTmp = await api('/api/admin/students-users', {
      method: 'POST',
      token: adminToken,
      body: JSON.stringify({
        username: tempUserName,
        password: 'password123',
        fullName: 'Vaqtinchalik Talaba',
        className: '8A',
      }),
    });
    assert.equal(createTmp.status, 201);
    const tmpId = createTmp.json.id;

    const blockTmp = await api(`/api/admin/students-users/${tmpId}`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ status: 'suspended' }),
    });
    assert.equal(blockTmp.status, 200);
    assert.equal(blockTmp.json.status, 'suspended');

    const blockedLogin = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: tempUserName, password: 'password123' }),
    });
    assert.equal(blockedLogin.status, 401);

    const delTmp = await api(`/api/admin/students-users/${tmpId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delTmp.status, 200);

    // Log in Student A & Student B
    const loginA = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: userAName, password: 'password123' }),
    });
    assert.equal(loginA.status, 200);
    assert.equal(loginA.json.user.role, 'student');
    studentAToken = loginA.json.token;

    const loginB = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: userBName, password: 'password123' }),
    });
    assert.equal(loginB.status, 200);
    studentBToken = loginB.json.token;

    const me = await api('/api/auth/me', { token: studentAToken });
    assert.equal(me.status, 200);
    assert.equal(me.json.user.role, 'student');

    const forbiddenAdmin = await api('/api/admin/stats', { token: studentAToken });
    assert.equal(forbiddenAdmin.status, 403);

    const forbiddenStudentsUsers = await api('/api/admin/students-users', { token: studentAToken });
    assert.equal(forbiddenStudentsUsers.status, 403);

    const forbiddenSuper = await api('/api/super-admin/dashboard', { token: studentAToken });
    assert.equal(forbiddenSuper.status, 403);

    const forbiddenAtt = await api('/api/attendance/dashboard', { token: studentAToken });
    assert.equal(forbiddenAtt.status, 403);
  });

  it('strictly enforces admin vs super_admin boundaries and report isolation', async () => {
    // Regular admin CANNOT access Super Admin routes or user/role elevation routes
    const superAttempt = await api('/api/super-admin/dashboard', { token: adminToken });
    assert.equal(superAttempt.status, 403);

    const adminCreateAttempt = await api('/api/super-admin/admins', {
      method: 'POST',
      token: adminToken,
      body: JSON.stringify({
        username: 'fake_admin_attempt',
        password: 'password123',
        fullName: 'Fake Admin',
        role: 'admin',
      }),
    });
    assert.equal(adminCreateAttempt.status, 403);

    const legacyUsersList = await api('/api/admin/users', { token: adminToken });
    assert.equal(legacyUsersList.status, 403);

    const created = await api('/api/reports', {
      method: 'POST',
      token: studentAToken,
      body: JSON.stringify({
        title: 'Informatika xonasi proyektor muammosi',
        description: '204-xonadagi proyektor kabeli ulanmayapti, tekshirish zarur.',
        category: 'IT',
        location: '204-xona',
      }),
    });
    assert.equal(created.status, 201);
    const reportId = created.json.id;

    // Student B must NOT see Student A's report
    const listB = await api('/api/reports', { token: studentBToken });
    assert.equal(listB.status, 200);
    assert.ok(!listB.json.some((r: any) => r.id === reportId));

    // Admin sees and updates status
    const listAdmin = await api('/api/reports', { token: adminToken });
    assert.equal(listAdmin.status, 200);
    assert.ok(listAdmin.json.some((r: any) => r.id === reportId));

    const updated = await api(`/api/reports/${reportId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ status: 'Jarayonda', adminComment: 'Texnik mutaxassis yuborildi' }),
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.json.status, 'Jarayonda');
  });

  it('allows Super Admin to create teacher, assign class 8A, and enforces Smart Attendance scoping & duplicate locks', async () => {
    const suffix = Date.now();
    const createTeacher = await api('/api/super-admin/admins', {
      method: 'POST',
      token: superAdminToken,
      body: JSON.stringify({
        username: `teacher_${suffix}`,
        password: 'TeacherPassword123',
        fullName: 'Karimova Dilnoza',
        role: 'teacher',
        subject: 'Informatika',
        phone: '+998901234567',
      }),
    });
    assert.equal(createTeacher.status, 201);
    assert.equal(createTeacher.json.role, 'teacher');
    teacherId = createTeacher.json.id;

    // Admin cannot delete/modify a teacher via /api/admin/students-users/:id (403)
    const adminTeacherTouch = await api(`/api/admin/students-users/${teacherId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(adminTeacherTouch.status, 403);

    // Assign 8A class to this teacher
    const assignClass = await api('/api/super-admin/teacher-classes', {
      method: 'POST',
      token: superAdminToken,
      body: JSON.stringify({
        teacherId,
        className: '8A',
        subject: 'Informatika',
        isHomeroom: true,
      }),
    });
    assert.equal(assignClass.status, 201);

    // Login as teacher
    const teacherLogin = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: `teacher_${suffix}`,
        password: 'TeacherPassword123',
      }),
    });
    assert.equal(teacherLogin.status, 200);
    assert.equal(teacherLogin.json.user.role, 'teacher');
    teacherToken = teacherLogin.json.token;

    const teacherMe = await api('/api/auth/me', { token: teacherToken });
    assert.equal(teacherMe.status, 200);
    assert.ok(teacherMe.json.assignedClasses.includes('8A'));

    // Teacher CANNOT access Admin or Super Admin routes
    const tAdminForbidden = await api('/api/admin/stats', { token: teacherToken });
    assert.equal(tAdminForbidden.status, 403);
    const tSuperForbidden = await api('/api/super-admin/dashboard', { token: teacherToken });
    assert.equal(tSuperForbidden.status, 403);

    // Teacher sees ONLY 8A in /api/attendance/classes
    const myClasses = await api('/api/attendance/classes', { token: teacherToken });
    assert.equal(myClasses.status, 200);
    assert.equal(myClasses.json.length, 1);
    assert.equal(myClasses.json[0].name, '8A');

    // Teacher gets 403 when querying unassigned class 9A students
    const unassignedStudents = await api('/api/attendance/students?className=9A', { token: teacherToken });
    assert.equal(unassignedStudents.status, 403);

    // Teacher loads 8A students
    const students8A = await api('/api/attendance/students?className=8A', { token: teacherToken });
    assert.equal(students8A.status, 200);
    assert.ok(Array.isArray(students8A.json) && students8A.json.length >= 1);

    const today = new Date().toISOString().slice(0, 10);
    const entries = students8A.json.map((s: any, idx: number) => ({
      studentId: s.id,
      status: idx === 0 ? 'late' : idx === 1 ? 'excused' : 'present',
      note: idx === 0 ? '5 daqiqa kechikdi' : undefined,
    }));

    // Create attendance session for 8A
    const createdSession = await api('/api/attendance/sessions', {
      method: 'POST',
      token: teacherToken,
      body: JSON.stringify({
        className: '8A',
        sessionDate: today,
        lessonNumber: 2,
        subject: 'Informatika',
        entries,
      }),
    });
    assert.equal(createdSession.status, 201);
    const sessionId = createdSession.json.session.id;

    // Duplicate (8A, today, lesson 2) MUST fail with 409 Conflict
    const dupSession = await api('/api/attendance/sessions', {
      method: 'POST',
      token: teacherToken,
      body: JSON.stringify({
        className: '8A',
        sessionDate: today,
        lessonNumber: 2,
        subject: 'Informatika',
        entries,
      }),
    });
    assert.equal(dupSession.status, 409);

    // Teacher CANNOT create session for unassigned 9A (403)
    const forbiddenSession = await api('/api/attendance/sessions', {
      method: 'POST',
      token: teacherToken,
      body: JSON.stringify({
        className: '9A',
        sessionDate: today,
        lessonNumber: 2,
        entries: [{ studentId: students8A.json[0].id, status: 'present' }],
      }),
    });
    assert.equal(forbiddenSession.status, 403);

    // Edit existing 8A session (mark first student present)
    const editedEntries = entries.map((e: any, idx: number) =>
      idx === 0 ? { ...e, status: 'present' } : e
    );
    const editRes = await api(`/api/attendance/sessions/${sessionId}`, {
      method: 'PUT',
      token: teacherToken,
      body: JSON.stringify({ entries: editedEntries }),
    });
    assert.equal(editRes.status, 200);
    assert.ok(editRes.json.changesCount >= 1);

    // Admin exports attendance to Excel (.xlsx binary starts with 'PK')
    const attExcel = await api(`/api/attendance/export/excel?date=${today}`, { token: adminToken });
    assert.equal(attExcel.status, 200);
    assert.ok(
      attExcel.headers.get('content-type')?.includes('spreadsheetml.sheet')
    );
    assert.equal(attExcel.buffer.subarray(0, 2).toString('ascii'), 'PK');
  });

  it('enforces Teacher report pending-only edits, Admin Excel export, and Super Admin admin management', async () => {
    // Teacher creates report
    const tReport = await api('/api/reports', {
      method: 'POST',
      token: teacherToken,
      body: JSON.stringify({
        title: '8A sinf interaktiv doskasi',
        description: 'Interaktiv doska qalami sensorini qayta kalibrlash kerak.',
        category: 'Texnik qurilmalar',
        location: '305-xona (8A)',
      }),
    });
    assert.equal(tReport.status, 201);
    const tRepId = tReport.json.id;

    // Teacher can edit while status === 'Yuborildi'
    const tEditOk = await api(`/api/reports/${tRepId}`, {
      method: 'PUT',
      token: teacherToken,
      body: JSON.stringify({
        title: '8A sinf interaktiv doskasi (yangilandi)',
      }),
    });
    assert.equal(tEditOk.status, 200);
    assert.equal(tEditOk.json.title, '8A sinf interaktiv doskasi (yangilandi)');

    // Admin updates status -> Teacher can no longer edit
    const statusUpdate = await api(`/api/reports/${tRepId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ status: 'Jarayonda', adminComment: 'Usta ko‘rmoqda' }),
    });
    assert.equal(statusUpdate.status, 200);

    const tEditLocked = await api(`/api/reports/${tRepId}`, {
      method: 'PUT',
      token: teacherToken,
      body: JSON.stringify({ title: 'Endi ozgartirish mumkin emas' }),
    });
    assert.equal(tEditLocked.status, 403);

    // Admin exports filtered reports Excel
    const repExcel = await api('/api/reports/export/excel?category=Texnik+qurilmalar', {
      token: adminToken,
    });
    assert.equal(repExcel.status, 200);
    assert.equal(repExcel.buffer.subarray(0, 2).toString('ascii'), 'PK');

    // Super Admin creates and then revokes a secondary admin
    const newAdm = await api('/api/super-admin/admins', {
      method: 'POST',
      token: superAdminToken,
      body: JSON.stringify({
        username: `adm_temp_${Date.now()}`,
        password: 'AdminPassword123',
        fullName: 'Vaqtinchalik Admin',
        role: 'admin',
      }),
    });
    assert.equal(newAdm.status, 201);
    assert.equal(newAdm.json.role, 'admin');

    const revoke = await api(`/api/super-admin/admins/${newAdm.json.id}`, {
      method: 'DELETE',
      token: superAdminToken,
    });
    assert.equal(revoke.status, 200);
    assert.equal(revoke.json.user.role, 'student');

    // Super Admin suspends teacher -> teacher token immediately rejected
    const suspend = await api(`/api/super-admin/users/${teacherId}/status`, {
      method: 'PATCH',
      token: superAdminToken,
      body: JSON.stringify({ status: 'suspended' }),
    });
    assert.equal(suspend.status, 200);

    const blockedTeacherMe = await api('/api/auth/me', { token: teacherToken });
    assert.equal(blockedTeacherMe.status, 403);
  });

  it('maintains immutable Super Admin Audit Logs and verifies SQL migration security', async () => {
    const logs = await api('/api/super-admin/audit-logs', { token: superAdminToken });
    assert.equal(logs.status, 200);
    assert.ok(Array.isArray(logs.json) && logs.json.length >= 5);

    const actions = new Set(logs.json.map((l: any) => l.action));
    assert.ok(actions.has('SUPER_ADMIN_BOOTSTRAP'));
    assert.ok(actions.has('TEACHER_CLASS_ASSIGN'));
    assert.ok(actions.has('ATTENDANCE_CREATE'));
    assert.ok(actions.has('ATTENDANCE_UPDATE'));
    assert.ok(actions.has('ADMIN_REVOKE'));
    assert.ok(actions.has('STUDENT_ACCOUNT_CREATE'));

    // Tampering with audit logs returns 405 Method Not Allowed
    const delAudit = await api('/api/super-admin/audit-logs', {
      method: 'DELETE',
      token: superAdminToken,
    });
    assert.equal(delAudit.status, 405);

    // Verify Supabase migration file contains all tables, RLS, SECURITY DEFINER, and uniqueness constraints
    const sql = fs.readFileSync(MIGRATION_PATH, 'utf-8');
    const requiredTables = [
      'system_bootstrap_state',
      'profiles',
      'classes',
      'students',
      'teacher_classes',
      'attendance_sessions',
      'attendance',
      'reports',
      'audit_logs',
    ];
    for (const tbl of requiredTables) {
      assert.ok(sql.includes(`CREATE TABLE IF NOT EXISTS public.${tbl}`), `Missing table ${tbl}`);
      assert.ok(sql.includes(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY`), `Missing RLS on ${tbl}`);
    }
    assert.ok(sql.includes('UNIQUE (class_name, session_date, lesson_number)'));
    assert.ok(sql.includes('UNIQUE (session_id, student_id)'));
    assert.ok(sql.includes('SECURITY DEFINER'));
    assert.ok(sql.includes('prevent_unauthorized_role_escalation'));
  });

  it('handles Event Center CRUD, registration, capacity, and cancellation', async () => {
    const create = await api('/api/events', {
      method: 'POST',
      token: adminToken,
      body: JSON.stringify({
        title: 'Test IT Xakaton 43',
        description: 'Maktab o‘quvchilari uchun dasturlash musobaqasi',
        eventDate: '2026-12-10',
        startTime: '14:00',
        location: '204-xona IT Lab',
        category: 'IT',
        maxParticipants: 30,
      }),
    });
    assert.equal(create.status, 201);
    const eventId = create.json.id;

    const reg = await api(`/api/events/${eventId}/register`, {
      method: 'POST',
      token: studentAToken,
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.json.participantsCount, 1);

    const dup = await api(`/api/events/${eventId}/register`, {
      method: 'POST',
      token: studentAToken,
    });
    assert.equal(dup.status, 400);

    const cancel = await api(`/api/events/${eventId}/register`, {
      method: 'DELETE',
      token: studentAToken,
    });
    assert.equal(cancel.status, 200);
    assert.equal(cancel.json.participantsCount, 0);

    const del = await api(`/api/events/${eventId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(del.status, 200);
  });

  it('handles Student Voice proposals, single-vote toggle, and admin moderation', async () => {
    const post = await api('/api/voice', {
      method: 'POST',
      token: studentAToken,
      body: JSON.stringify({
        title: 'Maktab AI klubini kengaytirish',
        description: 'Haftada ikki marta amaliy Python va sun’iy intellekt darslarini tashkil qilish.',
        category: 'IT',
      }),
    });
    assert.equal(post.status, 201);
    assert.equal(post.json.votesCount, 1);
    assert.equal(post.json.hasVoted, true);
    const voiceId = post.json.id;

    const unvote = await api(`/api/voice/${voiceId}/vote`, {
      method: 'POST',
      token: studentAToken,
    });
    assert.equal(unvote.status, 200);
    assert.equal(unvote.json.votesCount, 0);
    assert.equal(unvote.json.hasVoted, false);

    const voteB = await api(`/api/voice/${voiceId}/vote`, {
      method: 'POST',
      token: studentBToken,
    });
    assert.equal(voteB.status, 200);
    assert.equal(voteB.json.votesCount, 1);

    const mod = await api(`/api/voice/${voiceId}`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ status: 'Qabul qilindi', adminResponse: 'Yangi jadvalga kiritildi.' }),
    });
    assert.equal(mod.status, 200);
    assert.equal(mod.json.status, 'Qabul qilindi');
  });

  it('tracks Digital Library download counts and Digital Report visibility', async () => {
    const lib = await api('/api/library', {
      method: 'POST',
      token: adminToken,
      body: JSON.stringify({
        title: 'Test Python Asoslari',
        description: 'O‘quvchilar uchun amaliy qo‘llanma',
        category: 'Dasturlash',
        resourceType: 'PDF',
        author: 'Informatika kafedrasi',
        previewText: 'Python darslari konspekti',
      }),
    });
    assert.equal(lib.status, 201);
    const libId = lib.json.id;

    const dl = await api(`/api/library/${libId}/download`, { method: 'POST' });
    assert.equal(dl.status, 200);
    assert.equal(dl.json.downloads, 1);

    const draftRep = await api('/api/digital-reports', {
      method: 'POST',
      token: adminToken,
      body: JSON.stringify({
        title: 'Yashirin Qoralama Hisobot',
        reportType: 'IT faoliyati',
        periodType: 'Oylik',
        periodLabel: '2026-yil Dekabr',
        summary: 'Bu qoralama hisobot ommaga ko‘rinmasligi kerak.',
        status: 'draft',
      }),
    });
    assert.equal(draftRep.status, 201);

    const publicList = await api('/api/digital-reports', { token: studentAToken });
    assert.equal(publicList.status, 200);
    assert.ok(!publicList.json.some((r: any) => r.id === draftRep.json.id));

    const adminList = await api('/api/digital-reports?all=true', { token: adminToken });
    assert.equal(adminList.status, 200);
    assert.ok(adminList.json.some((r: any) => r.id === draftRep.json.id));
  });

  it('reports honest AI configuration status, School Pulse stats, and global search', async () => {
    const aiStatus = await api('/api/ai/status');
    assert.equal(aiStatus.status, 200);
    assert.equal(typeof aiStatus.json.configured, 'boolean');

    if (!aiStatus.json.configured) {
      const aiChat = await api('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: 'Salom' }),
      });
      assert.equal(aiChat.status, 503);
      assert.equal(aiChat.json.code, 'AI_NOT_CONFIGURED');
    } else {
      const aiChatGuest = await api('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: 'Salom, 43-maktab haqida qisqacha ayt.' }),
      });
      assert.notEqual(aiChatGuest.status, 401);
    }

    const pulse = await api('/api/pulse');
    assert.equal(pulse.status, 200);
    assert.ok(pulse.json.overview);
    assert.equal(typeof pulse.json.overview.totalClasses, 'number');
    assert.ok(pulse.json.overview.totalClasses >= 23);

    const search = await api('/api/search?q=Python');
    assert.equal(search.status, 200);
    assert.ok(Array.isArray(search.json));
  });
});
