import React, { useState, useEffect, Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { NotificationProvider } from './context/NotificationContext'
import { UploadProvider } from './context/UploadContext'
import UploadNotification from './components/reviews/UploadNotification'
import { getOAuthTokenService } from './services/Auth.service'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { AlertTriangle } from 'lucide-react'
import Footer from './components/layout/Footer'
import NavbarBeforeLogin from './components/layout/NavbarBeforeLogin'
import NavbarAfterLogin from './components/layout/NavbarAfterLogin'
import { useAuth } from './hooks/useAuth'
import AdminLayout from './components/layout/AdminLayout'
import SupportChat from './components/layout/SupportChat'
import Forbidden403 from './pages/public/Forbidden403'
import NotFound404 from './pages/public/NotFound404'
import { injectAdminDarkMode } from './utils/theme'

// ─── Statically Imported Public Pages (For Instant Transitions) ──────────────────
import Homepage from './pages/public/HomePage';
import CoursesPage from './pages/public/CoursesPage';
import CourseDetailPage from './pages/public/CourseDetailPage';
import CoursePreview from './pages/public/CoursePreview';
import AboutusPage from './pages/public/AboutusPage';
import JobBoardPage from './pages/public/JobBoardPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import ForgotPasswordPage from './pages/public/ForgotPasswordPage';
import OTPPage from './pages/public/OTPPage';
import ResetPasswordPage from './pages/public/ResetPasswordPage';
import PaymentSuccessPage from './pages/student/PaymentSuccessPage';
import CheckoutPage from './pages/public/CheckoutPage';
import Favorite from './components/favorite/Favorite';
import PaymentPage from './pages/public/PaymentPage';
import Certificate from './pages/public/Certificate';

// ─── Lazy Loaded Instructor Pages ──────────────────────────────────────────────
const UserDashboard      = lazy(() => import('./route/userdashboard'));
const TeacherProfile     = lazy(() => import('./pages/teacher/TeacherProfile'));
const TeacherLearning    = lazy(() => import('./pages/teacher/TeacherLearning'));

// ─── Lazy Loaded Recruitor Pages ───────────────────────────────────────────────
import RecruitorWrapper from './components/layout/RecruitorWrapper';
const RecruitorDashboard = lazy(() => import('./pages/recruitor/RecruitorDashboard'));
const RecruitorTerms     = lazy(() => import('./pages/recruitor/RecruitorTerms'));
const RecruitorCreateJob = lazy(() => import('./pages/recruitor/RecruitorCreateJob'));
const RecruitorMyJob     = lazy(() => import('./pages/recruitor/RecruitorMyJob'));
const RecruitorCandidate = lazy(() => import('./pages/recruitor/RecruitorCandidate'));

// ─── Lazy Loaded Admin Pages ───────────────────────────────────────────────────
const AdminDashboard     = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminCoursesPage   = lazy(() => import('./pages/admin/AdminCoursesPage'));
const AdminCourseReviewPage = lazy(() => import('./pages/admin/AdminCourseReviewPage'));
const AdminUsersPage     = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminUserDetailPage = lazy(() => import('./pages/admin/AdminUserDetailPage'));
const AdminPaymentsPage  = lazy(() => import('./pages/admin/AdminPaymentsPage'));
const AdminPayoutsPage   = lazy(() => import('./pages/admin/AdminPayoutsPage'));
const AdminJobsPage      = lazy(() => import('./pages/admin/AdminJobsPage'));
const AdminProfilePage   = lazy(() => import('./pages/admin/AdminProfilePage'));
const AdminSettingsPage  = lazy(() => import('./pages/admin/AdminSettingsPage'));
const AdminNotificationsPage = lazy(() => import('./pages/admin/AdminNotificationsPage'));
// Public layout wrapper
const PublicLayout = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const isAuthPage = ['/login', '/signup', '/forgotpassword', '/otp', '/resetpassword'].includes(location.pathname);

  if (isAuthPage) {
    return (
      <div className="min-h-screen flex flex-col justify-between">
        {isAuthenticated ? <NavbarAfterLogin /> : <NavbarBeforeLogin />}
        <div className="flex-1">
          <Outlet />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 min-h-screen flex flex-col">
      <div className="w-[1200px] max-w-[95%] m-auto flex-1 flex flex-col justify-between">
        {isAuthenticated ? <NavbarAfterLogin /> : <NavbarBeforeLogin />}
        <div className="flex-1">
          <Outlet />
        </div>
      </div>
      <Footer />
    </div>
  )
}

// Wrappers for authentication wizard pages to map onNavigate callback to react-router-dom
const LoginPageWrapper = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleNavigate = (path, state) => {
    if (path === 'home') navigate('/');
    else if (path === 'signup') navigate('/signup');
    else if (path === 'forgot-password') navigate('/forgotpassword', { state });
    else navigate(`/${path}`, { state });
  };
  return <LoginPage onNavigate={handleNavigate} />;
};

const RegisterPageWrapper = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleNavigate = (path, state) => {
    if (path === 'home') navigate('/');
    else if (path === 'login') navigate('/login');
    else if (path === 'otp') navigate('/otp', { state });
    else navigate(`/${path}`, { state });
  };
  return <RegisterPage onNavigate={handleNavigate} />;
};

const ForgotPasswordPageWrapper = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleNavigate = (path, state) => {
    if (path === 'home') navigate('/');
    else if (path === 'login') navigate('/login');
    else if (path === 'otp') navigate('/otp', { state });
    else navigate(`/${path}`, { state });
  };
  return <ForgotPasswordPage onNavigate={handleNavigate} />;
};

const OTPPageWrapper = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleNavigate = (path, state) => {
    if (path === 'home') navigate('/');
    else if (path === 'login') navigate('/login');
    else if (path === 'reset-password') navigate('/resetpassword', { state });
    else navigate(`/${path}`, { state });
  };
  return <OTPPage onNavigate={handleNavigate} navigationState={location.state} />;
};

const ResetPasswordPageWrapper = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleNavigate = (path, state) => {
    if (path === 'home') navigate('/');
    else if (path === 'login') navigate('/login');
    else navigate(`/${path}`, { state });
  };
  return <ResetPasswordPage onNavigate={handleNavigate} navigationState={location.state} />;
};

const OAuthCallback = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  // Guard against React StrictMode's double-mount firing the exchange twice.
  // The oauthToken cookie is single-use — a second call always returns 401.
  const hasFetched = React.useRef(false);

  useEffect(() => {
    if (hasFetched.current) return; // already fired — skip the duplicate
    hasFetched.current = true;

    const exchangeToken = async () => {
      try {
        // First check URL query parameter or hash fallback (fastest, immune to cross-port cookie blocking)
        const searchParams = new URLSearchParams(window.location.search);
        let token = searchParams.get("token");
        if (!token && window.location.hash) {
          const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
          token = hashParams.get("token") || hashParams.get("access_token");
        }
        if (!token) {
          const data = await getOAuthTokenService();
          token = data?.accessToken;
        }
        if (!token) {
          throw new Error("No access token received from authentication provider");
        }
        await login(token);
        navigate("/", { replace: true });
      } catch (err) {
        console.error("Google OAuth token exchange error:", err);
        setError("Authentication failed. Redirecting to login page...");
        setTimeout(() => {
          navigate("/login?error=oauth_failed");
        }, 3000);
      }
    };
    exchangeToken();
  }, [login, navigate]);

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 pt-28 pb-16 font-sans bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.85),_transparent_32%),radial-gradient(circle_at_bottom_right,_rgba(250,204,21,0.28),_transparent_30%),linear-gradient(135deg,_rgba(252,231,243,0.65),_rgba(219,234,254,0.7)_55%,_rgba(254,249,195,0.72))]">
      <div className="relative w-full max-w-[28rem] space-y-6 rounded-3xl border border-white/35 bg-white/14 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_25px_70px_rgba(15,23,42,0.18)] backdrop-blur-[28px] md:p-8 text-center animate-entrance">
        {error ? (
          <div className="space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
              <AlertTriangle className="h-6 w-6" strokeWidth={2} />
            </div>
            <h2 className="text-xl font-bold text-red-600">Authentication Failed</h2>
            <p className="text-sm text-slate-600">{error}</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
            <h2 className="text-xl font-bold text-gray-900">Authenticating...</h2>
            <p className="text-sm text-slate-600">Completing sign-in. Please wait a moment.</p>
          </div>
        )}
      </div>
    </div>
  );
};

const PageLoader = () => (
  <div className="fixed top-0 left-0 right-0 h-[3px] bg-slate-100 z-[9999] overflow-hidden">
    <div className="h-full bg-amber-500 rounded-full animate-pulse" style={{
      animation: 'loadingBar 1.2s infinite ease-in-out',
      width: '40%'
    }} />
    <style>{`
      @keyframes loadingBar {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(250%); }
      }
    `}</style>
  </div>
);

const ScrollToTop = () => {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);

  return null;
};

const ThemeSync = () => {
  const location = useLocation();
  useEffect(() => {
    const isDark = localStorage.getItem('admin-dark-mode') === 'true';
    injectAdminDarkMode(isDark);
  }, [location.pathname]);
  return null;
};

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ThemeSync />
      <AuthProvider>
        <NotificationProvider>
          <UploadProvider>
            <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Public Routes with standard Layout */}
              <Route path="/" element={<PublicLayout />}>
                <Route index element={<Homepage />} />
                <Route path="courses" element={<CoursesPage />} />
                <Route path="courses/:id" element={<CourseDetailPage />} />
                <Route path="course/:id/preview" element={<CoursePreview />} />
                <Route path="course/:id/certificate" element={<Certificate />} />
                <Route path="aboutus" element={<AboutusPage />} />
                <Route path="jobboard" element={<JobBoardPage />} />
                <Route path="login" element={<LoginPageWrapper />} />
                <Route path="signup" element={<RegisterPageWrapper />} />
                <Route path="forgotpassword" element={<ForgotPasswordPageWrapper />} />
                <Route path="otp" element={<OTPPageWrapper />} />
                <Route path="resetpassword" element={<ResetPasswordPageWrapper />} />
                <Route path="oauth-callback" element={<OAuthCallback />} />
                <Route path="favorites" element={<Favorite />} />
                <Route path="myprofile" element={<TeacherProfile />} />
                <Route path="mylearning" element={<TeacherLearning />} />
                <Route path="403" element={<Forbidden403 />} />
              </Route>

            {/* Admin Routes with nested Admin Layout */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="courses" element={<AdminCoursesPage />} />
              <Route path="courses/:id/review" element={<AdminCourseReviewPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="users/:id" element={<AdminUserDetailPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route path="payouts" element={<AdminPayoutsPage />} />
              <Route path="jobs" element={<AdminJobsPage />} />
              <Route path="profile" element={<AdminProfilePage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="notifications" element={<AdminNotificationsPage />} />
            </Route>

            {/* Instructor/Teacher Routes */}
            <Route path="/instructor/*" 
            element={<UserDashboard />} />

            {/* Recruitor Routes */}


            <Route path="/recruiter" element={<RecruitorWrapper />}>
              <Route index element={<RecruitorDashboard />} />
              <Route path="terms" element={<RecruitorTerms />} />
              <Route path="createjob" element={<RecruitorCreateJob />} />
              <Route path="jobs" element={<RecruitorMyJob />} />
              <Route path="candidates" element={<RecruitorCandidate />} />
            </Route>

            {/* Payment Success/Failed Screen */}
            <Route path="/payment-success" element={<PaymentSuccessPage />} />

            {/* Dedicated distraction-free premium Checkout Page */}
            <Route path="/checkout" element={<CheckoutPage />} />
            
            {/* Dedicated distraction-free Stripe Payment Page */}
            <Route path="/payment" element={<PaymentPage />} />

            {/* Standalone Wildcard 404 Page (No Navbar / No Footer) */}
            <Route path="*" element={<NotFound404 />} />
          </Routes>
          <SupportChat />
          <UploadNotification />
          <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} />
          <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} theme="dark" />
        </Suspense>
      </UploadProvider>
      </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
