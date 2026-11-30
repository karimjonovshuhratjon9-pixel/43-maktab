import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { DemoProvider, useDemo } from './context/DemoContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { LoginModal } from './components/LoginModal.tsx';
import { EcosystemLayout } from './components/EcosystemLayout.tsx';

// Public & Auth pages
import { LoginPage } from './pages/LoginPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { SchedulePage } from './pages/SchedulePage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { TeachersPage } from './pages/TeachersPage.tsx';
import { NewsPage } from './pages/NewsPage.tsx';
import { NewsDetailPage } from './pages/NewsDetailPage.tsx';
import { AnnouncementsPage } from './pages/AnnouncementsPage.tsx';
import { AchievementsPage } from './pages/AchievementsPage.tsx';
import { VideosPage } from './pages/VideosPage.tsx';
import { GalleryPage } from './pages/GalleryPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { StudentPortalPage } from './pages/StudentPortalPage.tsx';

// Ecosystem workspace pages
import { DashboardPage } from './pages/ecosystem/DashboardPage.tsx';
import { SchoolPulsePage } from './pages/ecosystem/SchoolPulsePage.tsx';
import { AiAssistantPage } from './pages/ecosystem/AiAssistantPage.tsx';
import { SmartReportPage } from './pages/ecosystem/SmartReportPage.tsx';
import { EventCenterPage } from './pages/ecosystem/EventCenterPage.tsx';
import { DigitalLibraryPage } from './pages/ecosystem/DigitalLibraryPage.tsx';
import { StudentVoicePage } from './pages/ecosystem/StudentVoicePage.tsx';
import { DigitalMapPage } from './pages/ecosystem/DigitalMapPage.tsx';
import { DigitalReportPage } from './pages/ecosystem/DigitalReportPage.tsx';
import { ProfilePage } from './pages/ecosystem/ProfilePage.tsx';

// Shared role panel modules
import { SmartAttendanceModule } from './components/panels/SmartAttendanceModule.tsx';
import { ReportsCenterModule } from './components/panels/ReportsCenterModule.tsx';
import { StudentsDirectoryModule } from './components/panels/StudentsDirectoryModule.tsx';
import { TeacherManagementModule } from './components/panels/TeacherManagementModule.tsx';

// Super Admin pages
import { SuperAdminLayout, SuperAdminTab } from './pages/superadmin/SuperAdminLayout.tsx';
import { SuperAdminDashboard } from './pages/superadmin/SuperAdminDashboard.tsx';
import { SuperAdminAdmins } from './pages/superadmin/SuperAdminAdmins.tsx';
import { SuperAdminAuditLogs } from './pages/superadmin/SuperAdminAuditLogs.tsx';
import { SuperAdminSettings } from './pages/superadmin/SuperAdminSettings.tsx';

// Admin modules
import { AdminLayout, AdminTab } from './pages/admin/AdminLayout.tsx';
import { AdminDashboard } from './pages/admin/AdminDashboard.tsx';
import { AdminSchedule } from './pages/admin/AdminSchedule.tsx';
import { AdminClasses } from './pages/admin/AdminClasses.tsx';
import { AdminTeachers } from './pages/admin/AdminTeachers.tsx';
import { AdminNews } from './pages/admin/AdminNews.tsx';
import { AdminAnnouncements } from './pages/admin/AdminAnnouncements.tsx';
import { AdminEvents } from './pages/admin/AdminEvents.tsx';
import { AdminReports } from './pages/admin/AdminReports.tsx';
import { AdminLibrary } from './pages/admin/AdminLibrary.tsx';
import { AdminVoice } from './pages/admin/AdminVoice.tsx';
import { AdminDigitalReports } from './pages/admin/AdminDigitalReports.tsx';
import { AdminNotifications } from './pages/admin/AdminNotifications.tsx';
import { AdminAchievements } from './pages/admin/AdminAchievements.tsx';
import { AdminVideos } from './pages/admin/AdminVideos.tsx';
import { AdminGallery } from './pages/admin/AdminGallery.tsx';
import { AdminMessages } from './pages/admin/AdminMessages.tsx';
import { AdminSettings } from './pages/admin/AdminSettings.tsx';

// Teacher modules
import { TeacherLayout, TeacherTab } from './pages/teacher/TeacherLayout.tsx';
import { TeacherDashboard } from './pages/teacher/TeacherDashboard.tsx';
import { TeacherClassesPage } from './pages/teacher/TeacherClassesPage.tsx';

import { ShieldAlert, LogIn, ArrowLeft } from 'lucide-react';
import { UserRole, SchoolInfo } from './types/index.ts';

const ECOSYSTEM_ROUTES = new Set([
  'dashboard',
  'ecosystem',
  'demo',
  'pulse',
  'ai',
  'reports',
  'events',
  'library',
  'voice',
  'map',
  'digital-reports',
  'profile',
]);

function normalizeAppRole(raw?: string): UserRole {
  const v = String(raw || '').trim().toLowerCase();
  if (v === 'super_admin') return 'super_admin';
  if (v === 'admin') return 'admin';
  if (v === 'teacher') return 'teacher';
  return 'student';
}

function AppContent() {
  const { user, isSuperAdmin, isAdmin, isTeacher } = useAuth();
  const { enterDemoMode, exitDemoMode } = useDemo();
  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    const path = window.location.pathname.replace(/^\//, '');
    return path || 'home';
  });
  const [superAdminTab, setSuperAdminTab] = useState<SuperAdminTab>('dashboard');
  const [adminTab, setAdminTab] = useState<AdminTab>('dashboard');
  const [teacherTab, setTeacherTab] = useState<TeacherTab>('dashboard');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo | null>(null);

  const routePath = currentRoute.split('?')[0];

  useEffect(() => {
    fetch('/api/school')
      .then((res) => res.json())
      .then((data) => {
        if (data.school) {
          setSchoolInfo(data.school);
        }
      })
      .catch((err) => console.error('Failed to load school info:', err));
  }, [routePath]);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.replace(/^\//, '');
      setCurrentRoute(path || 'home');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (routePath === 'demo') {
      enterDemoMode();
    }
  }, [routePath, enterDemoMode]);

  const navigate = (route: string) => {
    setCurrentRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const targetPath = route === 'home' ? '/' : `/${route}`;
    if (window.location.pathname + window.location.search !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  };

  const handleLoginSuccess = (role: UserRole, _targetClass?: string) => {
    exitDemoMode();
    const normalized = normalizeAppRole(role);
    if (normalized === 'super_admin') {
      setSuperAdminTab('dashboard');
      navigate('super-admin');
    } else if (normalized === 'admin') {
      setAdminTab('dashboard');
      navigate('admin');
    } else if (normalized === 'teacher') {
      setTeacherTab('dashboard');
      navigate('teacher');
    } else {
      navigate('dashboard');
    }
  };

  const handleDemoEnter = () => {
    enterDemoMode();
    setIsLoginModalOpen(false);
    navigate('dashboard');
  };

  const renderForbiddenScreen = (title: string, description: string, loginLabel: string) => (
    <div className="min-h-screen ecosystem-ambient text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full glass-panel rounded-3xl p-8 text-center space-y-6 shadow-2xl">
        <div className="w-16 h-16 rounded-3xl bg-rose-500/15 text-rose-400 mx-auto flex items-center justify-center border border-rose-500/25">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-2xl font-extrabold text-white">{title}</h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">{description}</p>
        </div>
        <div className="space-y-3 pt-2">
          <button
            type="button"
            onClick={() => setIsLoginModalOpen(true)}
            className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>{loginLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="w-full py-3 px-4 rounded-xl glass-surface-subtle hover:bg-white/[0.08] text-slate-200 font-bold text-xs transition-all flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Bosh sahifaga qaytish</span>
          </button>
        </div>
      </div>
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onSuccess={handleLoginSuccess}
        onDemoEnter={handleDemoEnter}
      />
    </div>
  );

  // Route: Full-screen Login Page
  if (routePath === 'login') {
    return (
      <LoginPage
        navigate={navigate}
        onSuccess={handleLoginSuccess}
        onDemoEnter={handleDemoEnter}
      />
    );
  }

  // Route: Super Admin Console
  if (routePath === 'super-admin' || routePath.startsWith('super-admin/')) {
    if (!user || !isSuperAdmin) {
      return renderForbiddenScreen(
        '403 — Ruxsat rad etildi',
        'Super Admin konsoliga faqat tizim boshqaruvchisi (super_admin) kira oladi. Oddiy admin, o‘qituvchi yoki o‘quvchi ushbu bo‘limga kira olmaydi.',
        'Super Admin sifatida kirish'
      );
    }

    return (
      <SuperAdminLayout
        currentTab={superAdminTab}
        setTab={setSuperAdminTab}
        navigateHome={() => navigate('home')}
        navigateAdmin={() => {
          setAdminTab('dashboard');
          navigate('admin');
        }}
        navigateEcosystem={() => navigate('dashboard')}
      >
        {superAdminTab === 'dashboard' && <SuperAdminDashboard setTab={setSuperAdminTab} />}
        {superAdminTab === 'admins' && <SuperAdminAdmins />}
        {superAdminTab === 'teachers' && (
          <div className="space-y-8">
            <TeacherManagementModule mode="super_admin" />
            <div className="border-t border-white/10 pt-8">
              <AdminTeachers />
            </div>
          </div>
        )}
        {superAdminTab === 'students' && <StudentsDirectoryModule canManage={true} />}
        {superAdminTab === 'classes' && <AdminClasses />}
        {superAdminTab === 'attendance' && <SmartAttendanceModule mode="super_admin" />}
        {superAdminTab === 'reports' && <ReportsCenterModule mode="super_admin" />}
        {superAdminTab === 'events' && <AdminEvents />}
        {superAdminTab === 'suggestions' && <AdminVoice />}
        {superAdminTab === 'audit-logs' && <SuperAdminAuditLogs />}
        {superAdminTab === 'settings' && (
          <div className="space-y-8">
            <SuperAdminSettings />
            <div className="border-t border-white/10 pt-8">
              <AdminSettings />
            </div>
          </div>
        )}
      </SuperAdminLayout>
    );
  }

  // Route: Admin Workspace
  if (routePath === 'admin' || routePath.startsWith('admin/')) {
    if (!user || !isAdmin) {
      return renderForbiddenScreen(
        '403 — Kirish Taqiqlangan',
        'Administrator paneli faqat vakolatli maktab ma‘muriyati (admin / super_admin) uchun ruxsat etilgan.',
        'Rahbariyat sifatida kirish'
      );
    }

    return (
      <AdminLayout
        currentTab={adminTab}
        setTab={setAdminTab}
        navigateHome={() => navigate('home')}
        navigateEcosystem={() => navigate('dashboard')}
        navigateSuperAdmin={
          isSuperAdmin
            ? () => {
                setSuperAdminTab('dashboard');
                navigate('super-admin');
              }
            : undefined
        }
      >
        {adminTab === 'dashboard' && <AdminDashboard setTab={setAdminTab} />}
        {adminTab === 'attendance' && (
          <SmartAttendanceModule mode={isSuperAdmin ? 'super_admin' : 'admin'} />
        )}
        {adminTab === 'students' && <StudentsDirectoryModule canManage={true} />}
        {adminTab === 'reports' && <AdminReports />}
        {adminTab === 'events' && <AdminEvents />}
        {adminTab === 'library' && <AdminLibrary />}
        {adminTab === 'voice' && <AdminVoice />}
        {adminTab === 'digital-reports' && <AdminDigitalReports />}
        {adminTab === 'notifications' && <AdminNotifications />}
        {adminTab === 'schedule' && <AdminSchedule />}
        {adminTab === 'classes' && <AdminClasses />}
        {adminTab === 'teachers' && (
          <div className="space-y-8">
            <TeacherManagementModule mode={isSuperAdmin ? 'super_admin' : 'admin'} />
            <div className="border-t border-white/10 pt-8">
              <AdminTeachers />
            </div>
          </div>
        )}
        {adminTab === 'achievements' && <AdminAchievements />}
        {adminTab === 'videos' && <AdminVideos />}
        {adminTab === 'news' && <AdminNews />}
        {adminTab === 'announcements' && <AdminAnnouncements />}
        {adminTab === 'gallery' && <AdminGallery />}
        {adminTab === 'messages' && <AdminMessages />}
        {adminTab === 'settings' && <AdminSettings />}
      </AdminLayout>
    );
  }

  // Route: Teacher Workspace
  if (routePath === 'teacher' || routePath.startsWith('teacher/')) {
    if (!user || (!isTeacher && !isAdmin)) {
      return renderForbiddenScreen(
        '403 — O‘qituvchi paneli yopiq',
        'O‘qituvchi ish maydoniga faqat o‘qituvchi (teacher) yoki rahbariyat hisoblari kira oladi.',
        'O‘qituvchi sifatida kirish'
      );
    }

    return (
      <TeacherLayout
        currentTab={teacherTab}
        setTab={setTeacherTab}
        navigateHome={() => navigate('home')}
        navigateEcosystem={() => navigate('dashboard')}
      >
        {teacherTab === 'dashboard' && <TeacherDashboard setTab={setTeacherTab} />}
        {teacherTab === 'classes' && <TeacherClassesPage setTab={setTeacherTab} />}
        {teacherTab === 'attendance' && <SmartAttendanceModule mode="teacher" />}
        {teacherTab === 'reports' && <ReportsCenterModule mode="teacher" />}
        {teacherTab === 'events' && <EventCenterPage openLoginModal={() => setIsLoginModalOpen(true)} />}
        {teacherTab === 'library' && <DigitalLibraryPage />}
        {teacherTab === 'suggestions' && <StudentVoicePage openLoginModal={() => setIsLoginModalOpen(true)} />}
        {teacherTab === 'profile' && <ProfilePage openLoginModal={() => setIsLoginModalOpen(true)} />}
      </TeacherLayout>
    );
  }

  // Route: Digital Ecosystem Workspace
  if (ECOSYSTEM_ROUTES.has(routePath)) {
    const normalizedRoute = routePath === 'ecosystem' || routePath === 'demo' ? 'dashboard' : routePath;
    return (
      <>
        <EcosystemLayout
          currentRoute={normalizedRoute}
          navigate={navigate}
          openLoginModal={() => setIsLoginModalOpen(true)}
        >
          {normalizedRoute === 'dashboard' && (
            <DashboardPage navigate={navigate} openLoginModal={() => setIsLoginModalOpen(true)} />
          )}
          {normalizedRoute === 'pulse' && <SchoolPulsePage />}
          {normalizedRoute === 'ai' && (
            <AiAssistantPage openLoginModal={() => setIsLoginModalOpen(true)} />
          )}
          {normalizedRoute === 'reports' && (
            <SmartReportPage openLoginModal={() => setIsLoginModalOpen(true)} />
          )}
          {normalizedRoute === 'events' && (
            <EventCenterPage openLoginModal={() => setIsLoginModalOpen(true)} />
          )}
          {normalizedRoute === 'library' && <DigitalLibraryPage />}
          {normalizedRoute === 'voice' && (
            <StudentVoicePage openLoginModal={() => setIsLoginModalOpen(true)} />
          )}
          {normalizedRoute === 'map' && <DigitalMapPage />}
          {normalizedRoute === 'digital-reports' && <DigitalReportPage />}
          {normalizedRoute === 'profile' && (
            <ProfilePage openLoginModal={() => setIsLoginModalOpen(true)} />
          )}
        </EcosystemLayout>
        <LoginModal
          isOpen={isLoginModalOpen}
          onClose={() => setIsLoginModalOpen(false)}
          onSuccess={handleLoginSuccess}
          onDemoEnter={handleDemoEnter}
        />
      </>
    );
  }

  // Public School Portal Pages
  const isNewsDetail = routePath.startsWith('news/');
  const newsSlug = isNewsDetail ? routePath.replace('news/', '') : null;

  return (
    <div className="min-h-screen flex flex-col justify-between ecosystem-ambient text-slate-100 font-sans w-full overflow-x-clip">
      <Navbar
        currentRoute={routePath}
        navigate={navigate}
        openLoginModal={() => setIsLoginModalOpen(true)}
        telegramChannel={schoolInfo?.telegramChannel}
      />

      <main className="flex-1 min-w-0 w-full">
        {routePath === 'home' && (
          <HomePage navigate={navigate} openLoginModal={() => setIsLoginModalOpen(true)} />
        )}
        {routePath === 'schedule' && <SchedulePage initialClass="8A" />}
        {routePath === 'about' && <AboutPage />}
        {routePath === 'teachers' && <TeachersPage />}
        {routePath === 'news' && <NewsPage navigate={navigate} />}
        {isNewsDetail && newsSlug && <NewsDetailPage slug={newsSlug} navigate={navigate} />}
        {routePath === 'announcements' && <AnnouncementsPage />}
        {routePath === 'achievements' && <AchievementsPage />}
        {routePath === 'videos' && <VideosPage />}
        {routePath === 'gallery' && <GalleryPage />}
        {routePath === 'contact' && <ContactPage />}
        {routePath === 'student' && <StudentPortalPage navigate={navigate} />}
      </main>

      <Footer navigate={navigate} telegramChannel={schoolInfo?.telegramChannel} />

      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onSuccess={handleLoginSuccess}
        onDemoEnter={handleDemoEnter}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <DemoProvider>
        <AppContent />
      </DemoProvider>
    </AuthProvider>
  );
}
