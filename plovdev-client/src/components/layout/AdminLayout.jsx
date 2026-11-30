import React, { useEffect, Suspense } from 'react'
import { Outlet, Navigate, useLocation } from 'react-router-dom'
import NavbarAfterLogin from './NavbarAfterLogin'
import SidebarAdmin from './SidebarAdmin'
import { useAuth } from '../../hooks/useAuth'
import Forbidden403 from '../../pages/public/Forbidden403'
import { injectAdminDarkMode } from '../../utils/theme'
import { DashboardSkeleton } from '../common/Skeleton'

const AdminLayout = () => {
  const location = useLocation();
  const { isAuthenticated, loading, user } = useAuth();
  const hideSidebar = location.pathname.toLowerCase().replace(/\/$/, '') === '/admin/profile';
  
  useEffect(() => {
    const isDark = localStorage.getItem('admin-dark-mode') === 'true';
    injectAdminDarkMode(isDark);

    const observer = new MutationObserver(() => {
      const currentDark = localStorage.getItem('admin-dark-mode') === 'true';
      const hasDark = document.documentElement.classList.contains('dark');
      if (currentDark && !hasDark) {
        document.documentElement.classList.add('dark');
      } else if (!currentDark && hasDark) {
        document.documentElement.classList.remove('dark');
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  const renderContent = () => (
    <Suspense fallback={<DashboardSkeleton />}>
      <Outlet />
    </Suspense>
  );

  if (!loading && !isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!loading && user?.role !== 'admin') {
    return (
      <div className="min-h-screen w-full bg-gray-100 font-sans pt-28">
        <NavbarAfterLogin />
        <Forbidden403 />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-gray-100 font-sans pt-28">
      <NavbarAfterLogin hasSidebar={!hideSidebar} />

      <div className="flex w-full mx-auto">
        {!hideSidebar && <SidebarAdmin />}

        {/* Main content — offset by 260px on desktop to sit beside the fixed sidebar */}
        <main className={`w-full min-h-[calc(100vh-7rem)] ${!hideSidebar ? 'lg:pl-[260px]' : ''}`}>
          <div className="w-full p-6 lg:p-8">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
