import React, { Suspense, lazy } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import RecruitorLayout from './RecruitorLayout';
import NavbarAfterLogin from '../../components/layout/NavbarAfterLogin';
import SidebarRecruitor from './SidebarRecruitor';
import { DashboardSkeleton } from '../common/Skeleton';

const RecruitorAgreement = lazy(() => import('../../pages/recruitor/RecruitorAgreement'));

/**
 * RecruitorWrapper – guards recruiter routes.
 *   * Shows a loading skeleton (matching Teacher/Instructor dashboard) while auth state resolves.
 *   * Shows the onboarding wizard (RecruitorAgreement) when the recruiter has not completed setup.
 *   * Otherwise renders the normal RecruitorLayout which contains the navbar, sidebar, and outlet.
 */
const RecruitorWrapper = () => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-gray-100 font-sans pt-28">
        <NavbarAfterLogin hasSidebar={true} />
        <div className="flex w-full mx-auto">
          <SidebarRecruitor />
          <main className="w-full min-h-[calc(100vh-7rem)] lg:pl-[260px]">
            <div className="w-full p-6 lg:p-8">
              <DashboardSkeleton />
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;

  const isSetupComplete = user
    ? user.userProfile?.recruiter_setup_completed === true ||
      localStorage.getItem(`recruiter_setup_completed_${user.id}`) === 'true'
    : false;

  // If the recruiter hasn't completed the wizard, show it directly.
  if (!isSetupComplete) {
    return (
      <Suspense fallback={<DashboardSkeleton />}>
        <RecruitorAgreement />
      </Suspense>
    );
  }

  // Setup complete – render the normal layout which includes its own <Outlet />.
  return <RecruitorLayout />;
};

export default RecruitorWrapper;
