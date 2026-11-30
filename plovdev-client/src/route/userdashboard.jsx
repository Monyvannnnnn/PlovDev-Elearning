import React, { useState, Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import TeacherLayout from '../components/layout/TeacherLayout';
import NavbarAfterLogin from '../components/layout/NavbarAfterLogin';
import SidebarUser from '../components/layout/SidebarUser';
import { DashboardSkeleton } from '../components/common/Skeleton';

const TeacherDashboard = lazy(() => import('../pages/teacher/TeacherDashboard'));
const StudentList = lazy(() => import('../pages/teacher/StudentList'));
const TeacherCourse = lazy(() => import('../pages/teacher/TeacherCourse'));
const TeacherQA = lazy(() => import('../pages/teacher/TeacherQA'));
const TeacherPayment = lazy(() => import('../pages/teacher/TeacherPayment'));
const TeacherPayout = lazy(() => import('../pages/teacher/TeacherPayout'));
const TeacherSetting = lazy(() => import('../pages/teacher/TeacherSetting'));
const CourseCreator = lazy(() => import('../pages/teacher/CourseCreator'));
const Agreement = lazy(() => import('../pages/teacher/Agreement'));
const PaymentStepper = lazy(() => import('../pages/payment/SetUp'));
const InstructorTerms = lazy(() => import('../pages/teacher/InstructorTerms'));

function UserDashboard() {
    const { isAuthenticated, loading, user } = useAuth();
    const [wizardStep, setWizardStep] = useState(1);
    const location = useLocation();

    if (loading) {
        return (
            <div className="min-h-screen w-full bg-gray-100 font-sans pt-28">
                <NavbarAfterLogin hasSidebar={true} />
                <div className="flex w-full mx-auto">
                    <SidebarUser />
                    <main className="w-full min-h-[calc(100vh-7rem)] lg:pl-[260px]">
                        <div className="w-full p-6 lg:p-8">
                            <DashboardSkeleton />
                        </div>
                    </main>
                </div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    const isVerified = user?.userProfile?.is_verified;
    const hasSubmittedPayout = !!user?.userProfile?.accountNumber;
    const isAllowedRoute = [
        "/instructor/setting",
        "/instructor/terms"
    ].includes(location.pathname);

    const canAccessDashboard = isVerified || hasSubmittedPayout;

    if (!canAccessDashboard && !isAllowedRoute) {
        const renderWizardContent = () => {
            if (wizardStep === 1) {
                return (
                    <Suspense fallback={<div className="w-full max-w-[550px] h-[550px] bg-white rounded-3xl animate-pulse shadow-xl border border-slate-100" />}>
                        <Agreement isWizard={true} onSuccess={() => setWizardStep(2)} />
                    </Suspense>
                );
            }
            return (
                <Suspense fallback={<div className="w-full max-w-[550px] h-[550px] bg-white rounded-3xl animate-pulse shadow-xl border border-slate-100" />}>
                    <PaymentStepper isWizard={true} onBackToGetStarted={() => setWizardStep(1)} />
                </Suspense>
            );
        };

        return (
            <div className="min-h-screen bg-gray-100 flex flex-col font-sans pt-28 pb-16">
                <NavbarAfterLogin />

                {/* Main Container */}
                <div className="flex-1 flex flex-col justify-center items-center px-4">
                    {renderWizardContent()}
                </div>
            </div>
        );
    }

    // Non-verified users on allowed routes (setting/terms): render without instructor sidebar
    if (!canAccessDashboard && isAllowedRoute) {
        return (
            <div className="min-h-screen bg-gray-100 flex flex-col font-sans pt-28 pb-16">
                <NavbarAfterLogin />
                <div className="w-[1200px] max-w-[95%] mx-auto flex-1 mt-6">
                    <Suspense fallback={<DashboardSkeleton />}>
                        <Routes>
                            <Route path="/setting" element={<TeacherSetting />} />
                            <Route path="/terms" element={<InstructorTerms />} />
                        </Routes>
                    </Suspense>
                </div>
            </div>
        );
    }

    return (
        <Routes>
            <Route element={<TeacherLayout />}>
                <Route path="/" element={<TeacherDashboard />} />

                <Route path="/mycourse" element={<TeacherCourse />} />
                <Route path="/student" element={<StudentList />} />

                {/* Placeholder for routes being fixed */}
                <Route path="/createcourse" element={<CourseCreator />} />
                <Route path="/q&a" element={<TeacherQA />} />
                <Route path="/payment" element={<TeacherPayment />} />
                <Route path="/payout" element={<TeacherPayout />} />

                <Route path="/setting" element={<TeacherSetting />} />
                <Route path="/terms" element={<InstructorTerms />} />
            </Route>
        </Routes>
    );
}

export default UserDashboard;