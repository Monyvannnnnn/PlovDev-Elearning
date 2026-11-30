import React, { useState, useEffect, useRef } from 'react';
import { 
    Briefcase, 
    Trash2, 
    X, 
    ChevronLeft, 
    ChevronRight, 
    Clock, 
    CheckCircle, 
    XCircle,
    Eye,
    Edit2,
    Building,
    MapPin,
    DollarSign,
    Award,
    Mail,
    Search,
    Users,
    ChevronDown
} from 'lucide-react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { getRecruiterJobsService, deleteJobService } from '../../services/Job.service';
import { IoTimeOutline } from 'react-icons/io5';

// ── Animated counter (same as Admin pages) ─────────────────────────────────────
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

// ── Status badge helper ────────────────────────────────────────────────────────
const StatusBadge = ({ status, reason, isExpired }) => {
    if (isExpired)
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-50 text-slate-500 border border-slate-200 text-[10px] font-semibold whitespace-nowrap">Expired</span>;
    if (status === 'published' || status === 'Active')
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-50 text-green-600 border border-green-100 text-[10px] font-semibold whitespace-nowrap">Active</span>;
    if (status === 'pending review' || status === 'Pending')
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-50 text-amber-500 border border-yellow-100 text-[10px] font-semibold whitespace-nowrap">Pending Review</span>;
    if (status === 'rejected' || status === 'Rejected') {
        if (reason && (reason.startsWith("Change Request:") || reason.startsWith("Change Request: "))) {
            return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-100 text-[10px] font-semibold whitespace-nowrap">Request Change</span>;
        }
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-500 border border-red-100 text-[10px] font-semibold whitespace-nowrap">Rejected</span>;
    }
    if (status === 'draft' || status === 'Draft')
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-50 text-slate-500 border border-slate-200 text-[10px] font-semibold whitespace-nowrap">Draft</span>;
    return <span className="inline-flex px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-semibold whitespace-nowrap">{status}</span>;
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

const RecruitorMyJob = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();

    const tabs = [
        { key: 'all', label: 'All Jobs' },
        { key: 'active', label: 'Active' },
        { key: 'pending', label: 'Pending' },
        { key: 'changes', label: 'Request Change' },
        { key: 'rejected', label: 'Rejected' },
        { key: 'expired', label: 'Expired' },
        { key: 'draft', label: 'Draft' }
    ];

    const activeTab = searchParams.get('tab') || 'all';
    const [searchTerm, setSearchTerm] = useState('');
    const [toast, setToast] = useState(location.state?.toastMessage || '');

    useEffect(() => {
        if (location.state?.toastMessage) {
            setToast(location.state.toastMessage);
            // Clear location state so the message doesn't persist on refresh
            window.history.replaceState({}, document.title);
            const timer = setTimeout(() => setToast(''), 4000);
            return () => clearTimeout(timer);
        }
    }, [location.state]);

    const [jobs, setJobs] = useState([]);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [selectedJobForPreview, setSelectedJobForPreview] = useState(null);

    const getCount = (tabKey) => {
        if (tabKey === 'all') return jobs.length;
        if (tabKey === 'active') return jobs.filter((j) => {
            const s = j.status ? j.status.toLowerCase() : '';
            const isExpired = j.expires_at && new Date(j.expires_at) < new Date();
            return (s === 'published' || s === 'active') && !isExpired;
        }).length;
        if (tabKey === 'pending') return jobs.filter((j) => {
            const s = j.status ? j.status.toLowerCase() : '';
            const isExpired = j.expires_at && new Date(j.expires_at) < new Date();
            return (s === 'pending review' || s === 'pending') && !isExpired;
        }).length;
        if (tabKey === 'changes') return jobs.filter((j) => {
            const s = j.status ? j.status.toLowerCase() : '';
            const r = j.rejected_reason || '';
            return s === 'rejected' && (r.startsWith("Change Request:") || r.startsWith("Change Request: "));
        }).length;
        if (tabKey === 'rejected') return jobs.filter((j) => {
            const s = j.status ? j.status.toLowerCase() : '';
            const r = j.rejected_reason || '';
            return s === 'rejected' && !(r.startsWith("Change Request:") || r.startsWith("Change Request: "));
        }).length;
        if (tabKey === 'expired') return jobs.filter((j) => {
            return j.expires_at && new Date(j.expires_at) < new Date();
        }).length;
        if (tabKey === 'draft') return jobs.filter((j) => {
            const s = j.status ? j.status.toLowerCase() : '';
            return s === 'draft';
        }).length;
        return 0;
    };

    const handleEditClick = (job) => {
        navigate('/recruiter/createjob', { state: { jobToEdit: job } });
    };

    const fetchJobs = async () => {
        try {
            const data = await getRecruiterJobsService();
            setJobs(data);
        } catch (err) { /* TODO */ }
    };

    useEffect(() => {
        fetchJobs();
    }, []);

    const handleDelete = (job) => setDeleteTarget(job);
 
    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            await deleteJobService(deleteTarget.id);
            const updated = jobs.filter((j) => j.id !== deleteTarget.id);
            setJobs(updated);
            setDeleteTarget(null);
        } catch (err) {
            alert(err.message || 'Failed to delete job listing.');
        }
    };

    // Search + Tab filter
    const filtered = jobs.filter((j) => {
        const titleMatch = j.title ? j.title.toLowerCase().includes(searchTerm.toLowerCase()) : false;
        const companyMatch = j.company_name ? j.company_name.toLowerCase().includes(searchTerm.toLowerCase()) : false;
        const typeMatch = (j.emp_type || j.type) ? (j.emp_type || j.type).toLowerCase().includes(searchTerm.toLowerCase()) : false;
        
        const matchSearch = titleMatch || companyMatch || typeMatch;

        const statusClean = j.status ? j.status.toLowerCase() : '';
        const isExpired = j.expires_at && new Date(j.expires_at) < new Date();
        const r = j.rejected_reason || '';

        let matchStatus = true;
        if (activeTab === 'active') matchStatus = (statusClean === 'published' || statusClean === 'active') && !isExpired;
        else if (activeTab === 'pending') matchStatus = (statusClean === 'pending review' || statusClean === 'pending') && !isExpired;
        else if (activeTab === 'changes') matchStatus = statusClean === 'rejected' && (r.startsWith("Change Request:") || r.startsWith("Change Request: "));
        else if (activeTab === 'rejected') matchStatus = statusClean === 'rejected' && !(r.startsWith("Change Request:") || r.startsWith("Change Request: "));
        else if (activeTab === 'expired') matchStatus = isExpired;
        else if (activeTab === 'draft') matchStatus = statusClean === 'draft';

        return matchSearch && matchStatus;
    });

    // Pagination
    const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
    const paginated = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const stats = [
        { title: 'Total Jobs', value: jobs.length, icon: <Briefcase className="h-5 w-5 text-slate-800 dark:text-white" /> },
        { title: 'Active Jobs', value: jobs.filter((j) => {
            const s = j.status ? j.status.toLowerCase() : '';
            const isExpired = j.expires_at && new Date(j.expires_at) < new Date();
            return (s === 'published' || s === 'active') && !isExpired;
        }).length, icon: <CheckCircle className="h-5 w-5 text-slate-800 dark:text-white" /> },
        { title: 'Pending Review', value: jobs.filter((j) => {
            const s = j.status ? j.status.toLowerCase() : '';
            const isExpired = j.expires_at && new Date(j.expires_at) < new Date();
            return (s === 'pending review' || s === 'pending') && !isExpired;
        }).length, icon: <Clock className="h-5 w-5 text-slate-800 dark:text-white" /> },
        { title: 'Expired Jobs', value: jobs.filter((j) => {
            return j.expires_at && new Date(j.expires_at) < new Date();
        }).length, icon: <XCircle className="h-5 w-5 text-slate-800 dark:text-white" /> },
    ];

    return (
        <div className="h-full overflow-y-auto instructor-scroll flex flex-col gap-6 pb-6 w-full max-w-full font-sans">
            {toast && (
                <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-sm font-semibold px-5 py-2.5 rounded-full shadow-lg z-50 animate-bounce-in">
                    {toast}
                </div>
            )}

            {/* ── Header Banner (Matches Admin Welcome Banner, removed Post New Job) ────────────────── */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-slate-955 dark:text-white tracking-tight font-jakarta">My Jobs</h1>
                    <p className="text-xs text-slate-800 dark:text-slate-350 font-semibold mt-1">Review and manage your job listings on PlovDev.</p>
                </div>
                <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
            </div>

            {/* ── Stats Cards (Matches Admin Stats Grid) ──────────────────────────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-2">
                {stats.map((stat, index) => (
                    <div 
                        key={index} 
                        className="bg-white rounded-2xl shadow-md hover:shadow-lg border border-slate-100/85 p-5 flex flex-col justify-between h-[120px] hover:-translate-y-0.5 transition-all duration-300"
                    >
                        {/* Top row: Icon & Title */}
                        <div className="flex items-center gap-2.5">
                            {stat.icon}
                            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider leading-none font-jakarta">{stat.title}</span>
                        </div>
                        
                        {/* Centered Big Value below */}
                        <div className="flex items-center justify-center mt-2 flex-1">
                            <h3 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-none font-inter">
                                <AnimatedCounter value={stat.value} />
                            </h3>
                        </div>
                    </div>
                ))}
            </div>

            {/* Tabs Row */}
            <div className="border-b border-slate-200 dark:border-white/10 mb-5 mt-6 w-full">
                <div className="flex flex-row overflow-x-auto scrollbar-none flex-nowrap gap-6 pb-2 -mb-px">
                    {tabs.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => { setSearchParams({ tab: tab.key }); setCurrentPage(1); }}
                            className={`text-xs font-bold border-b-2 pb-2 transition-all cursor-pointer bg-transparent border-none shrink-0 whitespace-nowrap ${
                                activeTab === tab.key
                                    ? "border-amber-500 text-amber-600 font-extrabold"
                                    : "border-transparent text-slate-400 hover:text-slate-600"
                            }`}
                        >
                            {tab.label} ({getCount(tab.key)})
                        </button>
                    ))}
                </div>
            </div>

            {/* Controls Row */}
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 mb-4">
                {/* Search Box */}
                <div className="relative w-full sm:w-64">
                    <Search className="absolute left-4 top-2.5 h-4 w-4 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search jobs..."
                        value={searchTerm}
                        onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                        className="bg-white border border-slate-200/85 text-slate-800 text-xs rounded-full pl-10 pr-4 py-2.5 w-full focus:outline-none focus:border-amber-300 focus:ring-2 focus:ring-amber-100 transition-all font-semibold shadow-sm"
                    />
                </div>

                {/* Limit Dropdown */}
                <div className="flex items-center justify-end">
                    <LimitDropdown limit={itemsPerPage} onLimitChange={(val) => { setItemsPerPage(val); setCurrentPage(1); }} />
                </div>
            </div>

            {/* ── Table (Matches Admin Table design) ─────────────────────────────────────── */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden w-full mt-2">
                <div className="overflow-x-auto w-full">
                    <table className="w-full text-left border-collapse min-w-[800px]">
                        <thead>
                            <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                <th className="py-4 px-6">Job Title</th>
                                <th className="py-4 px-6">Logo</th>
                                <th className="py-4 px-6">Company</th>
                                <th className="py-4 px-6">Type</th>
                                <th className="py-4 px-6">Posted Date</th>
                                <th className="py-4 px-6">Status</th>
                                <th className="py-4 px-6 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                            {paginated.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="text-center py-16 text-slate-400">
                                        <div className="flex flex-col items-center justify-center gap-2">
                                            <Briefcase size={28} className="text-slate-300 stroke-[1.5]" />
                                            <span className="font-bold text-slate-500">No jobs found</span>
                                            <span className="text-[10px] text-slate-400">
                                                {searchTerm 
                                                    ? `No jobs match "${searchTerm}".`
                                                    : activeTab === 'all' 
                                                        ? 'Create a job listing via Create Job tab.' 
                                                        : `No ${activeTab} jobs to display.`
                                                }
                                            </span>
                                            {searchTerm && (
                                                <button
                                                    onClick={() => { setSearchTerm(''); setCurrentPage(1); }}
                                                    className="mt-1 text-[10px] font-bold text-amber-600 underline cursor-pointer bg-transparent border-none"
                                                >
                                                    Clear search
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                paginated.map((job) => {
                                    const code = job.company_name
                                        ? job.company_name.split(' ').map((w) => w[0]).join('').substring(0, 2).toUpperCase()
                                        : 'JB';
                                    const date = job.createdAt || job.date
                                        ? new Date(job.createdAt || job.date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
                                        : '—';
                                    const isExpired = job.expires_at && new Date(job.expires_at) < new Date();
                                    return (
                                        <tr key={job.id} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="py-4 px-6 font-bold text-slate-800">{job.title}</td>
                                            <td className="py-4 px-6">
                                                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 text-slate-600 shrink-0 font-bold text-[11px] overflow-hidden shadow-inner animate-entrance">
                                                    {job.company_logo ? (
                                                        <img src={job.company_logo} alt="" className="w-full h-full object-cover" />
                                                    ) : (
                                                        code
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 text-slate-500">{job.company_name}</td>
                                            <td className="py-4 px-6 text-slate-500 whitespace-nowrap">
                                                <span className="bg-amber-50 border border-amber-200 text-amber-600 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap">
                                                    {job.emp_type || job.type}
                                                </span>
                                            </td>
                                            <td className="py-4 px-6 text-slate-500">{date}</td>
                                            <td className="py-4 px-6"><StatusBadge status={job.status} reason={job.rejected_reason} isExpired={isExpired} /></td>
                                            <td className="py-4 px-6 text-right">
                                                <div className="flex justify-end items-center gap-2">
                                                    {!isExpired && job.status !== 'published' && job.status !== 'Active' && job.status !== 'active' && (
                                                        <button 
                                                            onClick={() => handleEditClick(job)}
                                                            className="p-1.5 border border-slate-200 rounded hover:bg-slate-100 text-slate-555 transition-colors cursor-pointer" 
                                                            title="Edit posting"
                                                        >
                                                            <Edit2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    )}
                                                    <button 
                                                        onClick={() => setSelectedJobForPreview(job)}
                                                        className="p-1.5 border border-slate-200 rounded hover:bg-slate-100 text-slate-550 transition-colors cursor-pointer" 
                                                        title="View details"
                                                    >
                                                        <Eye className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(job)}
                                                        className="p-1.5 border border-red-200 rounded hover:bg-red-50 text-red-500 transition-colors cursor-pointer" 
                                                        title="Delete posting"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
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

                {/* Table Footer — pagination */}
                <div className="flex justify-between items-center px-6 py-4 border-t border-slate-100 bg-slate-50/30 text-xs rounded-b-xl">
                    <span className="text-slate-500 font-semibold">
                        {filtered.length === 0
                            ? 'Showing 0 to 0 of 0 entries'
                            : `Showing ${(currentPage - 1) * itemsPerPage + 1} to ${Math.min(currentPage * itemsPerPage, filtered.length)} of ${filtered.length} entries`}
                        {(activeTab !== 'all' || searchTerm) && (
                            <span className="ml-1.5 text-amber-600 font-bold">(filtered)</span>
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

            {/* ── Delete Confirmation Modal ──────────────────────────────────────── */}
            {deleteTarget && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setDeleteTarget(null)} />
                    <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
                        <div className="text-center space-y-4">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
                                <Trash2 className="w-6 h-6" />
                            </div>
                            <div className="space-y-1.5">
                                <h3 className="text-lg font-bold text-slate-900">Delete Job?</h3>
                                <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                                    Are you sure you want to delete <span className="font-bold text-slate-800">{deleteTarget.title}</span>? This action cannot be undone.
                                </p>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    onClick={() => setDeleteTarget(null)}
                                    className="flex-1 rounded-full border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmDelete}
                                    className="flex-1 rounded-full bg-red-500 hover:bg-red-600 py-2.5 text-xs font-bold text-white shadow-md shadow-red-200 cursor-pointer border-none transition-colors"
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {/* JOB PREVIEW MODAL */}
            {selectedJobForPreview && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{backdropFilter: 'blur(3px)', backgroundColor: 'rgba(15,23,42,0.4)'}}>
                    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 w-full max-w-2xl rounded-3xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden transition-all">
                        {/* Modal Header */}
                        <div className="px-8 py-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                            <h3 className="text-xs font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest font-jakarta">Role Overview</h3>
                            <button 
                                type="button"
                                onClick={() => setSelectedJobForPreview(null)}
                                className="w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-750 dark:hover:text-slate-200 transition-colors border-none flex items-center justify-center cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Modal Body (Scrollable) */}
                        <div className="p-8 overflow-y-auto space-y-6">
                            {/* Job Card Header Preview */}
                            <div className="flex items-start gap-4">
                                <div className="w-20 h-20 rounded-2xl border border-slate-200 dark:border-slate-805 bg-slate-50 dark:bg-slate-955 flex items-center justify-center overflow-hidden shrink-0 shadow-md">
                                    {selectedJobForPreview.company_logo ? (
                                        <img src={selectedJobForPreview.company_logo} alt="Company Logo" className="w-full h-full object-cover" />
                                    ) : (
                                        <Building className="w-8 h-8 text-slate-400" />
                                    )}
                                </div>
                                <div>
                                    <h4 className="text-2xl font-black text-slate-900 dark:text-white font-jakarta tracking-tight leading-tight break-all break-words">
                                        {selectedJobForPreview.title || ''}
                                    </h4>
                                    <div className="flex items-center gap-2 mt-2 font-jakarta">
                                        {selectedJobForPreview.company_name && (
                                            <span className="text-sm font-bold text-slate-550 dark:text-slate-400 break-all break-words">{selectedJobForPreview.company_name}</span>
                                        )}
                                        {selectedJobForPreview.company_name && (selectedJobForPreview.emp_type || selectedJobForPreview.type) && (
                                            <span className="text-slate-300 dark:text-slate-700">•</span>
                                        )}
                                        {(selectedJobForPreview.emp_type || selectedJobForPreview.type) && (
                                            <span className="bg-amber-50 dark:bg-amber-955/35 border border-amber-205 dark:border-amber-900/60 text-amber-600 dark:text-amber-400 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest">
                                                {selectedJobForPreview.emp_type || selectedJobForPreview.type}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Grid Details */}
                            {(selectedJobForPreview.experience || selectedJobForPreview.location || selectedJobForPreview.salary_min || selectedJobForPreview.salary_max || selectedJobForPreview.open_positions) && (
                                <div className="bg-slate-50/50 dark:bg-slate-955/20 border border-slate-100 dark:border-slate-805 rounded-3xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    {/* Experience */}
                                    {selectedJobForPreview.experience && (
                                        <div className="flex items-center gap-3.5">
                                            <div className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 flex items-center justify-center text-slate-400 shrink-0 shadow-sm">
                                                <Briefcase className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-[9px] font-extrabold text-slate-400 dark:text-slate-550 uppercase tracking-widest font-jakarta">Experience Level</p>
                                                <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mt-0.5 break-all break-words">{selectedJobForPreview.experience}</p>
                                            </div>
                                        </div>
                                    )}
                                    {/* Location */}
                                    {selectedJobForPreview.location && (
                                        <div className="flex items-center gap-3.5">
                                            <div className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 flex items-center justify-center text-slate-400 shrink-0 shadow-sm">
                                                <MapPin className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-[9px] font-extrabold text-slate-400 dark:text-slate-550 uppercase tracking-widest font-jakarta">Location</p>
                                                <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mt-0.5 break-all break-words">{selectedJobForPreview.location}</p>
                                            </div>
                                        </div>
                                    )}
                                    {/* Salary */}
                                    {(selectedJobForPreview.salary_min || selectedJobForPreview.salary_max) && (
                                        <div className="flex items-center gap-3.5">
                                            <div className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 flex items-center justify-center text-slate-450 shrink-0 shadow-sm">
                                                <DollarSign className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-[9px] font-extrabold text-slate-400 dark:text-slate-555 uppercase tracking-widest font-jakarta">Monthly Salary</p>
                                                <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mt-0.5 break-all break-words">
                                                    {`$${Number(selectedJobForPreview.salary_min || 0).toLocaleString()} - $${Number(selectedJobForPreview.salary_max || 0).toLocaleString()}`}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                    {/* Vacancy */}
                                    {selectedJobForPreview.open_positions && (
                                        <div className="flex items-center gap-3.5">
                                            <div className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 flex items-center justify-center text-slate-400 shrink-0 shadow-sm">
                                                <Users className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-[9px] font-extrabold text-slate-400 dark:text-slate-550 uppercase tracking-widest font-jakarta">Open Positions</p>
                                                <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                                                    {`${selectedJobForPreview.open_positions} ${selectedJobForPreview.open_positions > 1 ? 'vacancies' : 'vacancy'}`}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Required skills list */}
                            {selectedJobForPreview.skills && (Array.isArray(selectedJobForPreview.skills) ? selectedJobForPreview.skills : (typeof selectedJobForPreview.skills === 'string' ? JSON.parse(selectedJobForPreview.skills) : [])).length > 0 && (
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-555 uppercase tracking-widest font-jakarta mb-3 flex items-center gap-1.5">
                                        <Award className="w-4 h-4 text-slate-400 shrink-0" />
                                        <span>Required Skills</span>
                                    </p>
                                    <div className="flex flex-wrap gap-2.5">
                                        {(Array.isArray(selectedJobForPreview.skills) ? selectedJobForPreview.skills : (typeof selectedJobForPreview.skills === 'string' ? JSON.parse(selectedJobForPreview.skills) : [])).map((skill, idx) => (
                                            <span key={idx} className="bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-850 border border-slate-200 dark:border-slate-805 text-slate-700 dark:text-slate-355 text-xs font-bold py-2 px-4 rounded-xl font-jakarta transition-colors shadow-sm break-all break-words">
                                                {skill}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Job Description */}
                            {selectedJobForPreview.description && (
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-555 uppercase tracking-widest font-jakarta mb-3 flex items-center gap-1.5">
                                        <Briefcase className="w-4 h-4 text-slate-400 shrink-0" />
                                        <span>Job Description</span>
                                    </p>
                                    <div className="p-6 bg-white dark:bg-slate-900/40 border border-slate-200/60 dark:border-slate-805 rounded-2xl shadow-sm">
                                        <p className="text-sm font-medium text-slate-655 dark:text-slate-355 leading-relaxed font-inter whitespace-pre-wrap break-all break-words">
                                            {selectedJobForPreview.description}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Apply/Contact details */}
                            {selectedJobForPreview.contact_email && (
                                <div className="bg-slate-50/50 dark:bg-slate-955/20 border border-slate-100 dark:border-slate-850 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                                        <Mail className="w-4.5 h-4.5 text-slate-400 shrink-0" />
                                        <span>Questions about the role? Email HR directly:</span>
                                    </div>
                                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-450 font-inter break-all break-words">
                                        {selectedJobForPreview.contact_email}
                                    </span>
                                </div>
                            )}

                            {/* Expire / Deadline */}
                            {selectedJobForPreview.expires_at && (() => {
                                const exp = new Date(selectedJobForPreview.expires_at);
                                const isExpired = exp < new Date();
                                return (
                                    <div className={`flex items-center gap-3 p-4 rounded-xl border ${
                                        isExpired
                                            ? 'bg-red-50/60 border-red-100 dark:bg-red-950/20 dark:border-red-900/40'
                                            : 'bg-amber-50/60 border-amber-100 dark:bg-amber-950/20 dark:border-amber-900/40'
                                    }`}>
                                        <IoTimeOutline className={`text-lg shrink-0 ${isExpired ? 'text-red-400' : 'text-amber-500'}`} />
                                        <div>
                                            <p className="text-[9px] font-extrabold uppercase tracking-widest font-jakarta text-slate-400">
                                                {isExpired ? 'Expired On' : 'Application Deadline'}
                                            </p>
                                            <p className={`text-sm font-extrabold font-jakarta mt-0.5 ${isExpired ? 'text-red-500' : 'text-amber-600'}`}>
                                                {exp.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                                            </p>
                                        </div>
                                        {isExpired && (
                                            <span className="ml-auto text-[10px] font-extrabold font-jakarta px-2.5 py-1 rounded-full bg-red-100 text-red-500 uppercase tracking-wide">
                                                Expired
                                            </span>
                                        )}
                                    </div>
                                );
                            })()}
                        </div>

                        {/* Modal Footer */}
                        <div className="px-8 py-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-955/20 flex justify-end gap-3 shrink-0">
                            <button 
                                type="button"
                                onClick={() => setSelectedJobForPreview(null)}
                                className="py-2.5 px-6 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-bold text-sm rounded-xl transition-colors cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RecruitorMyJob;
