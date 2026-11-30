import React, { useEffect, useState, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { User, SlidersHorizontal, ChevronLeft, ChevronRight, X, Search } from 'lucide-react'
import { getAdminPayments } from '../../services/Admin.service'
import { useAuth } from '../../hooks/useAuth'

const AdminPaymentsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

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

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [selectedPayment, setSelectedPayment] = useState(null);
  const { socket } = useAuth();

  useEffect(() => {
    if (selectedPayment) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedPayment]);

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

  // Helper function to update URL search parameters cleanly
  const updateUrlParams = (newParams) => {
    const currentParams = {};
    
    // Resolve new parameter values, keeping existing URL values as fallbacks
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

  // Sync URL search parameter to local input state (e.g. on navigation or notification clicks)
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

  const fetchPayments = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    const data = await getAdminPayments({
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
        setTransactions(data.payments || []);
        if (data.pagination) {
          setPaginationInfo(data.pagination);
        }
      }
    }
    if (!isSilent) setLoading(false);
  };

  // Fetch payments when any URL query parameters change
  useEffect(() => {
    fetchPayments(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlStatus, urlSearch, urlPage, urlLimit]);

  // Listen for real-time updates via WebSockets
  useEffect(() => {
    if (!socket) return;

    const handleRealTimeUpdate = () => {
      fetchPayments(true);
    };

    socket.on("new_admin_notification", handleRealTimeUpdate);

    return () => {
      socket.off("new_admin_notification", handleRealTimeUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, urlStatus, urlSearch, urlPage, urlLimit]);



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
    <div className={`flex flex-col gap-8 pb-12 w-full max-w-full ${selectedPayment ? '' : 'animate-entrance'}`}>
      <style>{`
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

        span.admin-payment-status-refunded,
        span.admin-payment-status-refunded:active,
        span.admin-payment-status-refunded:focus {
          background-color: #f1f5f9 !important;
          border-color: #cbd5e1 !important;
          color: #475569 !important;
        }

        /* Active pagination page — yellow in dark mode, black in light mode */
        html.dark .admin-payments-page-btn-active {
          background-color: #facc15 !important;
          color: #0f172a !important;
          box-shadow: 0 0 0 2px rgba(250, 204, 21, 0.25) !important;
        }
      `}</style>

      {/* Header Banner (Styled like Navbar Welcome Banner) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight font-jakarta">Admin Payments</h1>
          <p className="text-xs text-slate-800 dark:text-slate-350 font-semibold mt-1">Monitor all student payments, processing states, payouts and refunds.</p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      {/* Table Controls (Filters) */}
      <div className="mt-10 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 w-full">
        {/* Search input */}
        <div className="relative flex-1 max-w-xs">
          <input
            type="text"
            placeholder="Search student or course..."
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

        <div className="flex flex-row items-center gap-3 self-end sm:self-auto">
          {/* Status Filter Dropdown */}
          <div className="relative shrink-0">
          <button
            onClick={() => setShowStatusDropdown(!showStatusDropdown)}
            className="bg-white border border-gray-300 text-slate-800 text-xs rounded-lg pl-3 pr-8 py-2 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500 font-bold cursor-pointer min-w-[120px] text-left flex items-center justify-between relative shadow-sm"
          >
            <span>
              {urlStatus === "" && "All Statuses"}
              {urlStatus === "PENDING" && "Pending"}
              {urlStatus === "APPROVED" && "Completed"}
              {urlStatus === "FAILED" && "Failed"}
              {urlStatus === "REFUNDED" && "Refunded"}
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
              { value: "APPROVED", label: "Completed" },
              { value: "FAILED", label: "Failed" },
              { value: "REFUNDED", label: "Refunded" }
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

      {/* Payments Table Card */}
      <div className="bg-white mt-3 rounded-xl shadow-sm border border-slate-100 overflow-hidden w-full max-w-full">
        <div className="overflow-x-auto overflow-y-hidden w-full">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-4 px-6">Transaction ID</th>
                <th className="py-4 px-6">Student</th>
                <th className="py-4 px-6">Item Purchased</th>
                <th className="py-4 px-6">Financials</th>
                <th className="py-4 px-6">Date</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-500 font-semibold font-mono">
                    Loading payments...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400 font-bold">
                    No payments found matching the search criteria.
                  </td>
                </tr>
              ) : transactions.map((txn, index) => (
                <tr key={index} className="hover:bg-slate-50/50 transition-colors animate-entrance">
                  <td className="py-4 px-6 text-slate-550 font-mono max-w-[180px] truncate" title={`TXN-${String(txn.transaction_id || txn.id).toUpperCase()}`}>
                    TXN-{String(txn.transaction_id || txn.id).toUpperCase()}
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      {/* Avatar */}
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 text-slate-500 shrink-0">
                        <User size={14} />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-800 leading-tight">
                          {txn.user?.fullName || txn.user?.userName || "Unknown"}
                        </span>
                        <span className="text-[10px] text-slate-400 font-normal mt-0.5">{txn.user?.email || ""}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-slate-850 font-bold">{txn.course?.title_en || "N/A"}</td>
                  <td className="py-4 px-6">
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-800">${parseFloat(txn.amount || 0).toFixed(2)}</span>
                      <span className="text-[10px] text-slate-400 font-normal uppercase mt-0.5">{txn.payment_method || "ABA"}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-slate-500 whitespace-nowrap">
                    {txn.createdAt ? (() => {
                      const dateObj = new Date(txn.createdAt);
                      const dateStr = dateObj.toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric' });
                      const timeStr = dateObj.toLocaleTimeString("en-US", { hour: '2-digit', minute: '2-digit', hour12: true });
                      return (
                        <div className="flex flex-col">
                          <span className="text-slate-800 font-semibold whitespace-nowrap">{dateStr}</span>
                          <span className="text-[10px] text-slate-400 font-normal mt-0.5 whitespace-nowrap">{timeStr}</span>
                        </div>
                      );
                    })() : ""}
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                      txn.status === 'APPROVED' 
                        ? 'admin-payment-status-completed bg-green-50 text-green-700 border-green-200' 
                        : txn.status === 'PENDING'
                        ? 'admin-payment-status-pending bg-yellow-50 text-amber-600 border-yellow-200'
                        : txn.status === 'REFUNDED' || txn.is_refunded
                        ? 'admin-payment-status-refunded bg-slate-100 text-slate-600 border-slate-200'
                        : 'admin-payment-status-failed bg-red-50 text-red-700 border-red-200'
                    }`}>
                      {txn.status === 'APPROVED' ? 'Completed' : txn.status === 'PENDING' ? 'Pending' : txn.status === 'REFUNDED' || txn.is_refunded ? 'Refunded' : txn.status}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <button 
                      onClick={() => setSelectedPayment(txn)}
                      className="px-3.5 py-1.5 border border-slate-200 hover:bg-slate-100/50 text-slate-700 dark:bg-white dark:text-slate-900 dark:border-white dark:hover:bg-slate-100 rounded-xl font-bold duration-200 text-[10px] cursor-pointer shadow-sm transition-all"
                    >
                      Details
                    </button>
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
                      ? 'admin-payments-page-btn-active bg-slate-950 text-white shadow-sm cursor-default'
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

      {/* PAYMENT DETAILS MODAL */}
      {selectedPayment && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          onClick={() => setSelectedPayment(null)}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm transition-opacity duration-300 animate-in fade-in duration-200" />

          {/* Dialog Box */}
          <div 
            className="relative w-full max-w-md rounded-2xl border border-white/20 bg-white/85 p-6 shadow-2xl backdrop-blur-xl transition-all duration-300 scale-100 animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Payment Details</h2>
              <button 
                onClick={() => setSelectedPayment(null)}
                className="text-slate-400 hover:text-slate-650 duration-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100/50"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="py-5 space-y-4 text-xs font-semibold text-slate-700 dark:text-slate-350 max-h-[60vh] overflow-y-auto font-sans pr-1">
              {/* Status Banner */}
              <div className="flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/30 p-3.5 rounded-xl border border-slate-100">
                <span className="text-slate-400">Payment Status</span>
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                  selectedPayment.status === 'APPROVED' 
                    ? 'admin-payment-status-completed bg-green-50 text-green-700 border-green-200' 
                    : selectedPayment.status === 'PENDING'
                    ? 'admin-payment-status-pending bg-yellow-50 text-amber-600 border-yellow-200'
                    : selectedPayment.status === 'REFUNDED' || selectedPayment.is_refunded
                    ? 'admin-payment-status-refunded bg-slate-100 text-slate-600 border-slate-200'
                    : 'admin-payment-status-failed bg-red-50 text-red-700 border-red-200'
                }`}>
                  {selectedPayment.status === 'APPROVED' ? 'Completed' : selectedPayment.status === 'PENDING' ? 'Pending' : selectedPayment.status === 'REFUNDED' || selectedPayment.is_refunded ? 'Refunded' : selectedPayment.status}
                </span>
              </div>

              {/* Student Details Section */}
              <div className="space-y-2">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Student Info</h3>
                <div className="bg-slate-50/50 dark:bg-slate-900/30 p-3.5 rounded-xl border border-slate-100 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 text-slate-500 shrink-0">
                    <User size={16} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-extrabold text-slate-800 dark:text-white truncate">
                      {selectedPayment.user?.fullName || selectedPayment.user?.userName || "Unknown"}
                    </span>
                    <span className="text-[10px] text-slate-400 font-normal mt-0.5 truncate">{selectedPayment.user?.email || "No email provided"}</span>
                  </div>
                </div>
              </div>

              {/* Purchase Details Section */}
              <div className="space-y-2">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Course Info</h3>
                <div className="bg-slate-50/50 dark:bg-slate-900/30 p-3.5 rounded-xl border border-slate-100 space-y-2">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-400">Course Purchased</span>
                    <span className="text-slate-900 dark:text-white font-bold text-right truncate max-w-[200px]" title={selectedPayment.course?.title_en}>
                      {selectedPayment.course?.title_en || "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-slate-100/50 pt-2">
                    <span className="text-slate-400">Total Price</span>
                    <span className="text-slate-900 dark:text-white font-extrabold">${parseFloat(selectedPayment.amount || 0).toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Transaction details Section */}
              <div className="space-y-2">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Transaction Info</h3>
                <div className="bg-slate-50/50 dark:bg-slate-900/30 p-3.5 rounded-xl border border-slate-100 space-y-2">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-400">Transaction ID</span>
                    <span className="font-mono text-slate-900 dark:text-white break-all text-right text-[10px]">
                      TXN-{String(selectedPayment.transaction_id || selectedPayment.id).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-slate-100/50 pt-2">
                    <span className="text-slate-400">Payment Method</span>
                    <span className="text-slate-900 dark:text-white uppercase font-bold">{selectedPayment.payment_method || "ABA"}</span>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-slate-100/50 pt-2">
                    <span className="text-slate-400">Created On</span>
                    <span className="text-slate-900 dark:text-white font-medium">
                      {selectedPayment.createdAt ? new Date(selectedPayment.createdAt).toLocaleString("en-US", {
                        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                      }) : ""}
                    </span>
                  </div>
                  {selectedPayment.status === 'APPROVED' && selectedPayment.paid_at && (
                    <div className="flex justify-between gap-4 border-t border-slate-100/50 pt-2">
                      <span className="text-slate-400">Completed On</span>
                      <span className="text-slate-900 dark:text-white font-medium">
                        {new Date(selectedPayment.paid_at).toLocaleString("en-US", {
                          year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                        })}
                      </span>
                    </div>
                  )}
                  {(selectedPayment.status === 'REFUNDED' || selectedPayment.is_refunded) && selectedPayment.updatedAt && (
                    <div className="flex justify-between gap-4 border-t border-slate-100/50 pt-2 text-red-500">
                      <span className="text-red-400">Refunded On</span>
                      <span className="font-medium text-red-500">
                        {new Date(selectedPayment.updatedAt).toLocaleString("en-US", {
                          year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end items-center gap-3 pt-4 border-t border-slate-100">
              <button 
                onClick={() => setSelectedPayment(null)}
                className="px-4 py-2 border border-slate-205 bg-white text-slate-700 font-bold rounded-xl duration-200 cursor-pointer text-xs transition-all hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminPaymentsPage
