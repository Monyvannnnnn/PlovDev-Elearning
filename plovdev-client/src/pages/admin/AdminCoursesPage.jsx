import React, { useState, useEffect, useRef } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { Play, Wifi, Clock, Trash2, Search, SlidersHorizontal, User, X, ChevronLeft, ChevronRight, Ban, AlertCircle } from 'lucide-react'
import { getAdminCourses, approveCourse, rejectCourse, purgeCourse } from '../../services/Admin.service'
import { useNotification } from '../../context/NotificationContext'
import { useAuth } from '../../hooks/useAuth'


const AnimatedCounter = ({ value, duration = 600 }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const endVal = parseInt(value, 10);
    if (isNaN(endVal)) {
      setCount(value);
      return;
    }
    if (endVal === 0) {
      setCount(0);
      return;
    }

    let startTime = null;
    let frameId;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      setCount(Math.floor(progress * endVal));

      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      }
    };

    frameId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frameId);
  }, [value, duration]);

  return <>{count}</>;
};

const CourseDistributionChart = ({ statsData, loading }) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-xl border border-slate-100 p-5 flex flex-col justify-between h-full min-h-[284px] animate-pulse">
        <div>
          <div className="h-3.5 bg-slate-200 rounded w-1/3"></div>
          <div className="h-2 bg-slate-100 rounded w-1/2 mt-2"></div>
        </div>

        <div className="flex flex-col items-center justify-center my-3 flex-1">
          <div className="relative w-32 h-32 rounded-full border-[12px] border-slate-100 flex items-center justify-center">
            <div className="flex flex-col items-center justify-center">
              <div className="h-7 bg-slate-200 rounded w-10"></div>
              <div className="h-2 bg-slate-100 rounded w-8 mt-2"></div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 w-full pt-4 border-t border-slate-100 text-center shrink-0">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <div className="h-2 bg-slate-200 rounded w-12"></div>
              <div className="h-3.5 bg-slate-200 rounded w-8 mt-1"></div>
              <div className="h-2 bg-slate-100 rounded w-6 mt-1"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const total = statsData.totalCourses || 0;
  const published = statsData.publishedCourses || 0;
  const pending = statsData.pendingCourses || 0;
  const other = total - (published + pending);

  const publishedPct = total > 0 ? (published / total) * 100 : 0;
  const pendingPct = total > 0 ? (pending / total) * 100 : 0;
  const otherPct = total > 0 ? (other / total) * 100 : 0;

  const r = 40;
  const circ = 2 * Math.PI * r;

  const currentPublishedPct = isMounted ? publishedPct : 0;
  const currentPendingPct = isMounted ? pendingPct : 0;
  const currentOtherPct = isMounted ? otherPct : 0;

  const publishedStroke = circ * (currentPublishedPct / 100);
  const pendingStroke = circ * (currentPendingPct / 100);
  const otherStroke = circ * (currentOtherPct / 100);

  return (
    <div className="bg-white rounded-xl shadow-xl border border-slate-100 p-5 flex flex-col justify-between h-full min-h-[284px]">
      <div>
        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Course Distribution</h4>
        <p className="text-[10px] text-slate-400 mt-1">Breakdown of course availability</p>
      </div>

      <div className="flex flex-col items-center justify-center my-3 flex-1">
        <div className="relative w-32 h-32 shrink-0">
          <svg viewBox="0 0 120 120" className="w-full h-full transform -rotate-90">
            <circle cx="60" cy="60" r={r} fill="transparent" stroke="#f1f5f9" strokeWidth="12" />
            {total > 0 && (
              <circle 
                cx="60" cy="60" r={r} 
                fill="transparent" 
                stroke="#06b6d4" 
                strokeWidth="12" 
                strokeDasharray={`${publishedStroke} ${circ - publishedStroke}`}
                className="transition-all duration-300 hover:stroke-[14]"
                style={{
                  transition: 'stroke-dasharray 600ms ease-out, stroke-dashoffset 600ms ease-out'
                }}
              />
            )}
            {total > 0 && (
              <circle 
                cx="60" cy="60" r={r} 
                fill="transparent" 
                stroke="#f59e0b" 
                strokeWidth="12" 
                strokeDasharray={`${pendingStroke} ${circ - pendingStroke}`}
                strokeDashoffset={-publishedStroke}
                className="transition-all duration-305 hover:stroke-[14]"
                style={{
                  transition: 'stroke-dasharray 600ms ease-out, stroke-dashoffset 600ms ease-out'
                }}
              />
            )}
            {total > 0 && (
              <circle 
                cx="60" cy="60" r={r} 
                fill="transparent" 
                stroke="#ef4444" 
                strokeWidth="12" 
                strokeDasharray={`${otherStroke} ${circ - otherStroke}`}
                strokeDashoffset={-(publishedStroke + pendingStroke)}
                className="transition-all duration-300 hover:stroke-[14]"
                style={{
                  transition: 'stroke-dasharray 600ms ease-out, stroke-dashoffset 600ms ease-out'
                }}
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-3xl font-extrabold text-slate-800 leading-none">
              <AnimatedCounter value={total} />
            </span>
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">Courses</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 w-full pt-4 border-t border-slate-100 text-center shrink-0">
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-400 uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0"></span>
            <span>Publish</span>
          </div>
          <p className="text-sm font-bold text-slate-800 mt-1 leading-none">
            <AnimatedCounter value={published} />
          </p>
          <p className="text-[9px] text-slate-400 font-bold mt-1">({publishedPct.toFixed(0)}%)</p>
        </div>
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-400 uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>
            <span>Pending</span>
          </div>
          <p className="text-sm font-bold text-slate-800 mt-1 leading-none">
            <AnimatedCounter value={pending} />
          </p>
          <p className="text-[9px] text-slate-400 font-bold mt-1">({pendingPct.toFixed(0)}%)</p>
        </div>
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-400 uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-red-500 shrink-0"></span>
            <span>Other</span>
          </div>
          <p className="text-sm font-bold text-slate-800 mt-1 leading-none">
            <AnimatedCounter value={other} />
          </p>
          <p className="text-[9px] text-slate-400 font-bold mt-1">({otherPct.toFixed(0)}%)</p>
        </div>
      </div>
    </div>
  );
};

const AdminCoursesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showAlert } = useNotification();
  const { socket } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const sidebar = document.querySelector("nav > ul.w-\\[250px\\]");
    if (!sidebar) return undefined;

    const key = "admin-mobile-sidebar-scroll-left";
    const saveScroll = () => sessionStorage.setItem(key, String(sidebar.scrollLeft));

    const restoreScroll = () => {
      sidebar.scrollLeft = Number(sessionStorage.getItem(key) || 0);
    };

    requestAnimationFrame(restoreScroll);
    setTimeout(restoreScroll, 50);

    sidebar.addEventListener("scroll", saveScroll, { passive: true });
    sidebar.addEventListener("click", saveScroll, true);

    return () => {
      saveScroll();
      sidebar.removeEventListener("scroll", saveScroll);
      sidebar.removeEventListener("click", saveScroll, true);
    };
  }, []);

  const [courses, setCourses] = useState([]);
  const [statsData, setStatsData] = useState({
    totalCourses: 0,
    publishedCourses: 0,
    pendingCourses: 0,
    archivedCourses: 0,
    draftCourses: 0,
    changeRequestCourses: 0,
    rejectedCourses: 0,
    retiredCourses: 0
  });
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showPurgeConfirm, setShowPurgeConfirm] = useState(false);

  // Derived state from URL search parameters (single source of truth)
  const urlSearch = searchParams.get("search") || "";
  const urlStatus = searchParams.get("status") || "";
  const urlPage = parseInt(searchParams.get("page") || "1", 10);
  const urlLimit = parseInt(searchParams.get("limit") || "10", 10);

  // Local state for immediate input field value (before debouncing)
  const [searchInput, setSearchInput] = useState(urlSearch);
  const [paginationInfo, setPaginationInfo] = useState({
    total: 0,
    page: urlPage,
    totalPages: 1,
    limit: urlLimit
  });

  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showRowCountDropdown, setShowRowCountDropdown] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  // Helper function to update URL search parameters cleanly
  const updateUrlParams = (newParams) => {
    const currentParams = {};
    
    const search = Object.hasOwn(newParams, 'search') ? newParams.search : urlSearch;
    const status = Object.hasOwn(newParams, 'status') ? newParams.status : urlStatus;
    const page = Object.hasOwn(newParams, 'page') ? newParams.page : urlPage;
    const limit = Object.hasOwn(newParams, 'limit') ? newParams.limit : urlLimit;

    if (search) currentParams.search = search;
    if (status) currentParams.status = status;
    if (page && page !== 1) currentParams.page = String(page);
    if (limit && limit !== 10) currentParams.limit = String(limit);

    setSearchParams(currentParams, { replace: true });
  };

  const debounceTimeoutRef = useRef(null);

  const handleSearchChange = (value) => {
    setSearchInput(value);
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    debounceTimeoutRef.current = setTimeout(() => {
      updateUrlParams({ search: value, page: 1 });
    }, 400);
  };

  // Sync URL search parameter to local input state
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);

  const fetchData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    const data = await getAdminCourses({ 
      search: urlSearch,
      status: urlStatus,
      page: urlPage,
      limit: urlLimit
    });
    if (data) {
      if (data.error) {
        setErrorMsg(data.error);
      } else {
        setErrorMsg("");
        setCourses(data.courses || []);
        setStatsData({
          totalCourses: data.stats?.totalCourses ?? 0,
          publishedCourses: data.stats?.publishedCourses ?? 0,
          pendingCourses: data.stats?.pendingCourses ?? 0,
          archivedCourses: data.stats?.archivedCourses ?? 0,
          draftCourses: data.stats?.draftCourses ?? 0,
          changeRequestCourses: data.stats?.changeRequestCourses ?? 0,
          rejectedCourses: data.stats?.rejectedCourses ?? 0,
          retiredCourses: data.stats?.retiredCourses ?? 0
        });
        if (data.pagination) {
          setPaginationInfo(data.pagination);
        }
      }
    }
    if (!isSilent) setLoading(false);
    setInitialLoading(false);
  };

  useEffect(() => {
    fetchData(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlSearch, urlStatus, urlPage, urlLimit]);

  useEffect(() => {
    if (!socket) return;

    const handleRealTimeUpdate = () => {
      fetchData(true);
    };

    socket.on("new_admin_notification", handleRealTimeUpdate);
    socket.on("course_status_changed", handleRealTimeUpdate);

    return () => {
      socket.off("new_admin_notification", handleRealTimeUpdate);
      socket.off("course_status_changed", handleRealTimeUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, urlSearch, urlStatus, urlPage, urlLimit]);

  const handleApprove = async (courseId) => {
    try {
      await approveCourse(courseId);
      showAlert("Course approved successfully!", "success");
      setSelectedCourse(null);
      fetchData();
    } catch (e) {
      showAlert("Error approving course: " + e.message, "error");
    }
  };

  const handleReject = async (courseId) => {
    if (!rejectReason) {
      showAlert("Please provide a rejection reason.", "warning");
      return;
    }
    try {
      await rejectCourse(courseId, rejectReason);
      showAlert("Course rejected successfully!", "success");
      setSelectedCourse(null);
      setRejectReason("");
      setShowRejectInput(false);
      fetchData();
    } catch (e) {
      showAlert("Error rejecting course: " + e.message, "error");
    }
  };

  const handlePurge = async (courseId) => {
    try {
      await purgeCourse(courseId);
      showAlert("Course purged permanently!", "success");
      setSelectedCourse(null);
      setShowPurgeConfirm(false);
      fetchData();
    } catch (e) {
      showAlert("Error purging course: " + e.message, "error");
    }
  };


  const getPageNumbers = () => {
    const totalPages = paginationInfo.totalPages;
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    
    const pages = new Set();
    pages.add(1);
    pages.add(totalPages);
    
    const start = Math.max(2, urlPage - 1);
    const end = Math.min(totalPages - 1, urlPage + 1);
    
    for (let i = start; i <= end; i++) {
      pages.add(i);
    }
    
    const sortedPages = Array.from(pages).sort((a, b) => a - b);
    const result = [];
    
    let prev = 0;
    for (const page of sortedPages) {
      if (prev > 0 && page - prev > 1) {
        result.push("...");
      }
      result.push(page);
      prev = page;
    }
    
    return result;
  };

  const stats = [
    { title: 'Total Courses', value: initialLoading ? '...' : <AnimatedCounter value={statsData.totalCourses} />, icon: <Play className="h-5 w-5 text-slate-800 dark:text-white" /> },
    { title: 'Publish Courses', value: initialLoading ? '...' : <AnimatedCounter value={statsData.publishedCourses} />, icon: <Wifi className="h-5 w-5 text-slate-800 dark:text-white" /> },
    { title: 'Pending Courses', value: initialLoading ? '...' : <AnimatedCounter value={statsData.pendingCourses} />, icon: <Clock className="h-5 w-5 text-slate-800 dark:text-white" /> },
    { title: 'Request Changes', value: initialLoading ? '...' : <AnimatedCounter value={statsData.changeRequestCourses} />, icon: <AlertCircle className="h-5 w-5 text-slate-800 dark:text-white" /> },
    { title: 'Archived Courses', value: initialLoading ? '...' : <AnimatedCounter value={statsData.archivedCourses} />, icon: <Trash2 className="h-5 w-5 text-slate-800 dark:text-white" /> },
    { title: 'Retired Courses', value: initialLoading ? '...' : <AnimatedCounter value={statsData.retiredCourses} />, icon: <Ban className="h-5 w-5 text-slate-800 dark:text-white" /> },
  ];

  if (errorMsg) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8 text-center bg-white rounded-xl shadow-sm border border-slate-100 font-mono">
        <h2 className="text-xl font-bold text-red-500">Access Denied</h2>
        <p className="text-slate-600 max-w-md">
          {errorMsg.includes("401") || errorMsg.includes("403") 
            ? "You must be signed in with an administrator account to access this panel." 
            : `Failed to connect to the backend server: ${errorMsg}`}
        </p>
        <button 
          onClick={() => window.location.href = '/login'}
          className="px-6 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold rounded-lg duration-200 transition-colors shadow-sm border border-yellow-500 text-sm font-bold"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-8 pb-12 w-full max-w-full ${selectedCourse || showPurgeConfirm ? '' : 'animate-entrance'}`}>
      {/* Header Banner (Styled like Navbar Welcome Banner) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight font-jakarta">Admin Courses</h1>
          <p className="text-xs text-slate-800 dark:text-slate-350 font-semibold mt-1">Manage, approve, reject and monitor all courses on PlovDev platform.</p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      {/* Grid Stats Cards and Visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-5">
        {/* Left: Stats cards grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 lg:col-span-2 lg:h-full">
          {stats.map((stat, index) => (
            <div key={index} className="bg-white rounded-2xl shadow-md hover:shadow-lg border border-slate-100/85 p-6 flex flex-col justify-between h-[130px] hover:-translate-y-0.5 transition-all duration-300">
              {/* Top row: Icon & Title */}
              <div className="flex items-center gap-2.5">
                {stat.icon}
                <span className="text-xs font-extrabold text-slate-700 dark:text-slate-350 uppercase tracking-wider leading-none font-jakarta">{stat.title}</span>
              </div>
              
              {/* Centered Big Value below */}
              <div className="flex items-center justify-center mt-2 flex-1">
                <h3 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-none font-inter">
                  {stat.value}
                </h3>
              </div>
            </div>
          ))}
        </div>

        {/* Right: Donut visualization */}
        <div className="lg:col-span-1 h-full">
          <CourseDistributionChart statsData={statsData} loading={initialLoading} />
        </div>
      </div>

      {/* Table Action Controls (Search, Status Filter, Row Count) right above the table */}
      <div className="mt-10 flex flex-row flex-wrap justify-start sm:justify-end items-center gap-3 w-full">
        {/* Search Box */}
        <div className="relative w-full sm:w-auto flex-none">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search course..."
            value={searchInput}
            onChange={(e) => {
              handleSearchChange(e.target.value);
            }}
            className="bg-white border border-slate-200 text-slate-800 text-xs rounded-xl pl-9 pr-4 py-2 w-full sm:w-60 focus:outline-none focus:ring-2 focus:ring-amber-300/80 focus:border-amber-300/80 shadow-sm transition-all duration-150"
          />
        </div>

        {/* Status Filter Dropdown */}
        <div className="relative shrink-0">
          <button
            onClick={() => setShowStatusDropdown(!showStatusDropdown)}
            className="bg-white border border-slate-200 text-slate-800 text-xs rounded-xl pl-3 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-amber-300/80 focus:border-amber-300/80 font-bold cursor-pointer min-w-[120px] text-left flex items-center justify-between relative shadow-sm transition-all duration-150"
          >
            <span>
              {urlStatus === "" && "All Statuses"}
              {urlStatus === "published" && "Publish"}
              {urlStatus === "pending review" && "Pending"}
              {urlStatus === "archived" && "Archived"}
              {urlStatus === "draft" && "Draft"}
              {urlStatus === "rejected" && "Rejected"}
              {urlStatus === "retired" && "Retired"}
            </span>
            <SlidersHorizontal size={14} className="absolute right-2.5 top-3 text-slate-400 pointer-events-none" />
          </button>

          {/* Backdrop click handler */}
          {showStatusDropdown && (
            <div 
              className="fixed inset-0 z-30" 
              onClick={() => setShowStatusDropdown(false)}
            />
          )}

          {/* Dropdown list with smooth transition */}
          <div className={`absolute right-0 mt-1.5 w-44 rounded-xl bg-white shadow-xl border border-slate-100 py-1.5 z-40 text-left transition-all duration-150 origin-top-right ${
            showStatusDropdown 
              ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto' 
              : 'opacity-0 scale-95 -translate-y-1 pointer-events-none'
          }`}>
            {[
              { value: "", label: "All Statuses" },
              { value: "published", label: "Publish" },
              { value: "pending review", label: "Pending" },
              { value: "archived", label: "Archived" },
              { value: "draft", label: "Draft (Support)" },
              { value: "rejected", label: "Rejected" },
              { value: "retired", label: "Retired" }
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  updateUrlParams({ status: opt.value, page: 1 });
                  setShowStatusDropdown(false);
                }}
                className={`w-full px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between transition-colors duration-150 cursor-pointer ${
                  urlStatus === opt.value 
                    ? 'bg-yellow-50 text-slate-900 font-bold font-semibold' 
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt.label}
                {urlStatus === opt.value && (
                  <span className="w-1.5 h-1.5 rounded-full bg-yellow-500" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Row Count Dropdown */}
        <div className="relative shrink-0">
          <button
            onClick={() => setShowRowCountDropdown(!showRowCountDropdown)}
            className="bg-white border border-slate-200 text-slate-800 text-xs rounded-xl pl-3 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-amber-300/80 focus:border-amber-300/80 font-bold cursor-pointer min-w-[95px] text-left flex items-center justify-between relative shadow-sm transition-all duration-150"
          >
            <span>Show {urlLimit}</span>
            <span className="absolute right-2.5 top-3.5 border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-500 pointer-events-none" />
          </button>

          {/* Backdrop click handler */}
          {showRowCountDropdown && (
            <div 
              className="fixed inset-0 z-30" 
              onClick={() => setShowRowCountDropdown(false)}
            />
          )}

          {/* Dropdown list with smooth transition */}
          <div className={`absolute right-0 mt-1.5 w-28 rounded-xl bg-white shadow-xl border border-slate-100 py-1.5 z-40 text-left transition-all duration-150 origin-top-right ${
            showRowCountDropdown 
              ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto' 
              : 'opacity-0 scale-95 -translate-y-1 pointer-events-none'
          }`}>
            {[5, 10, 20, 50].map((num) => (
              <button
                key={num}
                onClick={() => {
                  updateUrlParams({ limit: num, page: 1 });
                  setShowRowCountDropdown(false);
                }}
                className={`w-full px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between transition-colors duration-150 cursor-pointer ${
                  urlLimit === num 
                    ? 'bg-yellow-50 text-slate-900 font-bold font-semibold' 
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                Show {num}
                {urlLimit === num && (
                  <span className="w-1.5 h-1.5 rounded-full bg-yellow-500" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Courses Table Container (Wrapped in Gold-Yellow Border Card) */}
      <div className="mt-3 rounded-xl bg-white shadow-sm overflow-hidden p-1 w-full max-w-full">
        <div className="min-h-[240px] overflow-x-auto overflow-y-hidden w-full">
          <table className="w-full text-left border-collapse min-w-[1100px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                <th className="py-4 px-6">No</th>
                <th className="py-4 px-6">Course</th>
                <th className="py-4 px-6">Instructor</th>
                <th className="py-4 px-6">Price</th>
                <th className="py-4 px-6 text-center">Student</th>
                <th className="py-4 px-6">Created at</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-500 font-semibold font-mono">
                    Loading courses...
                  </td>
                </tr>
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400 font-bold">
                    No courses found matching the search criteria.
                  </td>
                </tr>
              ) : (
                  courses.map((course, idx) => (
                    <tr key={course.id} className="hover:bg-slate-50/50 transition-colors animate-entrance">
                      <td className="py-4 px-6 text-slate-400">{((urlPage - 1) * urlLimit) + idx + 1}</td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          {/* Course Thumbnail */}
                          <div className="w-16 h-10 bg-amber-400 rounded-md shrink-0 overflow-hidden">
                            {course.thumbnailUrl ? (
                              <img src={course.thumbnailUrl} alt={course.title_en} className="object-cover w-full h-full" />
                            ) : null}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-800">{course.title_en}</span>
                            <span className="text-[10px] font-bold text-orange-500 uppercase mt-0.5">
                              {course.category?.[0]?.name || "N/A"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 text-slate-500 text-[10px] overflow-hidden">
                            {course.teacher?.userProfile?.profileUrl ? (
                              <img src={course.teacher.userProfile.profileUrl} alt="" className="object-cover w-full h-full" />
                            ) : (
                              <User size={12} />
                            )}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-800 leading-tight">{course.teacher?.fullName || "Unknown"}</span>
                            <span className="text-[10px] text-slate-400 font-normal">{course.teacher?.email || ""}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-850 font-bold">
                        {course.price == 0 ? "Free" : `$${parseFloat(course.price).toFixed(2)}`}
                      </td>
                      <td className="py-4 px-6 text-center">{course.totalStudents || 0}</td>
                      <td className="py-4 px-6 text-slate-500">
                        {course.createdAt ? new Date(course.createdAt).toLocaleDateString("en-US", {
                          year: 'numeric', month: 'short', day: 'numeric'
                        }) : ""}
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border whitespace-nowrap ${
                          course.status === 'published' ? 'admin-status-published bg-green-50 text-green-700 border-green-200' : 
                          course.status === 'pending review' ? 'admin-status-pending bg-yellow-50 text-amber-600 border-yellow-200' : 
                          course.status === 'draft' ? 'admin-status-draft bg-slate-50 text-slate-600 border-slate-200' : 
                          course.status === 'rejected' && course.rejected_reason?.startsWith("Change Request:") ? 'admin-status-changes bg-orange-50 text-orange-700 border-orange-200' :
                          'admin-status-rejected bg-red-50 text-red-700 border-red-200'
                        }`}>
                          {course.status === 'published' ? 'Publish' : 
                           course.status === 'pending review' ? 'Pending' : 
                           course.status === 'retired' ? 'Retired' : 
                           course.status === 'rejected' && course.rejected_reason?.startsWith("Change Request:") ? 'Changes' :
                           course.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button 
                          onClick={() => navigate(`/admin/courses/${course.id}/review`)}
                          className="px-3.5 py-1.5 border border-slate-200 hover:bg-slate-100/50 text-slate-700 dark:bg-white dark:text-slate-900 dark:border-white dark:hover:bg-slate-100 rounded-xl font-bold duration-200 text-[10px] cursor-pointer shadow-sm transition-all"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
        </div>

        {/* Table Footer / Pagination */}
        <div className="flex justify-between items-center px-6 py-4 border-t border-slate-100 bg-slate-50/30 text-xs rounded-b-xl">
          <span className="text-slate-500">
            {paginationInfo.total === 0 
              ? "Showing 0 to 0 of 0 entries" 
              : `Showing ${((urlPage - 1) * paginationInfo.limit) + 1} to ${Math.min(urlPage * paginationInfo.limit, paginationInfo.total)} of ${paginationInfo.total} entries`
            }
          </span>
          <div className="flex items-center gap-1 font-semibold">
            {/* Prev Button */}
            <button
              disabled={urlPage === 1}
              onClick={() => updateUrlParams({ page: Math.max(urlPage - 1, 1) })}
              className={`w-8 h-8 flex items-center justify-center transition-colors duration-150 ${
                urlPage === 1 
                  ? 'text-slate-300 cursor-not-allowed' 
                  : 'text-slate-500 hover:text-slate-900 cursor-pointer hover:bg-slate-100/50 rounded-lg'
              }`}
              title="Previous Page"
            >
              <ChevronLeft size={16} />
            </button>
            
            {/* Page Numbers */}
            {getPageNumbers().map((pageNum, idx) => {
              if (pageNum === "...") {
                return (
                  <span 
                    key={`ellipsis-${idx}`} 
                    className="w-8 h-8 flex items-end justify-center pb-2 text-slate-400 select-none text-[11px] font-bold"
                  >
                    ...
                  </span>
                );
              }
              return (
                <button
                  key={pageNum}
                  onClick={() => updateUrlParams({ page: pageNum })}
                  className={`w-8 h-8 flex items-center justify-center text-[11px] font-bold rounded-lg transition-all duration-150 ${
                    urlPage === pageNum
                      ? 'admin-courses-page-btn-active bg-slate-950 text-white dark:bg-yellow-400 dark:text-slate-900 shadow-sm cursor-default'
                      : 'text-slate-500 hover:text-slate-900 cursor-pointer hover:bg-slate-100/50'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            {/* Next Button */}
            <button
              disabled={urlPage === paginationInfo.totalPages || paginationInfo.totalPages === 0}
              onClick={() => updateUrlParams({ page: Math.min(urlPage + 1, paginationInfo.totalPages) })}
              className={`w-8 h-8 flex items-center justify-center transition-colors duration-150 ${
                (urlPage === paginationInfo.totalPages || paginationInfo.totalPages === 0)
                  ? 'text-slate-300 cursor-not-allowed' 
                  : 'text-slate-500 hover:text-slate-900 cursor-pointer hover:bg-slate-100/50 rounded-lg'
              }`}
              title="Next Page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* COURSE REVIEW MODAL */}
      {selectedCourse && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-100 animate-in fade-in duration-200">
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Course Review</h2>
              <button 
                onClick={() => setSelectedCourse(null)}
                className="text-slate-400 hover:text-slate-600 duration-200 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs font-semibold text-slate-700 max-h-[70vh] overflow-y-auto font-sans">
              <div className="grid grid-cols-3 gap-2">
                <span className="text-slate-500">Title</span>
                <span className="col-span-2 text-slate-900 font-bold">: {selectedCourse.title_en}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <span className="text-slate-500">Instructor</span>
                <span className="col-span-2 text-slate-900 font-bold">: {selectedCourse.teacher?.fullName} ({selectedCourse.teacher?.email})</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <span className="text-slate-500">Category</span>
                <span className="col-span-2 text-slate-900 font-bold">: {selectedCourse.category?.[0]?.name || "N/A"}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <span className="text-slate-500">Price</span>
                <span className="col-span-2 text-slate-900 font-bold">: {selectedCourse.price == 0 ? "Free" : `$${parseFloat(selectedCourse.price).toFixed(2)}`}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <span className="text-slate-500">Status</span>
                <span className="col-span-2 text-slate-900 font-bold uppercase">: {selectedCourse.status}</span>
              </div>

              {/* Description */}
              {selectedCourse.description && (
                <div className="space-y-1.5 pt-2">
                  <span className="text-slate-500 block">Description</span>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-600 font-normal leading-relaxed">
                    {selectedCourse.description}
                  </div>
                </div>
              )}

              {/* Rejection input field */}
              {showRejectInput && (
                <div className="space-y-1.5 pt-2">
                  <label className="text-red-500 block font-bold">Reason for Rejection / Changes</label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Enter the reason why this course is rejected or needs changes..."
                    className="w-full bg-slate-50 border border-red-200 rounded-lg p-3 text-slate-800 font-normal leading-relaxed focus:outline-none focus:ring-1 focus:ring-red-500"
                    rows={3}
                  />
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end items-center gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
              <button 
                onClick={() => setSelectedCourse(null)}
                className="px-4 py-2.5 border border-slate-200 hover:bg-slate-100/50 text-slate-850 font-bold rounded-xl duration-200 cursor-pointer text-xs transition-all"
              >
                Cancel
              </button>
              
              {selectedCourse.status === "retired" ? (
                <button 
                  onClick={() => setShowPurgeConfirm(true)}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl duration-200 cursor-pointer shadow-sm text-xs transition-all"
                >
                  Purge Course
                </button>
              ) : (
                selectedCourse.status !== "published" && (
                  <>
                    {!showRejectInput ? (
                      <button 
                        onClick={() => setShowRejectInput(true)}
                        className="px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl duration-200 cursor-pointer text-xs shadow-sm transition-all"
                      >
                        Reject
                      </button>
                    ) : (
                      <button 
                        onClick={() => handleReject(selectedCourse.id)}
                        className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl duration-200 cursor-pointer text-xs shadow-sm transition-all"
                      >
                        Submit Rejection
                      </button>
                    )}
                    
                    <button 
                      onClick={() => handleApprove(selectedCourse.id)}
                      className="px-5 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-slate-900 border border-yellow-500 font-bold rounded-xl duration-200 cursor-pointer shadow-sm text-xs transition-all"
                    >
                      Approve & Publish
                    </button>
                  </>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* PURGE CONFIRMATION MODAL */}
      {showPurgeConfirm && selectedCourse && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden border border-red-100 animate-in zoom-in-95 duration-150">
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3 text-red-650">
                <Ban size={24} />
                <h3 className="text-base font-bold">Purge Course Permanently</h3>
              </div>
              <p className="text-xs font-medium text-slate-600 leading-relaxed">
                You are about to permanently delete <span className="font-extrabold text-slate-900">"{selectedCourse.title_en}"</span>.
              </p>
              <div className="bg-red-50 border border-red-100 rounded-lg p-3.5 text-[11px] text-red-800 space-y-2 font-semibold">
                <p>⚠️ WARNING: This action is irreversible!</p>
                <ul className="list-disc pl-4 space-y-1 font-medium">
                  <li>Permanently purges all sections, lessons, and quiz questions.</li>
                  <li>Asynchronously deletes all video and thumbnail assets from Backblaze B2 and Cloudinary.</li>
                  <li>Enrolled students will lose access immediately.</li>
                </ul>
              </div>
              <p className="text-xs font-bold text-slate-700">
                Please type <span className="font-mono text-red-600 bg-slate-100 px-1.5 py-0.5 rounded">PURGE</span> to confirm:
              </p>
              <input
                type="text"
                placeholder="Type PURGE here"
                id="purgeConfirmInput"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
              />
            </div>
            <div className="flex justify-end items-center gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
              <button 
                onClick={() => setShowPurgeConfirm(false)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100/50 text-slate-700 font-bold rounded-xl duration-200 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  const input = document.getElementById("purgeConfirmInput");
                  if (input && input.value === "PURGE") {
                    handlePurge(selectedCourse.id);
                  } else {
                    showAlert("Confirmation text does not match.", "warning");
                  }
                }}
                className="px-5 py-2 bg-red-600 hover:bg-red-750 text-white font-bold rounded-xl duration-200 text-xs cursor-pointer shadow-md"
              >
                Purge Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminCoursesPage
