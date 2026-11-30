import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import Hls from 'hls.js'
import { 
  ChevronLeft, ChevronDown, Play, BookOpen, 
  Check, X, Award, AlertTriangle, Video, FileText, Smartphone
} from 'lucide-react'
import { getAdminCourseById, approveCourse, rejectCourse, requestChangeCourse } from '../../services/Admin.service'

// Helper to map and format section quiz data for preview/audit
const getSectionQuiz = (section) => {
  if (section.quiz && section.quiz.questions && section.quiz.questions.length > 0) {
    const questions = section.quiz.questions.map((q) => {
      if (q.text && Array.isArray(q.options) && typeof q.options[0] === 'object') {
        return q;
      }

      const questionText = q.text || q.question || "";
      const rawOptions = q.options || [];
      const correctAnswer = q.correct_answer || q.correctAnswer || "";

      const mappedOptions = rawOptions.map((opt) => {
        if (typeof opt === 'object' && opt !== null) {
          return opt;
        }
        return {
          text: String(opt),
          isCorrect: String(opt).trim() === correctAnswer.trim()
        };
      });

      return {
        text: questionText,
        options: mappedOptions,
        explanation: q.explanation || ""
      };
    });

    return {
      title: section.quiz.title || "Section Quiz",
      questions: questions
    };
  }
  return null;
};

const getHlsVideoUrl = (url) => {
  if (!url || typeof url !== "string") return url;
  if (!url.includes("cloudinary.com")) return url;

  let segment = "";
  let index = -1;
  for (const s of ["/upload/", "/private/", "/authenticated/"]) {
    index = url.indexOf(s);
    if (index !== -1) {
      segment = s;
      break;
    }
  }
  if (index === -1) return url;
  
  let hlsUrl = url;
  if (hlsUrl.endsWith(".mp4")) {
    hlsUrl = hlsUrl.slice(0, -4) + ".m3u8";
  }

  const insertIndex = index + segment.length;
  const afterSegment = hlsUrl.slice(insertIndex);
  const nextSlashIndex = afterSegment.indexOf("/");
  if (nextSlashIndex !== -1) {
    const firstSegment = afterSegment.slice(0, nextSlashIndex);
    if (firstSegment.includes(",") || firstSegment.includes("_") || firstSegment.includes("auto")) {
      return hlsUrl.slice(0, insertIndex) + "sp_auto" + afterSegment.slice(nextSlashIndex);
    }
  }

  return `${hlsUrl.slice(0, insertIndex)}sp_auto/${hlsUrl.slice(insertIndex)}`;
};

const AdminCourseReviewPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedLesson, setSelectedLesson] = useState(null)
  const [videoNode, setVideoNode] = useState(null)
  
  // Rejection/Request Change states
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [decisionType, setDecisionType] = useState('reject') // 'reject' or 'request-change'
  const [rejectReason, setRejectReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [expandedSections, setExpandedSections] = useState({})
  const [showCourseCard, setShowCourseCard] = useState(false)
  const [showApproveConfirm, setShowApproveConfirm] = useState(false)

  useEffect(() => {
    if (course?.sections) {
      // Expand the first section by default
      const firstSection = course.sections[0];
      if (firstSection) {
        setExpandedSections({ [firstSection.id]: true });
      }
    }
  }, [course]);

  // HLS stream manager
  useEffect(() => {
    if (!videoNode || !selectedLesson?.videoUrl) return;

    const rawUrl = selectedLesson.videoUrl;
    const isCloudinary = rawUrl.includes("cloudinary.com");
    let hlsInstance = null;

    if (isCloudinary) {
      const hlsUrl = getHlsVideoUrl(rawUrl);
      if (Hls.isSupported()) {
        hlsInstance = new Hls({
          maxMaxBufferLength: 10,
          enableWorker: true,
          lowLatencyMode: true,
        });
        hlsInstance.loadSource(hlsUrl);
        hlsInstance.attachMedia(videoNode);
        
        hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
          videoNode.play().catch(() => {});
        });

        hlsInstance.on(Hls.Events.ERROR, (event, data) => {
          if (data.fatal) {
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR:
                hlsInstance.startLoad();
                break;
              case Hls.ErrorTypes.MEDIA_ERROR:
                hlsInstance.recoverMediaError();
                break;
              default:
                videoNode.src = rawUrl;
                break;
            }
          }
        });
      } else if (videoNode.canPlayType('application/vnd.apple.mpegurl')) {
        videoNode.src = hlsUrl;
      } else {
        videoNode.src = rawUrl;
      }
    } else {
      videoNode.src = rawUrl;
    }

    return () => {
      if (hlsInstance) {
        hlsInstance.destroy();
      }
    };
  }, [videoNode, selectedLesson?.videoUrl]);

  const toggleSection = (sectionId) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

  useEffect(() => {
    if (!id) return;
    
    const fetchCourseDetails = async () => {
      setLoading(true);
      try {
        const data = await getAdminCourseById(id);
        if (data) {
          setCourse(data);
          
          // Auto-select the first lesson of the first section to play
          const firstSection = data.sections?.[0];
          const firstLesson = firstSection?.lessons?.[0];
          if (firstLesson) {
            setSelectedLesson({
              ...firstLesson,
              sectionTitle: firstSection.title,
              sectionNumber: 1
            });
          }
        } else {
          toast.error("Failed to load course details.");
        }
      } catch (err) {
        console.error("Error fetching course details:", err);
        toast.error("Error fetching course details: " + err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCourseDetails();
  }, [id]);

  const handleApprove = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await approveCourse(id);
      toast.success("Course approved and published successfully!");
      setShowApproveConfirm(false);
      navigate('/admin/courses');
    } catch (err) {
      toast.error("Failed to approve course: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenRejectModal = (type) => {
    setDecisionType(type);
    let existingReason = course?.rejected_reason || '';
    if (existingReason.startsWith("Change Request: ")) {
      existingReason = existingReason.substring("Change Request: ".length);
    } else if (existingReason.startsWith("Change Request:")) {
      existingReason = existingReason.substring("Change Request:".length);
    }
    setRejectReason(existingReason);
    setShowRejectModal(true);
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!id) return;
    if (!rejectReason.trim()) {
      toast.warning("Please provide a reason.");
      return;
    }
    
    setSubmitting(true);
    try {
      if (decisionType === 'reject') {
        await rejectCourse(id, rejectReason.trim());
        toast.success("Course has been rejected.");
      } else {
        await requestChangeCourse(id, rejectReason.trim());
        toast.success("Change request submitted successfully.");
      }
      setShowRejectModal(false);
      setRejectReason('');
      navigate('/admin/courses');
    } catch (err) {
      toast.error(`Failed to submit decision: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
        <p className="text-sm font-semibold text-slate-500 font-sans">Loading classroom review data...</p>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-8 text-center bg-white rounded-2xl border border-slate-100 shadow-sm">
        <AlertTriangle className="h-14 w-14 text-amber-500 mb-4 animate-bounce" />
        <h2 className="text-xl font-bold text-slate-800">Course Not Found</h2>
        <p className="text-sm text-slate-500 max-w-sm mt-1 mb-6">We could not retrieve the details for this course ID.</p>
        <button 
          onClick={() => navigate('/admin/courses')}
          className="px-5 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold rounded-xl transition-all shadow-sm flex items-center gap-2 text-xs"
        >
          <ChevronLeft size={16} /> Back to Courses
        </button>
      </div>
    );
  }

  const totalLessons = course.sections?.reduce((acc, section) => acc + (section.lessons?.length || 0), 0) || 0;
  
  let totalDurationSeconds = Number(course.total_duration_secs) || 0;
  if (totalDurationSeconds <= 0 && course.sections) {
    totalDurationSeconds = course.sections.flatMap(s => s.lessons || []).reduce((sum, l) => sum + (Number(l.duration_secs) || 0), 0);
  }
  // If there are lessons but no duration set in DB, estimate at 8m 45s (525s) per lesson
  if (totalDurationSeconds <= 0 && totalLessons > 0) {
    totalDurationSeconds = totalLessons * 525;
  }

  let durationText = '';
  if (totalDurationSeconds > 0) {
    const hrs = Math.floor(totalDurationSeconds / 3600);
    const mins = Math.floor((totalDurationSeconds % 3600) / 60);
    if (hrs > 0) {
      durationText = `${hrs}h ${mins}m`;
    } else {
      durationText = `${mins}m`;
    }
  } else {
    durationText = '0h 0m';
  }

  const totalQuizzes = course.sections?.length || 0;
  const quizzesText = totalQuizzes > 0 ? `${totalQuizzes} Quiz${totalQuizzes === 1 ? '' : 'zes'}` : 'Interactive Quizzes';

  return (
    <div className="flex flex-col gap-4 pb-24 lg:pb-12 w-full max-w-7xl mx-auto font-sans relative bg-white px-4 md:px-8 py-6 rounded-2xl">
      <style>{`
        span.admin-status-published {
          background-color: #dcfce7 !important;
          border-color: #bbf7d0 !important;
          color: #15803d !important;
        }

        span.admin-status-pending {
          background-color: #fef9c3 !important;
          border-color: #fef08a !important;
          color: #a16207 !important;
        }

        span.admin-status-draft {
          background-color: #f1f5f9 !important;
          border-color: #cbd5e1 !important;
          color: #475569 !important;
        }

        span.admin-status-rejected {
          background-color: #fee2e2 !important;
          border-color: #fecaca !important;
          color: #b91c1c !important;
        }
      `}</style>
      
      {/* 1. CLEAN HEADER (Back Button + Title + Status) */}
      <div className="flex items-start justify-between gap-4 py-3 border-b border-slate-100">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => navigate('/admin/courses')}
            className="w-9 h-9 shrink-0 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 transition-colors shadow-sm cursor-pointer"
            title="Back to Courses"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 style={{ fontFamily: "'Outfit', sans-serif" }} className="text-base md:text-lg font-bold text-slate-900 tracking-tight truncate">
                {course.title_en}
              </h1>
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border shrink-0 ${
                course.status === 'published' ? 'admin-status-published bg-green-50 text-green-700 border-green-200' :
                course.status === 'pending review' ? 'admin-status-pending bg-yellow-50 text-amber-600 border-yellow-200' :
                course.status === 'draft' ? 'admin-status-draft bg-slate-50 text-slate-600 border-slate-200' :
                course.status === 'rejected' && course.rejected_reason?.startsWith("Change Request:") ? 'bg-orange-50 text-orange-700 border-orange-200' :
                'admin-status-rejected bg-red-50 text-red-700 border-red-200'
              }`}>
                {course.status === 'pending review' ? 'Pending' : 
                 course.status === 'rejected' && course.rejected_reason?.startsWith("Change Request:") ? 'Needs Changes' : 
                 course.status}
              </span>
            </div>
            <p style={{ fontFamily: "'Outfit', sans-serif" }} className="text-[11px] text-slate-400 mt-0.5 font-normal truncate">
              Instructor: <span className="font-semibold text-slate-600">{course.teacher?.fullName || 'Unknown'}</span> <span className="hidden sm:inline">({course.teacher?.email})</span>
            </p>
          </div>
        </div>
      </div>

      {/* Mobile sticky action bar — shown below lg */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 px-4 pr-16 py-3 flex items-center gap-2 shadow-[0_-4px_20px_rgba(15,23,42,0.08)]">
        <button
          onClick={() => navigate('/admin/courses')}
          className="flex-1 px-3 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs transition-all cursor-pointer bg-white"
        >
          Cancel
        </button>
        {course.status !== 'draft' && (
          <>
            <button
              onClick={() => handleOpenRejectModal('reject')}
              className="flex-1 px-3 py-2.5 border border-red-500 hover:bg-red-50 text-red-500 font-bold rounded-xl text-xs transition-all cursor-pointer bg-white"
            >
              Reject
            </button>
            <button
              onClick={() => handleOpenRejectModal('request-change')}
              className="flex-1 px-3 py-2.5 border border-orange-500 hover:bg-orange-50 text-orange-500 font-bold rounded-xl text-xs transition-all cursor-pointer bg-white"
            >
              Request Changes
            </button>
          </>
        )}
        {course.status !== 'published' && (
          <button
            onClick={() => setShowApproveConfirm(true)}
            className="flex-1 px-3 py-2.5 bg-black hover:bg-neutral-800 text-white font-bold rounded-xl text-xs transition-all cursor-pointer"
          >
            Approve
          </button>
        )}
      </div>

      {/* 2. MAIN WORKSPACE — LEFT=flex-1 (video+curriculum), RIGHT=300px collapsible panel */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">

        {/* ── LEFT COLUMN (flex-1): Video Player → Course Curriculum ── */}
        <div className="w-full lg:flex-1 min-w-0 flex flex-col gap-4">

          {/* Video Player or Quiz Audit — 16:9 */}
          <div className="w-full aspect-video bg-slate-950 rounded-2xl overflow-hidden shadow-lg relative border border-slate-900">
            {selectedLesson?.isQuiz ? (
              <div className="absolute inset-0 bg-slate-950 p-6 text-white overflow-y-auto custom-scrollbar">
                <div className="flex items-center gap-2 mb-4 border-b border-slate-800 pb-3">
                  <div className="w-9 h-9 bg-yellow-500/10 rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-yellow-400" />
                  </div>
                  <div>
                    <span className="text-[10px] bg-yellow-500/10 text-yellow-400 font-extrabold px-2 py-0.5 rounded font-sans uppercase">
                      Quiz Audit
                    </span>
                    <h3 className="text-sm font-bold text-white mt-0.5 font-jakarta break-all">
                      {selectedLesson.title || "Interactive Quiz"}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  {selectedLesson.quiz?.questions?.map((q, idx) => (
                    <div key={idx} className="bg-slate-900/40 border border-slate-850 rounded-xl p-4">
                      <h4 className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-2 font-jakarta">
                        Question {idx + 1}
                      </h4>
                      <p className="text-xs font-bold text-white mb-3 break-all">
                        {q.text}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options?.map((opt, oIdx) => (
                          <div 
                            key={oIdx} 
                            className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border gap-3 ${
                              opt.isCorrect 
                                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" 
                                : "bg-slate-950/40 border-slate-900 text-slate-500"
                            }`}
                          >
                            <span className="break-all min-w-0 flex-1">{opt.text}</span>
                            {opt.isCorrect && (
                              <span className="text-[9px] bg-emerald-500/20 text-emerald-400 font-bold px-1.5 py-0.5 rounded shrink-0">
                                Correct
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                      {q.explanation && (
                        <p className="text-[10px] text-slate-400 mt-2 italic bg-slate-900/50 p-2 rounded border border-slate-800 break-all">
                          Explanation: {q.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : selectedLesson?.videoUrl ? (
              <video
                ref={setVideoNode}
                controls
                preload="metadata"
                controlsList="nodownload"
                onContextMenu={(e) => e.preventDefault()}
                className="w-full h-full object-contain"
                key={selectedLesson.id}
                autoPlay
                playsInline
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-900">
                <BookOpen className="h-16 w-16 text-yellow-400 mb-4 animate-pulse" />
                <h3 className="text-base font-bold text-white">Select a lesson to begin auditing</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm">
                  Click any lesson from the curriculum outline below to play the lesson video.
                </p>
              </div>
            )}
          </div>

          {/* Course Curriculum panel */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col">
            {/* Header bar */}
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-slate-800 text-sm font-sans">Course Curriculum</h3>
              <span className="text-[10px] bg-teal-500/15 text-teal-400 border border-teal-500/30 font-bold px-2.5 py-0.5 rounded-full font-sans">
                {course.sections?.length || 0} Sections
              </span>
            </div>

            {/* Scrollable section list */}
            <div className="overflow-y-auto divide-y divide-slate-100" style={{ maxHeight: '520px' }}>
              {course.sections && course.sections.length > 0 ? (
                course.sections.map((section, sIdx) => {
                  const isExpanded = !!expandedSections[section.id];
                  return (
                    <div key={section.id} className="bg-white">
                      <button
                        onClick={() => toggleSection(section.id)}
                        className="w-full flex items-center justify-between px-5 py-3.5 text-left focus:outline-none hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <h4
                          style={{ fontFamily: "'Outfit', sans-serif" }}
                          className="font-extrabold text-[13px] text-slate-800 uppercase tracking-wider border-l-[3px] border-red-500 pl-3 select-none"
                        >
                          Section {sIdx + 1}: {section.title}
                        </h4>
                        <ChevronDown
                          size={16}
                          className={`text-slate-400 transition-transform duration-200 shrink-0 ml-3 ${isExpanded ? 'rotate-180' : ''}`}
                        />
                      </button>

                      {isExpanded && (
                        <div className="flex flex-col gap-1 px-4 pb-3 animate-in fade-in duration-150">
                          {section.lessons && section.lessons.length > 0 ? (
                            section.lessons.map((lesson, lIdx) => {
                              const isSelected = !selectedLesson?.isQuiz && selectedLesson?.id === lesson.id;
                              return (
                                <button
                                  key={lesson.id}
                                  onClick={() => setSelectedLesson({
                                    ...lesson,
                                    sectionTitle: section.title,
                                    sectionNumber: sIdx + 1
                                  })}
                                  className={`w-full text-left px-3 py-2 rounded-xl transition-all flex items-center justify-between border cursor-pointer ${
                                    isSelected
                                      ? "bg-slate-100 border-slate-200 text-slate-900 font-bold"
                                      : "bg-white border-transparent hover:bg-slate-50 text-slate-700"
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    {isSelected
                                      ? <Video size={13} className="text-slate-700 shrink-0" />
                                      : <Play size={13} className="text-slate-400 shrink-0" />
                                    }
                                    <span className="text-xs font-semibold truncate font-sans">
                                      {lIdx + 1}. {lesson.title}
                                    </span>
                                  </div>
                                  <span className="text-[10px] text-slate-400 font-sans shrink-0 ml-2">
                                    {lesson.duration_secs ? `${Math.floor(lesson.duration_secs / 60)}m` : "0m"}
                                  </span>
                                </button>
                              );
                            })
                          ) : (
                            <p className="text-[10px] text-slate-400 italic pl-2 py-1 font-sans">No lessons in this section</p>
                          )}

                          {/* Section Quiz Button */}
                          {(() => {
                            const quizData = getSectionQuiz(section);
                            if (!quizData) return null;
                            const isQuizSelected = selectedLesson?.isQuiz && selectedLesson?.sectionId === section.id;
                            return (
                              <button
                                onClick={() => setSelectedLesson({
                                  id: `quiz-${section.id}`,
                                  title: quizData.title || "Quiz",
                                  isQuiz: true,
                                  quiz: quizData,
                                  sectionId: section.id,
                                  sectionTitle: section.title,
                                  sectionNumber: sIdx + 1
                                })}
                                className={`w-full text-left px-3 py-2 rounded-xl transition-all flex items-center justify-between border cursor-pointer ${
                                  isQuizSelected
                                    ? "bg-slate-100 border-slate-200 text-slate-900 font-bold"
                                    : "bg-white border-transparent hover:bg-slate-50 text-slate-700"
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <FileText size={13} className={isQuizSelected ? "text-slate-700 shrink-0" : "text-slate-450 shrink-0"} />
                                  <span className="text-xs font-semibold truncate font-sans">
                                    {quizData.title || "Quiz"}
                                  </span>
                                </div>
                                <span className="text-[9px] bg-yellow-50 text-yellow-600 border border-yellow-200 px-1.5 py-0.5 rounded font-extrabold uppercase font-sans shrink-0 ml-2">
                                  Quiz
                                </span>
                              </button>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs italic">
                  No syllabus sections listed for this course.
                </div>
              )}
            </div>
          </div>

        </div>

        {/* ── RIGHT COLUMN (300px): Desktop only course card panel ── */}
        <div className="hidden lg:flex w-[300px] shrink-0 flex-col gap-3">

          {/* Collapsible toggle header */}
          <button
            onClick={() => setShowCourseCard(prev => !prev)}
            className="w-full flex items-center justify-between px-4 py-3 bg-white border border-slate-200 rounded-2xl shadow-sm hover:bg-slate-50 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-2.5">
              <BookOpen size={15} className="text-slate-500 shrink-0" />
              <span style={{ fontFamily: "'Outfit', sans-serif" }} className="text-sm font-bold text-slate-800">
                Course card &amp; details
              </span>
            </div>
            <ChevronDown
              size={16}
              className={`text-slate-400 transition-transform duration-300 shrink-0 ${showCourseCard ? 'rotate-180' : ''}`}
            />
          </button>

          {/* Collapsible content — visible when showCourseCard is true */}
          {showCourseCard && (
            <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-top-2 duration-200">

              {/* Thumbnail */}
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden shadow-md cursor-pointer group border border-slate-200">
                {course.thumbnailUrl ? (
                  <img src={course.thumbnailUrl} alt="Course thumbnail" className="absolute inset-0 w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 bg-slate-800 flex items-center justify-center text-slate-400 text-xs font-bold">No Image</div>
                )}
                <div className="absolute inset-0 bg-black/25 group-hover:bg-black/40 transition-colors" />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
                  <div className="w-11 h-11 bg-white/25 rounded-full flex items-center justify-center border-2 border-white/60 group-hover:scale-105 transition-transform backdrop-blur-sm">
                    <Play className="w-4 h-4 text-white fill-white ml-0.5" />
                  </div>
                  <span style={{ fontFamily: "'Outfit', sans-serif" }} className="text-[11px] font-bold text-white tracking-wide">
                    Preview this course
                  </span>
                </div>
              </div>

              {/* Price row */}
              <div className="flex items-baseline gap-2 flex-wrap">
                <span style={{ fontFamily: "'Outfit', sans-serif" }} className="text-xl font-bold text-slate-900">
                  ${parseFloat(course.price || 0).toFixed(2)}
                </span>
                {course.original_price && parseFloat(course.original_price) > parseFloat(course.price) && (
                  <>
                    <span style={{ fontFamily: "'Outfit', sans-serif" }} className="text-xs text-slate-400 line-through font-medium">
                      ${parseFloat(course.original_price).toFixed(2)}
                    </span>
                    <span style={{ fontFamily: "'Outfit', sans-serif" }} className="text-xs font-bold text-red-500">
                      {Math.round((1 - parseFloat(course.price) / parseFloat(course.original_price)) * 100)}%OFF
                    </span>
                  </>
                )}
              </div>

              {/* Enroll Now */}
              <button className="w-full bg-cyan-500 text-white font-bold py-3 rounded-xl text-xs font-sans shadow-sm pointer-events-none">
                Enroll Now
              </button>

              {/* Try Free Preview */}
              <button className="w-full border border-slate-300 text-slate-700 font-bold py-3 rounded-xl text-xs pointer-events-none bg-white">
                Try Free Preview
              </button>

              {/* Meta list */}
              <ul className="space-y-2 pt-1 border-t border-slate-100 text-xs text-slate-600 font-medium font-sans">
                <li className="flex items-center gap-2">
                  <Video size={13} className="text-slate-500 shrink-0" />
                  <span>{durationText} on-demand video</span>
                </li>
                <li className="flex items-center gap-2">
                  <FileText size={13} className="text-slate-500 shrink-0" />
                  <span>{quizzesText}</span>
                </li>
                <li className="flex items-center gap-2">
                  <BookOpen size={13} className="text-slate-500 shrink-0" />
                  <span>{totalLessons} Lesson{totalLessons === 1 ? '' : 's'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Smartphone size={13} className="text-slate-500 shrink-0" />
                  <span>Access on desktop and mobile</span>
                </li>
                <li className="flex items-center gap-2">
                  <Award size={13} className="text-slate-500 shrink-0" />
                  <span>Certificate of completion</span>
                </li>
              </ul>

              {/* Divider */}
              <div className="border-t border-slate-100 pt-3 flex flex-col gap-1">
                <span style={{ fontFamily: "'Outfit', sans-serif" }} className="text-[10px] font-bold text-orange-500 uppercase tracking-widest block">
                  {course.category?.[0]?.name || "Course"}
                </span>
                <h2 style={{ fontFamily: "'Outfit', sans-serif" }} className="text-base font-bold text-slate-900 leading-tight">
                  {course.title_en}
                </h2>
                {course.description && (
                  <p style={{ fontFamily: "'Outfit', sans-serif" }} className="text-xs text-slate-500 leading-relaxed font-normal mt-1">
                    {course.description}
                  </p>
                )}
                <p style={{ fontFamily: "'Outfit', sans-serif" }} className="text-[11px] text-slate-400 mt-1 font-normal">
                  Created by <span className="text-orange-500 font-semibold">{course.teacher?.fullName || 'Unknown'}</span>
                </p>
              </div>

              {/* What you'll learn */}
              {course.what_you_learn && (
                <div className="border border-slate-200 rounded-2xl p-4 bg-white">
                  <h3 style={{ fontFamily: "'Outfit', sans-serif" }} className="text-xs font-bold text-slate-900 mb-3">What you'll learn</h3>
                  <ul className="flex flex-col gap-2">
                    {course.what_you_learn.split('\n').filter(p => p.trim()).map((point, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="w-1 h-1 bg-slate-400 mt-[7px] shrink-0 block rounded-full"></span>
                        <span style={{ fontFamily: "'Outfit', sans-serif" }} className="text-[11px] text-slate-700 leading-relaxed font-medium">
                          {point.replace(/^[•\-\s*▪]+/, '')}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Admin action buttons */}
              <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => navigate('/admin/courses')}
                  className="w-full px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs transition-all cursor-pointer bg-white text-center"
                >
                  Cancel
                </button>
                
                {/* Reject and Request Change are available on any course except drafts */}
                {course.status !== 'draft' && (
                  <>
                    <button
                      onClick={() => handleOpenRejectModal('reject')}
                      className="w-full px-4 py-2.5 border border-red-500 hover:bg-red-50 text-red-500 font-bold rounded-xl text-xs transition-all cursor-pointer bg-white text-center"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleOpenRejectModal('request-change')}
                      className="w-full px-4 py-2.5 border border-orange-500 hover:bg-orange-50 text-orange-500 font-bold rounded-xl text-xs transition-all cursor-pointer bg-white text-center"
                    >
                      Request change
                    </button>
                  </>
                )}

                {/* Approve & Publish only makes sense if the course is not yet published */}
                {course.status !== 'published' && (
                  <button
                    onClick={() => setShowApproveConfirm(true)}
                    className="w-full px-4 py-2.5 bg-black hover:bg-neutral-800 text-white font-bold rounded-xl text-xs transition-all cursor-pointer text-center"
                  >
                    Approve &amp; Publish
                  </button>
                )}
              </div>

            </div>
          )}

        </div>
      </div>

      {/* 4. REJECTION/REQUEST CHANGE DIALOG MODAL */}
      {showRejectModal && (
        <div 
          onClick={() => {
            setShowRejectModal(false);
            setRejectReason('');
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200 cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-100 cursor-default"
          >
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100">
              <h2 className="text-sm font-extrabold text-slate-850 uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle size={16} className="text-red-500" />
                {decisionType === 'reject' ? 'Reject Course Submission' : 'Request Changes for Course'}
              </h2>
              <button 
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectReason('');
                }}
                className="text-slate-400 hover:text-slate-600 duration-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleRejectSubmit}>
              {/* Modal Body */}
              <div className="p-6 space-y-3 font-sans text-xs">
                <p className="text-slate-500 font-medium leading-relaxed">
                  {decisionType === 'reject' 
                    ? 'Provide feedback to the instructor explaining the reasons for rejection.' 
                    : 'Provide feedback to the instructor explaining the changes or corrections requested.'}
                </p>
                <div className="space-y-1 pt-1">
                  <label className="text-slate-700 font-bold block uppercase tracking-wider text-[10px]">
                    Feedback Reason
                  </label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Describe what needs to be changed or corrected (e.g. video quality issue, missing content in Section 2, spelling errors)..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 font-normal leading-relaxed focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-red-400 h-28"
                    required
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end items-center gap-2 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
                <button 
                  type="button"
                  onClick={() => {
                    setShowRejectModal(false);
                    setRejectReason('');
                  }}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-xl duration-200 cursor-pointer text-xs"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={submitting || !rejectReason.trim()}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl duration-200 cursor-pointer text-xs shadow-sm disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. APPROVE CONFIRMATION DIALOG MODAL */}
      {showApproveConfirm && (
        <div 
          onClick={() => setShowApproveConfirm(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200 cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-100 cursor-default"
          >
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100">
              <h2 className="text-sm font-extrabold text-slate-850 uppercase tracking-wider flex items-center gap-1.5">
                <Check size={18} className="text-emerald-500" />
                Approve &amp; Publish Course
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
                Are you sure you want to approve and publish the course <strong>"{course.title_en}"</strong>?
              </p>
              <p className="text-slate-500 font-normal leading-relaxed">
                This action will publish the course live immediately. All registered students on the platform will be able to search, enroll in, and purchase this course.
              </p>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end items-center gap-2 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
              <button 
                type="button"
                onClick={() => setShowApproveConfirm(false)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-xl duration-200 cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button 
                type="button"
                disabled={submitting}
                onClick={handleApprove}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl duration-200 cursor-pointer text-xs shadow-sm disabled:opacity-50"
              >
                {submitting ? 'Approving...' : 'Confirm Approve'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminCourseReviewPage
