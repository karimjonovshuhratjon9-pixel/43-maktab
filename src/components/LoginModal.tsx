import React from 'react';
import { X } from 'lucide-react';
import { UserRole } from '../types/index.ts';
import { AuthCard } from './AuthCard.tsx';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (role: UserRole, targetClass?: string) => void;
  onDemoEnter?: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, onSuccess, onDemoEnter }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="fixed inset-0 bg-[#040814]/80 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-xl z-10 my-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Oynani yopish"
          className="absolute right-4 top-4 z-20 p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
        <AuthCard
          onSuccess={onSuccess}
          onDemoEnter={() => onDemoEnter?.()}
          onClose={onClose}
        />
      </div>
    </div>
  );
};
