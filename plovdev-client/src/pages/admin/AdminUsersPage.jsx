import React, { useEffect, useState, useContext, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Users, UserX, Search, SlidersHorizontal, User, Trash2, MoreHorizontal, Eye, ChevronLeft, ChevronRight, Check } from 'lucide-react'
import { FaGraduationCap } from "react-icons/fa6";
import { getAdminUsers, toggleBlockUser, deleteUser, approveInstructor } from '../../services/Admin.service'
import AuthContext from '../../context/AuthContext'
import { useNotification } from '../../context/NotificationContext'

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

const UserDistributionChart = ({ statsData, loading }) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-md border border-slate-100 p-6 flex flex-col justify-between h-full min-h-[160px] animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-1/3"></div>
        <div className="flex justify-around items-center mt-4 flex-1">
          <div className="w-16 h-16 rounded-full bg-slate-200"></div>
          {[1, 2, 3].map(i => (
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

  const total = statsData.totalUsers || 0;
  const students = statsData.totalStudents || 0;
  const instructors = statsData.totalInstructors || 0;
  const blocked = statsData.blockedUsers || 0;

  const studentPct = total > 0 ? (students / total) * 100 : 0;
  const instructorPct = total > 0 ? (instructors / total) * 100 : 0;
  const blockedPct = total > 0 ? (blocked / total) * 100 : 0;

  const r = 40;
  const circ = 2 * Math.PI * r;

  const currentStudentPct = isMounted ? studentPct : 0;
  const currentInstructorPct = isMounted ? instructorPct : 0;
  const currentBlockedPct = isMounted ? blockedPct : 0;

  const studentStroke = circ * (currentStudentPct / 100);
  const instructorStroke = circ * (currentInstructorPct / 100);
  const blockedStroke = circ * (currentBlockedPct / 100);

  return (
    <div className="bg-white rounded-xl shadow-xl border border-slate-100 p-5 flex flex-col justify-between h-full min-h-[284px]">
      <div>
        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">User Distribution</h4>
        <p className="text-[10px] text-slate-400 mt-1">Breakdown of active roles</p>
      </div>

      <div className="flex flex-col items-center justify-center my-3 flex-1">
        {/* SVG Donut with animated path growing */}
        <div className="relative w-32 h-32 shrink-0">
          <svg viewBox="0 0 120 120" className="w-full h-full transform -rotate-90">
            <circle cx="60" cy="60" r={r} fill="transparent" stroke="#f1f5f9" strokeWidth="12" />
            {total > 0 && (
              <circle 
                cx="60" cy="60" r={r} 
                fill="transparent" 
                stroke="#06b6d4" 
                strokeWidth="12" 
                strokeDasharray={`${studentStroke} ${circ - studentStroke}`}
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
                strokeDasharray={`${instructorStroke} ${circ - instructorStroke}`}
                strokeDashoffset={-studentStroke}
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
                strokeDasharray={`${blockedStroke} ${circ - blockedStroke}`}
                strokeDashoffset={-(studentStroke + instructorStroke)}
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
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">Users</span>
          </div>
        </div>
      </div>

      {/* Clean Legend Grid at the bottom */}
      <div className="grid grid-cols-3 gap-2 w-full pt-4 border-t border-slate-100 text-center shrink-0">
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-400 uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0"></span>
            <span>Students</span>
          </div>
          <p className="text-sm font-bold text-slate-800 mt-1 leading-none">
            <AnimatedCounter value={students} />
          </p>
          <p className="text-[9px] text-slate-400 font-bold mt-1">({studentPct.toFixed(0)}%)</p>
        </div>
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-400 uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>
            <span>Teachers</span>
          </div>
          <p className="text-sm font-bold text-slate-800 mt-1 leading-none">
            <AnimatedCounter value={instructors} />
          </p>
          <p className="text-[9px] text-slate-400 font-bold mt-1">({instructorPct.toFixed(0)}%)</p>
        </div>
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-400 uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-red-500 shrink-0"></span>
            <span>Blocked</span>
          </div>
          <p className="text-sm font-bold text-slate-800 mt-1 leading-none">
            <AnimatedCounter value={blocked} />
          </p>
          <p className="text-[9px] text-slate-400 font-bold mt-1">({blockedPct.toFixed(0)}%)</p>
        </div>
      </div>
    </div>
  );
};

const AdminUsersPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeDropdownUserId, setActiveDropdownUserId] = useState(null);
  const { showAlert, showConfirm } = useNotification();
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

  const [users, setUsers] = useState([]);
  const [statsData, setStatsData] = useState({
    totalUsers: 0,
    totalStudents: 0,
    totalInstructors: 0,
    blockedUsers: 0
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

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
  // Derived state from URL search parameters (single source of truth)
  const urlSearch = searchParams.get("search") || "";
  const urlStatus = searchParams.get("status") || "";
  const urlRole = searchParams.get("role") || "";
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
  const [initialLoading, setInitialLoading] = useState(true);
  const [showRowCountDropdown, setShowRowCountDropdown] = useState(false);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);

  // Helper function to update URL search parameters cleanly
  const updateUrlParams = (newParams) => {
    const currentParams = {};
    
    const search = Object.hasOwn(newParams, 'search') ? newParams.search : urlSearch;
    const status = Object.hasOwn(newParams, 'status') ? newParams.status : urlStatus;
    const role = Object.hasOwn(newParams, 'role') ? newParams.role : urlRole;
    const page = Object.hasOwn(newParams, 'page') ? newParams.page : urlPage;
    const limit = Object.hasOwn(newParams, 'limit') ? newParams.limit : urlLimit;

    if (search) currentParams.search = search;
    if (status) currentParams.status = status;
    if (role) currentParams.role = role;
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

  const { socket } = useContext(AuthContext);
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [userToBlock, setUserToBlock] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);

  useEffect(() => {
    if (showBlockModal || showDeleteModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showBlockModal, showDeleteModal]);

  useEffect(() => {
    if (!socket) return;

    socket.on("online_users_list", (list) => {
      setOnlineUserIds(new Set(list));
    });

    socket.on("user_status_change", ({ userId, status }) => {
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        if (status === "online") {
          next.add(userId);
        } else {
          next.delete(userId);
        }
        return next;
      });
    });

    return () => {
      socket.off("online_users_list");
      socket.off("user_status_change");
    };
  }, [socket]);

  const fetchUsers = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    const data = await getAdminUsers({ 
      search: urlSearch,
      status: urlStatus,
      role: urlRole,
      page: urlPage,
      limit: urlLimit
    });
    if (data) {
      if (data.error) {
        setErrorMsg(data.error);
      } else {
        setErrorMsg("");
        const fetchedUsers = data.users || [];
        setUsers(fetchedUsers);
        setOnlineUserIds(prev => {
          const next = new Set(prev);
          fetchedUsers.forEach(u => {
            if (u.is_online) {
              next.add(u.id);
            }
          });
          return next;
        });
        setStatsData({
          totalUsers: data.stats?.totalUsers ?? 0,
          totalStudents: data.stats?.totalStudents ?? 0,
          totalInstructors: data.stats?.totalInstructors ?? 0,
          blockedUsers: data.stats?.blockedUsers ?? 0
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
    fetchUsers(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlSearch, urlStatus, urlRole, urlPage, urlLimit]);

  useEffect(() => {
    if (!socket) return;

    const handleRealTimeUpdate = () => {
      fetchUsers(true);
    };

    socket.on("new_admin_notification", handleRealTimeUpdate);

    return () => {
      socket.off("new_admin_notification", handleRealTimeUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, urlSearch, urlStatus, urlRole, urlPage, urlLimit]);

  const handleToggleBlock = (user) => {
    setUserToBlock(user);
    setShowBlockModal(true);
  };

  const confirmToggleBlock = async () => {
    if (!userToBlock) return;
    try {
      await toggleBlockUser(userToBlock.id);
      showAlert(`User has been successfully ${userToBlock.is_blocked ? 'unblocked' : 'blocked'}!`, "success");
      setShowBlockModal(false);
      setUserToBlock(null);
      fetchUsers();
    } catch (e) {
      showAlert("Error toggling user block status: " + e.message, "error");
    }
  };

  const handleDeleteUser = (user) => {
    setUserToDelete(user);
    setShowDeleteModal(true);
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      setLoading(true);
      await deleteUser(userToDelete.id);
      showAlert("User deleted successfully!", "success");
      setShowDeleteModal(false);
      setUserToDelete(null);
      fetchUsers();
    } catch (e) {
      showAlert("Error deleting user: " + e.message, "error");
      setLoading(false);
    }
  };

  const handleApproveInstructor = async (userId) => {
    const confirmed = await showConfirm("Are you sure you want to approve this user's instructor application?", "Approve Instructor");
    if (!confirmed) return;
    try {
      await approveInstructor(userId);
      showAlert("Instructor approved successfully!", "success");
      fetchUsers();
    } catch (e) {
      showAlert("Error approving instructor: " + e.message, "error");
    }
  };

  const stats = [
    { title: 'Total User', value: initialLoading ? '...' : <AnimatedCounter value={statsData.totalUsers} />, icon: <Users className="h-5 w-5 text-slate-800 dark:text-white" /> },
    { title: 'Total Student', value: initialLoading ? '...' : <AnimatedCounter value={statsData.totalStudents} />, icon: <FaGraduationCap className="h-5 w-5 text-slate-800 dark:text-white" /> },
    { title: 'Total Instructor', value: initialLoading ? '...' : <AnimatedCounter value={statsData.totalInstructors} />, icon: <Users className="h-5 w-5 text-slate-800 dark:text-white" /> },
    { title: 'Block User', value: initialLoading ? '...' : <AnimatedCounter value={statsData.blockedUsers} />, icon: <UserX className="h-5 w-5 text-red-500" /> },
  ]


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
    <div className="flex flex-col gap-8 pb-12 w-full max-w-full">
      <style>{`
        span.admin-status-active {
          background-color: #dcfce7 !important;
          border-color: #bbf7d0 !important;
          color: #15803d !important;
        }

        span.admin-status-pending {
          background-color: #fef9c3 !important;
          border-color: #fef08a !important;
          color: #a16207 !important;
        }

        span.admin-status-inactive {
          background-color: #f1f5f9 !important;
          border-color: #cbd5e1 !important;
          color: #475569 !important;
        }

        span.admin-status-blocked {
          background-color: #fee2e2 !important;
          border-color: #fecaca !important;
          color: #b91c1c !important;
        }

        div.admin-modal-warning-container {
          background-color: rgba(239, 68, 68, 0.2) !important;
          border: 1px solid rgba(239, 68, 68, 0.45) !important;
        }

        svg.admin-modal-warning-icon {
          color: #f87171 !important;
        }

        div.admin-modal-info-container {
          background-color: rgba(6, 182, 212, 0.2) !important;
          border: 1px solid rgba(6, 182, 212, 0.45) !important;
        }

        svg.admin-modal-info-icon {
          color: #22d3ee !important;
        }

        /* Light Mode Hovers */
        button.admin-dropdown-item-info:hover {
          background-color: #f1f5f9 !important;
          color: #0f172a !important;
        }
        button.admin-dropdown-item-warning:hover {
          background-color: #fffbeb !important;
          color: #d97706 !important;
        }
        button.admin-dropdown-item-warning:hover svg {
          color: #d97706 !important;
        }
        button.admin-dropdown-item-success:hover {
          background-color: #ecfeff !important;
          color: #0891b2 !important;
        }
        button.admin-dropdown-item-success:hover svg {
          color: #0891b2 !important;
        }
        button.admin-dropdown-item-danger:hover {
          background-color: #fef2f2 !important;
          color: #dc2626 !important;
        }
        button.admin-dropdown-item-danger:hover svg {
          color: #dc2626 !important;
        }

        /* Dark Mode Hovers */
        .dark .absolute.bg-white button.admin-dropdown-item-info:hover {
          background-color: rgba(241, 245, 249, 0.08) !important;
          color: #ffffff !important;
        }
        .dark .absolute.bg-white button.admin-dropdown-item-info:hover svg {
          color: #ffffff !important;
        }

        .dark .absolute.bg-white button.admin-dropdown-item-warning:hover {
          background-color: rgba(245, 158, 11, 0.15) !important;
          color: #fbbf24 !important;
        }
        .dark .absolute.bg-white button.admin-dropdown-item-warning:hover svg {
          color: #fbbf24 !important;
        }

        .dark .absolute.bg-white button.admin-dropdown-item-success:hover {
          background-color: rgba(6, 182, 212, 0.15) !important;
          color: #22d3ee !important;
        }
        .dark .absolute.bg-white button.admin-dropdown-item-success:hover svg {
          color: #22d3ee !important;
        }

        .dark .absolute.bg-white button.admin-dropdown-item-danger:hover {
          background-color: rgba(239, 68, 68, 0.15) !important;
          color: #f87171 !important;
        }
        .dark .absolute.bg-white button.admin-dropdown-item-danger:hover svg {
          color: #f87171 !important;
        }

        /* Active pagination page — yellow in dark mode, black in light mode */
        html.dark .admin-users-page-btn-active {
          background-color: #facc15 !important;
          color: #0f172a !important;
          box-shadow: 0 0 0 2px rgba(250, 204, 21, 0.25) !important;
        }
      `}</style>

      {/* Header Banner (Styled like Navbar Welcome Banner) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-955 dark:text-white tracking-tight font-jakarta">Admin Users</h1>
          <p className="text-xs text-slate-800 dark:text-slate-350 font-semibold mt-1">Manage roles, status, block/unblock and monitor user activity on PlovDev.</p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      {/* Grid Stats Cards and Visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-5">
        {/* Left: Stats cards grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-rows-2 gap-4 lg:col-span-2 lg:h-full">
          {stats.map((stat, index) => (
            <div key={index} className="bg-white rounded-2xl shadow-md hover:shadow-lg border border-slate-100/85 p-6 flex flex-col justify-between h-[130px] hover:-translate-y-0.5 transition-all duration-300">
              {/* Top row: Icon & Title */}
              <div className="flex items-center gap-2.5">
                {stat.icon}
                <span className="text-xs font-extrabold text-slate-700 dark:text-slate-355 uppercase tracking-wider leading-none font-jakarta">{stat.title}</span>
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
          <UserDistributionChart statsData={statsData} loading={initialLoading} />
        </div>
      </div>

      {/* Table Action Controls (Search, Status Filter, Row Count) right above the table */}
      <div className="mt-10 flex flex-row flex-wrap justify-start sm:justify-end items-center gap-3 w-full">
        {/* Search Box */}
        <div className="relative w-full sm:w-auto flex-none">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search user..."
            value={searchInput}
            onChange={(e) => {
              handleSearchChange(e.target.value);
            }}
            className="bg-white border border-gray-300 text-slate-800 text-xs rounded-lg pl-9 pr-4 py-2 w-full sm:w-60 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500"
          />
        </div>

        {/* Status Filter Dropdown */}
        <div className="relative shrink-0">
          <button
            onClick={() => setShowStatusDropdown(!showStatusDropdown)}
            className="bg-white border border-gray-300 text-slate-800 text-xs rounded-lg pl-3 pr-8 py-2 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500 font-bold cursor-pointer min-w-[120px] text-left flex items-center justify-between"
          >
            <span>
              {urlStatus === "" && "All Statuses"}
              {urlStatus === "active" && "Active (Online)"}
              {urlStatus === "inactive" && "Inactive (Offline)"}
              {urlStatus === "blocked" && "Blocked"}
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
              { value: "active", label: "Active (Online)" },
              { value: "inactive", label: "Inactive (Offline)" },
              { value: "blocked", label: "Blocked" }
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

        {/* Role Filter Dropdown */}
        <div className="relative shrink-0">
          <button
            onClick={() => setShowRoleDropdown(!showRoleDropdown)}
            className="bg-white border border-gray-300 text-slate-800 text-xs rounded-lg pl-3 pr-8 py-2 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500 font-bold cursor-pointer min-w-[120px] text-left flex items-center justify-between"
          >
            <span>
              {urlRole === "" && "All Roles"}
              {urlRole === "student" && "Students"}
              {urlRole === "instructor" && "Teachers"}
              {urlRole === "admin" && "Admins"}
            </span>
            <SlidersHorizontal size={14} className="absolute right-2.5 top-3 text-slate-400 pointer-events-none" />
          </button>

          {/* Backdrop click handler */}
          {showRoleDropdown && (
            <div 
              className="fixed inset-0 z-30" 
              onClick={() => setShowRoleDropdown(false)}
            />
          )}

          {/* Dropdown list with smooth transition */}
          <div className={`absolute right-0 mt-1.5 w-44 rounded-xl bg-white shadow-xl border border-slate-100 py-1.5 z-40 text-left transition-all duration-150 origin-top-right ${
            showRoleDropdown 
              ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto' 
              : 'opacity-0 scale-95 -translate-y-1 pointer-events-none'
          }`}>
            {[
              { value: "", label: "All Roles" },
              { value: "student", label: "Students" },
              { value: "instructor", label: "Teachers" },
              { value: "admin", label: "Admins" }
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  updateUrlParams({ role: opt.value, page: 1 });
                  setShowRoleDropdown(false);
                }}
                className={`w-full px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between transition-colors duration-150 cursor-pointer ${
                  urlRole === opt.value 
                    ? 'bg-yellow-50 text-slate-900 font-bold font-semibold' 
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt.label}
                {urlRole === opt.value && (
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
            className="bg-white border border-gray-300 text-slate-800 text-xs rounded-lg pl-3 pr-8 py-2 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500 font-bold cursor-pointer min-w-[95px] text-left flex items-center justify-between relative"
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

      {/* Users Table Container (Wrapped in Gold-Yellow Border Card) */}
      <div className="mt-3 rounded-xl bg-white shadow-sm overflow-hidden p-1 w-full max-w-full">
        <div className="min-h-[240px] overflow-x-auto overflow-y-hidden w-full">
          <table className="w-full text-left border-collapse min-w-[1100px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-4 px-6">No</th>
                <th className="py-4 px-6">Name</th>
                <th className="py-4 px-6">Email</th>
                <th className="py-4 px-6">Role</th>
                <th className="py-4 px-6">Join On</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-500 font-semibold font-mono">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400 font-bold">
                    No users found matching the search criteria.
                  </td>
                </tr>
              ) : users.map((user, idx) => (
                <tr 
                  key={user.id} 
                  className={`hover:bg-slate-50/50 transition-colors animate-entrance ${
                    activeDropdownUserId === user.id ? 'relative z-50' : ''
                  }`}
                >
                  <td className="py-4 px-6 text-slate-400">{idx + 1}</td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      {/* User Avatar with Online Indicator */}
                      <div className="relative shrink-0">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 text-slate-650 overflow-hidden">
                          {user.profileUrl ? (
                            <img src={user.profileUrl} alt="" className="object-cover w-full h-full" />
                          ) : (
                            <User size={14} />
                          )}
                        </div>
                        {(onlineUserIds.has(user.id) || onlineUserIds.has(String(user.id))) && (
                          <span className="absolute bottom-0 right-0 block h-2 w-2 rounded-full bg-green-500 ring-1 ring-white animate-pulse" />
                        )}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-800">{user.fullName || user.userName}</span>
                        {user.role === 'Pending Instructor' && user.accountNumber && (
                          <div className="text-[10px] text-slate-400 font-semibold mt-0.5">
                            {user.payoutAccount}: <span className="font-mono text-slate-600">{user.accountNumber}</span> ({user.accountName})
                            {user.khqrUrl && (
                              <a href={user.khqrUrl} target="_blank" rel="noopener noreferrer" className="ml-1.5 text-amber-600 hover:text-amber-700 underline font-bold">
                                View KHQR
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-slate-500 font-normal">{user.email}</td>
                  <td className="py-4 px-6">
                    {user.role === 'Pending Instructor' ? (
                      <span className="admin-status-pending inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
                        Pending Instructor
                      </span>
                    ) : (
                      <span className="text-slate-500">{user.role}</span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-slate-500 whitespace-nowrap">
                    {user.createdAt ? new Date(user.createdAt).toLocaleDateString("en-US", {
                      year: 'numeric', month: 'short', day: 'numeric'
                    }) : ""}
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                      user.is_blocked ? 'admin-status-blocked bg-red-50 text-red-700 border-red-200' : 
                      (onlineUserIds.has(user.id) || onlineUserIds.has(String(user.id))) ? 'admin-status-active bg-green-50 text-green-700 border-green-200' : 
                      'admin-status-inactive bg-slate-50 text-slate-600 border-slate-200'
                    }`}>
                      {user.is_blocked ? 'Blocked' : 
                       (onlineUserIds.has(user.id) || onlineUserIds.has(String(user.id))) ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className={`py-4 px-6 text-right relative ${activeDropdownUserId === user.id ? 'z-50' : ''}`}>
                    <div className="flex items-center justify-end gap-3">
                      {user.role === 'Pending Instructor' && (
                        <button 
                          onClick={() => handleApproveInstructor(user.id)}
                          className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-650 border border-emerald-200 rounded-lg flex items-center justify-center duration-200 transition-colors cursor-pointer"
                          title="Approve Instructor"
                        >
                          <Check className="w-[15px] h-[15px]" strokeWidth={2.8} />
                        </button>
                      )}
                      
                      <button 
                        onClick={() => setActiveDropdownUserId(activeDropdownUserId === user.id ? null : user.id)}
                        className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-505 hover:text-slate-800 duration-200 transition-colors cursor-pointer"
                        title="Actions"
                      >
                        <MoreHorizontal size={16} />
                      </button>

                      {/* Backdrop click handler */}
                      {activeDropdownUserId === user.id && (
                        <div 
                          className="fixed inset-0 z-30" 
                          onClick={() => setActiveDropdownUserId(null)}
                        />
                      )}

                      {/* Dropdown menu with smooth transition */}
                      <div className={`absolute right-6 mt-2 w-36 rounded-xl bg-white shadow-xl border border-slate-100 py-1.5 z-40 text-left transition-all duration-150 origin-top-right ${
                        activeDropdownUserId === user.id
                          ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto' 
                          : 'opacity-0 scale-95 -translate-y-1 pointer-events-none'
                      }`}>
                        {user.role === 'Pending Instructor' && (
                          <button 
                            onClick={() => {
                              setActiveDropdownUserId(null);
                              handleApproveInstructor(user.id);
                            }}
                            className="w-full px-3 py-2 text-[11px] font-bold text-green-600 hover:bg-green-50/50 flex items-center gap-2 transition-colors duration-150 border-b border-slate-100 cursor-pointer"
                          >
                            <Check className="w-[13px] h-[13px]" strokeWidth={2.8} />
                            Approve Instructor
                          </button>
                        )}
                        <button 
                          onClick={() => {
                            setActiveDropdownUserId(null);
                            navigate(`/admin/users/${user.id}`);
                          }}
                          className="w-full px-3 py-2 text-[11px] font-bold admin-dropdown-item-info text-slate-700 flex items-center gap-2 transition-colors duration-150 cursor-pointer"
                        >
                          <Eye size={13} className="text-slate-500" />
                          View Details
                        </button>
                        <button 
                          onClick={() => {
                            setActiveDropdownUserId(null);
                            handleToggleBlock(user);
                          }}
                          className={`w-full px-3 py-2 text-[11px] font-bold flex items-center gap-2 transition-colors duration-150 cursor-pointer ${
                            user.is_blocked 
                              ? 'admin-dropdown-item-success text-cyan-600' 
                              : 'admin-dropdown-item-warning text-amber-655'
                          }`}
                        >
                          <UserX size={13} />
                          {user.is_blocked ? 'Unblock User' : 'Block User'}
                        </button>
                        <button 
                          onClick={() => {
                            setActiveDropdownUserId(null);
                            handleDeleteUser(user);
                          }}
                          className="w-full px-3 py-2 text-[11px] font-bold admin-dropdown-item-danger text-red-500 flex items-center gap-2 transition-colors duration-150 border-t border-slate-100 cursor-pointer"
                        >
                          <Trash2 size={13} />
                          Delete User
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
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
                      ? 'admin-users-page-btn-active bg-slate-950 text-white shadow-sm cursor-default'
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

      {/* BLOCK/UNBLOCK CONFIRMATION MODAL */}
      {showBlockModal && userToBlock && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300 animate-in fade-in duration-200"
            onClick={() => { setShowBlockModal(false); setUserToBlock(null); }}
          />
          
          {/* Dialog Box */}
          <div className="relative w-full max-w-sm rounded-2xl border border-white/20 bg-white/85 p-6 shadow-2xl backdrop-blur-xl transition-all duration-300 scale-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center space-y-4">
              {/* Warning Icon */}
              <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
                userToBlock.is_blocked 
                  ? 'admin-modal-info-container bg-cyan-50 text-cyan-550' 
                  : 'admin-modal-warning-container bg-red-50 text-red-500'
              }`}>
                <UserX size={22} className={userToBlock.is_blocked ? 'admin-modal-info-icon' : 'admin-modal-warning-icon'} />
              </div>
              
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-slate-955">
                  {userToBlock.is_blocked ? "Confirm Unblock" : "Confirm Block"}
                </h3>
                <p className="text-sm text-slate-500 font-semibold leading-relaxed">
                  {userToBlock.is_blocked 
                    ? `Are you sure you want to restore access for ${userToBlock.fullName || userToBlock.userName}? They will be able to log in and use the platform.`
                    : `Are you sure you want to block ${userToBlock.fullName || userToBlock.userName}? They will be logged out and cannot sign in until unblocked.`}
                </p>
              </div>
              
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => { setShowBlockModal(false); setUserToBlock(null); }}
                  className="flex-1 rounded-full border border-slate-205 bg-white py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmToggleBlock}
                  className={`flex-1 rounded-full py-2.5 text-xs font-bold text-white shadow-md transition cursor-pointer ${
                    userToBlock.is_blocked 
                      ? 'bg-cyan-500 hover:bg-cyan-600 shadow-cyan-500/20' 
                      : 'bg-red-600 hover:bg-red-700 shadow-red-500/20'
                  }`}
                >
                  {userToBlock.is_blocked ? "Confirm Unblock" : "Confirm Block"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {showDeleteModal && userToDelete && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300 animate-in fade-in duration-200"
            onClick={() => { setShowDeleteModal(false); setUserToDelete(null); }}
          />
          
          {/* Dialog Box */}
          <div className="relative w-full max-w-sm rounded-2xl border border-white/20 bg-white/85 p-6 shadow-2xl backdrop-blur-xl transition-all duration-300 scale-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center space-y-4">
              {/* Warning Icon */}
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full admin-modal-warning-container bg-red-50 text-red-500 animate-pulse">
                <Trash2 size={22} className="admin-modal-warning-icon" />
              </div>
              
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-slate-955">
                  Delete User Account
                </h3>
                <p className="text-sm text-slate-500 font-semibold leading-relaxed">
                  Are you sure you want to permanently delete the account for <span className="text-slate-900 font-bold">{userToDelete.fullName || userToDelete.userName}</span>? This action is irreversible and will delete all their data.
                </p>
              </div>
              
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => { setShowDeleteModal(false); setUserToDelete(null); }}
                  className="flex-1 rounded-full border border-slate-205 bg-white py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteUser}
                  className="flex-1 rounded-full py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 shadow-md shadow-red-500/20 transition cursor-pointer"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminUsersPage

