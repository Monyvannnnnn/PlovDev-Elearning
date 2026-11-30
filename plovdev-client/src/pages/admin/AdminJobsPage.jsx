import React, { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Briefcase, Trash2, X, ChevronLeft, ChevronRight, Search, ExternalLink, Eye } from 'lucide-react'
import { FaRegClock, FaRegBuilding, FaDollarSign } from "react-icons/fa";
import { IoLocationOutline, IoBagSharp, IoTimeOutline } from "react-icons/io5";
import { RxPeople } from "react-icons/rx";
import { PiCertificate } from "react-icons/pi";
import { CiMail } from "react-icons/ci";
import { getAdminJobs, approveJob, rejectJob, requestChangeJob, deleteJob } from '../../services/Admin.service'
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

const AdminJobsPage = () => {
  const { showAlert } = useNotification();
  const { socket } = useAuth();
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

  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedJob, setSelectedJob] = useState(null) // for review modal
  const [deleteConfirmJob, setDeleteConfirmJob] = useState(null) // for delete confirm modal

  const [showRejectModal, setShowRejectModal] = useState(false);
  const [decisionType, setDecisionType] = useState('reject'); // 'reject' or 'request-change'
  const [rejectReason, setRejectReason] = useState('');
  const [rejectSubmitting, setRejectSubmitting] = useState(false);

  useEffect(() => {
    if (selectedJob || deleteConfirmJob || showRejectModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedJob, deleteConfirmJob, showRejectModal]);
  const [showRowCountDropdown, setShowRowCountDropdown] = useState(false) // for rows count dropdown
  const [jobs, setJobs] = useState([]);
  const [statsData, setStatsData] = useState({
    pendingHRSubmissions: 0,
    activePublishedJobs: 0,
    totalCompanies: 0,
    changeRequests: 0
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Derived state from URL search parameters (single source of truth)
  const urlTab = searchParams.get("tab") || 'pending';
  const urlSearch = searchParams.get("search") || "";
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

  // Helper function to update URL search parameters cleanly
  const updateUrlParams = (newParams) => {
    const currentParams = {};
    
    const tab = Object.hasOwn(newParams, 'tab') ? newParams.tab : urlTab;
    const search = Object.hasOwn(newParams, 'search') ? newParams.search : urlSearch;
    const page = Object.hasOwn(newParams, 'page') ? newParams.page : urlPage;
    const limit = Object.hasOwn(newParams, 'limit') ? newParams.limit : urlLimit;

    if (tab && tab !== 'pending') currentParams.tab = tab;
    if (search) currentParams.search = search;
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

  const fetchJobs = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    // Determine target API status based on active tab
    const apiStatus = urlTab === 'pending' 
      ? 'pending review' 
      : urlTab === 'rejected' 
        ? 'rejected' 
        : 'published';
    const data = await getAdminJobs({ 
      status: apiStatus,
      page: urlPage,
      limit: urlLimit,
      search: urlSearch
    });
    if (data) {
      if (data.error) {
        setErrorMsg(data.error);
      } else {
        setErrorMsg("");
        setJobs(data.jobs || []);
        setStatsData({
          pendingHRSubmissions: data.stats?.pendingHRSubmissions ?? 0,
          activePublishedJobs: data.stats?.activePublishedJobs ?? 0,
          totalCompanies: data.stats?.totalCompanies ?? 0,
          changeRequests: data.stats?.changeRequests ?? 0
        });
        if (data.pagination) {
          setPaginationInfo(data.pagination);
        }
      }
    }
    if (!isSilent) setLoading(false);
  };

  useEffect(() => {
    fetchJobs(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlTab, urlSearch, urlPage, urlLimit]);

  useEffect(() => {
    if (!socket) return;

    const handleRealTimeUpdate = () => {
      fetchJobs(true);
    };

    socket.on("new_admin_notification", handleRealTimeUpdate);

    return () => {
      socket.off("new_admin_notification", handleRealTimeUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, urlTab, urlSearch, urlPage, urlLimit]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (selectedJob) setSelectedJob(null);
        if (deleteConfirmJob) setDeleteConfirmJob(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedJob, deleteConfirmJob]);

  const handleApproveJob = async (jobId) => {
    try {
      await approveJob(jobId);
      showAlert("Job approved and published successfully!", "success");
      setSelectedJob(null);
      fetchJobs();
    } catch (e) {
      showAlert("Error approving job: " + e.message, "error");
    }
  };

  const handleOpenRejectModal = (type) => {
    setDecisionType(type);
    let existingReason = selectedJob?.rejected_reason || '';
    if (existingReason.startsWith("Change Request: ")) {
      existingReason = existingReason.substring("Change Request: ".length);
    } else if (existingReason.startsWith("Change Request:")) {
      existingReason = existingReason.substring("Change Request:".length);
    }
    setRejectReason(existingReason);
    setShowRejectModal(true);
  };

  const handleRejectJobSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!selectedJob) return;
    if (!rejectReason.trim()) {
      showAlert("Please provide a reason.", "warning");
      return;
    }

    setRejectSubmitting(true);
    try {
      if (decisionType === 'reject') {
        await rejectJob(selectedJob.id, rejectReason.trim());
        showAlert("Job has been rejected.", "success");
      } else {
        await requestChangeJob(selectedJob.id, rejectReason.trim());
        showAlert("Change request submitted successfully.", "success");
      }
      setShowRejectModal(false);
      setRejectReason('');
      setSelectedJob(null);
      fetchJobs();
    } catch (err) {
      showAlert(`Failed to submit decision: ${err.message}`, "error");
    } finally {
      setRejectSubmitting(false);
    }
  };

  const handleDeleteJob = (job) => {
    setDeleteConfirmJob(job);
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmJob) return;
    setDeleteLoading(true);
    try {
      await deleteJob(deleteConfirmJob.id);
      showAlert("Job deleted successfully!", "success");
      setDeleteConfirmJob(null);
      fetchJobs();
    } catch (e) {
      showAlert("Error deleting job: " + e.message, "error");
    } finally {
      setDeleteLoading(false);
    }
  };

  const formatJobForView = (job) => {
    if (!job) return null;
    
    // Company Code
    const companyCode = job.company_name
      ? job.company_name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase()
      : 'JB';

    // Format salary
    let salaryDisplay = "Negotiable";
    if (job.salary_min && job.salary_max) {
      salaryDisplay = `$${parseInt(job.salary_min)} - $${parseInt(job.salary_max)}`;
    } else if (job.salary_min) {
      salaryDisplay = `$${parseInt(job.salary_min)}`;
    }

    // Skills
    let skillsDisplay = "";
    if (Array.isArray(job.skills)) {
      skillsDisplay = job.skills.join(', ');
    } else if (typeof job.skills === 'string') {
      try {
        const parsed = JSON.parse(job.skills);
        skillsDisplay = Array.isArray(parsed) ? parsed.join(', ') : job.skills;
      } catch (e) {
        skillsDisplay = job.skills;
      }
    }

    // Date
    const dateDisplay = (job.updatedAt || job.createdAt)
      ? new Date(job.updatedAt || job.createdAt).toLocaleDateString("en-US", { day: 'numeric', month: 'short', year: 'numeric' })
      : "";

    return {
      id: job.id,
      company: job.company_name || "",
      hrName: job.hr_name || "",
      companyCode,
      role: job.title || "",
      type: job.emp_type || "Full-time",
      salary: salaryDisplay,
      location: job.location || "",
      skills: skillsDisplay,
      pax: String(job.open_positions || 1).padStart(2, '0'),
      applyUrl: job.apply || "",
      description: job.description || "",
      applyEmail: job.contact_email || "",
      date: dateDisplay,
      applicants: `${job.applicants || 0} Applied`,
      status: job.status === 'published' ? 'Active' : job.status === 'pending review' ? 'Pending Review' : job.status,
      companyLogo: job.company_logo || "",
      experience: job.experience || "Not specified",
      expiresAt: job.expires_at || null,
      rejected_reason: job.rejected_reason || ""
    };
  };

  const stats = [
    { title: 'Pending Submissions', value: String(statsData.pendingHRSubmissions), icon: <FaRegClock className="h-6 w-6 text-slate-700" /> },
    { title: 'Active Jobs', value: String(statsData.activePublishedJobs), icon: <Briefcase className="h-6 w-6 text-slate-700" /> },
    { title: 'Request Change', value: String(statsData.changeRequests), icon: <Eye className="h-6 w-6 text-slate-700" /> },
    { title: 'Total Companies', value: String(statsData.totalCompanies), icon: <FaRegBuilding className="h-6 w-6 text-slate-700" /> },
  ]

  // ── PREVIEW MOCK DATA (remove when real backend data is available) ──
  const MOCK_PREVIEW_JOBS = [
    {
      id: 'PREVIEW_001',
      company: 'TechNova Solutions',
      hrName: 'Sarah Johnson',
      companyCode: 'TN',
      role: 'Senior Frontend Developer',
      type: 'Full-time',
      salary: '$4,500 - $6,500',
      location: 'Phnom Penh, Cambodia',
      skills: 'React, TypeScript, Tailwind CSS, Next.js',
      pax: '02',
      applyUrl: 'https://technova.com/careers',
      description: 'We are looking for a talented Senior Frontend Developer to join our growing team. You will be responsible for building high-quality web applications using modern technologies.',
      applyEmail: 'hr@technova.com',
      date: 'Jun 5, 2026',
      applicants: '14 Applied',
      status: 'Pending Review',
      experience: '3-5 years',
      expiresAt: '2026-10-21T00:00:00.000Z'
    },
    {
      id: 'PREVIEW_002',
      company: 'CloudBase Inc.',
      hrName: 'Michael Chen',
      companyCode: 'CB',
      role: 'Backend Engineer (Node.js)',
      type: 'Full-time',
      salary: '$3,800 - $5,200',
      location: 'Remote / Worldwide',
      skills: 'Node.js, PostgreSQL, Redis, Docker, AWS',
      pax: '03',
      applyUrl: 'https://cloudbase.io/jobs',
      description: 'Join our backend team to build scalable APIs and microservices that power our SaaS platform used by 50,000+ businesses worldwide.',
      applyEmail: 'careers@cloudbase.io',
      date: 'Jun 7, 2026',
      applicants: '8 Applied',
      status: 'Pending Review',
      experience: '2-4 years',
      expiresAt: '2026-10-21T00:00:00.000Z'
    },
    {
      id: 'PREVIEW_003',
      company: 'PixelCraft Studio',
      hrName: 'Amelia Torres',
      companyCode: 'PC',
      role: 'UI/UX Designer',
      type: 'Part-time',
      salary: '$2,000 - $3,000',
      location: 'Siem Reap, Cambodia',
      skills: 'Figma, Adobe XD, Prototyping, User Research',
      pax: '01',
      applyUrl: 'https://pixelcraft.design/hire',
      description: 'We need a creative UI/UX Designer to craft beautiful, intuitive user experiences for our mobile and web products.',
      applyEmail: 'studio@pixelcraft.design',
      date: 'Jun 3, 2026',
      applicants: '22 Applied',
      status: 'Active',
      experience: '1-3 years',
      expiresAt: '2026-10-21T00:00:00.000Z'
    },
    {
      id: 'PREVIEW_004',
      company: 'DataStream Analytics',
      hrName: 'Kevin Park',
      companyCode: 'DS',
      role: 'Data Scientist',
      type: 'Full-time',
      salary: '$5,000 - $7,000',
      location: 'Singapore (Hybrid)',
      skills: 'Python, TensorFlow, SQL, Pandas, Power BI',
      pax: '02',
      applyUrl: 'https://datastream.ai/careers',
      description: 'Looking for a Data Scientist to analyze large datasets, build predictive models, and provide insights that drive product decisions.',
      applyEmail: 'talent@datastream.ai',
      date: 'May 30, 2026',
      applicants: '31 Applied',
      status: 'Active',
      experience: '3-5 years',
      expiresAt: '2026-10-21T00:00:00.000Z'
    },
  ];

  const formattedJobs = jobs.length > 0
    ? jobs.map(formatJobForView)
    : (!loading && !urlSearch
        ? MOCK_PREVIEW_JOBS.filter((job) =>
            urlTab === 'pending'
              ? job.status === 'Pending Review'
              : urlTab === 'rejected'
                ? job.status === 'Needs Changes' || job.status === 'Rejected'
                : job.status === 'Active'
          )
        : []);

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
    <div className={`flex flex-col gap-8 pb-12 w-full max-w-full ${selectedJob || deleteConfirmJob ? '' : 'animate-entrance'}`}>
      <style>{`
        /* ══════════════════════════════════════════════════
           CROSS-MODE STYLES
           These always apply to correctly override the
           global dark theme that forces color: white.
           ══════════════════════════════════════════════════ */

        /* ── Tab Active (yellow) ── */
        .admin-job-tab-active,
        .admin-job-tab-active:active,
        .admin-job-tab-active:focus {
          background-color: #facc15 !important;
          border-color: #eab308 !important;
          color: #0f172a !important;
        }

        /* ── Status Badges ── */
        span.admin-status-active {
          background-color: #dcfce7 !important;
          border-color: #86efac !important;
          color: #15803d !important;
        }

        span.admin-status-pending {
          background-color: #fef9c3 !important;
          border-color: #fde047 !important;
          color: #a16207 !important;
        }

        span.admin-status-inactive {
          background-color: #f1f5f9 !important;
          border-color: #cbd5e1 !important;
          color: #475569 !important;
        }

        /* ── Delete / Danger Button ── */
        button.admin-action-danger {
          background-color: #fee2e2 !important;
          border-color: #fca5a5 !important;
          color: #b91c1c !important;
        }

        button.admin-action-danger:hover {
          background-color: #fecaca !important;
          border-color: #f87171 !important;
          color: #991b1b !important;
        }

        button.admin-action-danger svg,
        button.admin-action-danger span {
          color: #b91c1c !important;
        }

        button.admin-action-danger:hover svg,
        button.admin-action-danger:hover span {
          color: #991b1b !important;
        }

        /* ── Delete Confirm Modal ── */
        div.admin-modal-warning-container {
          background-color: rgba(239, 68, 68, 0.2) !important;
          border: 1px solid rgba(239, 68, 68, 0.45) !important;
        }

        svg.admin-modal-warning-icon {
          color: #f87171 !important;
        }

        /* ══════════════════════════════════════════════════
           DARK-MODE-ONLY STYLES
           Scoped to html.dark — will NOT bleed into light mode
           or other pages.
           ══════════════════════════════════════════════════ */

        html.dark .admin-jobs-stat-card {
          background-color: #121212 !important;
          border-color: #2a2a2a !important;
        }

        html.dark .admin-jobs-stat-title {
          color: #94a3b8 !important;
        }

        html.dark .admin-jobs-stat-value {
          color: #ffffff !important;
        }

        html.dark .admin-jobs-stat-icon {
          border-color: #333333 !important;
          background-color: #1e1e1e !important;
          color: #ffffff !important;
        }

        html.dark .admin-jobs-stat-icon svg {
          color: #ffffff !important;
        }

        html.dark .admin-jobs-table-wrap {
          background-color: #121212 !important;
          border-color: #2a2a2a !important;
        }

        html.dark .admin-jobs-thead th {
          color: #64748b !important;
          background-color: #1a1a1a !important;
          border-color: #2a2a2a !important;
        }

        html.dark td.admin-jobs-td-company-name {
          color: #f1f5f9 !important;
        }

        html.dark span.admin-jobs-span-hr {
          color: #94a3b8 !important;
        }

        html.dark td.admin-jobs-td-role {
          color: #f1f5f9 !important;
        }

        html.dark td.admin-jobs-td-location {
          color: #22d3ee !important;
        }

        html.dark td.admin-jobs-td-date {
          color: #94a3b8 !important;
        }

        html.dark td.admin-jobs-td-applicants {
          color: #e2e8f0 !important;
        }

        html.dark div.admin-jobs-company-avatar {
          background-color: #1e1e1e !important;
          border-color: #333333 !important;
          color: #e2e8f0 !important;
        }

        /* Review button: white pill in dark mode */
        html.dark button.admin-jobs-review-btn {
          background-color: #ffffff !important;
          color: #0f172a !important;
          border-color: #e2e8f0 !important;
        }

        html.dark button.admin-jobs-review-btn:hover {
          background-color: #e2e8f0 !important;
          color: #0f172a !important;
        }

        html.dark .admin-jobs-tab-inactive {
          color: #94a3b8 !important;
        }

        html.dark .admin-jobs-tab-inactive:hover {
          color: #f1f5f9 !important;
        }

        html.dark .admin-jobs-pagination-info {
          color: #64748b !important;
        }

        html.dark .admin-jobs-page-btn {
          color: #94a3b8 !important;
        }

        html.dark .admin-jobs-page-btn:hover {
          color: #f1f5f9 !important;
          background-color: #1e1e1e !important;
        }

        /* Active page: yellow pill in dark mode */
        html.dark .admin-jobs-page-btn-active {
          background-color: #facc15 !important;
          color: #0f172a !important;
          box-shadow: 0 0 0 2px rgba(250, 204, 21, 0.25) !important;
        }

        html.dark .admin-jobs-empty-icon {
          color: #475569 !important;
        }

        html.dark .admin-jobs-empty-title {
          color: #94a3b8 !important;
        }

        html.dark .admin-jobs-empty-subtitle {
          color: #64748b !important;
        }

        /* ── Modal Footer Buttons (must override global dark theme .rounded-xl rule) ── */
        html.dark button.admin-modal-btn-cancel {
          background-color: #1e293b !important;
          border-color: #334155 !important;
          color: #f1f5f9 !important;
        }
        html.dark button.admin-modal-btn-cancel:hover {
          background-color: #334155 !important;
          color: #ffffff !important;
        }

        html.dark button.admin-modal-btn-reject {
          background-color: #dc2626 !important;
          border-color: #b91c1c !important;
          color: #ffffff !important;
        }
        html.dark button.admin-modal-btn-reject:hover {
          background-color: #b91c1c !important;
          color: #ffffff !important;
        }

        html.dark button.admin-modal-btn-publish {
          background-color: #ffffff !important;
          border-color: #e2e8f0 !important;
          color: #0f172a !important;
        }
        html.dark button.admin-modal-btn-publish:hover {
          background-color: #e2e8f0 !important;
          color: #0f172a !important;
        }
        html.dark button.admin-modal-btn-publish svg {
          color: #0f172a !important;
        }
      `}</style>

      {/* Header Banner (Styled like Navbar Welcome Banner) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight font-jakarta">Admin Jobs</h1>
          <p className="text-xs text-slate-800 dark:text-slate-350 font-semibold mt-1">Review job postings, manage HR approvals, and monitor job board activity.</p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <div key={index} className="admin-jobs-stat-card bg-white rounded-xl shadow-xl border border-slate-100 p-6 flex items-center justify-between h-[130px]">
            <div>
              <p className="admin-jobs-stat-title text-xs font-semibold text-slate-500 uppercase tracking-wider">{stat.title}</p>
              <h3 className="admin-jobs-stat-value text-3xl font-bold text-slate-800 mt-2">
                <AnimatedCounter value={stat.value} />
              </h3>
            </div>
            <div className="admin-jobs-stat-icon p-3 border border-slate-200 rounded-full text-slate-700">
              {stat.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Centered Switcher Tab Bar */}
      <div className="flex justify-center my-2">
        <div className="flex flex-wrap items-center justify-center gap-4 md:gap-12 bg-transparent">
          {/* Pending approvals tab */}
          <button 
            onClick={() => { updateUrlParams({ tab: 'pending', page: 1 }); }}
            className={`px-8 py-2 text-sm font-bold duration-200 transition-all cursor-pointer ${
              urlTab === 'pending'
                ? 'admin-job-tab-active bg-yellow-400 text-slate-900 rounded-md shadow-sm border border-yellow-500'
                : 'admin-jobs-tab-inactive text-slate-500 hover:text-slate-900 border border-transparent'
            }`}
          >
            Pending Approval
          </button>

          {/* Active jobs tab */}
          <button 
            onClick={() => { updateUrlParams({ tab: 'active', page: 1 }); }}
            className={`px-8 py-2 text-sm font-bold duration-200 transition-all cursor-pointer ${
              urlTab === 'active'
                ? 'admin-job-tab-active bg-yellow-400 text-slate-900 rounded-md shadow-sm border border-yellow-500'
                : 'admin-jobs-tab-inactive text-slate-500 hover:text-slate-900 border border-transparent'
            }`}
          >
            Active Job
          </button>

          {/* Request Change tab */}
          <button 
            onClick={() => { updateUrlParams({ tab: 'rejected', page: 1 }); }}
            className={`px-8 py-2 text-sm font-bold duration-200 transition-all cursor-pointer ${
              urlTab === 'rejected'
                ? 'admin-job-tab-active bg-yellow-400 text-slate-900 rounded-md shadow-sm border border-yellow-500'
                : 'admin-jobs-tab-inactive text-slate-500 hover:text-slate-900 border border-transparent'
            }`}
          >
            Request Change
          </button>
        </div>
      </div>

      {/* Row Count Controls & Search — above the table */}
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 mb-2 relative">
        {/* Search input */}
        <div className="relative flex-1 max-w-xs">
          <input
            type="text"
            placeholder="Search job or company..."
            value={searchInput}
            onChange={(e) => {
              handleSearchChange(e.target.value);
            }}
            className="w-full pl-9 pr-8 py-2 text-xs font-semibold rounded-lg bg-white border border-gray-300 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500 shadow-sm"
          />
          <Search size={14} className="absolute left-3 top-3 text-slate-400 pointer-events-none" />
          {searchInput && (
            <button
              onClick={() => {
                if (debounceTimeoutRef.current) {
                  clearTimeout(debounceTimeoutRef.current);
                }
                setSearchInput("");
                updateUrlParams({ search: "", page: 1 });
              }}
              className="absolute right-2.5 top-2.5 p-0.5 rounded-full hover:bg-slate-100 text-slate-400 bg-transparent border-none cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>

        <div className="relative shrink-0 self-end sm:self-auto">
          <button
            onClick={() => setShowRowCountDropdown(!showRowCountDropdown)}
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs rounded-lg pl-3 pr-7 py-1.5 focus:outline-none font-bold cursor-pointer min-w-[80px] flex items-center gap-2 relative shadow-sm hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
          >
            <span>Show {urlLimit}</span>
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 border-l-[4px] border-r-[4px] border-t-[4px] border-transparent border-t-slate-500 dark:border-t-slate-400 pointer-events-none" />
          </button>

          {/* Backdrop */}
          {showRowCountDropdown && (
            <div
              className="fixed inset-0 z-30"
              onClick={() => setShowRowCountDropdown(false)}
            />
          )}

          {/* Dropdown list — opens downward */}
          <div className={`absolute right-0 top-full mt-1.5 w-28 rounded-xl bg-white dark:bg-slate-800 shadow-xl border border-slate-100 dark:border-slate-700 py-1.5 z-40 text-left transition-all duration-150 origin-top-right ${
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
                    ? 'bg-yellow-50 dark:bg-yellow-400/10 text-slate-900 dark:text-yellow-300 font-bold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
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

      {/* Dynamic Tab Tables */}
      <div className="admin-jobs-table-wrap bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden w-full max-w-full">
        {loading ? (
          <div className="text-center py-12 text-slate-500 font-semibold font-mono">
            Loading jobs...
          </div>
        ) : urlTab === 'pending' ? (
          /* PENDING APPROVALS TABLE */
          <div className="overflow-x-auto overflow-y-hidden w-full">
            <table className="w-full text-left border-collapse min-w-[1100px]">
              <thead>
                <tr className="admin-jobs-thead border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-4 px-6">Company</th>
                  <th className="py-4 px-6">Job Role</th>
                  <th className="py-4 px-6">Location</th>
                  <th className="py-4 px-6">Submitted Date</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                {formattedJobs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-16 text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Briefcase size={28} className="admin-jobs-empty-icon text-slate-300 stroke-[1.5]" />
                        <span className="admin-jobs-empty-title font-bold text-slate-500">No jobs pending approval</span>
                        <span className="admin-jobs-empty-subtitle text-[10px] text-slate-400">When HR partners submit job listings, they will show up here.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  formattedJobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/50 transition-colors animate-entrance">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          {/* Company Logo / Initials Avatar */}
                          <div className="admin-jobs-company-avatar w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 text-slate-600 shrink-0 font-bold overflow-hidden shadow-inner">
                            {job.companyLogo ? (
                              <img src={job.companyLogo} alt="" className="object-cover w-full h-full" />
                            ) : (
                              job.companyCode
                            )}
                          </div>
                          <div className="flex flex-col">
                            <span className="admin-jobs-td-company-name font-bold text-slate-800 leading-tight">{job.company}</span>
                            <span className="admin-jobs-span-hr text-[10px] text-slate-400 font-normal">HR: {job.hrName}</span>
                          </div>
                        </div>
                      </td>
                      <td className="admin-jobs-td-role py-4 px-6 text-slate-800 font-semibold">{job.role}</td>
                      <td className="admin-jobs-td-location py-4 px-6 text-cyan-600 font-semibold">{job.location}</td>
                      <td className="admin-jobs-td-date py-4 px-6 text-slate-500">{job.date}</td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                          job.status === 'Active'
                            ? 'admin-status-active bg-green-50 text-green-700 border-green-200'
                            : job.status === 'Pending Review'
                            ? 'admin-status-pending bg-yellow-50 text-amber-600 border-yellow-200'
                            : 'admin-status-inactive bg-slate-50 text-slate-600 border-slate-200'
                        }`}>
                          {job.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex justify-end items-center gap-2">
                          <button 
                            onClick={() => setSelectedJob(job)}
                            className="admin-jobs-review-btn px-5 py-1.5 bg-black hover:bg-slate-800 text-white rounded-full font-bold transition duration-200 text-[10px] border border-transparent"
                          >
                            Review
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : urlTab === 'rejected' ? (
          /* REQUEST CHANGE TABLE */
          <div className="overflow-x-auto overflow-y-hidden w-full">
            <table className="w-full text-left border-collapse min-w-[1100px]">
              <thead>
                <tr className="admin-jobs-thead border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-4 px-6">Company</th>
                  <th className="py-4 px-6">Job Role</th>
                  <th className="py-4 px-6">Location</th>
                  <th className="py-4 px-6">Feedback / Reason</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                {formattedJobs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-16 text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Briefcase size={28} className="admin-jobs-empty-icon text-slate-300 stroke-[1.5]" />
                        <span className="admin-jobs-empty-title font-bold text-slate-500">No change requests found</span>
                        <span className="admin-jobs-empty-subtitle text-[10px] text-slate-400">Jobs with requested changes will show up here.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  formattedJobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/50 transition-colors animate-entrance">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="admin-jobs-company-avatar w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 text-slate-600 shrink-0 font-bold overflow-hidden shadow-inner">
                            {job.companyLogo ? (
                              <img src={job.companyLogo} alt="" className="object-cover w-full h-full" />
                            ) : (
                              job.companyCode
                            )}
                          </div>
                          <span className="admin-jobs-td-company-name font-bold text-slate-800">{job.company}</span>
                        </div>
                      </td>
                      <td className="admin-jobs-td-role py-4 px-6 text-slate-800 font-semibold">{job.role}</td>
                      <td className="admin-jobs-td-location py-4 px-6 text-cyan-600 font-semibold">{job.location}</td>
                      <td className="py-4 px-6 text-slate-500 max-w-xs truncate" title={job.rejected_reason || ""}>
                        {(job.rejected_reason || "").startsWith("Change Request:") 
                          ? job.rejected_reason.substring("Change Request:".length).trim() 
                          : (job.rejected_reason || "")}
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                          (job.rejected_reason || "").startsWith("Change Request:")
                            ? 'bg-orange-50 text-orange-700 border-orange-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}>
                          {(job.rejected_reason || "").startsWith("Change Request:") ? 'Request Change' : 'Rejected'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex justify-end gap-2 items-center">
                          <button 
                            onClick={() => setSelectedJob(job)}
                            className="admin-jobs-review-btn inline-flex items-center gap-1.5 px-3 py-1.5 bg-black hover:bg-slate-800 text-white font-bold rounded-lg transition-all duration-200 text-[10px] whitespace-nowrap cursor-pointer"
                          >
                            <Eye size={12} className="shrink-0" />
                            Review
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* ACTIVE JOBS TABLE */
          <div className="overflow-x-auto overflow-y-hidden w-full">
            <table className="w-full text-left border-collapse min-w-[1100px]">
              <thead>
                <tr className="admin-jobs-thead border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-4 px-6">Company</th>
                  <th className="py-4 px-6">Job Role</th>
                  <th className="py-4 px-6">Location</th>
                  <th className="py-4 px-6">Published Date</th>
                  <th className="py-4 px-6">Applicants</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                {formattedJobs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-16 text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Briefcase size={28} className="admin-jobs-empty-icon text-slate-300 stroke-[1.5]" />
                        <span className="admin-jobs-empty-title font-bold text-slate-500">No active jobs published</span>
                        <span className="admin-jobs-empty-subtitle text-[10px] text-slate-400">Approved jobs will show up here.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  formattedJobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/50 transition-colors animate-entrance">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="admin-jobs-company-avatar w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 text-slate-600 shrink-0 font-bold overflow-hidden shadow-inner">
                            {job.companyLogo ? (
                              <img src={job.companyLogo} alt="" className="object-cover w-full h-full" />
                            ) : (
                              job.companyCode
                            )}
                          </div>
                          <span className="admin-jobs-td-company-name font-bold text-slate-800">{job.company}</span>
                        </div>
                      </td>
                      <td className="admin-jobs-td-role py-4 px-6 text-slate-800 font-semibold">{job.role}</td>
                      <td className="admin-jobs-td-location py-4 px-6 text-cyan-600 font-semibold">{job.location}</td>
                      <td className="admin-jobs-td-date py-4 px-6 text-slate-500">{job.date}</td>
                      <td className="admin-jobs-td-applicants py-4 px-6 text-slate-500 font-bold">{job.applicants}</td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                          job.status === 'Active'
                            ? 'admin-status-active bg-green-50 text-green-700 border-green-200'
                            : job.status === 'Pending Review'
                            ? 'admin-status-pending bg-yellow-50 text-amber-600 border-yellow-200'
                            : 'admin-status-inactive bg-slate-50 text-slate-600 border-slate-200'
                        }`}>
                          {job.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex justify-end gap-2 items-center">
                          <button 
                            onClick={() => setSelectedJob(job)}
                            className="admin-jobs-review-btn inline-flex items-center gap-1.5 px-3 py-1.5 bg-black hover:bg-slate-800 text-white font-bold rounded-lg transition-all duration-200 text-[10px] whitespace-nowrap cursor-pointer"
                          >
                            <Eye size={12} className="shrink-0" />
                            Review
                          </button>
                          <button 
                            onClick={() => handleDeleteJob(job)}
                            className="admin-action-danger inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 active:bg-red-200/80 text-red-600 font-bold rounded-lg border border-red-200/60 transition-all duration-200 text-[10px] whitespace-nowrap cursor-pointer"
                          >
                            <Trash2 size={12} className="shrink-0" />
                            Delete Post
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Footer */}
        <div className="flex justify-between items-center px-6 py-4 border-t border-slate-100 bg-slate-50/30 text-xs rounded-b-xl">
          <span className="admin-jobs-pagination-info text-slate-500">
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
              className={`admin-jobs-page-btn w-8 h-8 flex items-center justify-center transition-colors duration-150 ${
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
                    className="admin-jobs-page-btn w-8 h-8 flex items-end justify-center pb-2 text-slate-400 select-none text-[11px] font-bold"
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
                      ? 'admin-jobs-page-btn-active bg-slate-950 text-white shadow-sm cursor-default'
                      : 'admin-jobs-page-btn text-slate-500 hover:text-slate-900 cursor-pointer hover:bg-slate-100/50'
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
              className={`admin-jobs-page-btn w-8 h-8 flex items-center justify-center transition-colors duration-150 ${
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

      {/* JOB REVIEW MODAL — jobboard style */}
      {selectedJob && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center p-4 pt-28 md:pt-30">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/70 backdrop-blur-md transition-opacity duration-300 animate-in fade-in duration-200 cursor-pointer"
            onClick={() => setSelectedJob(null)}
          />

          <div
            className="relative w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl border border-slate-200/80 dark:border-white/10 flex flex-col max-h-[calc(100vh-140px)] z-10 bg-white dark:bg-[#111827] animate-in zoom-in-95 duration-200"
          >
            {/* ── Modal Header ── */}
            <div className="flex justify-between items-center px-6 py-3.5 border-b border-slate-100 dark:border-white/8 shrink-0">
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Role Overview</span>
              <button
                onClick={() => setSelectedJob(null)}
                className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 dark:bg-white/5 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white transition-colors duration-200"
              >
                <X size={18} />
              </button>
            </div>

            {/* ── Modal Body ── */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1" style={{ scrollbarWidth: 'thin', scrollbarColor: '#334155 transparent' }}>

              {/* Company + Title Hero */}
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                {/* Company Avatar */}
                <div
                  className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0 text-lg font-extrabold text-white shadow-md border border-slate-200 dark:border-white/10 overflow-hidden bg-slate-100"
                >
                  {selectedJob.companyLogo ? (
                    <img src={selectedJob.companyLogo} alt="" className="object-cover w-full h-full" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white" style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #06b6d4 100%)' }}>
                      {selectedJob.companyCode}
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white leading-snug tracking-tight">{selectedJob.role}</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-medium flex items-center gap-2 flex-wrap">
                    <span>{selectedJob.company}</span>
                    <span className="text-slate-300 dark:text-slate-600">•</span>
                    <span className="px-2.5 py-0.5 bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30 rounded-full text-[9px] font-semibold uppercase tracking-wider">
                      {selectedJob.type}
                    </span>
                    {/* Status badge for admin context */}
                    <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-wider border ${
                      selectedJob.status === 'Active'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                        : 'bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 border-yellow-500/30'
                    }`}>
                      {selectedJob.status}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500 font-medium">HR Contact: <span className="text-slate-700 dark:text-slate-300">{selectedJob.hrName}</span></p>
                </div>
              </div>

              {/* Metadata 2×2 Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl border border-slate-100 dark:border-white/8 bg-slate-50/70 dark:bg-[#1e2433]">
                {/* Experience Level */}
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 bg-white dark:bg-[#111827]">
                    <IoBagSharp size={14} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-slate-505 text-[9px] uppercase font-semibold tracking-wider">Experience Level</span>
                    <span className="text-slate-800 dark:text-slate-200 font-semibold text-xs mt-0.5 truncate">{selectedJob.experience || 'Not specified'}</span>
                  </div>
                </div>

                {/* Location */}
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 bg-white dark:bg-[#111827]">
                    <IoLocationOutline size={14} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-slate-500 text-[9px] uppercase font-semibold tracking-wider">Location</span>
                    <span className="text-slate-800 dark:text-slate-200 font-semibold text-xs mt-0.5 truncate">{selectedJob.location || 'Not specified'}</span>
                  </div>
                </div>

                {/* Salary */}
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 bg-white dark:bg-[#111827]">
                    <FaDollarSign size={14} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-slate-500 text-[9px] uppercase font-semibold tracking-wider">Monthly Salary</span>
                    <span className="text-slate-800 dark:text-slate-200 font-semibold text-xs mt-0.5">{selectedJob.salary}</span>
                  </div>
                </div>

                {/* Open Positions */}
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 bg-white dark:bg-[#111827]">
                    <RxPeople size={14} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-slate-500 text-[9px] uppercase font-semibold tracking-wider">Open Positions</span>
                    <span className="text-slate-800 dark:text-slate-200 font-semibold text-xs mt-0.5">{selectedJob.pax} vacancy</span>
                  </div>
                </div>

                {/* Dedicated Apply URL Row */}
                {selectedJob.applyUrl && (selectedJob.applyUrl.trim().startsWith('http://') || selectedJob.applyUrl.trim().startsWith('https://')) && (
                  <div className="flex items-center gap-2.5 col-span-1 sm:col-span-2 border-t border-slate-100 dark:border-white/8 pt-3 mt-1">
                    <div className="p-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 bg-white dark:bg-[#111827]">
                      <ExternalLink size={14} className="text-slate-400" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-slate-500 text-[9px] uppercase font-semibold tracking-wider">Apply URL</span>
                      <a 
                        href={selectedJob.applyUrl.trim()} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="text-amber-500 hover:text-amber-600 font-semibold text-xs mt-0.5 truncate hover:underline"
                      >
                        {selectedJob.applyUrl.trim()}
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Required Skills */}
              {selectedJob.skills && (
                <div className="space-y-2">
                  <h3 className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <PiCertificate size={12} className="text-slate-500" />
                    Required Skills
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedJob.skills.split(',').map(s => s.trim()).filter(Boolean).map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-[#1e2433] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 text-[11px] font-medium rounded-lg"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Job Description */}
              <div className="space-y-2">
                <h3 className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Job Description</h3>
                <div
                  className="text-slate-700 dark:text-slate-300 leading-relaxed text-xs whitespace-pre-line p-4 rounded-xl border border-slate-100 dark:border-white/8 bg-slate-50/70 dark:bg-[#1e2433] max-h-36 overflow-y-auto"
                >
                  {selectedJob.description || 'No description provided.'}
                </div>
              </div>

              {/* Contact Email */}
              {selectedJob.applyEmail && (
                <div
                  className="p-3 rounded-lg border border-slate-100 dark:border-white/8 text-[11px] text-slate-600 dark:text-slate-400 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-slate-50/70 dark:bg-[#1e2433]"
                >
                  <div className="flex items-center gap-2">
                    <CiMail size={14} className="text-slate-500 shrink-0" />
                    <span>Questions about the role? Email HR:</span>
                  </div>
                  <a href={`mailto:${selectedJob.applyEmail}`} className="font-bold text-cyan-600 dark:text-cyan-400 hover:underline">
                    {selectedJob.applyEmail}
                  </a>
                </div>
              )}

              {/* Expire / Deadline */}
              {selectedJob.expiresAt && (() => {
                const exp = new Date(selectedJob.expiresAt);
                const isExpired = exp < new Date();
                return (
                  <div className={`flex items-center gap-3 p-4 rounded-xl border ${
                    isExpired 
                      ? 'bg-red-50/60 dark:bg-red-950/10 border-red-100 dark:border-red-900/30' 
                      : 'bg-amber-50/60 dark:bg-amber-950/10 border-amber-100 dark:border-amber-900/30'
                  }`}>
                    <IoTimeOutline className={`text-lg shrink-0 ${isExpired ? 'text-red-400 dark:text-red-400' : 'text-amber-500 dark:text-amber-400'}`} />
                    <div>
                      <p className="text-[9px] font-extrabold uppercase tracking-widest font-jakarta text-slate-400 dark:text-slate-500">
                        {isExpired ? 'Expired On' : 'Application Deadline'}
                      </p>
                      <p className={`text-sm font-extrabold font-jakarta mt-0.5 ${isExpired ? 'text-red-500 dark:text-red-400' : 'text-amber-655 dark:text-amber-400'}`}>
                        {exp.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                    </div>
                    {isExpired && (
                      <span className="ml-auto text-[10px] font-extrabold font-jakarta px-2.5 py-1 rounded-full bg-red-100 dark:bg-red-950/30 text-red-500 dark:text-red-400 uppercase tracking-wide">
                        Expired
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* ── Modal Footer ── */}
            <div
              className="flex justify-end items-center gap-2.5 px-6 py-3.5 border-t border-slate-100 dark:border-white/8 bg-slate-50 dark:bg-[#0f1623] shrink-0"
            >
              <button
                onClick={() => setSelectedJob(null)}
                className="admin-modal-btn-cancel px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg duration-200 text-xs border border-slate-200"
              >
                Cancel
              </button>
              {(selectedJob.status === "Pending Review" || selectedJob.status === "rejected") && (
                <>
                  <button
                    onClick={() => handleOpenRejectModal('reject')}
                    className="admin-modal-btn-reject px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg duration-200 text-xs shadow-md shadow-red-950/30 cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleOpenRejectModal('request-change')}
                    className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-lg duration-200 text-xs shadow-md cursor-pointer border-none"
                  >
                    Request change
                  </button>
                  <button
                    onClick={() => handleApproveJob(selectedJob.id)}
                    className="admin-modal-btn-publish px-5 py-2 bg-slate-900 hover:bg-black text-white font-bold rounded-lg duration-200 text-xs shadow-md cursor-pointer"
                  >
                    Publish
                  </button>
                </>
              )}
              {selectedJob.status === "Active" && (
                <>
                  <button
                    onClick={() => handleOpenRejectModal('request-change')}
                    className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-lg duration-200 text-xs shadow-md cursor-pointer border-none"
                  >
                    Request change
                  </button>
                  <button
                    onClick={() => {
                      handleDeleteJob(selectedJob);
                      setSelectedJob(null);
                    }}
                    className="admin-modal-btn-reject px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg duration-200 text-xs shadow-md shadow-red-950/30 cursor-pointer"
                  >
                    Delete Post
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmJob && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300 animate-in fade-in duration-200"
            onClick={() => setDeleteConfirmJob(null)}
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
                  Delete Job Post
                </h3>
                <p className="text-sm text-slate-500 font-semibold leading-relaxed">
                  Are you sure you want to permanently delete the job post for <span className="text-slate-900 font-bold">{deleteConfirmJob.role}</span> at <span className="text-slate-900 font-bold">{deleteConfirmJob.company}</span>? This action is irreversible and will delete this job listing.
                </p>
              </div>
              
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setDeleteConfirmJob(null)}
                  disabled={deleteLoading}
                  className="flex-1 rounded-full border border-slate-205 bg-white py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDelete}
                  disabled={deleteLoading}
                  className="flex-1 rounded-full py-2.5 text-xs font-bold text-white shadow-md transition cursor-pointer bg-red-600 hover:bg-red-700 shadow-red-500/20 disabled:opacity-60 flex items-center justify-center gap-1.5"
                >
                  {deleteLoading ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    "Confirm Delete"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Reject / Request Changes Feedback Modal ── */}
      {showRejectModal && selectedJob && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => !rejectSubmitting && setShowRejectModal(false)}
          />
          
          {/* Modal Container */}
          <div className="relative w-full max-w-md rounded-2xl border border-white/20 bg-white/95 dark:bg-[#151c2c] dark:border-white/10 p-6 shadow-2xl backdrop-blur-xl transition-all duration-300 scale-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-4 mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white capitalize">
                {decisionType === 'reject' ? 'Reject Job Listing' : 'Request Changes'}
              </h3>
              <button
                onClick={() => !rejectSubmitting && setShowRejectModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors border-none bg-transparent cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleRejectJobSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Feedback Reason
                </label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder={decisionType === 'reject' 
                    ? "Explain why this job listing is rejected..." 
                    : "Specify the changes required for this job listing..."}
                  rows={4}
                  required
                  disabled={rejectSubmitting}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-white/5 p-3 text-sm text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/80 focus:border-amber-400/80 resize-none transition-all duration-200"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRejectModal(false)}
                  disabled={rejectSubmitting}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-transparent text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rejectSubmitting || !rejectReason.trim()}
                  className={`px-5 py-2 rounded-xl text-xs font-bold text-white shadow-md transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border-none flex items-center gap-1.5 ${
                    decisionType === 'reject' 
                      ? 'bg-red-600 hover:bg-red-700 shadow-red-500/10' 
                      : 'bg-orange-500 hover:bg-orange-600 shadow-orange-500/10'
                  }`}
                >
                  {rejectSubmitting ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    decisionType === 'reject' ? 'Confirm Reject' : 'Submit Request'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminJobsPage
