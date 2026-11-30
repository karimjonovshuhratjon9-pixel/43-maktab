import React, { createContext, useContext, useState } from 'react';
import {
  DEMO_DIGITAL_REPORTS,
  DEMO_EVENTS,
  DEMO_LIBRARY,
  DEMO_NOTIFICATIONS,
  DEMO_PULSE,
  DEMO_REPORTS,
  DEMO_USER,
  DEMO_VOICE,
} from '../data/demoData.ts';
import {
  DigitalReport,
  EcosystemNotification,
  LibraryResource,
  SchoolEvent,
  SchoolPulseData,
  SmartReport,
  StudentVoiceProposal,
  User,
} from '../types/index.ts';

interface DemoContextType {
  isDemoMode: boolean;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  demoUser: User;
  demoEvents: SchoolEvent[];
  toggleDemoEventRegistration: (eventId: string) => void;
  demoReports: SmartReport[];
  addDemoReport: (report: Omit<SmartReport, 'id' | 'userId' | 'authorName' | 'authorUsername' | 'status' | 'statusHistory' | 'createdAt' | 'updatedAt'>) => void;
  demoLibrary: LibraryResource[];
  incrementDemoDownload: (id: string) => void;
  demoVoice: StudentVoiceProposal[];
  addDemoVoice: (proposal: Pick<StudentVoiceProposal, 'title' | 'description' | 'category'>) => void;
  toggleDemoVoiceVote: (id: string) => void;
  demoDigitalReports: DigitalReport[];
  demoNotifications: EcosystemNotification[];
  markDemoNotificationRead: (id: string) => void;
  markAllDemoNotificationsRead: () => void;
  demoPulse: SchoolPulseData;
}

const DemoContext = createContext<DemoContextType | undefined>(undefined);

export const DemoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoEvents, setDemoEvents] = useState<SchoolEvent[]>(DEMO_EVENTS);
  const [demoReports, setDemoReports] = useState<SmartReport[]>(DEMO_REPORTS);
  const [demoLibrary, setDemoLibrary] = useState<LibraryResource[]>(DEMO_LIBRARY);
  const [demoVoice, setDemoVoice] = useState<StudentVoiceProposal[]>(DEMO_VOICE);
  const [demoNotifications, setDemoNotifications] = useState<EcosystemNotification[]>(DEMO_NOTIFICATIONS);

  const enterDemoMode = () => setIsDemoMode(true);
  const exitDemoMode = () => setIsDemoMode(false);

  const toggleDemoEventRegistration = (eventId: string) => {
    setDemoEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== eventId) return ev;
        const nextReg = !ev.isRegistered;
        return {
          ...ev,
          isRegistered: nextReg,
          participantsCount: Math.max(0, (ev.participantsCount || 0) + (nextReg ? 1 : -1)),
        };
      })
    );
  };

  const addDemoReport: DemoContextType['addDemoReport'] = (payload) => {
    const now = new Date().toISOString();
    const created: SmartReport = {
      id: `demo-rep-${Date.now()}`,
      userId: DEMO_USER.id,
      authorName: DEMO_USER.fullName,
      authorUsername: DEMO_USER.username,
      className: payload.className || DEMO_USER.className,
      title: payload.title,
      description: payload.description,
      category: payload.category,
      location: payload.location,
      imageUrl: payload.imageUrl,
      status: 'Yuborildi',
      statusHistory: [{ status: 'Yuborildi', changedBy: DEMO_USER.fullName, changedAt: now }],
      createdAt: now,
      updatedAt: now,
    };
    setDemoReports((prev) => [created, ...prev]);
  };

  const incrementDemoDownload = (id: string) => {
    setDemoLibrary((prev) =>
      prev.map((item) => (item.id === id ? { ...item, downloads: item.downloads + 1 } : item))
    );
  };

  const addDemoVoice: DemoContextType['addDemoVoice'] = (proposal) => {
    const now = new Date().toISOString();
    const created: StudentVoiceProposal = {
      id: `demo-voice-${Date.now()}`,
      userId: DEMO_USER.id,
      authorName: DEMO_USER.fullName,
      className: DEMO_USER.className,
      title: proposal.title,
      description: proposal.description,
      category: proposal.category,
      status: 'Yangi',
      votesCount: 1,
      hasVoted: true,
      createdAt: now,
      updatedAt: now,
    };
    setDemoVoice((prev) => [created, ...prev]);
  };

  const toggleDemoVoiceVote = (id: string) => {
    setDemoVoice((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const nextVoted = !p.hasVoted;
        return {
          ...p,
          hasVoted: nextVoted,
          votesCount: Math.max(0, p.votesCount + (nextVoted ? 1 : -1)),
        };
      })
    );
  };

  const markDemoNotificationRead = (id: string) => {
    setDemoNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const markAllDemoNotificationsRead = () => {
    setDemoNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <DemoContext.Provider
      value={{
        isDemoMode,
        enterDemoMode,
        exitDemoMode,
        demoUser: DEMO_USER,
        demoEvents,
        toggleDemoEventRegistration,
        demoReports,
        addDemoReport,
        demoLibrary,
        incrementDemoDownload,
        demoVoice,
        addDemoVoice,
        toggleDemoVoiceVote,
        demoDigitalReports: DEMO_DIGITAL_REPORTS,
        demoNotifications,
        markDemoNotificationRead,
        markAllDemoNotificationsRead,
        demoPulse: {
          ...DEMO_PULSE,
          recentEvents: demoEvents,
          recentLibrary: demoLibrary,
          recentVoice: demoVoice.map((v) => ({
            id: v.id,
            title: v.title,
            category: v.category,
            status: v.status,
            votesCount: v.votesCount,
            createdAt: v.createdAt,
          })),
        },
      }}
    >
      {children}
    </DemoContext.Provider>
  );
};

export const useDemo = () => {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error('useDemo must be used within DemoProvider');
  return ctx;
};
