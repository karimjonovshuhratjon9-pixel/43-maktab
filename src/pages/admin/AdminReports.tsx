import React from 'react';
import { useAuth } from '../../context/AuthContext.tsx';
import { ReportsCenterModule } from '../../components/panels/ReportsCenterModule.tsx';

export const AdminReports: React.FC = () => {
  const { isSuperAdmin } = useAuth();
  return <ReportsCenterModule mode={isSuperAdmin ? 'super_admin' : 'admin'} />;
};
