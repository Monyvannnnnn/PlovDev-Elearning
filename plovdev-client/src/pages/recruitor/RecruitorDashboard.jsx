import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Briefcase, 
  Users, 
  UserCheck, 
  Lock, 
  ArrowRight,
  TrendingUp,
  Calendar,
  Eye,
  Edit2,
  X,
  CheckCircle,
  Building,
  MapPin,
  DollarSign,
  Award,
  Mail,
  Trash2
} from 'lucide-react';
import { getRecruiterJobsService, getRecruiterApplicationsService, deleteJobService } from '../../services/Job.service';
import { IoTimeOutline } from 'react-icons/io5';
import { useAuth } from '../../hooks/useAuth';

// ── Animated Counter ────────────────────────────────────────────────────────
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

const RecruitorDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  
  // Setup completion state
  const [isSetupCompleted, setIsSetupCompleted] = useState(false);
  const [jobs, setJobs] = useState([]);

  // Job Posting & Survey states
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [showSurvey, setShowSurvey] = useState(false);
  const [newJob, setNewJob] = useState({ title: '', department: 'Engineering', type: 'Full-Time' });
  const [surveyReason, setSurveyReason] = useState('');
  const [otherReasonText, setOtherReasonText] = useState('');
  const [selectedJobForPreview, setSelectedJobForPreview] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleEditClick = (job) => {
    navigate('/recruiter/createjob', { state: { jobToEdit: job } });
  };

  const handleDelete = (job) => setDeleteTarget(job);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteJobService(deleteTarget.id);
      setJobs(jobs.filter(j => j.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      alert(err.message || 'Failed to delete job listing.');
    }
  };

  const [candidates, setCandidates] = useState([]);

  const fetchJobs = async () => {
    try {
      const data = await getRecruiterJobsService();
      setJobs(data);
    } catch (err) { /* TODO */ }
  };

  const fetchCandidates = async () => {
    try {
      const data = await getRecruiterApplicationsService();
      setCandidates(data);
    } catch (err) { /* TODO */ }
  };

  useEffect(() => {
    if (!user) return;
    const isCompleted = localStorage.getItem(`recruiter_setup_completed_${user.id}`) === 'true' || user.userProfile?.recruiter_setup_completed === true;
    setIsSetupCompleted(isCompleted);

    if (isCompleted) {
      fetchJobs();
      fetchCandidates();
    }

    // Clean up bloated localStorage key containing large base64 images to free up browser quota
    try {
      const stored = localStorage.getItem('recruiter_jobs');
      if (stored && stored.includes('data:image/')) {
        localStorage.removeItem('recruiter_jobs');
      }
    } catch (e) {
      console.warn('Failed to clean up localStorage:', e);
    }
  }, [user]);

  // Monitor path for createjob link in sidebar
  useEffect(() => {
    if (!user) return;
    const isCompleted = localStorage.getItem(`recruiter_setup_completed_${user.id}`) === 'true' || user.userProfile?.recruiter_setup_completed === true;
    if (location.pathname === '/recruiter/createjob' && isCompleted) {
      setIsPostModalOpen(true);
    }
  }, [location.pathname, user]);

  const handleCloseModal = () => {
    setIsPostModalOpen(false);
    setShowSurvey(false);
    setNewJob({ title: '', department: 'Engineering', type: 'Full-Time' });
    setSurveyReason('');
    setOtherReasonText('');
    // If they navigated to /recruiter/createjob, reset route back to /recruiter
    if (location.pathname === '/recruiter/createjob') {
      navigate('/recruiter');
    }
  };

  const handlePublishJob = (e) => {
    e.preventDefault();
    if (!newJob.title) return;

    const addedJob = {
      id: Date.now(),
      title: newJob.title,
      department: newJob.department,
      type: newJob.type,
      status: "Active",
      applicants: 0,
      date: new Date().toISOString().split('T')[0]
    };

    const updatedJobs = [addedJob, ...jobs];
    setJobs(updatedJobs);
    try {
      localStorage.setItem('recruiter_jobs', JSON.stringify(updatedJobs));
    } catch (storageError) {
      console.warn('Failed to sync jobs to localStorage:', storageError);
    }
    
    // Switch modal content to the survey
    setShowSurvey(true);
  };

  const handleSurveySubmit = () => {
    const finalReason = surveyReason === 'Other' ? otherReasonText : surveyReason;
    if (finalReason) {
      localStorage.setItem('recruiter_survey_reason', finalReason);
    }
    handleCloseModal();
  };

  // Statistics for Recruiter Dashboard
  const stats = [
    {
      label: "Total Jobs Posted",
      value: isSetupCompleted ? jobs.length : 0,
      icon: <Briefcase className="h-5 w-5 text-slate-800 dark:text-white" />
    },
    {
      label: "Active Openings",
      value: isSetupCompleted ? jobs.filter(j => (j.status === "Active" || j.status === "published") && (!j.expires_at || new Date(j.expires_at) >= new Date())).length : 0,
      icon: <TrendingUp className="h-5 w-5 text-slate-800 dark:text-white" />
    },
    {
      label: "Total Applicants",
      value: isSetupCompleted ? candidates.length : 0,
      icon: <Users className="h-5 w-5 text-slate-800 dark:text-white" />
    },
    {
      label: "Shortlisted Candidates",
      value: isSetupCompleted ? candidates.filter(c => c.status === "Shortlisted").length : 0,
      icon: <UserCheck className="h-5 w-5 text-slate-800 dark:text-white" />
    }
  ];

  return (
    <div className="relative w-full h-full overflow-y-auto instructor-scroll">
      {/* Dashboard Main Panel */}
      <div className={`flex-1 flex flex-col gap-6 pb-6 font-sans relative ${!isSetupCompleted ? 'select-none pointer-events-none' : ''}`}>
          
          {/* Header Row / Welcome Banner (Styled like Admin Welcome Banner) */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner">
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight font-jakarta">Recruiter Dashboard</h1>
              <p className="text-xs text-slate-800 dark:text-slate-350 font-semibold mt-1">Welcome back! Here is the latest overview of your recruitment performance.</p>
            </div>
            <div className="flex items-center gap-3 self-start md:self-auto flex-wrap">
              <div className="flex items-center gap-2 bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
              </div>
            </div>
          </div>

          {/* Stats Grid (Matches Admin Stats Grid) */}
          <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-2 transition-all duration-500 ${!isSetupCompleted ? 'blur-[3px] opacity-60' : ''}`}>
            {stats.map((stat, index) => (
              <div 
                key={index} 
                className="bg-white rounded-2xl shadow-md hover:shadow-lg border border-slate-100/85 p-5 flex flex-col justify-between h-[120px] hover:-translate-y-0.5 transition-all duration-300"
              >
                {/* Top row: Icon & Title */}
                <div className="flex items-center gap-2.5">
                  {stat.icon}
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider leading-none font-jakarta">{stat.label}</span>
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

          {/* Recent Jobs Panel (Matches Admin Table Styling) */}
          <div className={`bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden w-full mt-2 transition-all duration-500 ${!isSetupCompleted ? 'blur-[3px] opacity-60' : ''}`}>
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 tracking-wide font-jakarta uppercase">Recent Job Postings</h2>
              {isSetupCompleted && (
                <span className="text-xs font-bold text-amber-500 hover:underline cursor-pointer" onClick={() => navigate('/recruiter/jobs')}>
                  View all jobs
                </span>
              )}
            </div>

            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-4 px-6">Job Title</th>
                    <th className="py-4 px-6">Logo</th>
                    <th className="py-4 px-6">Company</th>
                    <th className="py-4 px-6">Type</th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6">Applicants</th>
                    <th className="py-4 px-6">Posted Date</th>
                    {isSetupCompleted && <th className="py-4 px-6 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                  {jobs.slice(0, 5).map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-6 font-bold text-slate-800">{job.title}</td>
                      <td className="py-4 px-6">
                        {/* Company Logo Image / Fallback Initials */}
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 text-slate-600 shrink-0 font-bold text-[10px] overflow-hidden shadow-inner">
                          {job.company_logo ? (
                            <img src={job.company_logo} alt="" className="w-full h-full object-cover" />
                          ) : (
                            (job.company_name || job.department || 'JB')
                              .split(' ')
                              .map((w) => w[0])
                              .join('')
                              .substring(0, 2)
                              .toUpperCase()
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-500">{job.company_name || job.department}</td>
                      <td className="py-4 px-6 text-slate-500 whitespace-nowrap">
                        <span className="bg-amber-50 border border-amber-200 text-amber-600 px-2.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap">
                          {job.emp_type || job.type}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        {(() => {
                          const s = job.status ? job.status.toLowerCase() : '';
                          const isExpired = job.expires_at && new Date(job.expires_at) < new Date();
                          
                          if (isExpired) {
                            return <span className="inline-flex px-2 py-0.5 rounded-full bg-slate-50 text-slate-500 border border-slate-200 text-[10px] font-bold whitespace-nowrap">Expired</span>;
                          }
                          if (s === 'published' || s === 'active') {
                            return <span className="inline-flex px-2 py-0.5 rounded-full bg-green-50 text-green-600 border border-green-100 text-[10px] font-bold whitespace-nowrap">Active</span>;
                          }
                          if (s === 'pending review' || s === 'pending') {
                            return <span className="inline-flex px-2 py-0.5 rounded-full bg-yellow-50 text-amber-500 border border-yellow-100 text-[10px] font-bold whitespace-nowrap">Pending Review</span>;
                          }
                          if (s === 'rejected') {
                            const isChangeRequest = job.rejected_reason?.startsWith("Change Request:") || job.rejected_reason?.startsWith("Change Request: ");
                            if (isChangeRequest) {
                              return <span className="inline-flex px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-100 text-[10px] font-bold whitespace-nowrap">Request Change</span>;
                            }
                            return <span className="inline-flex px-2 py-0.5 rounded-full bg-red-50 text-red-500 border border-red-100 text-[10px] font-bold whitespace-nowrap">Rejected</span>;
                          }
                          if (s === 'draft') {
                            return <span className="inline-flex px-2 py-0.5 rounded-full bg-slate-50 text-slate-500 border border-slate-200 text-[10px] font-bold whitespace-nowrap">Draft</span>;
                          }
                          return <span className="inline-flex px-2 py-0.5 rounded-full bg-slate-50 text-slate-500 border border-slate-200 text-[10px] font-bold whitespace-nowrap">{job.status}</span>;
                        })()}
                      </td>
                      <td className="py-4 px-6 text-slate-800 font-bold">
                        {candidates.filter(c => c.jobId === job.id || c.job?.id === job.id).length} Applied
                      </td>
                      <td className="py-4 px-6 text-slate-500 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{job.createdAt || job.date ? new Date(job.createdAt || job.date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span>
                        </div>
                      </td>
                      {isSetupCompleted && (() => {
                        const isExpired = job.expires_at && new Date(job.expires_at) < new Date();
                        return (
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
                                className="p-1.5 border border-slate-200 rounded hover:bg-slate-100 text-slate-555 transition-colors cursor-pointer" 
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
                        );
                      })()}
                    </tr>
                  ))}
                  
                  {/* Empty state when not setup or empty list */}
                  {jobs.length === 0 && (
                    <tr>
                      <td colSpan={isSetupCompleted ? 8 : 7} className="text-center py-16 text-slate-400">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Briefcase size={28} className="text-slate-300 stroke-[1.5]" />
                          <span className="font-bold text-slate-500">No jobs found</span>
                          <span className="text-[10px] text-slate-400">
                            {isSetupCompleted ? "No jobs posted yet. Click 'Post a Job' to begin." : "Complete the setup to view job postings."}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>



      {/* POST A JOB & SURVEY DIALOG MODAL */}
      {isPostModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
          <div className="bg-white border border-slate-100 rounded-3xl shadow-2xl w-full max-w-[460px] overflow-hidden flex flex-col max-h-[95vh] animate-entrance">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2 text-slate-800">
                <Briefcase className="w-5 h-5 text-amber-500" />
                <h3 className="text-base font-extrabold tracking-tight">
                  {!showSurvey ? "Post a New Job" : "Job Published Successfully!"}
                </h3>
              </div>
              <button 
                onClick={handleCloseModal}
                className="w-8 h-8 rounded-full hover:bg-slate-200/60 transition-colors flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer border-none bg-transparent"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1">
              {!showSurvey ? (
                // Form View
                <form onSubmit={handlePublishJob} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Job Title</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g., Senior Full-Stack Engineer"
                      value={newJob.title}
                      onChange={(e) => setNewJob({...newJob, title: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-amber-300 focus:ring-2 focus:ring-amber-200/50 transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Department</label>
                      <select 
                        value={newJob.department}
                        onChange={(e) => setNewJob({...newJob, department: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-sm text-slate-800 outline-none focus:border-amber-300 focus:ring-2 focus:ring-amber-200/50 transition-all cursor-pointer"
                      >
                        <option>Engineering</option>
                        <option>Design</option>
                        <option>Marketing</option>
                        <option>Product</option>
                        <option>Sales</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Job Type</label>
                      <select 
                        value={newJob.type}
                        onChange={(e) => setNewJob({...newJob, type: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-sm text-slate-800 outline-none focus:border-amber-300 focus:ring-2 focus:ring-amber-200/50 transition-all cursor-pointer"
                      >
                        <option>Full-Time</option>
                        <option>Part-Time</option>
                        <option>Contract</option>
                        <option>Internship</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Job Description (Brief)</label>
                    <textarea 
                      rows={3}
                      placeholder="Enter job summary and key requirements..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-amber-300 focus:ring-2 focus:ring-amber-200/50 transition-all"
                    />
                  </div>

                  <div className="pt-4 flex gap-3 justify-end border-t border-slate-100">
                    <button 
                      type="button"
                      onClick={handleCloseModal}
                      className="py-2.5 px-4 bg-white hover:bg-slate-100 text-slate-650 font-bold text-xs rounded-xl border border-slate-200 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="py-2.5 px-5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer border-none"
                    >
                      Publish Job
                    </button>
                  </div>
                </form>
              ) : (
                // Feedback Survey View
                <div className="space-y-5 flex flex-col items-center">
                  <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center border border-emerald-100">
                    <CheckCircle className="w-6 h-6 text-emerald-500" />
                  </div>
                  
                  <div className="text-center">
                    <h4 className="font-extrabold text-slate-800 text-sm">Help Us Improve Your Experience</h4>
                    <p className="text-slate-500 text-xs mt-1 leading-relaxed">
                      What is the main reason you chose to post your job openings on PlovDev?
                    </p>
                  </div>

                  <div className="w-full space-y-2.5">
                    {[
                      "To find specialized developer/tech talent",
                      "To reach local candidates in the region",
                      "Recommended by a colleague or friend",
                      "Testing alternative local job boards",
                      "Other"
                    ].map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setSurveyReason(option)}
                        className={`w-full text-left py-2.5 px-4 border rounded-xl text-xs font-semibold transition-all flex items-center justify-between cursor-pointer ${
                          surveyReason === option 
                            ? 'bg-amber-50 border-amber-300 text-amber-900 shadow-sm' 
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span>{option}</span>
                        {surveyReason === option && <CheckCircle className="w-4 h-4 text-amber-500" />}
                      </button>
                    ))}

                    {surveyReason === 'Other' && (
                      <input 
                        type="text" 
                        placeholder="Please specify your reason..."
                        value={otherReasonText}
                        onChange={(e) => setOtherReasonText(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-amber-300 transition-all mt-2"
                      />
                    )}
                  </div>

                  <div className="w-full pt-4 flex gap-3 justify-end border-t border-slate-100">
                    <button 
                      type="button"
                      onClick={handleCloseModal}
                      className="py-2.5 px-4 bg-white hover:bg-slate-100 text-slate-550 font-bold text-xs rounded-xl border border-slate-200 transition-colors cursor-pointer"
                    >
                      Skip
                    </button>
                    <button 
                      type="button"
                      disabled={!surveyReason || (surveyReason === 'Other' && !otherReasonText)}
                      onClick={handleSurveySubmit}
                      className={`py-2.5 px-5 font-bold text-xs rounded-xl transition-all border-none ${
                        surveyReason && (surveyReason !== 'Other' || otherReasonText)
                          ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-md cursor-pointer' 
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      Submit Feedback
                    </button>
                  </div>
                </div>
              )}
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
                      <div className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 flex items-center justify-center text-slate-400 shrink-0 shadow-sm">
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
                <div className="bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-850 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <Mail className="w-4.5 h-4.5 text-slate-400 shrink-0" />
                    <span>Questions about the role? Email HR directly:</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-450 font-inter">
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
    </div>
  );
};

export default RecruitorDashboard;
