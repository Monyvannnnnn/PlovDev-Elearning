import React, { Suspense } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import NavbarAfterLogin from '../../components/layout/NavbarAfterLogin';
import SidebarUser from './SidebarUser';
import { useAuth } from '../../hooks/useAuth';
import { DashboardSkeleton } from '../common/Skeleton';

/**
 * TeacherLayout — Shared layout wrapper for all /instructor/* pages.
 * Mirrors AdminLayout: fixed full-height sidebar, content offset by lg:pl-[260px].
 */
const TeacherLayout = () => {
  const { isAuthenticated, loading, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Prevent rendering while loading
  if (loading) return null;

  // Redirect unauthenticated users to login
  if (!isAuthenticated) {
    navigate('/login', { replace: true, state: { from: location } });
    return null;
  }

  return (
    <div className="min-h-screen w-full bg-gray-100 font-sans pt-28">
      <NavbarAfterLogin hasSidebar={true} />
      <div className="flex w-full mx-auto">
        <SidebarUser />
        {/* Main content — offset by 260px on desktop to sit beside the fixed sidebar */}
        <main className="w-full min-h-[calc(100vh-7rem)] lg:pl-[260px]">
          <div className="w-full p-6 lg:p-8">
            <Suspense fallback={<DashboardSkeleton />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
};

export default TeacherLayout;
