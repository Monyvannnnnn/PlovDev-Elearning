import { useEffect, useState } from "react";
import { Trash2, Info, Check, X, Loader2 } from "lucide-react";
import { FaStar, FaStarHalfAlt } from "react-icons/fa";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { createPortal } from "react-dom";
import axiosClient from "../../api/axiosClient";
import { useAuth } from "../../hooks/useAuth";
import { getOptimizedCloudinaryUrl } from "../../utils/cloudinary";

const tabs = ["Published", "Pending", "Request Change", "Rejected", "Draft"];

// Differentiates "Request Change" (admin asked for edits) from plain "Rejected"
const isRequestChange = (course) =>
    (course.status || "").toLowerCase() === "rejected" &&
    typeof course.rejected_reason === "string" &&
    course.rejected_reason.startsWith("Change Request:");

const formatDuration = (secs) => {
    if (!secs) return "0 mins";
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    if (hrs > 0) {
        return `${hrs}h ${mins}m`;
    }
    if (mins > 0) {
        return `${mins} mins`;
    }
    return `${secs} secs`;
};

export default function TeacherCourse() {
    const { user, socket } = useAuth();
    const location = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();

    // Map URL tab format (e.g. "request-change" -> "Request Change")
    const getTabFromUrl = (urlTab) => {
        if (!urlTab) return null;
        const normalized = urlTab.toLowerCase().replace(/-/g, " ");
        const matched = tabs.find(t => t.toLowerCase() === normalized);
        return matched || null;
    };

    const initialTab = getTabFromUrl(searchParams.get("tab")) || location.state?.activeTab || "Published";
    const [activeTab, setActiveTab] = useState(initialTab);

    // Sync state if search parameter or navigation state changes
    useEffect(() => {
        const urlTab = searchParams.get("tab");
        if (urlTab) {
            const matched = getTabFromUrl(urlTab);
            if (matched && matched !== activeTab) {
                setActiveTab(matched);
            }
        } else if (location.state?.activeTab && location.state.activeTab !== activeTab) {
            setActiveTab(location.state.activeTab);
        }
    }, [searchParams, location.state, activeTab]);

    const handleTabChange = (tabName) => {
        setActiveTab(tabName);
        setSearchParams({ tab: tabName.toLowerCase().replace(/\s+/g, "-") });
    };
    const [courses, setCourses] = useState([]);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [activeUploads, setActiveUploads] = useState({});
    const navigate = useNavigate();
    const [selectedRejectReason, setSelectedRejectReason] = useState(null);
    const [selectedRejectCourseTitle, setSelectedRejectCourseTitle] = useState("");
    const [selectedRejectIsChange, setSelectedRejectIsChange] = useState(false);
    const [toastMessage, setToastMessage] = useState(location.state?.toastMessage || "");
    const [toastType, setToastType] = useState("success"); // "success" | "info" | "error"

    const showToast = (message, type = "success") => {
        setToastMessage(message);
        setToastType(type);
        setTimeout(() => setToastMessage(""), 5000);
    };

    useEffect(() => {
        if (location.state?.toastMessage) {
            setToastMessage(location.state.toastMessage);
            setToastType("success");
            // Clear location state so the message doesn't persist on refresh
            window.history.replaceState({}, document.title);
            const timer = setTimeout(() => setToastMessage(""), 4000);
            return () => clearTimeout(timer);
        }
    }, [location.state]);

    const fetchCourses = () => {
        axiosClient.get('/courses/me')
            .then(res => {
                if (res.data && res.data.courses) {
                    setCourses(res.data.courses);
                }
            })
            .catch(err => {
                console.error("Failed to fetch teacher courses:", err);
            });
    };

    // Fetch courses and check active upload jobs on mount
    useEffect(() => {
        fetchCourses();

        try {
            const storedJob = JSON.parse(localStorage.getItem("plovdev_upload_job"));
            if (storedJob && storedJob.jobId && storedJob.courseId) {
                // Fetch the current status of the upload job from the backend
                axiosClient.get(`/upload-jobs/${storedJob.jobId}`)
                    .then(res => {
                        const { status, progress, message } = res.data;
                        if (status === "processing" || status === "pending") {
                            setActiveUploads(prev => ({
                                ...prev,
                                [storedJob.courseId]: { status, progress, message }
                            }));
                        } else if (status === "done" || status === "failed") {
                            // If it's already done/failed, clean up localStorage
                            localStorage.removeItem("plovdev_upload_job");
                        }
                    })
                    .catch(err => {
                        console.error("Failed to fetch upload job status on mount:", err);
                    });
            }
        } catch (e) {
            console.error("Error reading stored upload job:", e);
        }
    }, []);

    // Listen to background upload progress to update the courses list in real-time
    useEffect(() => {
        if (!socket || !user) return;

        // Join the teacher room so we receive progress updates
        socket.emit("join-teacher", user.id);

        const handleUploadProgress = (payload) => {
            const { courseId, status, progress, message } = payload;
            if (courseId) {
                // Update active uploads state
                setActiveUploads(prev => ({
                    ...prev,
                    [courseId]: { status, progress, message }
                }));

                // Clear completed/failed uploads from state after a short delay
                if (status === "done" || status === "failed") {
                    setTimeout(() => {
                        setActiveUploads(prev => {
                            const updated = { ...prev };
                            delete updated[courseId];
                            return updated;
                        });
                    }, 4000);
                }

                // If thumbnail is uploaded or the upload job finishes, refetch the courses list
                if (
                    status === "done" || 
                    status === "failed" || 
                    (message && message.toLowerCase().includes("thumbnail uploaded"))
                ) {
                    fetchCourses();
                }
            }
        };

        socket.on("upload-progress", handleUploadProgress);

        return () => {
            socket.emit("leave-teacher", user.id);
            socket.off("upload-progress", handleUploadProgress);
        };
    }, [socket, user]);

    const publishedCount = courses.filter(course => (course.status || "").toLowerCase() === "published").length;
    const requestChangeCount = courses.filter(course => isRequestChange(course)).length;
    const rejectedCount = courses.filter(course =>
        (course.status || "").toLowerCase() === "rejected" && !isRequestChange(course)
    ).length;
    const pendingCount = courses.filter(course => {
        const statusStr = (course.status || "").toLowerCase();
        return statusStr === "pending" || statusStr === "pending review";
    }).length;
    const draftCount = courses.filter(course => (course.status || "").toLowerCase() === "draft").length;

    // Filter courses based on active tab
    const filteredCourses = courses.filter(course => {
        const statusStr = (course.status || "").toLowerCase();
        if (activeTab === "Published") {
            return statusStr === "published";
        } else if (activeTab === "Pending") {
            return statusStr === "pending" || statusStr === "pending review";
        } else if (activeTab === "Request Change") {
            return isRequestChange(course);
        } else if (activeTab === "Rejected") {
            return statusStr === "rejected" && !isRequestChange(course);
        } else if (activeTab === "Draft") {
            return statusStr === "draft";
        }
        return false;
    });

    const handleEditCourse = (course) => {
        navigate("/instructor/createcourse", {
            state: {
                mode: "edit",
                courseId: course.id,
            },
        });
    };

    const handleDeleteCourse = (courseId) => {
        axiosClient.delete(`/courses/${courseId}`)
            .then((res) => {
                const message = res.data?.message || "";
                setConfirmDeleteId(null);

                // Backend returns a "retired" message when course has active enrollments
                if (message.toLowerCase().includes("retired")) {
                    // Update the course status in the list instead of removing it
                    setCourses(prev => prev.map(c =>
                        c.id === courseId ? { ...c, status: "retired" } : c
                    ));
                    showToast("Course has active enrollments — it has been retired and unlisted instead of deleted.", "info");
                } else {
                    // Fully deleted — remove from list
                    setCourses(prev => prev.filter(c => c.id !== courseId));
                    showToast("Course deleted successfully!", "success");
                }
            })
            .catch(err => {
                setConfirmDeleteId(null);
                const errMsg = err.response?.data?.message || "Failed to delete course. Please try again.";
                showToast(errMsg, "error");
                console.error("Failed to delete course:", err);
            });
    };

    return (
        <div className="h-full overflow-y-auto instructor-scroll flex flex-col gap-6 pb-6 w-full max-w-full font-sans">
            {toastMessage && (
                <div className={`fixed bottom-24 left-1/2 -translate-x-1/2 text-sm font-semibold px-5 py-2.5 rounded-full shadow-lg z-50 animate-bounce-in flex items-center gap-2 ${
                    toastType === "error"
                        ? "bg-red-600 text-white"
                        : toastType === "info"
                            ? "bg-blue-600 text-white"
                            : "bg-gray-900 text-white"
                }`}>
                    {toastMessage}
                </div>
            )}
            {/* Header Row */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner animate-entrance">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-slate-955 dark:text-white tracking-tight font-jakarta">Manage your course</h1>
                    <p className="text-xs text-slate-805 dark:text-slate-350 font-semibold mt-1">Create, edit, and organize your courses on PlovDev.</p>
                </div>
                <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-6 my-2 border-b border-slate-205">
                {tabs.map((tab) => (
                    <button
                        key={tab}
                        onClick={() => handleTabChange(tab)}
                        className={`text-xs font-bold border-b-2 pb-2 transition-all cursor-pointer ${
                            activeTab === tab
                                ? "border-amber-500 text-amber-600"
                                : "border-transparent text-slate-400 hover:text-slate-605"
                        }`}
                    >
                        {tab} ({
                            tab === "Published" ? publishedCount
                            : tab === "Request Change" ? requestChangeCount
                            : tab === "Rejected" ? rejectedCount
                            : tab === "Draft" ? draftCount
                            : pendingCount
                        })
                    </button>
                ))}
            </div>

            {/* Course Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,290px))] xl:grid-cols-[repeat(4,minmax(0,290px))] gap-6 max-sm:gap-2">
                {filteredCourses.map((course) => {
                    const uploadJob = activeUploads[course.id];
                    const isUploading = uploadJob && (uploadJob.status === "processing" || uploadJob.status === "pending" || uploadJob.status === "done" || uploadJob.status === "failed");

                    return (
                        <div
                            key={course.id}
                            className="w-full max-w-[290px] max-sm:max-w-none border border-gray-200 dark:border-slate-700 rounded-xl relative shadow-md bg-white dark:bg-slate-800 overflow-hidden transition-all duration-500 ease-out hover:-translate-y-0.5 hover:shadow-lg flex flex-col justify-between"
                        >
                            {/* Thumbnail area */}
                            <div className="relative h-[190px] max-sm:h-[120px] w-full overflow-hidden shrink-0">
                                <img
                                    alt={course.title_en || "Course thumbnail"}
                                    className="w-full h-full object-cover"
                                    src={
                                        getOptimizedCloudinaryUrl(course.thumbnailUrl, { width: 400 }) ||
                                        "https://i.pinimg.com/1200x/01/7c/44/017c44c97a38c1c4999681e28c39271d.jpg"
                                    }
                                />
                                <div className="absolute top-2 right-2 flex items-center gap-1.5 z-10">
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase whitespace-nowrap ${
                                        (course.status || "").toLowerCase() === "published"
                                            ? "bg-green-50 text-green-700 border-green-200"
                                            : isRequestChange(course)
                                            ? "bg-orange-50 text-orange-700 border-orange-200"
                                            : (course.status || "").toLowerCase() === "rejected"
                                            ? "bg-red-50 text-red-700 border-red-200"
                                            : (course.status || "").toLowerCase() === "draft"
                                            ? "bg-slate-50 text-slate-600 border-slate-205"
                                            : "bg-amber-50 text-amber-700 border-amber-205"
                                    }`}>
                                        {isRequestChange(course)
                                            ? "Request Change"
                                            : (course.status || "").toLowerCase() === "rejected"
                                            ? "Rejected"
                                            : course.status}
                                    </span>
                                    {(course.status || "").toLowerCase() === "rejected" && course.rejected_reason && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedRejectReason(course.rejected_reason);
                                                setSelectedRejectCourseTitle(course.title_en);
                                                setSelectedRejectIsChange(isRequestChange(course));
                                            }}
                                            className={`w-5 h-5 flex items-center justify-center rounded-full border shadow-sm transition-all cursor-pointer outline-none ${
                                                isRequestChange(course)
                                                    ? "bg-orange-100 hover:bg-orange-200 text-orange-700 border-orange-200"
                                                    : "bg-red-100 hover:bg-red-200 text-red-700 border-red-200"
                                            }`}
                                            title={isRequestChange(course) ? "View change request details" : "View rejection reason"}
                                        >
                                            <Info size={11} className="stroke-[2.5]" />
                                        </button>
                                    )}
                                </div>

                                <div className="absolute bottom-3 left-3 max-w-[75%] bg-black/80 text-white px-3 py-1 rounded text-xs md:text-sm truncate z-10">
                                    {formatDuration(course.total_duration_secs)}
                                </div>

                                {/* Upload progress overlay */}
                                {isUploading && (
                                    <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-[2px] flex flex-col items-center justify-center p-3 text-center text-white z-20 transition-all duration-300">
                                        <div className="relative w-10 h-10 mb-2 flex items-center justify-center">
                                            {uploadJob.status === "done" ? (
                                                <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white animate-bounce">
                                                    <Check className="w-5 h-5" strokeWidth="3" />
                                                </div>
                                            ) : uploadJob.status === "failed" ? (
                                                <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center text-white">
                                                    <X className="w-5 h-5" strokeWidth="3" />
                                                </div>
                                            ) : (
                                                <>
                                                    <Loader2 className="animate-spin w-10 h-10 text-amber-400" />
                                                    <span className="absolute text-[9px] font-extrabold text-amber-400">
                                                        {uploadJob.progress}%
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                        <span className="text-[10px] font-extrabold text-slate-100 truncate w-full px-1 font-jakarta uppercase tracking-wider">
                                            {uploadJob.status === "done" 
                                                ? "Upload Complete!" 
                                                : uploadJob.status === "failed" 
                                                ? "Upload Failed" 
                                                : uploadJob.message || "Uploading..."}
                                        </span>
                                        <div className="w-full bg-slate-700/60 h-1.5 rounded-full mt-2 overflow-hidden border border-slate-650">
                                            <div 
                                                className={`h-full rounded-full transition-all duration-500 ${
                                                    uploadJob.status === "done" 
                                                        ? "bg-emerald-400" 
                                                        : uploadJob.status === "failed" 
                                                        ? "bg-red-500" 
                                                        : "bg-amber-400"
                                                }`}
                                                style={{ width: `${uploadJob.progress}%` }}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Info & Details area */}
                            <div className="p-4 max-sm:p-3 md:p-5 flex flex-col justify-between flex-grow">
                                <div className="flex flex-col gap-1.5">
                                    <div className="text-orange-500 text-base max-sm:text-xs md:text-lg font-bold line-clamp-2 leading-snug">
                                        {course.title_en}
                                    </div>
                                    {course.description && (
                                        <div className="text-xs max-sm:text-[10px] text-gray-700 dark:text-gray-300 line-clamp-2 leading-relaxed max-sm:leading-tight">
                                            {course.description}
                                        </div>
                                    )}
                                    <div className="text-[11px] max-sm:text-[9px] md:text-xs text-gray-500 dark:text-gray-400 truncate">
                                        {course.teacher?.fullName || "Unknown Teacher"}
                                    </div>

                                    <div className="flex flex-col sm:flex-row justify-between sm:items-center mt-2 gap-1 sm:gap-2">
                                        {/* Stars and students count */}
                                        {(() => {
                                            const safeRating = Number(course.avgRating) || 0;
                                            const hasRating = safeRating > 0;
                                            const fullStars = Math.floor(safeRating);
                                            const hasHalfStar = safeRating - fullStars >= 0.1;
                                            const visibleFullStars = Math.min(fullStars, 5);
                                            const showHalfStar = visibleFullStars < 5 && hasHalfStar;
                                            const formattedRating = hasRating ? Math.floor(safeRating * 10) / 10 : 0;

                                            return (
                                                <div className="text-[10px] md:text-xs text-orange-500 flex gap-1 items-center min-w-0">
                                                    {hasRating ? (
                                                        <>
                                                            <span>{formattedRating.toFixed(1)}</span>
                                                            <span className="flex items-center gap-[2px]">
                                                                {Array.from({ length: visibleFullStars }).map((_, index) => (
                                                                    <FaStar key={`star-${index}`} className="text-[11px] md:text-xs" />
                                                                ))}
                                                                {showHalfStar && <FaStarHalfAlt className="text-[11px] md:text-xs" />}
                                                            </span>
                                                        </>
                                                    ) : (
                                                        <span className="text-gray-400 whitespace-nowrap">No rating</span>
                                                    )}
                                                    <span className="text-gray-400 truncate max-w-[70px]">({course.totalStudents || 0})</span>
                                                </div>
                                            );
                                        })()}

                                        {/* Prices */}
                                        {(() => {
                                            const priceNum = parseFloat(course.price || 0);
                                            const originalPriceNum = course.original_price ? parseFloat(course.original_price) : 0;
                                            const hasDiscount = originalPriceNum > priceNum;
                                            const formattedPrice = priceNum === 0 ? "Free" : `$${priceNum.toFixed(2)}`;
                                            const formattedOldPrice = `$${originalPriceNum.toFixed(2)}`;

                                            return (
                                                <div className="flex items-center gap-2 shrink-0 max-sm:mt-0.5">
                                                    <div className="font-bold text-sm max-sm:text-xs md:text-base text-slate-900 dark:text-white truncate max-w-[92px] md:max-w-[110px]">
                                                        {formattedPrice}
                                                    </div>
                                                    {hasDiscount && (
                                                        <div className="text-[10px] md:text-xs text-red-655 line-through decoration-red-600 decoration-2 truncate max-w-[92px] md:max-w-[110px]">
                                                            {formattedOldPrice}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })()}
                                    </div>
                                </div>

                                 {/* Actions row */}
                                {(course.status || "").toLowerCase() !== "published" && (
                                    <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-150 shrink-0 w-full">
                                        {((course.status || "").toLowerCase() !== "rejected" || isRequestChange(course)) ? (
                                            <>
                                                <button
                                                    onClick={() => handleEditCourse(course)}
                                                    className="flex-grow bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2 rounded-lg transition-colors cursor-pointer border-none"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => setConfirmDeleteId(course.id)}
                                                    className="w-8 h-8 flex items-center justify-center bg-white border border-slate-200 rounded-lg hover:bg-red-50 hover:border-red-200 transition-colors cursor-pointer shrink-0"
                                                    aria-label="Delete course"
                                                >
                                                    <Trash2 size={14} className="text-red-500" />
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                onClick={() => setConfirmDeleteId(course.id)}
                                                className="flex-grow flex items-center justify-center gap-1.5 bg-red-50 border border-red-200 text-red-600 hover:bg-red-100/80 text-xs font-bold py-2 rounded-lg transition-colors cursor-pointer"
                                                aria-label="Delete course"
                                            >
                                                <Trash2 size={14} />
                                                <span>Delete Course</span>
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                )})}
            </div>

            {confirmDeleteId !== null && createPortal(
                <div className="fixed inset-0 bg-black/60 z-[9999] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 p-6 rounded-3xl shadow-2xl flex flex-col items-center max-w-sm w-full text-center animate-entrance animate-in fade-in zoom-in-95 duration-200">
                        <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-955/20 border border-red-100 dark:border-red-900/50 flex items-center justify-center mb-4">
                            <Trash2 size={22} className="text-red-500" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white font-jakarta mb-2">Delete this course?</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium font-inter mb-6 leading-relaxed">
                            This will permanently remove the course from your list. This action cannot be undone.
                        </p>
                        <div className="flex gap-3 w-full">
                            <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="flex-grow py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer font-jakarta"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => handleDeleteCourse(confirmDeleteId)}
                                className="flex-grow py-2.5 bg-red-500 hover:bg-red-600 text-white font-bold text-xs rounded-xl transition-all cursor-pointer border-none font-jakarta"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {selectedRejectReason !== null && createPortal(
                <div className="fixed inset-0 bg-black/60 z-[9999] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 p-6 rounded-3xl shadow-2xl flex flex-col max-w-sm w-full text-left animate-entrance animate-in fade-in zoom-in-95 duration-200">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 ${
                            selectedRejectIsChange
                                ? "bg-orange-50 border border-orange-100"
                                : "bg-red-50 dark:bg-red-955/20 border border-red-100 dark:border-red-900/50"
                        }`}>
                            <Info size={22} className={selectedRejectIsChange ? "text-orange-500" : "text-red-500"} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white font-jakarta mb-1">
                            {selectedRejectIsChange ? "Change Request Details" : "Course Rejected"}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mb-4 truncate w-full">
                            For course: <span className="text-slate-700 dark:text-slate-300 font-bold">{selectedRejectCourseTitle}</span>
                        </p>

                        <div className={`rounded-2xl p-4 mb-6 ${
                            selectedRejectIsChange
                                ? "bg-orange-50/60 border border-orange-200/70"
                                : "bg-red-50/50 dark:bg-red-955/10 border border-red-100/60 dark:border-red-950/40"
                        }`}>
                            <h4 className={`text-[10px] font-extrabold uppercase tracking-wider mb-1.5 font-jakarta ${
                                selectedRejectIsChange ? "text-orange-700" : "text-red-700 dark:text-red-400"
                            }`}>
                                {selectedRejectIsChange ? "Changes requested by administrator" : "Rejection reason"}
                            </h4>
                            <p className="text-xs text-slate-700 dark:text-slate-300 font-medium leading-relaxed whitespace-pre-line">
                                {selectedRejectIsChange
                                    ? selectedRejectReason.replace(/^Change Request:\s*/i, "")
                                    : selectedRejectReason}
                            </p>
                        </div>

                        <div className="flex justify-end w-full">
                            <button
                                onClick={() => {
                                    setSelectedRejectReason(null);
                                    setSelectedRejectCourseTitle("");
                                    setSelectedRejectIsChange(false);
                                }}
                                className="py-2.5 px-5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer border-none font-jakarta shadow-md shadow-slate-100"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {filteredCourses.length === 0 && (
                <div className="text-center py-20 text-slate-400 font-bold text-sm">
                    No {activeTab.toLowerCase()} courses found.
                </div>
            )}
        </div>
    );
}
