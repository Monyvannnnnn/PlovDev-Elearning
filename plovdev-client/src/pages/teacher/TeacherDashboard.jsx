import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { FaGraduationCap } from "react-icons/fa6";
import { PiVideoFill } from "react-icons/pi";
import { PiMoneyWavyBold } from "react-icons/pi";
import { FaStar, FaCheckCircle, FaClock, FaRedoAlt, FaTimesCircle } from "react-icons/fa";
import { getTeacherDashboardData } from "../../services/Course.service";
import { useAuth } from "../../hooks/useAuth";

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const { socket } = useAuth();

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboardStats = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getTeacherDashboardData();
      setDashboardData(data);
      setError(null);
    } catch (err) {
      console.error("Failed to load teacher dashboard data:", err);
      setError("Failed to retrieve dashboard metrics.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch dashboard stats on mount
  useEffect(() => {
    fetchDashboardStats();
  }, [fetchDashboardStats]);

  // Listen to background upload progress to refresh stats in real-time
  useEffect(() => {
    if (!socket) return;

    const handleUploadProgress = (payload) => {
      // Re-fetch dashboard stats when a background upload finishes or when a thumbnail finishes
      if (
        payload.status === "done" ||
        (payload.message && payload.message.toLowerCase().includes("thumbnail uploaded"))
      ) {
        fetchDashboardStats();
      }
    };

    socket.on("upload-progress", handleUploadProgress);

    return () => {
      socket.off("upload-progress", handleUploadProgress);
    };
  }, [socket, fetchDashboardStats]);

  useEffect(() => {
    const sidebar = document.querySelector("nav > ul.w-\\[250px\\]");
    if (!sidebar) return undefined;

    const key = "teacher-mobile-sidebar-scroll-left";
    const saveScroll = () => sessionStorage.setItem(key, String(sidebar.scrollLeft));

    const restoreScroll = () => {
      sidebar.scrollLeft = Number(sessionStorage.getItem(key) || 0);
    };

    requestAnimationFrame(restoreScroll);
    setTimeout(restoreScroll, 50);
    setTimeout(restoreScroll, 150);

    sidebar.addEventListener("scroll", saveScroll, { passive: true });
    sidebar.addEventListener("pointerdown", saveScroll, true);
    sidebar.addEventListener("touchstart", saveScroll, { passive: true, capture: true });
    sidebar.addEventListener("mousedown", saveScroll, true);
    sidebar.addEventListener("click", saveScroll, true);

    return () => {
      saveScroll();
      sidebar.removeEventListener("scroll", saveScroll);
      sidebar.removeEventListener("pointerdown", saveScroll, true);
      sidebar.removeEventListener("touchstart", saveScroll, true);
      sidebar.removeEventListener("mousedown", saveScroll, true);
      sidebar.removeEventListener("click", saveScroll, true);
    };
  }, []);

  const stats = [
    {
      label: "Total Student",
      value: loading ? "..." : String(dashboardData?.stats?.totalStudents ?? 0),
      icon: <FaGraduationCap className="h-5 w-5 text-slate-800" />,
    },
    {
      label: "Total Courses",
      value: loading ? "..." : String(dashboardData?.stats?.totalCourses ?? 0),
      icon: <PiVideoFill className="h-5 w-5 text-slate-800" />,
    },
    {
      label: "Total Revenue",
      value: loading ? "..." : `$${(dashboardData?.stats?.totalRevenue ?? 0).toLocaleString()}`,
      icon: <PiMoneyWavyBold className="h-5 w-5 text-slate-800" />,
    },
    {
      label: "Rating",
      value: loading ? "..." : String((dashboardData?.stats?.avgRating ?? 0).toFixed(1)),
      icon: <FaStar className="h-5 w-5 text-slate-800" />,
    },
  ];

  const myCourses = dashboardData?.myCourses || [];

  const isRequestChange = (course) =>
    (course.status || "").toLowerCase() === "rejected" &&
    typeof course.rejected_reason === "string" &&
    course.rejected_reason.startsWith("Change Request:");

  const handleEditCourse = (course) => {
    navigate("/instructor/createcourse", {
      state: {
        mode: "edit",
        courseId: course.id,
      },
    });
  };

  return (
    <div className="relative w-full h-full overflow-y-auto instructor-scroll">
      {/* Dashboard Main Panel */}
      <div className="flex-1 flex flex-col gap-6 font-sans relative pb-6">

        {/* Header Row / Welcome Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-955 dark:text-white tracking-tight font-jakarta">Instructor Dashboard</h1>
            <p className="text-xs text-slate-800 dark:text-slate-350 font-semibold mt-1">Welcome back! Here is the latest overview of your teaching performance.</p>
          </div>
          <div className="flex items-center gap-3 self-start md:self-auto flex-wrap">
            <div className="flex items-center gap-2 bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl border border-red-200 text-sm font-semibold">
            {error}
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-2">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="bg-white rounded-2xl shadow-md hover:shadow-lg border border-slate-100/85 p-5 flex flex-col justify-between h-[120px] hover:-translate-y-0.5 transition-all duration-300 animate-entrance"
            >
              {/* Top row: Icon & Title */}
              <div className="flex items-center gap-2.5">
                {stat.icon}
                <span className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider leading-none font-jakarta">{stat.label}</span>
              </div>

              {/* Centered Big Value below */}
              <div className="flex items-center justify-center mt-2 flex-1">
                <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight leading-none font-inter">
                  {stat.value}
                </h3>
              </div>
            </div>
          ))}
        </div>

        {/* Course Status Count Cards */}
        {!loading && (() => {
          const published    = myCourses.filter(c => (c.status || "").toLowerCase() === "published").length;
          const pendingReview= myCourses.filter(c => (c.status || "").toLowerCase() === "pending review").length;
          const requestChange= myCourses.filter(c => isRequestChange(c)).length;
          const rejected     = myCourses.filter(c => (c.status || "").toLowerCase() === "rejected" && !isRequestChange(c)).length;
          const statusCards = [
            { label: "Published",      value: published,     icon: <FaCheckCircle  className="h-5 w-5 text-slate-800" /> },
            { label: "Pending Review", value: pendingReview, icon: <FaClock         className="h-5 w-5 text-slate-800" /> },
            { label: "Request Change", value: requestChange, icon: <FaRedoAlt       className="h-5 w-5 text-slate-800" /> },
            { label: "Rejected",       value: rejected,      icon: <FaTimesCircle  className="h-5 w-5 text-slate-800" /> },
          ];
          return (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {statusCards.map((c, i) => (
                <div key={i} className="bg-white rounded-2xl shadow-md hover:shadow-lg border border-slate-100/85 p-5 flex flex-col justify-between h-[120px] hover:-translate-y-0.5 transition-all duration-300">
                  <div className="flex items-center gap-2.5">
                    {c.icon}
                    <span className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider leading-none font-jakarta">{c.label}</span>
                  </div>
                  <div className="flex items-center justify-center flex-1">
                    <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight leading-none font-inter">{c.value}</h3>
                  </div>
                </div>
              ))}
            </div>
          );
        })()}

        {/* Content Section - Course Table */}
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden w-full max-w-full mt-2 min-w-0">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 tracking-wide font-jakarta uppercase">My Courses</h2>
          </div>

          <div className="overflow-x-auto w-full max-w-full pb-2 min-w-0">
            {loading ? (
              <div className="text-center py-20 text-gray-400 font-medium">
                <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                Loading dashboard metrics...
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-4 px-6">Course</th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6">Student</th>
                    <th className="py-4 px-6">Revenue</th>
                    <th className="py-4 px-6">Rating</th>
                    <th className="py-4 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                  {myCourses.map((course, i) => (
                    <tr key={course.id || i} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          {course.thumbnailUrl ? (
                            <img
                              src={course.thumbnailUrl}
                              alt={course.title_en}
                              className="w-16 h-12 rounded-xl object-cover flex-shrink-0 border border-slate-100"
                            />
                          ) : (
                            <div className="w-16 h-12 bg-amber-450 rounded-xl flex-shrink-0" />
                          )}
                          <div>
                            <p className="font-bold text-slate-800 leading-tight">{course.title_en}</p>
                            <span className="text-[10px] text-slate-400 font-normal mt-0.5 inline-block">
                              {course.totalLessons ?? 0} {course.totalLessons === 1 ? "Lesson" : "Lessons"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase whitespace-nowrap ${(course.status || "").toLowerCase() === "published"
                              ? "bg-green-50 text-green-700 border-green-200"
                              : isRequestChange(course)
                                ? "bg-orange-50 text-orange-700 border-orange-200"
                                : (course.status || "").toLowerCase() === "rejected"
                                  ? "bg-red-50 text-red-700 border-red-200"
                                  : "bg-amber-50 text-amber-700 border-amber-205"
                            }`}
                        >
                          {isRequestChange(course)
                            ? "Request Change"
                            : (course.status || "").toLowerCase() === "rejected"
                              ? "Rejected"
                              : course.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-slate-800 font-bold">{course.studentCount ?? 0}</td>
                      <td className="py-4 px-6 text-slate-850 font-bold">${(course.revenue ?? 0).toLocaleString()}</td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-1">
                          <span className="text-slate-700 font-bold">{(course.avgRating ?? 0).toFixed(1)}</span>
                          <FaStar className="h-3 w-3 text-amber-500 fill-current inline-block mb-0.5" />
                        </div>
                      </td>
                      <td className="py-4 px-6 text-right">
                        {(course.status || "").toLowerCase() !== "published" &&
                          !((course.status || "").toLowerCase() === "rejected" && !isRequestChange(course)) ? (
                          <button
                            onClick={() => handleEditCourse(course)}
                            className="py-1.5 px-3.5 border border-slate-200 rounded hover:bg-slate-100 text-slate-550 transition-colors cursor-pointer text-xs font-bold bg-white"
                          >
                            Edit
                          </button>
                        ) : (
                          <span className="text-slate-400 font-semibold">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {myCourses.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center py-16 text-slate-400">
                        No courses created yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
