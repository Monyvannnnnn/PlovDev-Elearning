import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { Users, Mail, ChevronLeft, ChevronRight, Search, Briefcase, Eye, X, ChevronDown, Check, UserMinus, FileText } from 'lucide-react';
import { getRecruiterApplicationsService, updateApplicationStatusService } from '../../services/Job.service';

// ── Animated counter ──────────────────────────────────────────────────────────
const AnimatedCounter = ({ value, duration = 600 }) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const endVal = parseInt(value, 10);
    if (isNaN(endVal) || endVal === 0) { setCount(endVal || 0); return; }
    let startTime = null;
    let frameId;
    const animate = (ts) => {
      if (!startTime) startTime = ts;
      const progress = Math.min((ts - startTime) / duration, 1);
      setCount(Math.floor(progress * endVal));
      if (progress < 1) frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [value, duration]);
  return <>{count}</>;
};

// ── Status config ─────────────────────────────────────────────────────────────
const STATUS_OPTIONS = [
  { label: 'Under Review', color: 'bg-transparent text-amber-500 border-amber-200',  dot: 'bg-amber-400',  bar: 'bg-amber-400'  },
  { label: 'Shortlisted',  color: 'bg-transparent text-green-600 border-green-200',    dot: 'bg-green-500',  bar: 'bg-green-500'  },
  { label: 'Rejected',     color: 'bg-transparent text-red-500 border-red-200',          dot: 'bg-red-400',    bar: 'bg-red-400'    },
];

const getStatusCfg = (status) =>
  STATUS_OPTIONS.find((s) => s.label === status) || STATUS_OPTIONS[0];

// ── Inline status dropdown (table row) ───────────────────────────────────────
const StatusDropdown = ({ status, onChange, openUpwards = false }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const cfg = getStatusCfg(status);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-semibold cursor-pointer transition-all hover:opacity-80 whitespace-nowrap ${cfg.color}`}
      >
        {status}
        <ChevronDown size={10} className="ml-0.5 opacity-60" />
      </button>

      {open && (
        <div className={`absolute left-0 z-50 bg-white rounded-xl border border-slate-100 shadow-xl py-1 min-w-[150px] ${openUpwards ? 'bottom-full mb-1.5' : 'top-full mt-1.5'}`}>
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              onClick={() => { onChange(opt.label); setOpen(false); }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer bg-transparent border-none text-left"
            >
              <span className="flex-1">{opt.label}</span>
              {opt.label === status && <Check size={10} className="text-teal-500" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ── Status filter dropdown (replaces horizontal tabs) ────────────────────────
const StatusFilterDropdown = ({ filterStatus, onFilterChange, candidates, totalCount }) => {
  const [open, setOpen] = useState(false);
  const [tempFilter, setTempFilter] = useState(filterStatus);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (open) {
      setTempFilter(filterStatus);
    }
  }, [open, filterStatus]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border text-sm font-semibold cursor-pointer transition-all duration-200 min-w-[190px] justify-between bg-transparent text-black dark:text-white border-black dark:border-slate-700 hover:opacity-90"
      >
        <span>
          {filterStatus === 'All' ? 'All Statuses' : filterStatus}
        </span>
        <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1.5 z-50 bg-white rounded-2xl border border-slate-100 shadow-xl py-2 min-w-[220px] animate-in fade-in slide-in-from-top-1 duration-150">
          {/* All option */}
          <label className="w-full px-4 py-2 hover:bg-slate-50 flex items-center justify-between text-slate-700 transition-colors cursor-pointer text-xs font-semibold">
            <div className="flex items-center gap-2.5">
              <input
                type="radio"
                name="statusFilter"
                checked={tempFilter === 'All'}
                onChange={() => setTempFilter('All')}
                className="w-4 h-4 border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <span className={tempFilter === 'All' ? 'text-slate-900 font-bold' : ''}>All Statuses</span>
            </div>
            <span className="text-[10px] text-slate-400">({totalCount})</span>
          </label>

          {STATUS_OPTIONS.map((opt) => {
            const count = candidates.filter((c) => c.status === opt.label).length;
            const isChecked = tempFilter === opt.label;
            return (
              <label
                key={opt.label}
                className="w-full px-4 py-2 hover:bg-slate-50 flex items-center justify-between text-slate-700 transition-colors cursor-pointer text-xs font-semibold"
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="statusFilter"
                    checked={isChecked}
                    onChange={() => setTempFilter(opt.label)}
                    className="w-4 h-4 border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <span className={isChecked ? 'text-slate-900 font-bold' : ''}>{opt.label}</span>
                </div>
                <span className="text-[10px] text-slate-400">({count})</span>
              </label>
            );
          })}

          {/* Done Button */}
          <div className="border-t border-slate-100 p-2.5 mt-2 flex justify-end">
            <button
              type="button"
              onClick={() => {
                onFilterChange(tempFilter);
                setOpen(false);
              }}
              className="px-4 py-1.5 bg-black hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition duration-200 cursor-pointer border-none"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const LimitDropdown = ({ limit, onLimitChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative inline-block text-left font-jakarta">
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center justify-between gap-3 px-5 py-2.5 rounded-full border-2 border-amber-400 bg-white text-xs font-bold text-slate-900 shadow-sm transition-all duration-200 cursor-pointer focus:outline-none hover:bg-slate-50 w-full sm:w-auto min-w-[110px]"
      >
        <span>Show {limit}</span>
        <ChevronDown size={14} className={`text-slate-600 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 bg-white rounded-2xl border border-slate-100 shadow-[0_10px_40px_rgba(15,23,42,0.12)] py-1.5 min-w-[130px] overflow-hidden animate-entrance">
          {[5, 10, 20, 50].map((opt) => {
            const isSelected = opt === limit;
            return (
              <button
                key={opt}
                onClick={() => {
                  onLimitChange(opt);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between px-5 py-2.5 text-xs font-bold transition-all cursor-pointer bg-transparent border-none text-left ${
                  isSelected 
                    ? 'bg-amber-50/60 text-slate-900' 
                    : 'text-slate-650 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <span>Show {opt}</span>
                {isSelected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 ml-2" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ── Main component ────────────────────────────────────────────────────────────
const RecruitorCandidate = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') || '';

  const [candidates, setCandidates]               = useState([]);
  const [loading, setLoading]                     = useState(true);
  const [searchTerm, setSearchTerm]               = useState(urlSearch);
  const [filterStatus, setFilterStatus]           = useState('All');
  const [selectedCandidate, setSelectedCandidate] = useState(null);

  const [currentPage, setCurrentPage]             = useState(1);
  const [cvPreviewUrl, setCvPreviewUrl]           = useState(null);
  const [showCvPreview, setShowCvPreview]         = useState(false);
  const [previewCvFilename, setPreviewCvFilename] = useState('');
  const [itemsPerPage, setItemsPerPage]           = useState(10);

  const handleOpenCvPreview = (url, name) => {
    setCvPreviewUrl(url);
    setPreviewCvFilename(`${name || 'Candidate'}'s CV`);
    setShowCvPreview(true);
  };

  // Fetch applications from backend
  const fetchApplications = async () => {
    setLoading(true);
    try {
      const data = await getRecruiterApplicationsService();
      setCandidates(data || []);
    } catch (err) {
      console.error("Error loading recruiter applications:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  useEffect(() => {
    setSearchTerm(urlSearch);
  }, [urlSearch]);

  const handleSearchChange = (val) => {
    setSearchTerm(val);
    if (val) {
      setSearchParams({ search: val });
    } else {
      setSearchParams({});
    }
    setCurrentPage(1);
  };

  // Open modal
  const openModal = (c) => {
    setSelectedCandidate(c);
  };

  // Inline table status change
  const handleInlineStatus = async (id, newStatus) => {
    try {
      await updateApplicationStatusService(id, newStatus);
      setCandidates((prev) => prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c)));
      if (selectedCandidate?.id === id) {
        setSelectedCandidate((prev) => ({ ...prev, status: newStatus }));
      }
    } catch (err) {
      console.error("Error updating candidate status inline:", err);
      alert(err.message || "Failed to update candidate status.");
    }
  };

  // Filtering logic: search + status tab
  const filtered = candidates.filter((c) => {
    const matchSearch =
      (c.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.job?.title || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = filterStatus === 'All' || c.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const paginated  = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const totalCount = candidates.length;

  const stats = [
    { title: 'Total Candidates', value: totalCount,                                               icon: <Users         className="h-5 w-5 text-slate-800 dark:text-white" /> },
    { title: 'Under Review',     value: candidates.filter((c) => c.status === 'Under Review').length, icon: <Mail          className="h-5 w-5 text-slate-800 dark:text-white" /> },
    { title: 'Shortlisted',      value: candidates.filter((c) => c.status === 'Shortlisted').length, icon: <Briefcase     className="h-5 w-5 text-slate-800 dark:text-white" /> },
    { title: 'Rejected',         value: candidates.filter((c) => c.status === 'Rejected').length,    icon: <UserMinus     className="h-5 w-5 text-slate-800 dark:text-white" /> },
  ];

  // Reset page when filter/search changes
  const handleFilterChange = (status) => {
    setFilterStatus(status);
    setCurrentPage(1);
  };

  return (
    <div className="h-full overflow-y-auto instructor-scroll flex flex-col gap-6 pb-6 w-full max-w-full font-sans">

      {/* ── Header Banner ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight font-jakarta">Candidates</h1>
          <p className="text-xs text-slate-800 dark:text-slate-350 font-semibold mt-1">Review and manage applicants for your job postings.</p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      {/* ── Stats Cards ─────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-2">
        {stats.map((stat, index) => (
          <div
            key={index}
            className="bg-white rounded-2xl shadow-md hover:shadow-lg border border-slate-100/85 p-5 flex flex-col justify-between h-[120px] hover:-translate-y-0.5 transition-all duration-300"
          >
            <div className="flex items-center gap-2.5">
              {stat.icon}
              <span className="text-[10px] sm:text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider leading-none font-jakarta">{stat.title}</span>
            </div>
            <div className="flex items-center justify-center mt-2 flex-1">
              <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-none font-inter">
                <AnimatedCounter value={stat.value} />
              </h3>
            </div>
          </div>
        ))}
      </div>



      {/* ── Search + Filter Dropdown ──────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-64 flex-shrink-0">
          <Search className="absolute left-4 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search candidates..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="bg-white border border-slate-200/85 text-slate-800 text-xs rounded-full pl-10 pr-4 py-2.5 w-full focus:outline-none focus:border-amber-300 focus:ring-2 focus:ring-amber-100 transition-all font-semibold shadow-sm"
          />
        </div>

        {/* Status filter dropdown */}
        <StatusFilterDropdown
          filterStatus={filterStatus}
          onFilterChange={handleFilterChange}
          candidates={candidates}
          totalCount={totalCount}
        />

        {/* Limit Dropdown */}
        <LimitDropdown limit={itemsPerPage} onLimitChange={(val) => { setItemsPerPage(val); setCurrentPage(1); }} />
      </div>

      {/* ── Candidates Table ─────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden w-full mt-2">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-4 px-6">Name</th>
                <th className="py-4 px-6">Email</th>
                <th className="py-4 px-6">Applied For</th>
                <th className="py-4 px-6">Applied Date</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-16 text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                      <span className="font-bold text-slate-500 mt-1">Loading candidates...</span>
                    </div>
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-16 text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Users size={28} className="text-slate-300 stroke-[1.5]" />
                      <span className="font-bold text-slate-500">No candidates found</span>
                      <span className="text-[10px] text-slate-400">
                        {filterStatus !== 'All'
                          ? `No candidates with status "${filterStatus}".`
                          : 'Applicants will appear here once they apply to your jobs.'}
                      </span>
                      {filterStatus !== 'All' && (
                        <button
                          onClick={() => handleFilterChange('All')}
                          className="mt-1 text-[10px] font-bold text-amber-600 underline cursor-pointer bg-transparent border-none"
                        >
                          Clear filter
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginated.map((c, idx) => {
                  const nameToUse = c.fullName || 'Anonymous';
                  const initials = nameToUse.split(' ').map((w) => w[0]).join('').substring(0, 2).toUpperCase();
                  const date     = c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A';
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center border border-teal-100 text-teal-600 shrink-0 font-bold text-[11px]">
                            {initials}
                          </div>
                          <span className="font-bold text-slate-800">{nameToUse}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-500 font-normal">{c.email}</td>
                      <td className="py-4 px-6 text-slate-700 font-semibold">{c.job?.title || 'Unknown Role'}</td>
                      <td className="py-4 px-6 text-slate-500">{date}</td>
                      <td className="py-4 px-6">
                        <StatusDropdown
                          status={c.status}
                          onChange={(newStatus) => handleInlineStatus(c.id, newStatus)}
                          openUpwards={idx >= paginated.length - 2}
                        />
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenCvPreview(c.cvUrl, c.fullName)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl font-bold transition duration-200 text-[10px] cursor-pointer shadow-sm"
                            title="Preview CV"
                          >
                            <FileText size={11} className="shrink-0 text-slate-500" />
                            CV
                          </button>
                          <button
                            onClick={() => openModal(c)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-black hover:bg-slate-800 text-white font-bold rounded-xl transition duration-200 text-[10px] cursor-pointer shadow-sm"
                          >
                            <Eye size={11} className="shrink-0" />
                            View
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table footer — pagination */}
        <div className="flex justify-between items-center px-6 py-4 border-t border-slate-100 bg-slate-50/30 text-xs rounded-b-xl">
          <span className="text-slate-500 font-semibold">
            {filtered.length === 0
              ? 'Showing 0 to 0 of 0 entries'
              : `Showing ${(currentPage - 1) * itemsPerPage + 1} to ${Math.min(currentPage * itemsPerPage, filtered.length)} of ${filtered.length} entries`}
            {filterStatus !== 'All' && (
              <span className="ml-1.5 text-amber-600">(filtered)</span>
            )}
          </span>
          <div className="flex items-center gap-1 font-semibold">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              className={`w-8 h-8 flex items-center justify-center transition-colors duration-150 ${currentPage === 1 ? 'text-slate-300 cursor-not-allowed' : 'text-slate-500 hover:text-slate-900 cursor-pointer hover:bg-slate-100/50 rounded-lg'}`}
            >
              <ChevronLeft size={16} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setCurrentPage(p)}
                className={`w-8 h-8 flex items-center justify-center text-[11px] font-bold rounded-lg transition-all duration-150 ${currentPage === p ? 'bg-slate-950 text-white shadow-sm cursor-default' : 'text-slate-500 hover:text-slate-900 cursor-pointer hover:bg-slate-100/50'}`}
              >
                {p}
              </button>
            ))}
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              className={`w-8 h-8 flex items-center justify-center transition-colors duration-150 ${currentPage === totalPages ? 'text-slate-300 cursor-not-allowed' : 'text-slate-500 hover:text-slate-900 cursor-pointer hover:bg-slate-100/50 rounded-lg'}`}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Candidate Detail Modal ────────────────────────────────────────────── */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100">

            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-800 tracking-wide font-jakarta uppercase">Candidate Details</h2>
              <button onClick={() => setSelectedCandidate(null)} className="text-slate-400 hover:text-slate-600 duration-200 cursor-pointer bg-transparent border-none">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs font-semibold text-slate-700">
              {[
                ['Name',         selectedCandidate.fullName || 'Anonymous'],
                ['Email',        selectedCandidate.email],
                ['Phone',        selectedCandidate.phone || 'N/A'],
                ['Applied For',  selectedCandidate.job?.title || 'Unknown Role'],
                ['Applied Date', selectedCandidate.createdAt ? new Date(selectedCandidate.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-3 gap-2 border-b border-slate-50 pb-2.5">
                  <span className="text-slate-500">{label}</span>
                  <span className="col-span-2 text-slate-900 font-bold">: {value}</span>
                </div>
              ))}

              {/* Download CV PDF link */}
              <div className="grid grid-cols-3 gap-2 border-b border-slate-50 pb-2.5 items-center">
                <span className="text-slate-500">CV Document</span>
                <span className="col-span-2 text-slate-900 font-bold flex items-center gap-1.5">
                  : 
                  <button
                    onClick={() => handleOpenCvPreview(selectedCandidate.cvUrl, selectedCandidate.fullName)}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl transition duration-200 text-[10px] cursor-pointer shadow-sm"
                  >
                    <FileText size={11} className="shrink-0 text-slate-500" />
                    Preview CV
                  </button>
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100">
              <button
                onClick={() => setSelectedCandidate(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-lg duration-200 text-xs cursor-pointer bg-transparent w-full sm:w-auto"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}
      {/* CV FULL PREVIEW MODAL */}
      {showCvPreview && cvPreviewUrl && typeof document !== 'undefined' && createPortal(
        <div 
          onClick={() => { setShowCvPreview(false); setCvPreviewUrl(null); }}
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-200 cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[24px] shadow-2xl w-full max-w-3xl flex flex-col overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-200 cursor-default"
            style={{ height: '90vh' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-8 py-5 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-3">
                <span className="text-xl">📄</span>
                <div>
                  <p className="text-sm font-bold text-slate-800 truncate max-w-[220px] sm:max-w-[360px]">{previewCvFilename}</p>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">PDF Document</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowCvPreview(false);
                  setCvPreviewUrl(null);
                }}
                className="w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors flex items-center justify-center cursor-pointer border-none"
              >
                <X size={16} />
              </button>
            </div>
            {/* Body */}
            {cvPreviewUrl.includes('/raw/upload/') ? (
              <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center text-amber-500 mb-4 border border-amber-100">
                  <FileText size={28} />
                </div>
                <h3 className="text-sm font-bold text-slate-800 mb-1">Legacy Format Document</h3>
                <p className="text-xs text-slate-500 max-w-sm mb-6 font-medium">
                  This CV was uploaded in an older format and cannot be previewed inline. You can download or open it directly in a new tab.
                </p>
                <a
                  href={cvPreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs transition duration-200 shadow-sm shadow-amber-250 cursor-pointer text-center no-underline"
                >
                  <FileText size={14} />
                  Open / Download CV
                </a>
              </div>
            ) : (
              <iframe
                src={cvPreviewUrl}
                title="CV Full Preview"
                className="flex-1 w-full bg-slate-50"
                style={{ border: 'none' }}
              />
            )}
            {/* Footer */}
            <div className="flex justify-end px-8 py-5 border-t border-slate-100 bg-slate-50/50 shrink-0">
              <button
                onClick={() => {
                  setShowCvPreview(false);
                  setCvPreviewUrl(null);
                }}
                className="px-6 py-2.5 bg-black hover:bg-slate-800 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer border-none shadow-md"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default RecruitorCandidate;
