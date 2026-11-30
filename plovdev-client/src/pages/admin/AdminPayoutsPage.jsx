import React, { useEffect, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useSearchParams } from 'react-router-dom'
import { Clock, CheckCircle2, User, X, ChevronLeft, ChevronRight, SlidersHorizontal, Upload, Search, Check, RotateCcw } from 'lucide-react'
import { FiClock } from "react-icons/fi";
import { PiCurrencyDollarBold } from "react-icons/pi";
import { getAdminPayouts, approvePayout, rejectPayout, resetPayout } from '../../services/Admin.service'
import { useNotification } from '../../context/NotificationContext'
import { useAuth } from '../../hooks/useAuth'

const AnimatedCounter = ({ value, duration = 600, isCurrency = false }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const endVal = parseFloat(value);
    if (isNaN(endVal)) {
      setCount(value);
      return;
    }
    if (endVal === 0) {
      setCount(isCurrency ? "0.00" : "0");
      return;
    }

    let startTime = null;
    let frameId;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const currentVal = progress * endVal;
      
      if (isCurrency) {
        if (endVal >= 1000) {
          setCount((currentVal / 1000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "K");
        } else {
          setCount(currentVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
        }
      } else {
        setCount(Math.floor(currentVal));
      }

      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      }
    };

    frameId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frameId);
  }, [value, duration, isCurrency]);

  return <>{count}</>;
};

const AdminPayoutsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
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

  const [payouts, setPayouts] = useState([]);
  const [statsData, setStatsData] = useState({
    pendingRequests: 0,
    amountToPay: 0,
    totalPaidOut: 0,
    totalRevenue: 0,
    profit: 0
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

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

  // Approval modal states
  const [selectedPayout, setSelectedPayout] = useState(null);
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState("");
  const [submittingApprove, setSubmittingApprove] = useState(false);
  const [amountPaid, setAmountPaid] = useState("");
  
  // Custom action confirmation states
  const [payoutToReject, setPayoutToReject] = useState(null);
  const [payoutToReset, setPayoutToReset] = useState(null);
  const [showApproveConfirm, setShowApproveConfirm] = useState(false);
  // Payout detail viewer state
  const [viewingPayout, setViewingPayout] = useState(null);

  useEffect(() => {
    if (selectedPayout || payoutToReject || payoutToReset || viewingPayout) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedPayout, payoutToReject, payoutToReset, viewingPayout]);

  // Helper function to update URL search parameters cleanly
  const updateUrlParams = (newParams) => {
    const currentParams = {};
    
    const status = Object.hasOwn(newParams, 'status') ? newParams.status : urlStatus;
    const search = Object.hasOwn(newParams, 'search') ? newParams.search : urlSearch;
    const page = Object.hasOwn(newParams, 'page') ? newParams.page : urlPage;
    const limit = Object.hasOwn(newParams, 'limit') ? newParams.limit : urlLimit;

    if (status) currentParams.status = status;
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

  const fetchPayouts = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    const data = await getAdminPayouts({
      status: urlStatus,
      page: urlPage,
      limit: urlLimit,
      search: urlSearch
    });
    if (data) {
      if (data.error) {
        setErrorMsg(data.error);
      } else {
        setErrorMsg("");
        setPayouts(data.payouts || []);
        if (data.stats) {
          setStatsData(data.stats);
        }
        if (data.pagination) {
          setPaginationInfo(data.pagination);
        }
      }
    }
    if (!isSilent) setLoading(false);
    setInitialLoading(false);
  };

  useEffect(() => {
    fetchPayouts(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlStatus, urlSearch, urlPage, urlLimit]);

  useEffect(() => {
    if (!socket) return;

    const handleRealTimeUpdate = () => {
      fetchPayouts(true);
    };

    socket.on("new_admin_notification", handleRealTimeUpdate);

    return () => {
      socket.off("new_admin_notification", handleRealTimeUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, urlStatus, urlSearch, urlPage, urlLimit]);

  const handleApproveClick = (payout) => {
    setSelectedPayout(payout);
    setReceiptFile(null);
    setReceiptPreview("");
    setAmountPaid(parseFloat(payout.netPayout).toFixed(2));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setReceiptFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setReceiptPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const confirmApprovePayout = async () => {
    if (!selectedPayout) return;
    setSubmittingApprove(true);
    try {
      await approvePayout(selectedPayout.id, receiptFile, amountPaid);
      showAlert("Payout request approved and processed successfully!", "success");
      setSelectedPayout(null);
      setReceiptFile(null);
      setReceiptPreview("");
      fetchPayouts();
    } catch (e) {
      showAlert("Error approving payout: " + e.message, "error");
    } finally {
      setSubmittingApprove(false);
    }
  };

  const confirmRejectPayout = async (payoutId) => {
    if (!payoutId) return;
    setPayoutToReject(null);
    try {
      setLoading(true);
      await rejectPayout(payoutId);
      showAlert("Payout request rejected successfully!", "success");
      fetchPayouts();
    } catch (e) {
      showAlert("Error rejecting payout: " + e.message, "error");
      setLoading(false);
    }
  };

  const confirmResetPayout = async (payoutId) => {
    if (!payoutId) return;
    setPayoutToReset(null);
    try {
      setLoading(true);
      await resetPayout(payoutId);
      showAlert("Payout request reset to pending successfully!", "success");
      fetchPayouts();
    } catch (e) {
      showAlert("Error resetting payout: " + e.message, "error");
      setLoading(false);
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
    { title: 'Pending Requests', value: initialLoading ? '...' : <AnimatedCounter value={statsData.pendingRequests} />, icon: <Clock className="h-6 w-6 text-slate-800" />, rawValue: statsData.pendingRequests, isCurrency: false },
    { title: 'Amount to Pay', value: initialLoading ? '...' : <>$<AnimatedCounter value={statsData.amountToPay} isCurrency={true} /></>, icon: <PiCurrencyDollarBold className="h-6 w-6 text-slate-800" />, rawValue: statsData.amountToPay, isCurrency: true },
    { title: 'Total Paid Out', value: initialLoading ? '...' : <>$<AnimatedCounter value={statsData.totalPaidOut} isCurrency={true} /></>, icon: <CheckCircle2 className="h-6 w-6 text-slate-850" />, rawValue: statsData.totalPaidOut, isCurrency: true },
    { title: 'Total Revenue', value: initialLoading ? '...' : <>$<AnimatedCounter value={statsData.totalRevenue} isCurrency={true} /></>, icon: <PiCurrencyDollarBold className="h-6 w-6 text-slate-850" />, rawValue: statsData.totalRevenue, isCurrency: true },
    { title: 'Profit', value: initialLoading ? '...' : <>$<AnimatedCounter value={statsData.profit} isCurrency={true} /></>, icon: <PiCurrencyDollarBold className="h-6 w-6 text-slate-850" />, rawValue: statsData.profit, isCurrency: true },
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
    <div className={`flex flex-col gap-8 pb-12 w-full max-w-full ${selectedPayout ? '' : 'animate-entrance'}`}>
      <style>{`
        .admin-payout-icon {
          border: 0 !important;
          background: transparent !important;
        }

        .admin-payout-icon svg {
          color: currentColor !important;
        }

        .admin-payout-icon svg:not(.lucide) {
          fill: none !important;
          stroke: currentColor !important;
        }

        .admin-payout-fill-icon svg:not(.lucide) {
          fill: currentColor !important;
          stroke: none !important;
        }

        span.admin-payment-status-completed,
        span.admin-payment-status-completed:active,
        span.admin-payment-status-completed:focus {
          background-color: #dcfce7 !important;
          border-color: #bbf7d0 !important;
          color: #15803d !important;
        }

        span.admin-payment-status-pending,
        span.admin-payment-status-pending:active,
        span.admin-payment-status-pending:focus {
          background-color: #fef9c3 !important;
          border-color: #fef08a !important;
          color: #a16207 !important;
        }

        span.admin-payment-status-failed,
        span.admin-payment-status-failed:active,
        span.admin-payment-status-failed:focus {
          background-color: #fee2e2 !important;
          border-color: #fecaca !important;
          color: #b91c1c !important;
        }

        /* Active pagination page — yellow in dark mode, black in light mode */
        html.dark .admin-payouts-page-btn-active {
          background-color: #facc15 !important;
          color: #0f172a !important;
          box-shadow: 0 0 0 2px rgba(250, 204, 21, 0.25) !important;
        }

        .payout-tooltip-container {
          position: relative;
        }

        .payout-tooltip {
          position: absolute;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%) translateY(4px);
          background-color: #0f172a;
          color: #ffffff;
          font-size: 11px;
          font-weight: 700;
          padding: 6px 10px;
          border-radius: 8px;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
          white-space: nowrap;
          pointer-events: none;
          opacity: 0;
          visibility: hidden;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          z-index: 50;
          margin-bottom: 8px;
          font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif;
        }

        .payout-tooltip::after {
          content: '';
          position: absolute;
          top: 100%;
          left: 50%;
          transform: translateX(-50%);
          border-width: 5px;
          border-style: solid;
          border-color: #0f172a transparent transparent transparent;
        }

        .payout-tooltip-container:hover .payout-tooltip {
          opacity: 1;
          visibility: visible;
          transform: translateX(-50%) translateY(0);
        }
      `}</style>

      {/* Header Banner (Styled like Navbar Welcome Banner) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight font-jakarta">Teacher Payouts</h1>
          <p className="text-xs text-slate-800 dark:text-slate-350 font-semibold mt-1">Review payout requests, upload receipts, and manage teacher earnings.</p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      {/* Stats Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {/* Yellow Card (Pending Requests) */}
        <div className="bg-yellow-400 rounded-xl shadow-xl p-6 flex items-center justify-between h-[130px] border border-yellow-500">
          <div>
            <p className="text-xs font-bold text-slate-900 uppercase tracking-wider">Pending Requests</p>
            <h3 className="text-4xl font-extrabold text-slate-900 mt-2">{stats[0].value}</h3>
          </div>
          <div className="admin-payout-icon p-3 text-amber-900 self-end">
            <FiClock className="h-10 w-10" />
          </div>
        </div>
        {/* White Card (Amount to Pay) */}
        <div className="payout-tooltip-container bg-white rounded-xl shadow-xl p-6 flex items-center justify-between h-[130px] border border-slate-100">
          {stats[1].isCurrency && stats[1].rawValue >= 1000 && (
            <div className="payout-tooltip">
              Exact Amount: ${parseFloat(stats[1].rawValue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          )}
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Amount to Pay</p>
            <h3 className="text-4xl font-extrabold text-slate-800 mt-2">
              {stats[1].value}
            </h3>
          </div>
          <div className="admin-payout-icon admin-payout-fill-icon p-3 text-blue-600 self-end">
            <PiCurrencyDollarBold className="h-10 w-10" />
          </div>
        </div>

        {/* White Card (Total Paid Out) */}
        <div className="payout-tooltip-container bg-white rounded-xl shadow-xl p-6 flex items-center justify-between h-[130px] border border-slate-100">
          {stats[2].isCurrency && stats[2].rawValue >= 1000 && (
            <div className="payout-tooltip">
              Exact Amount: ${parseFloat(stats[2].rawValue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          )}
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Paid Out</p>
            <h3 className="text-4xl font-extrabold text-slate-850 mt-2">
              {stats[2].value}
            </h3>
          </div>
          <div className="admin-payout-icon p-3 text-emerald-500 self-end">
            <CheckCircle2 className="h-10 w-10 stroke-[1.5]" />
          </div>
        </div>

        {/* White Card (Total Revenue) */}
        <div className="payout-tooltip-container bg-white rounded-xl shadow-xl p-6 flex items-center justify-between h-[130px] border border-slate-100">
          {stats[3].isCurrency && stats[3].rawValue >= 1000 && (
            <div className="payout-tooltip">
              Exact Amount: ${parseFloat(stats[3].rawValue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          )}
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Revenue</p>
            <h3 className="text-4xl font-extrabold text-slate-850 mt-2">
              {stats[3].value}
            </h3>
          </div>
          <div className="admin-payout-icon admin-payout-fill-icon p-3 text-amber-600 self-end">
            <PiCurrencyDollarBold className="h-10 w-10" />
          </div>
        </div>

        {/* White Card (Profit) */}
        <div className="payout-tooltip-container bg-white rounded-xl shadow-xl p-6 flex items-center justify-between h-[130px] border border-slate-100">
          {stats[4].isCurrency && stats[4].rawValue >= 1000 && (
            <div className="payout-tooltip">
              Exact Amount: ${parseFloat(stats[4].rawValue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          )}
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Profit</p>
            <h3 className="text-4xl font-extrabold text-slate-850 mt-2">
              {stats[4].value}
            </h3>
          </div>
          <div className="admin-payout-icon admin-payout-fill-icon p-3 text-cyan-600 self-end">
            <PiCurrencyDollarBold className="h-10 w-10" />
          </div>
        </div>
      </div>

      {/* Filter controls row */}
      <div className="mt-10 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 w-full">
        {/* Search input */}
        <div className="relative flex-1 max-w-xs">
          <input
            type="text"
            placeholder="Search instructor..."
            value={searchInput}
            onChange={(e) => {
              handleSearchChange(e.target.value);
            }}
            className="w-full pl-9 pr-8 py-2 text-xs font-semibold rounded-lg bg-white border border-gray-300 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500 shadow-sm"
          />
          <Search size={14} className="absolute left-3 top-3 text-slate-400" />
          {searchInput && (
            <button
              onClick={() => {
                if (debounceTimeoutRef.current) {
                  clearTimeout(debounceTimeoutRef.current);
                }
                setSearchInput("");
                updateUrlParams({ search: "", page: 1 });
              }}
              className="absolute right-2.5 top-2.5 p-0.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors border-none bg-transparent cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>

        <div className="flex flex-row flex-wrap items-center gap-3">
          {/* Status Filter Dropdown */}
          <div className="relative shrink-0">
          <button
            onClick={() => setShowStatusDropdown(!showStatusDropdown)}
            className="bg-white border border-gray-300 text-slate-800 text-xs rounded-lg pl-3 pr-8 py-2 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500 font-bold cursor-pointer min-w-[120px] text-left flex items-center justify-between relative shadow-sm"
          >
            <span>
              {urlStatus === "" && "All Statuses"}
              {urlStatus === "PENDING" && "Pending"}
              {urlStatus === "APPROVED" && "Approved"}
              {urlStatus === "REJECTED" && "Rejected"}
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

          {/* Dropdown list */}
          <div className={`absolute right-0 mt-1.5 w-44 rounded-xl bg-white shadow-xl border border-slate-100 py-1.5 z-40 text-left transition-all duration-150 origin-top-right ${
            showStatusDropdown 
              ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto' 
              : 'opacity-0 scale-95 -translate-y-1 pointer-events-none'
          }`}>
            {[
              { value: "", label: "All Statuses" },
              { value: "PENDING", label: "Pending" },
              { value: "APPROVED", label: "Approved" },
              { value: "REJECTED", label: "Rejected" }
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  updateUrlParams({ status: opt.value, page: 1 });
                  setShowStatusDropdown(false);
                }}
                className={`w-full px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between transition-colors duration-150 cursor-pointer ${
                  urlStatus === opt.value 
                    ? 'bg-yellow-50 text-slate-900 font-bold' 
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
            className="bg-white border border-gray-300 text-slate-800 text-xs rounded-lg pl-3 pr-8 py-2 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500 font-bold cursor-pointer min-w-[95px] text-left flex items-center justify-between relative shadow-sm"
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

          {/* Dropdown list */}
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
                    ? 'bg-yellow-50 text-slate-900 font-bold' 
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
    </div>

      {/* Payouts Table Card */}
      <div className="bg-white mt-3 rounded-xl shadow-sm border border-slate-100 overflow-hidden w-full max-w-full">
        <div className="overflow-x-auto overflow-y-hidden w-full">
          <table className="w-full text-left border-collapse min-w-[1100px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-4 px-6">Request ID</th>
                <th className="py-4 px-6">Instructor</th>
                <th className="py-4 px-6">Bank Details</th>
                <th className="py-4 px-6">Requested Amount</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-500 font-semibold font-mono">
                    Loading payouts...
                  </td>
                </tr>
              ) : payouts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 font-bold">
                    No payouts found matching the search criteria.
                  </td>
                </tr>
              ) : payouts.map((pay) => (
                <tr key={pay.id} className="hover:bg-slate-50/50 transition-colors animate-entrance">
                  <td className="py-4 px-6 text-slate-800 font-extrabold font-mono">REQ-{String(pay.id).padStart(3, '0')}</td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      {/* Avatar */}
                      <div className="admin-payout-icon w-8 h-8 rounded-full flex items-center justify-center text-slate-500 shrink-0 overflow-hidden border border-slate-200">
                        {pay.teacher?.userProfile?.profileUrl ? (
                          <img src={pay.teacher.userProfile.profileUrl} alt="" className="object-cover w-full h-full" />
                        ) : (
                          <User size={14} />
                        )}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-800 leading-tight">
                          {pay.teacher?.fullName || pay.teacher?.userName || "Unknown"}
                        </span>
                        <span className="text-[10px] text-slate-450 font-normal mt-0.5">
                          Balance: ${parseFloat(pay.teacher?.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} | Lifetime: ${parseFloat(pay.teacher?.lifetimeEarnings || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-800 leading-tight">
                        {pay.teacher?.userProfile?.accountName || "Bank/ABA"}
                      </span>
                      <span className="text-[10px] text-slate-400 font-normal mt-0.5">
                        {pay.teacher?.userProfile?.accountNumber || "****"}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-slate-850 font-bold">${parseFloat(pay.netPayout || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                      pay.status === 'APPROVED' 
                        ? 'admin-payment-status-completed bg-green-50 text-green-700 border-green-200' 
                        : pay.status === 'PENDING' 
                        ? 'admin-payment-status-pending bg-yellow-50 text-amber-600 border-yellow-200' 
                        : 'admin-payment-status-failed bg-red-50 text-red-700 border-red-200'
                    }`}>
                      {pay.status === 'APPROVED' ? 'Approved' : pay.status === 'PENDING' ? 'Pending' : pay.status}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-3">
                      {pay.status === 'PENDING' ? (
                        <>
                          <button 
                            onClick={() => handleApproveClick(pay)}
                            className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full font-bold transition duration-200 text-[10px] cursor-pointer"
                          >
                            Approve
                          </button>
                          <button 
                            onClick={() => setPayoutToReject(pay)}
                            className="px-3 py-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-650 rounded-full font-bold transition duration-200 text-[10px] cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      ) : pay.status === 'REJECTED' ? (
                        <button 
                          onClick={() => setPayoutToReset(pay)}
                          className="px-3.5 py-1.5 bg-yellow-400 hover:bg-yellow-500 text-slate-900 rounded-full font-bold transition duration-200 text-[10px] cursor-pointer flex items-center gap-1.5"
                        >
                          <RotateCcw size={12} className="stroke-[2.5]" />
                          Reset to Pending
                        </button>
                      ) : (
                        <button
                          onClick={() => setViewingPayout(pay)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-full font-bold transition duration-200 text-[10px] cursor-pointer flex items-center gap-1.5"
                        >
                          <Check size={12} className="text-emerald-500 stroke-[3]" />
                          View Details
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Table Footer / Pagination */}
        <div className="flex justify-between items-center px-6 py-4 border-t border-slate-100 bg-slate-50/30 text-xs">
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
                      ? 'admin-payouts-page-btn-active bg-slate-950 text-white shadow-sm cursor-default'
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

      {/* INTERACTIVE PAYOUT APPROVAL MODAL */}
      {selectedPayout && createPortal(
        <div 
          onClick={() => setSelectedPayout(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.15)] w-full max-w-md overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-200 relative cursor-default max-h-[90vh] flex flex-col"
          >
            
            {/* Close Button */}
            <button 
              onClick={() => setSelectedPayout(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-650 duration-200 cursor-pointer z-10 border-none bg-transparent"
              title="Close"
            >
              <X size={18} />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-3 border-b border-slate-100 p-6 pb-4 w-full flex-shrink-0 bg-slate-50/50 text-left">
              <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100/50">
                <PiCurrencyDollarBold size={18} className="stroke-[1.5]" />
              </div>
              <div className="flex flex-col text-left">
                <h2 className="text-sm font-extrabold text-slate-900 tracking-tight font-jakarta">Teacher Payout Request</h2>
                <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Verify details and upload receipt to process.</p>
              </div>
            </div>

            {/* Scrollable Modal Body */}
            <div className="overflow-y-auto flex-1 p-6 space-y-4 flex flex-col items-center">
              
              {/* QR Image Box / Empty State */}
              <div className="w-full relative">
                {selectedPayout.teacher?.userProfile?.khqr_url ? (
                  <div className="w-full h-[320px] bg-slate-50 border border-slate-100 rounded-2xl overflow-hidden shadow-inner flex flex-col items-center justify-center p-3">
                    <img 
                      src={selectedPayout.teacher.userProfile.khqr_url} 
                      alt="KHQR Code" 
                      className="object-contain w-full h-full"
                    />
                  </div>
                ) : (
                  <div className="w-full h-[240px] bg-[#f9fafb] border border-slate-200 rounded-2xl flex flex-col items-center justify-center p-6 text-center shadow-sm">
                    <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center text-amber-550 mb-3 border border-amber-100/60">
                      <SlidersHorizontal size={18} className="stroke-[1.5]" />
                    </div>
                    <span className="text-xs font-bold text-slate-800">No KHQR Code Uploaded</span>
                    <span className="text-[10px] text-slate-400 max-w-[280px] mt-1 font-semibold leading-relaxed">
                      The teacher has not added a KHQR to their profile. Please process this payout using the bank account details below.
                    </span>
                  </div>
                )}
              </div>

              {/* Bank Account Details */}
              <div className="w-full bg-slate-50/50 border border-slate-100 rounded-2xl p-4 text-xs font-semibold text-slate-700 flex flex-col gap-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-bold text-[10px] uppercase tracking-wider">Account Name</span>
                  <span className="text-slate-900 font-extrabold text-right">{selectedPayout.teacher?.userProfile?.accountName || "N/A"}</span>
                </div>
                <div className="flex justify-between items-center border-t border-slate-100 pt-2.5">
                  <span className="text-slate-400 font-bold text-[10px] uppercase tracking-wider">Account Number</span>
                  <span className="text-slate-900 font-extrabold text-right">{selectedPayout.teacher?.userProfile?.accountNumber || "N/A"}</span>
                </div>
                <div className="flex justify-between items-center border-t border-slate-100 pt-2.5">
                  <span className="text-slate-400 font-bold text-[10px] uppercase tracking-wider">Payout Period</span>
                  <span className="text-slate-850 font-extrabold text-right">
                    {selectedPayout.periodMonth ? new Date(selectedPayout.periodMonth).toLocaleDateString("en-US", {
                      month: 'long', year: 'numeric'
                    }) : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between items-center border-t border-slate-200 pt-3 mt-0.5">
                  <span className="text-slate-800 font-extrabold text-[11px]">Amount Due</span>
                  <span className="text-emerald-600 font-extrabold text-xs text-right">
                    ${parseFloat(selectedPayout.netPayout).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center border-t border-slate-100 pt-2.5 mt-0.5">
                  <span className="text-slate-800 font-extrabold text-[11px]">Amount to Transfer ($)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={parseFloat(selectedPayout.netPayout)}
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    className="w-28 text-right border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 bg-white outline-none focus:border-amber-505 transition-all"
                  />
                </div>
              </div>

              {/* Upload Receipt Area */}
              <div className="w-full text-left">
                <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                  <Upload size={12} className="shrink-0" />
                  Transaction Receipt
                </label>
                
                <input 
                  type="file"
                  id="receipt-file-input"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                
                {!receiptPreview ? (
                  <label 
                    htmlFor="receipt-file-input"
                    className="w-full border-2 border-dashed border-slate-200 hover:border-amber-450 bg-slate-50/30 hover:bg-amber-50/10 rounded-2xl flex flex-col items-center justify-center py-5 cursor-pointer transition-all duration-200"
                  >
                    <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mb-2 duration-200">
                      <Upload className="w-5.5 h-5.5 text-slate-500" />
                    </div>
                    <p className="text-[11px] font-bold text-slate-700 leading-snug">Click to upload or drag and drop</p>
                    <p className="text-[9px] text-slate-400 mt-1 font-semibold">PNG, JPG, WEBP up to 5MB</p>
                  </label>
                ) : (
                  <div className="w-full border border-slate-150 rounded-2xl p-3 bg-slate-50/50 flex items-center justify-between gap-3 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-white rounded-lg border border-slate-200 overflow-hidden shrink-0 shadow-sm">
                        <img src={receiptPreview} alt="Receipt Preview" className="object-cover w-full h-full" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-slate-800 truncate max-w-[170px]">{receiptFile?.name}</span>
                        <span className="text-[10px] text-slate-450 mt-0.5">{(receiptFile?.size / 1024).toFixed(1)} KB</span>
                      </div>
                    </div>
                    <button 
                      type="button"
                      onClick={() => { setReceiptFile(null); setReceiptPreview(""); }}
                      className="text-red-500 hover:text-white text-[10px] font-bold border border-red-200 hover:bg-red-500 hover:border-red-500 rounded-lg px-2.5 py-1.5 duration-200 cursor-pointer bg-white shadow-sm flex items-center gap-1 border-none"
                    >
                      <X size={12} />
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer (Actions) */}
            <div className="flex justify-end gap-2.5 border-t border-slate-100 p-6 py-4 bg-slate-50/50 flex-shrink-0 w-full">
              <button 
                onClick={() => setSelectedPayout(null)}
                disabled={submittingApprove}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-2xl duration-200 disabled:opacity-50 cursor-pointer text-xs transition-all bg-white"
              >
                Cancel
              </button>
              <button 
                onClick={() => setShowApproveConfirm(true)}
                disabled={submittingApprove || !receiptFile}
                className="px-5 py-2 bg-yellow-400 hover:bg-yellow-500 text-slate-900 border border-yellow-500 font-bold rounded-2xl duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer text-xs shadow-sm transition-all"
              >
                {submittingApprove ? "Processing..." : "Confirm"}
              </button>
            </div>

          </div>
        </div>,
        document.body
      )}

      {/* REJECT CONFIRMATION DIALOG MODAL */}
      {payoutToReject && createPortal(
        <div 
          onClick={() => setPayoutToReject(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200 cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-100 cursor-default"
          >
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100">
              <h2 className="text-sm font-extrabold text-red-500 uppercase tracking-wider flex items-center gap-1.5">
                <X size={18} />
                Reject Payout Request
              </h2>
              <button 
                onClick={() => setPayoutToReject(null)}
                className="text-slate-400 hover:text-slate-600 duration-200 cursor-pointer border-none bg-transparent"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-3 font-sans text-xs">
              <p className="text-slate-650 font-bold leading-relaxed">
                Are you sure you want to reject the payout request <strong>"REQ-{String(payoutToReject.id).padStart(3, '0')}"</strong> of <strong>${parseFloat(payoutToReject.netPayout || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong> for <strong>{payoutToReject.teacher?.fullName || payoutToReject.teacher?.userName || 'Unknown'}</strong>?
              </p>
              <p className="text-slate-500 font-normal leading-relaxed">
                This action will mark the request as rejected and notify the teacher. They will need to submit a new request or correct details.
              </p>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end items-center gap-2 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
              <button 
                type="button"
                onClick={() => setPayoutToReject(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-xl duration-200 cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={() => confirmRejectPayout(payoutToReject.id)}
                className="px-4 py-2 bg-red-600 hover:bg-red-750 text-white font-bold rounded-xl duration-200 cursor-pointer text-xs shadow-sm"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* RESET TO PENDING CONFIRMATION DIALOG MODAL */}
      {payoutToReset && createPortal(
        <div 
          onClick={() => setPayoutToReset(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200 cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-100 cursor-default"
          >
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100">
              <h2 className="text-sm font-extrabold text-amber-600 uppercase tracking-wider flex items-center gap-1.5">
                <RotateCcw size={18} />
                Reset to Pending
              </h2>
              <button 
                onClick={() => setPayoutToReset(null)}
                className="text-slate-400 hover:text-slate-600 duration-200 cursor-pointer border-none bg-transparent"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-3 font-sans text-xs">
              <p className="text-slate-650 font-bold leading-relaxed">
                Are you sure you want to reset payout request <strong>&quot;REQ-{String(payoutToReset.id).padStart(3, '0')}&quot;</strong> of <strong>${parseFloat(payoutToReset.netPayout || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong> for <strong>{payoutToReset.teacher?.fullName || payoutToReset.teacher?.userName || 'Unknown'}</strong> back to <strong>Pending</strong>?
              </p>
              <p className="text-slate-500 font-normal leading-relaxed">
                This will allow you to review and approve or reject the request again. The teacher will not be notified of this reset.
              </p>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end items-center gap-2 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
              <button 
                type="button"
                onClick={() => setPayoutToReset(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-xl duration-200 cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={() => confirmResetPayout(payoutToReset.id)}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl duration-200 cursor-pointer text-xs shadow-sm flex items-center gap-1.5"
              >
                <RotateCcw size={12} className="stroke-[2.5]" />
                Confirm Reset
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* APPROVE CONFIRMATION DIALOG MODAL */}
      {showApproveConfirm && selectedPayout && createPortal(
        <div 
          onClick={() => setShowApproveConfirm(false)}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 animate-in fade-in duration-200 cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-100 cursor-default"
          >
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100">
              <h2 className="text-sm font-extrabold text-slate-850 uppercase tracking-wider flex items-center gap-1.5">
                <Check size={18} className="text-emerald-500" />
                Confirm Payout Approval
              </h2>
              <button 
                onClick={() => setShowApproveConfirm(false)}
                className="text-slate-400 hover:text-slate-600 duration-200 cursor-pointer border-none bg-transparent"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-3 font-sans text-xs">
              <p className="text-slate-650 font-bold leading-relaxed">
                Are you sure you want to approve the payout request of <strong>${parseFloat(selectedPayout.netPayout || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong> for <strong>{selectedPayout.teacher?.fullName || selectedPayout.teacher?.userName || 'Unknown'}</strong>?
              </p>
              <p className="text-slate-500 font-normal leading-relaxed">
                Please make sure you have successfully sent the funds to the teacher's bank account before confirming. This action will upload the transaction receipt, approve the payout, and cannot be undone.
              </p>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end items-center gap-2 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
              <button 
                type="button"
                onClick={() => setShowApproveConfirm(false)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-105 text-slate-700 font-bold rounded-xl duration-200 cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button 
                type="button"
                disabled={submittingApprove}
                onClick={async () => {
                  await confirmApprovePayout();
                  setShowApproveConfirm(false);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl duration-200 cursor-pointer text-xs shadow-sm disabled:opacity-50"
              >
                {submittingApprove ? 'Approving...' : 'Confirm Approve'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
      {/* PAYOUT DETAIL MODAL */}
      {viewingPayout && createPortal(
        <div
          onClick={() => setViewingPayout(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 animate-in fade-in duration-200 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 cursor-default max-h-[90vh] flex flex-col"
          >
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white flex-shrink-0">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 size={18} className="text-emerald-500" />
                  Payout Transfer Record
                </h2>
                <p className="text-[10px] text-slate-400 mt-0.5 font-medium">REQ-{String(viewingPayout.id).padStart(3, '0')} &bull; Official Admin Record</p>
              </div>
              <button
                onClick={() => setViewingPayout(null)}
                className="text-slate-400 hover:text-slate-600 duration-200 cursor-pointer border-none bg-transparent"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto flex-1">

              {/* Receipt Image */}
              {viewingPayout.receipt_url ? (
                <div className="px-6 pt-5 pb-2">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Transaction Receipt</p>
                  <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center">
                    <img
                      src={viewingPayout.receipt_url}
                      alt="Transfer receipt"
                      className="w-full max-h-64 object-contain"
                    />
                  </div>
                  <a
                    href={viewingPayout.receipt_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-700 underline underline-offset-2"
                  >
                    Open full image ↗
                  </a>
                </div>
              ) : (
                <div className="px-6 pt-5 pb-2">
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center h-24">
                    <p className="text-[10px] text-slate-400 font-semibold">No receipt image uploaded</p>
                  </div>
                </div>
              )}

              {/* Divider */}
              <div className="mx-6 my-3 border-t border-slate-100" />

              {/* Transfer Details Grid */}
              <div className="px-6 pb-2 space-y-3">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Transfer Details</p>

                {/* Row: Transfer Date */}
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                  <span className="text-xs text-slate-500 font-semibold">Transfer Date</span>
                  <span className="text-xs font-extrabold text-slate-900">
                    {viewingPayout.paidAt
                      ? new Date(viewingPayout.paidAt).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })
                      : '—'}
                  </span>
                </div>

                {/* Row: Request ID */}
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                  <span className="text-xs text-slate-500 font-semibold">Request ID</span>
                  <span className="text-xs font-extrabold text-slate-900 font-mono">REQ-{String(viewingPayout.id).padStart(3, '0')}</span>
                </div>

                {/* Row: Payment Method */}
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                  <span className="text-xs text-slate-500 font-semibold">Payment Method</span>
                  <span className="text-xs font-extrabold text-slate-900 uppercase">{viewingPayout.payment_method || '—'}</span>
                </div>

                {/* Row: Status */}
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                  <span className="text-xs text-slate-500 font-semibold">Status</span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-green-50 text-green-700 border border-green-200">
                    Approved
                  </span>
                </div>

                {/* Row: Period */}
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                  <span className="text-xs text-slate-500 font-semibold">Request Created</span>
                  <span className="text-xs font-bold text-slate-700">
                    {viewingPayout.createdAt
                      ? new Date(viewingPayout.createdAt).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
                      : '—'}
                  </span>
                </div>
              </div>

              {/* Divider */}
              <div className="mx-6 my-3 border-t border-slate-100" />

              {/* Amount Breakdown */}
              <div className="px-6 pb-2 space-y-3">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Amount Breakdown</p>

                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                  <span className="text-xs text-slate-500 font-semibold">Gross Earnings</span>
                  <span className="text-xs font-bold text-slate-700">${parseFloat(viewingPayout.totalEarned || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                  <span className="text-xs text-slate-500 font-semibold">Platform Commission (40%)</span>
                  <span className="text-xs font-bold text-red-500">-${parseFloat(viewingPayout.commissionDeducted || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between items-center py-2.5 rounded-xl bg-emerald-50 px-3">
                  <span className="text-xs font-extrabold text-emerald-800">Net Amount Paid</span>
                  <span className="text-sm font-extrabold text-emerald-700">${parseFloat(viewingPayout.netPayout || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>

              {/* Divider */}
              <div className="mx-6 my-3 border-t border-slate-100" />

              {/* Recipient Info */}
              <div className="px-6 pb-5 space-y-3">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Recipient</p>

                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                  {viewingPayout.teacher?.userProfile?.profileUrl ? (
                    <img src={viewingPayout.teacher.userProfile.profileUrl} alt="" className="w-10 h-10 rounded-full object-cover border border-slate-200" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-300 to-yellow-500 flex items-center justify-center text-slate-900 font-extrabold text-sm flex-shrink-0">
                      {(viewingPayout.teacher?.fullName || viewingPayout.teacher?.userName || 'T').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 truncate">{viewingPayout.teacher?.fullName || viewingPayout.teacher?.userName || 'Unknown'}</p>
                    <p className="text-[10px] text-slate-400 truncate">{viewingPayout.teacher?.email || '—'}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center py-2 border-b border-slate-50">
                    <span className="text-xs text-slate-500 font-semibold">Account Name</span>
                    <span className="text-xs font-bold text-slate-900">{viewingPayout.teacher?.userProfile?.accountName || '—'}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-slate-50">
                    <span className="text-xs text-slate-500 font-semibold">Account Number</span>
                    <span className="text-xs font-bold text-slate-900 font-mono">{viewingPayout.teacher?.userProfile?.accountNumber || '—'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-between items-center gap-2 px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex-shrink-0">
              <p className="text-[10px] text-slate-400 font-medium italic">This record is stored on PlovDev servers.</p>
              <button
                type="button"
                onClick={() => setViewingPayout(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-xl duration-200 cursor-pointer text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

export default AdminPayoutsPage
