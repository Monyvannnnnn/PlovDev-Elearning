import { useEffect, useState } from "react";
import { X, Check, Eye, CloudUpload, ExternalLink } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import CourseCard from "../courses/CourseCard";
import JobCard from "../jobs/JobCard";
import { getFavoriteCoursesService } from "../../services/Course.service";
import courseAPI from "../../api/courseAPI";
import { getFavoriteJobsService, getAppliedJobIdsService, applyToJobService } from "../../services/Job.service";
import { useAuth } from "../../hooks/useAuth";
import { IoLocationOutline, IoBagSharp, IoTimeOutline } from 'react-icons/io5';
import { FaDollarSign } from 'react-icons/fa6';
import { RxPeople } from 'react-icons/rx';
import { PiCertificate } from 'react-icons/pi';
import { CiMail } from 'react-icons/ci';

const pickCategoryLabel = (item) => {
  if (!item) return "";
  if (typeof item === "string") return item.trim();
  return (
    item.name ||
    item.title ||
    item.title_en ||
    item.categoryName ||
    item.category_name ||
    ""
  )
    .toString()
    .trim();
};

const toArray = (value) => {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
};

const getCategoryNamesFromCourse = (course) => {
  const rawCategories = [
    ...toArray(course?.category),
    ...toArray(course?.categories),
    ...toArray(course?.Category),
    ...toArray(course?.Categories),
    ...toArray(course?.courseCategory),
    ...toArray(course?.courseCategories),
  ];

  const scalarCategories = [
    course?.category_name,
    course?.categoryName,
    course?.category_title,
    course?.categoryTitle,
  ]
    .map((value) => (value || "").toString().trim())
    .filter(Boolean);

  return [...rawCategories.map(pickCategoryLabel), ...scalarCategories].filter(Boolean);
};

const groupCoursesByCategory = (favoriteList) => {
  const groups = {};
  favoriteList.forEach(item => {
    const course = item.course || {};
    const categories = getCategoryNamesFromCourse(course);
    const categoryName = categories.length > 0 ? categories[0] : "Uncategorized";
    
    if (!groups[categoryName]) {
      groups[categoryName] = [];
    }
    groups[categoryName].push(item);
  });
  return groups;
};

export default function Favorite() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, loading, user } = useAuth();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate("/login", { state: { from: location }, replace: true });
    }
  }, [isAuthenticated, loading, navigate, location]);
  
  const [activeTab, setActiveTab] = useState("courses");
  const [favoriteCourses, setFavoriteCourses] = useState([]);
  const [favoriteJobs, setFavoriteJobs] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);

  // Apply Modal State
  const [appliedJobIds, setAppliedJobIds] = useState([]);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyFormData, setApplyFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    cv: null,
    cvFileName: "",
    cvFileSize: 0
  });
  const [cvPreviewUrl, setCvPreviewUrl] = useState(null);
  const [showCvPreview, setShowCvPreview] = useState(false);
  const [applySubmitting, setApplySubmitting] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [applySuccess, setApplySuccess] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchFavoriteCourses = async () => {
      setLoadingCourses(true);
      try {
        const coursesData = await getFavoriteCoursesService();
        if (!isMounted) return;

        const enriched = await Promise.all(
          (coursesData || []).map(async (item) => {
            const course = item.course || {};
            const hasDuration = course.total_duration_secs > 0 || course.sections?.length;
            if (hasDuration || !course.id) return item;

            try {
              const res = await courseAPI.getCourseById(course.id);
              const full = res?.data?.course;
              if (full) {
                return { ...item, course: { ...course, ...full } };
              }
            } catch (_err) {
              // Ignore fallback error
            }
            return item;
          })
        );

        if (isMounted) {
          setFavoriteCourses(enriched);
        }
      } catch (err) {
        console.error("Error fetching favorite courses:", err);
      } finally {
        if (isMounted) {
          setLoadingCourses(false);
        }
      }
    };
    fetchFavoriteCourses();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchFavoriteJobs = async () => {
      setLoadingJobs(true);
      try {
        const jobsData = await getFavoriteJobsService();
        if (isMounted) {
          setFavoriteJobs(jobsData || []);
        }
      } catch (err) {
        console.error("Error fetching favorite jobs:", err);
      } finally {
        if (isMounted) {
          setLoadingJobs(false);
        }
      }
    };
    fetchFavoriteJobs();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setAppliedJobIds([]);
      return;
    }
    getAppliedJobIdsService()
      .then((ids) => setAppliedJobIds(ids || []))
      .catch((err) => console.error("Error loading applied jobs:", err));
  }, [isAuthenticated]);

  useEffect(() => {
    const isModalOpen = !!(selectedJob || showApplyModal);
    if (isModalOpen) {
      document.body.classList.add('modal-open');
    } else {
      document.body.classList.remove('modal-open');
    }
    return () => {
      document.body.classList.remove('modal-open');
    };
  }, [selectedJob, showApplyModal]);

  if (loading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Apply Modal Helpers
  const openApplyModal = () => {
    if (cvPreviewUrl) {
      URL.revokeObjectURL(cvPreviewUrl);
      setCvPreviewUrl(null);
    }
    setApplyFormData({
      fullName: user?.fullName || "",
      email: user?.email || "",
      phone: user?.phoneNumber || "",
      cv: null,
      cvFileName: "",
      cvFileSize: 0
    });
    setShowApplyModal(true);
    setApplyError("");
    setApplySuccess(false);
  };

  const handleApplyClick = () => {
    if (!isAuthenticated) {
      alert("Please log in to apply for this job listing.");
      return;
    }
    openApplyModal();
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      setApplyError("Only PDF files are allowed.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setApplyError("File size exceeds the 5MB limit.");
      return;
    }

    setApplyError("");

    // Create a preview URL for the iframe
    if (cvPreviewUrl) URL.revokeObjectURL(cvPreviewUrl);
    const previewUrl = URL.createObjectURL(file);
    setCvPreviewUrl(previewUrl);

    const reader = new FileReader();
    reader.onload = () => {
      setApplyFormData(prev => ({
        ...prev,
        cv: reader.result,
        cvFileName: file.name,
        cvFileSize: file.size
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveCv = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (cvPreviewUrl) {
      URL.revokeObjectURL(cvPreviewUrl);
      setCvPreviewUrl(null);
    }
    setApplyFormData(prev => ({ ...prev, cv: null, cvFileName: "", cvFileSize: 0 }));
    setApplyError("");
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!applyFormData.cv) {
      setApplyError("Please upload a PDF copy of your CV.");
      return;
    }

    setApplySubmitting(true);
    setApplyError("");

    try {
      await applyToJobService(selectedJob.id, {
        fullName: applyFormData.fullName,
        email: applyFormData.email,
        phone: applyFormData.phone,
        cv: applyFormData.cv
      });
      setAppliedJobIds(prev => [...prev, selectedJob.id]);
      setApplySuccess(true);
    } catch (err) {
      console.error("Apply error:", err);
      setApplyError(err.message || "Failed to submit application. Please try again.");
    } finally {
      setApplySubmitting(false);
    }
  };

  const handleFavoriteToggle = (courseId, isFav) => {
    if (!isFav) {
      setFavoriteCourses(prev => prev.filter(item => item.course?.id !== courseId && item.courseId !== courseId));
    }
  };

  const handleJobFavoriteToggle = (jobId, isFav) => {
    if (!isFav) {
      setFavoriteJobs(prev => prev.filter(item => (item.job?.id ?? item.id) !== jobId));
    }
  };

  return (
    <div className="w-full mt-28 pb-16">
      <div className="w-full mx-auto px-4 md:px-8">
        {/* Main Content */}
        <main className="flex-1 py-8 bg-gray-100">
          <h1 className="text-3xl font-bold text-gray-900 mb-8 text-left">Favorites</h1>

          {/* Options Tab Switch — same style as My Learning */}
          <div className="flex gap-8 mb-8 border-b border-gray-200">
            <button
              onClick={() => setActiveTab("courses")}
              className={`pb-3 text-sm font-semibold transition-colors border-b-2 cursor-pointer ${
                activeTab === "courses"
                  ? "border-slate-900 dark:border-amber-400 text-slate-900 dark:text-amber-400"
                  : "border-transparent text-slate-400 hover:text-gray-600 dark:hover:text-slate-300"
              }`}
            >
              Courses ({loadingCourses ? "..." : favoriteCourses.length})
            </button>
            <button
              onClick={() => setActiveTab("jobs")}
              className={`pb-3 text-sm font-semibold transition-colors border-b-2 cursor-pointer ${
                activeTab === "jobs"
                  ? "border-slate-900 dark:border-amber-400 text-slate-900 dark:text-amber-400"
                  : "border-transparent text-slate-400 hover:text-gray-600 dark:hover:text-slate-300"
              }`}
            >
              Jobs ({loadingJobs ? "..." : favoriteJobs.length})
            </button>
          </div>

          {/* Courses Tab View */}
          {activeTab === "courses" && (
            loadingCourses ? (
              <div className="text-center py-20 text-gray-400 font-medium">
                <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                Loading favorites...
              </div>
            ) : favoriteCourses.length === 0 ? (
              <div className="text-center py-16 text-gray-400 font-medium bg-white rounded-2xl border border-gray-200">
                No favorite courses added yet.
              </div>
            ) : (
              <div>
                {Object.entries(groupCoursesByCategory(favoriteCourses)).map(([categoryName, items]) => (
                  <div key={categoryName} className="mb-12 text-left">
                    <h2 className="text-xl font-bold text-slate-800 mb-6 border-b border-slate-200 pb-2">
                      {categoryName}
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 justify-items-center gap-4 max-sm:gap-2">
                      {items.map((item) => {
                        const course = item.course || {};
                        return (
                          <CourseCard
                            key={course.id || item.id}
                            id={course.id}
                            img={course.thumbnailUrl}
                            title={course.title_en}
                            description={course.description}
                            duration={
                              course.total_duration_secs > 0
                                ? course.total_duration_secs
                                : (course.sections || []).reduce(
                                    (acc, s) =>
                                      acc +
                                      (s.lessons || []).reduce(
                                        (sum, l) => sum + (Number(l.duration_secs) || 0),
                                        0
                                      ),
                                    0
                                  )
                            }
                            rating={course.avgRating}
                            student={course.totalStudents}
                            reviewCount={course.totalReview}
                            price={course.price}
                            oldPrice={course.original_price}
                            initialIsFavorite={true}
                            onFavoriteToggle={handleFavoriteToggle}
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* Jobs Tab View */}
          {activeTab === "jobs" && (
            loadingJobs ? (
              <div className="text-center py-20 text-gray-400 font-medium">
                <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                Loading favorite jobs...
              </div>
            ) : favoriteJobs.length === 0 ? (
              <div className="text-center py-16 text-gray-400 font-medium bg-white rounded-2xl border border-gray-200">
                No favorite jobs added yet.
              </div>
            ) : (
              <div className="space-y-4">
                {favoriteJobs.map((item) => {
                  const job = item.job || item;
                  return (
                    <JobCard
                      key={job.id || item.id}
                      job={job}
                      onClick={() => setSelectedJob(job)}
                      initialIsFavorite={true}
                      isApplied={appliedJobIds.includes(job.id)}
                      onFavoriteToggle={handleJobFavoriteToggle}
                    />
                  );
                })}
              </div>
            )
          )}
        </main>
      </div>

      {/* JOB DETAILS MODAL */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-200 flex flex-col text-slate-800 text-left max-h-[90vh]">

            {/* Modal Header */}
            <div className="flex justify-between items-center px-8 py-5 border-b border-slate-100 shrink-0">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Role Overview</span>
              <button
                onClick={() => setSelectedJob(null)}
                className="p-1.5 rounded-full bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-8 space-y-6 overflow-y-auto custom-scrollbar">

              {/* Header Info */}
              <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                <div className="w-20 h-20 bg-slate-50 rounded-2xl overflow-hidden flex items-center justify-center shrink-0 shadow-xs border border-slate-100">
                  <img
                    src={selectedJob.company_logo || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60"}
                    alt={selectedJob.company_name}
                    className="object-cover w-full h-full"
                    onError={(e) => {
                      e.target.src = "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60";
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-2xl font-extrabold text-slate-900 leading-snug tracking-tight">{selectedJob.title}</h2>
                  <p className="text-sm text-slate-500 font-medium flex items-center gap-2">
                    <span>{selectedJob.company_name}</span>
                    <span className="text-slate-300">•</span>
                    <span className="px-3 py-1 bg-orange-50 text-orange-500 border border-orange-200 rounded-full text-[10px] font-semibold uppercase tracking-wider">
                      {selectedJob.emp_type}
                    </span>
                  </p>
                </div>
              </div>

              {/* Job Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/70 p-5 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white text-slate-400 rounded-xl border border-slate-200 shadow-xs">
                    <IoBagSharp size={15} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-slate-400 text-[10px] uppercase font-medium tracking-wider">Experience Level</span>
                    <span className="text-slate-800 font-semibold text-sm mt-0.5 break-words break-all">{selectedJob.experience || "Not specified"}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white text-slate-400 rounded-xl border border-slate-200 shadow-xs">
                    <IoLocationOutline size={15} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-slate-400 text-[10px] uppercase font-medium tracking-wider">Location</span>
                    <span className="text-slate-800 font-semibold text-sm mt-0.5 break-words break-all">{selectedJob.location}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white text-slate-400 rounded-xl border border-slate-200 shadow-xs">
                    <FaDollarSign size={15} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-slate-400 text-[10px] uppercase font-medium tracking-wider">Monthly Salary</span>
                    <span className="text-slate-800 font-semibold text-sm mt-0.5">
                      {selectedJob.salary_min && selectedJob.salary_max
                        ? `$${parseInt(selectedJob.salary_min).toLocaleString()} - $${parseInt(selectedJob.salary_max).toLocaleString()}`
                        : selectedJob.salary_min
                          ? `$${parseInt(selectedJob.salary_min).toLocaleString()}`
                          : "Negotiable"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white text-slate-400 rounded-xl border border-slate-200 shadow-xs">
                    <RxPeople size={15} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-slate-400 text-[10px] uppercase font-medium tracking-wider">Open Positions</span>
                    <span className="text-slate-800 font-semibold text-sm mt-0.5">{selectedJob.open_positions || 1} vacancy</span>
                  </div>
                </div>

                {selectedJob.apply && (selectedJob.apply.trim().startsWith('http://') || selectedJob.apply.trim().startsWith('https://')) && (
                  <div className="flex items-center gap-3 col-span-1 sm:col-span-2 border-t border-slate-200/60 pt-3 mt-1">
                    <div className="p-2.5 bg-white text-slate-400 rounded-xl border border-slate-200 shadow-xs">
                      <ExternalLink size={14} className="text-slate-400" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-slate-400 text-[10px] uppercase font-medium tracking-wider">Apply URL</span>
                      <a 
                        href={selectedJob.apply.trim()} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="text-amber-500 hover:text-amber-600 font-semibold text-sm mt-0.5 truncate hover:underline"
                      >
                        {selectedJob.apply.trim()}
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Skills */}
              {selectedJob.skills && (
                <div className="space-y-3">
                  <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                    <PiCertificate size={13} className="text-slate-400" /> Required Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(() => {
                      let list = [];
                      if (Array.isArray(selectedJob.skills)) list = selectedJob.skills;
                      else {
                        try { list = JSON.parse(selectedJob.skills); }
                        catch (e) { list = selectedJob.skills.split(',').map(s => s.trim()); }
                      }
                      return list.map((skill, idx) => (
                        <span key={idx} className="px-3.5 py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-xl shadow-xs">
                          {skill}
                        </span>
                      ));
                    })()}
                  </div>
                </div>
              )}

              {/* Description */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Job Description</h3>
                <div className="p-6 bg-slate-50/50 border-l-4 border-l-[#026357] border border-y-slate-200/60 border-r-slate-200/60 rounded-r-2xl rounded-l-md shadow-sm">
                  <p className="text-sm font-medium text-slate-700 leading-relaxed font-inter whitespace-pre-line break-all">
                    {selectedJob.description}
                  </p>
                </div>
              </div>

              {/* Contact Email info */}
              {selectedJob.contact_email && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs text-slate-600 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div className="flex items-center gap-2">
                    <CiMail size={14} className="text-slate-400 shrink-0" />
                    <span>Questions about the role? Email HR directly:</span>
                  </div>
                  <a href={`mailto:${selectedJob.contact_email}`} className="font-bold text-[#026357] hover:underline">{selectedJob.contact_email}</a>
                </div>
              )}

              {/* Expire / Deadline */}
              {selectedJob.expires_at && (() => {
                const exp = new Date(selectedJob.expires_at);
                const isExpired = exp < new Date();
                return (
                  <div className={`flex items-center gap-3 p-4 rounded-xl border ${
                    isExpired ? 'bg-red-50/60 border-red-100' : 'bg-amber-50/60 border-amber-100'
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
            <div className="flex justify-end items-center gap-3 px-8 py-5 border-t border-slate-105 bg-slate-50/50 shrink-0">
              <button
                onClick={() => setSelectedJob(null)}
                className="px-5 py-2.5 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-xl duration-200 text-sm focus:outline-none"
              >
                Close
              </button>
              {appliedJobIds.includes(selectedJob.id) ? (
                <button
                  disabled
                  className="px-6 py-2.5 bg-emerald-500 text-white font-bold rounded-xl text-sm shadow-md whitespace-nowrap cursor-not-allowed flex items-center gap-1.5"
                >
                  <Check className="h-4 w-4" strokeWidth="2.5" />
                  Applied
                </button>
              ) : (
                <button
                  onClick={handleApplyClick}
                  className="px-6 py-2.5 bg-black dark:bg-amber-400 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-amber-500 font-bold rounded-xl transition duration-200 text-sm shadow-md whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
                >
                  Apply Now
                </button>
              )}
            </div>

          </div>
        </div>
      )}

      {/* CV SUBMISSION MODAL */}
      {showApplyModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-200 flex flex-col text-slate-800 text-left">
            <div className="flex justify-between items-center px-8 py-5 border-b border-slate-100 shrink-0">
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-jakarta">Apply for Position</h3>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">{selectedJob.title} at {selectedJob.company_name}</p>
              </div>
              <button
                onClick={() => { if (!applySubmitting) setShowApplyModal(false); }}
                className="p-1.5 rounded-full bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors duration-200 focus:outline-none"
              >
                <X size={18} />
              </button>
            </div>

            {applySuccess ? (
              <div className="p-8 text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 border border-emerald-100">
                  <Check className="h-8 w-8" strokeWidth="2.5" />
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">Application Submitted!</h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">
                  Your details and CV have been successfully sent to the recruiter. Keep an eye on your email for updates.
                </p>
                <div className="pt-4">
                  <button
                    onClick={() => {
                      setShowApplyModal(false);
                      setSelectedJob(null);
                    }}
                    className="px-6 py-2.5 bg-black dark:bg-amber-400 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-amber-500 font-bold rounded-xl text-sm transition duration-200"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="p-8 space-y-4 overflow-y-auto max-h-[70vh]">
                {selectedJob.apply && (selectedJob.apply.trim().startsWith('http://') || selectedJob.apply.trim().startsWith('https://')) && (
                  <div className="p-4 bg-zinc-950 dark:bg-black border-l-4 border-yellow-400 rounded-r-2xl rounded-l-md text-xs font-semibold text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-md">
                    <div className="flex items-center gap-2">
                      <ExternalLink size={14} className="text-yellow-400 shrink-0" />
                      <span>Prefer to apply directly on the company site?</span>
                    </div>
                    <a 
                      href={selectedJob.apply.trim()} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="font-bold text-yellow-400 hover:text-yellow-300 underline flex items-center gap-1 shrink-0 transition-colors"
                    >
                      Go to Company Site &rarr;
                    </a>
                  </div>
                )}

                {applyError && (
                  <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-xs font-semibold">
                    {applyError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={applyFormData.fullName}
                    onChange={(e) => setApplyFormData(prev => ({ ...prev, fullName: e.target.value }))}
                    placeholder="Enter your full name"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 transition-all font-semibold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={applyFormData.email}
                      onChange={(e) => setApplyFormData(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="you@example.com"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 transition-all font-semibold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={applyFormData.phone}
                      onChange={(e) => {
                        const cleanVal = e.target.value.replace(/[^0-9+\s-]/g, '');
                        setApplyFormData(prev => ({ ...prev, phone: cleanVal }));
                      }}
                      placeholder="e.g. +855 12 345 678"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 transition-all font-semibold"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Upload CV (PDF format) *</label>

                  {applyFormData.cv && cvPreviewUrl ? (
                    /* ── Uploaded State: compact bar ── */
                    <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-teal-200 bg-teal-50/50">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg">📄</span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-teal-700 truncate max-w-[180px]">{applyFormData.cvFileName}</p>
                          <p className="text-[10px] text-teal-500">{(applyFormData.cvFileSize / 1024).toFixed(0)} KB · PDF</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowCvPreview(true)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[10px] font-bold transition-colors"
                        >
                        <Eye className="h-3 w-3" strokeWidth="2.5" />
                          Preview
                        </button>
                        <label className="flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-[10px] font-bold transition-colors cursor-pointer">
                          Change
                          <input type="file" accept=".pdf" onChange={handleFileChange} className="hidden" />
                        </label>
                        <button
                          type="button"
                          onClick={handleRemoveCv}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-500 hover:text-red-700 rounded-lg text-[10px] font-bold transition-colors border border-red-100"
                        >
                        <X className="h-3 w-3" strokeWidth="2.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* ── Drop Zone ── */
                    <div className="border-2 border-dashed border-slate-200 rounded-2xl p-5 hover:border-teal-500 transition-colors bg-slate-50/50 flex flex-col items-center justify-center cursor-pointer relative group">
                      <input
                        type="file"
                        required={!applyFormData.cv}
                        accept=".pdf"
                        onChange={handleFileChange}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      />
                      <div className="text-center space-y-2">
                        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-400 border border-slate-100 group-hover:text-teal-500 group-hover:border-teal-100 transition-colors shadow-xs">
                        <CloudUpload className="h-5 w-5" strokeWidth="2" />
                        </div>
                        <div>
                          <span className="text-xs font-bold text-[#026357] group-hover:underline">Click to upload CV</span>
                          <span className="text-slate-500 text-[10px] block">PDF file only, max size 5MB</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 shrink-0">
                  <button
                    type="button"
                    disabled={applySubmitting}
                    onClick={() => setShowApplyModal(false)}
                    className="px-5 py-2.5 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-xl duration-200 text-xs focus:outline-none disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={applySubmitting}
                    className="px-6 py-2.5 bg-black dark:bg-amber-400 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-amber-500 font-bold rounded-xl transition duration-200 text-xs shadow-md whitespace-nowrap focus:outline-none flex items-center justify-center gap-2 min-w-[140px] disabled:opacity-50"
                  >
                    {applySubmitting ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>Submit Application</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* CV FULL PREVIEW MODAL */}
      {showCvPreview && cvPreviewUrl && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-[24px] shadow-2xl w-full max-w-3xl flex flex-col overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-200" style={{ height: '90vh' }}>
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-3">
                <span className="text-xl">📄</span>
                <div>
                  <p className="text-sm font-bold text-slate-800 truncate max-w-[300px]">{applyFormData.cvFileName}</p>
                  <p className="text-[10px] text-slate-400">{(applyFormData.cvFileSize / 1024).toFixed(0)} KB · PDF Document</p>
                </div>
              </div>
              <button
                onClick={() => setShowCvPreview(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors focus:outline-none"
              >
                <X size={18} />
              </button>
            </div>
            {/* PDF iframe */}
            <iframe
              src={cvPreviewUrl}
              title="CV Full Preview"
              className="flex-1 w-full bg-slate-50"
              style={{ border: 'none' }}
            />
            {/* Footer */}
            <div className="flex justify-end px-6 py-3 border-t border-slate-100 shrink-0">
              <button
                onClick={() => setShowCvPreview(false)}
                className="px-5 py-2 bg-black dark:bg-amber-400 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-amber-500 font-bold rounded-xl text-xs transition duration-200"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
