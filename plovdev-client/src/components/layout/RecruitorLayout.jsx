import React, { Suspense } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import NavbarAfterLogin from '../../components/layout/NavbarAfterLogin';
import SidebarRecruitor from './SidebarRecruitor';
import { useAuth } from '../../hooks/useAuth';
import { DashboardSkeleton } from '../common/Skeleton';


/**
 * RecruitorLayout — Shared layout wrapper for all /recruiter/* pages.
 * Mirrors AdminLayout: fixed full-height sidebar, content offset by lg:pl-[260px].
 */
const RecruitorLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading, isAuthenticated } = useAuth();

  const isSetupComplete = user 
    ? (user.userProfile?.recruiter_setup_completed || localStorage.getItem(`recruiter_setup_completed_${user.id}`) === 'true')
    : false;

  if (loading) return null;

  if (!isAuthenticated) {
    navigate('/login', { replace: true, state: { from: location } });
    return null;
  }

  const renderContent = () => (
    <Suspense fallback={<DashboardSkeleton />}>
      <Outlet />
    </Suspense>
  );



  return (
    <div className="min-h-screen w-full bg-gray-100 font-sans pt-28">
      <NavbarAfterLogin hasSidebar={true} />

      <div className="flex w-full mx-auto">
        <SidebarRecruitor />

        {/* Main content — offset by 260px on desktop to sit beside the fixed sidebar */}
        <main className="w-full min-h-[calc(100vh-7rem)] lg:pl-[260px]">
          <div className="w-full p-6 lg:p-8">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default RecruitorLayout;
