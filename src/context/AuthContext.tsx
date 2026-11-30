import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, StudentProfile, UserRole } from '../types/index.ts';

interface AuthContextType {
  user: User | null;
  studentProfile: StudentProfile | null;
  assignedClasses: string[];
  token: string | null;
  isLoading: boolean;
  login: (username: string, password: string, role?: string, rememberMe?: boolean) => Promise<User>;
  register: (payload: { username: string; password: string; fullName: string; className?: string; email?: string }) => Promise<User>;
  bootstrapSuperAdmin: (payload: {
    username: string;
    password: string;
    fullName: string;
    bootstrapSecret?: string;
  }) => Promise<User>;
  updateProfile: (payload: {
    fullName?: string;
    className?: string;
    email?: string;
    bio?: string;
    phone?: string;
    subject?: string;
    preferences?: User['preferences'];
  }) => Promise<User>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  isSuperAdmin: boolean;
  isStrictAdmin: boolean;
  isAdmin: boolean;
  isTeacher: boolean;
  isStudent: boolean;
  isAuthenticated: boolean;
  hasRole: (...roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function normalizeFrontendRole(raw?: string): UserRole {
  const v = String(raw || '').trim().toLowerCase();
  if (v === 'super_admin') return 'super_admin';
  if (v === 'admin') return 'admin';
  if (v === 'teacher') return 'teacher';
  return 'student';
}

function normalizeUserObject(u: User | null): User | null {
  if (!u) return null;
  return {
    ...u,
    role: normalizeFrontendRole(u.role),
    status: u.status || 'active',
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [assignedClasses, setAssignedClasses] = useState<string[]>([]);
  // Token kept strictly in React memory (HttpOnly cookie handles session persistence across reloads)
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    try {
      localStorage.removeItem('school_token');
    } catch {
      // ignore storage access issues
    }
  }, []);

  const authFetch = useCallback(
    (input: RequestInfo | URL, init: RequestInit = {}) => {
      const headers = new Headers(init.headers || {});
      if (!headers.has('X-Requested-With')) {
        headers.set('X-Requested-With', 'XMLHttpRequest');
      }
      if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return fetch(input, {
        ...init,
        credentials: 'include',
        headers,
      });
    },
    [token]
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', {
        credentials: 'include',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(normalizeUserObject(data.user));
        setStudentProfile(data.studentProfile || null);
        setAssignedClasses(Array.isArray(data.assignedClasses) ? data.assignedClasses : []);
      } else {
        setUser(null);
        setStudentProfile(null);
        setAssignedClasses([]);
        setToken(null);
      }
    } catch {
      // Preserve current memory state on transient error
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (
    username: string,
    password: string,
    role?: string,
    rememberMe = true
  ): Promise<User> => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ username, password, role, rememberMe }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Kirishda xatolik yuz berdi');
    }

    const normalized = normalizeUserObject(data.user)!;
    setToken(data.token || null);
    setUser(normalized);
    setStudentProfile(data.studentProfile || null);
    return normalized;
  };

  const register = async (payload: {
    username: string;
    password: string;
    fullName: string;
    className?: string;
    email?: string;
  }): Promise<User> => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Ro'yxatdan o'tishda xatolik yuz berdi");
    }

    const normalized = normalizeUserObject(data.user)!;
    setToken(data.token || null);
    setUser(normalized);
    setStudentProfile(null);
    return normalized;
  };

  const bootstrapSuperAdmin = async (payload: {
    username: string;
    password: string;
    fullName: string;
    bootstrapSecret?: string;
  }): Promise<User> => {
    const res = await fetch('/api/auth/bootstrap-super-admin', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Super Admin faollashtirishda xatolik yuz berdi');
    }

    const normalized = normalizeUserObject(data.user)!;
    setToken(data.token || null);
    setUser(normalized);
    setStudentProfile(null);
    return normalized;
  };

  const updateProfile = async (payload: {
    fullName?: string;
    className?: string;
    email?: string;
    bio?: string;
    phone?: string;
    subject?: string;
    preferences?: User['preferences'];
  }): Promise<User> => {
    const res = await authFetch('/api/auth/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Profilni yangilashda xatolik');
    }
    const normalized = normalizeUserObject(data.user)!;
    setUser(normalized);
    return normalized;
  };

  const logout = async () => {
    try {
      await authFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network failure
    }
    setToken(null);
    setUser(null);
    setStudentProfile(null);
    setAssignedClasses([]);
  };

  const role = user?.role;
  const isSuperAdmin = role === 'super_admin';
  const isStrictAdmin = role === 'admin';
  const isAdmin = role === 'admin' || role === 'super_admin';
  const isTeacher = role === 'teacher';
  const isStudent = role === 'student';
  const isAuthenticated = !!user;
  const hasRole = (...roles: UserRole[]) => Boolean(role && roles.includes(role));

  return (
    <AuthContext.Provider
      value={{
        user,
        studentProfile,
        assignedClasses,
        token,
        isLoading,
        login,
        register,
        bootstrapSuperAdmin,
        updateProfile,
        refreshUser,
        logout,
        authFetch,
        isSuperAdmin,
        isStrictAdmin,
        isAdmin,
        isTeacher,
        isStudent,
        isAuthenticated,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
