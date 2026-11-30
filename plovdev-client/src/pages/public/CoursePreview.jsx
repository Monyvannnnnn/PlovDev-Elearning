import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import axiosClient from '../../api/axiosClient'
import courseAPI from '../../api/courseAPI'
import { Play, Lock, BookOpen, Clock, CreditCard, Hash, ArrowRight, Download, Printer, Settings, MoreVertical, Tv, ChevronLeft, ChevronDown, Volume2, VolumeX, Maximize, Minimize, Pause, Check, X, Grid3x3, ClipboardCheck, RefreshCw, AlertTriangle, Info } from 'lucide-react'
import QuizForm, { SectionQuiz } from './QuizForm'
import CourseReview from './CourseReview'
import { enrollInFreeCourse, initiatePayment, checkPaymentStatus as getPaymentStatus } from '../../services/Payment.service'
import { useNotification } from '../../context/NotificationContext'
import { useAuth } from '../../hooks/useAuth'
import Hls from 'hls.js';
import { jsPDF } from "jspdf";
import { loadAbaScript } from "../../utils/abaScriptLoader";
import { LuNotebookPen } from "react-icons/lu";


// Returns quiz data if the section has a real instructor-created quiz, or null if not.
// We do NOT auto-generate fallback quizzes — only show what the instructor created.
const getSectionQuiz = (section) => {
  if (section.quiz && section.quiz.questions && section.quiz.questions.length > 0) {
    const questions = section.quiz.questions.map((q) => {
      // Check if already in frontend format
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
        options: mappedOptions
      };
    });

    return {
      title: "Quiz",
      questions: questions
    };
  }
  // No instructor-created quiz for this section → return null
  return null;
};

const getAllCurriculumItems = (sections) => {
  if (!sections) return [];
  const items = [];
  sections.forEach(sec => {
    if (sec.lessons) {
      sec.lessons.forEach(l => {
        items.push({
          ...l,
          sectionId: sec.id,
          isQuiz: false
        });
      });
    }
    // Only add a quiz item if the section actually has a real quiz
    const quizData = getSectionQuiz(sec);
    if (quizData) {
      items.push({
        id: `quiz-${sec.id}`,
        title: quizData.title || "Quiz",
        isQuiz: true,
        quiz: quizData,
        sectionId: sec.id
      });
    }
  });
  return items;
};

const getVideoUrlByQuality = (url, selectedQuality) => {
  if (!url || typeof url !== "string") {
    return url;
  }
  
  if (!url.includes("cloudinary.com")) {
    try {
      const urlObj = new URL(url, window.location.origin);
      urlObj.searchParams.set("quality", selectedQuality);
      return urlObj.toString();
    } catch (e) {
      return url;
    }
  }
  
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
  const insertIndex = index + segment.length;
  
  let transform = "";
  if (selectedQuality === "1080p") {
    transform = "w_1920,h_1080,c_limit,q_auto:best";
  } else if (selectedQuality === "720p") {
    transform = "w_1280,h_720,c_limit,q_auto:good";
  } else if (selectedQuality === "480p") {
    transform = "w_854,h_480,c_limit,q_auto:eco";
  } else if (selectedQuality === "360p") {
    transform = "w_640,h_360,c_limit,q_auto:low";
  } else {
    transform = "f_auto,q_auto";
  }
  
  const afterSegment = url.slice(insertIndex);
  const nextSlashIndex = afterSegment.indexOf("/");
  if (nextSlashIndex !== -1) {
    const firstSegment = afterSegment.slice(0, nextSlashIndex);
    if (firstSegment.includes(",") || firstSegment.includes("_") || firstSegment.includes("auto")) {
      const cleanUrl = url.slice(0, insertIndex) + afterSegment.slice(nextSlashIndex + 1);
      return `${cleanUrl.slice(0, insertIndex)}${transform}/${cleanUrl.slice(insertIndex)}`;
    }
  }
  
  return `${url.slice(0, insertIndex)}${transform}/${url.slice(insertIndex)}`;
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

const CoursePreview = () => {
  const { showAlert } = useNotification()
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user: currentUser, isAuthenticated } = useAuth()
  
  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const isCreator = course && currentUser && (
    String(course.teacherId) === String(currentUser.id) || 
    String(course.teacher?.id) === String(currentUser.id) ||
    String(course.userId) === String(currentUser.id) ||
    String(course.user_id) === String(currentUser.id)
  );
  
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isPaymentApproved, setIsPaymentApproved] = useState(false);
  const isPaymentApprovedRef = useRef(false);
  useEffect(() => {
    isPaymentApprovedRef.current = isPaymentApproved;
  }, [isPaymentApproved]);

  const [enrolling, setEnrolling] = useState(false);
  const [checkingEnrollment, setCheckingEnrollment] = useState(true);
  
  const [selectedLesson, setSelectedLesson] = useState(null)
  const [selectedLessonDetails, setSelectedLessonDetails] = useState(null)
  const [videoLoading, setVideoLoading] = useState(false)
  // Video progress and error state hooks
  const [videoError, setVideoError] = useState(null)
  const [showResumeBanner, setShowResumeBanner] = useState(false)
  const [resumedTime, setResumedTime] = useState("")
  const [isBuffering, setIsBuffering] = useState(false)
  const [completedLessonIds, setCompletedLessonIds] = useState(new Set())
  // Quiz completion is stored in the DB (not localStorage) — keyed by sectionId
  const [completedQuizIds, setCompletedQuizIds] = useState(new Set());

  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const wasCompletedRef = useRef(false);

  const allLessons = course?.sections?.flatMap(sec => sec.lessons || []) || [];
  const hasCompletedAllLessons = allLessons.length > 0 && allLessons.every(l => completedLessonIds.has(l.id));

  // Only count sections that actually have a real instructor-created quiz
  const allQuizzes = (course?.sections || []).filter(sec => getSectionQuiz(sec) !== null).map(sec => `quiz-${sec.id}`);
  // If no quizzes exist in the course, don't block completion on quizzes
  const hasCompletedAllQuizzes = allQuizzes.length === 0 || allQuizzes.every(qId => completedQuizIds.has(qId));

  const hasCompletedAll = hasCompletedAllLessons && hasCompletedAllQuizzes;

  // Initialize wasCompletedRef ONCE when loading finishes (not on every hasCompletedAll change)
  const hasInitializedRef = useRef(false);
  useEffect(() => {
    if (!loading && course && !hasInitializedRef.current) {
      hasInitializedRef.current = true;
      wasCompletedRef.current = hasCompletedAll;
    }
  }, [loading, course]);

  // Listen for completion change to trigger success modal
  useEffect(() => {
    if (loading || !course || !hasInitializedRef.current) return;

    if (hasCompletedAll && !wasCompletedRef.current) {
      if (!isCreator) {
        setShowCompletionModal(true);
      }
      wasCompletedRef.current = true;
    } else if (!hasCompletedAll && wasCompletedRef.current) {
      wasCompletedRef.current = false;
    }
  }, [hasCompletedAll, loading, course, isCreator]);

  // Mark quiz complete — optimistic UI + persist to backend
  const handleQuizComplete = async (quizId) => {
    // quizId format: "quiz-{sectionId}"
    const sectionId = String(quizId).replace('quiz-', '');
    // Optimistic update
    setCompletedQuizIds(prev => {
      const newSet = new Set(prev);
      newSet.add(quizId);
      return newSet;
    });
    try {
      await axiosClient.patch(`/courses/${id}/sections/${sectionId}/quiz/complete`);
    } catch (err) {
      console.error('Failed to save quiz completion:', err);
      // Rollback on failure
      setCompletedQuizIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(quizId);
        return newSet;
      });
    }
  };

  // Toggle quiz completion from sidebar checkbox — optimistic UI + persist to backend
  const handleToggleQuizCompletion = async (quizId) => {
    const sectionId = String(quizId).replace('quiz-', '');
    const wasCompleted = completedQuizIds.has(quizId);
    // Optimistic update
    setCompletedQuizIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(quizId)) {
        newSet.delete(quizId);
      } else {
        newSet.add(quizId);
      }
      return newSet;
    });
    try {
      await axiosClient.patch(`/courses/${id}/sections/${sectionId}/quiz/complete`);
    } catch (err) {
      console.error('Failed to toggle quiz completion:', err);
      // Rollback on failure
      setCompletedQuizIds(prev => {
        const newSet = new Set(prev);
        if (wasCompleted) {
          newSet.add(quizId);
        } else {
          newSet.delete(quizId);
        }
        return newSet;
      });
    }
  };
  const [shouldAutoPlay, setShouldAutoPlay] = useState(false)
  const [expandedSections, setExpandedSections] = useState(new Set())

  const toggleSection = (sectionId) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  };

  const videoRef = useRef(null)
  const [videoNode, setVideoNode] = useState(null)
  const lastSeekedLessonRef = useRef(null)
  const [quality, setQuality] = useState("auto")
  const [showQualityMenu, setShowQualityMenu] = useState(false)
  const seekOnLoadRef = useRef(null)
  const [showMoreMenu, setShowMoreMenu] = useState(false)
  const [showSpeedMenu, setShowSpeedMenu] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState(1)

  const videoContainerRef = useRef(null)

  const handleTimeUpdate = useCallback(() => {
    const videoElement = videoRef.current;
    if (!videoElement || !selectedLesson) return;
    const time = videoElement.currentTime;
    setCurrentTime(time);
    if (time > 3) {
      localStorage.setItem(`plovdev_progress_${selectedLesson.id}`, time.toString());
    }
  }, [selectedLesson]);

  const handleLeavePip = useCallback(() => {
    const expectedPath = `/course/${id}/preview`;
    if (window.location.pathname !== expectedPath) {
      window.location.href = expectedPath;
      return;
    }

    const videoElement = videoRef.current;
    if (videoElement) {
      const originalTransform = videoElement.style.transform;
      videoElement.style.transform = 'translateZ(0)';
      videoElement.offsetHeight; // force repaint on video element
      videoElement.style.transform = originalTransform;
    }
    if (videoContainerRef.current) {
      const originalTransform = videoContainerRef.current.style.transform;
      videoContainerRef.current.style.transform = 'translateZ(0)';
      videoContainerRef.current.offsetHeight; // force repaint on container wrapper
      videoContainerRef.current.style.transform = originalTransform;
    }
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
    }
  }, [id]);

  const setVideoRef = useCallback((node) => {
    if (node) {
      if (node._handleLeavePip) {
        node.removeEventListener('leavepictureinpicture', node._handleLeavePip);
      }
      if (node._handleTimeUpdate) {
        node.removeEventListener('timeupdate', node._handleTimeUpdate);
      }

      videoRef.current = node;
      setVideoNode(node);
      node.addEventListener('leavepictureinpicture', handleLeavePip);
      node.addEventListener('timeupdate', handleTimeUpdate);
      node._handleLeavePip = handleLeavePip;
      node._handleTimeUpdate = handleTimeUpdate;
    } else {
      setVideoNode(null);
    }
  }, [handleLeavePip, handleTimeUpdate]);

  // HLS stream manager
  useEffect(() => {
    if (!videoNode || !selectedLessonDetails?.videoUrl) return;

    const rawUrl = selectedLessonDetails.videoUrl;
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
          if (quality && quality !== "auto") {
            const height = parseInt(quality);
            const levelIdx = hlsInstance.levels.findIndex(l => l.height === height);
            if (levelIdx !== -1) {
              hlsInstance.currentLevel = levelIdx;
            }
          } else {
            hlsInstance.currentLevel = -1; // Auto
          }
          
          if (shouldAutoPlay) {
            videoNode.play().catch(() => {});
          }
        });

        hlsInstance.on(Hls.Events.ERROR, (event, data) => {
          if (data.fatal) {
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR:
                console.warn("HLS Network error, recovering...", data);
                hlsInstance.startLoad();
                break;
              case Hls.ErrorTypes.MEDIA_ERROR:
                console.warn("HLS Media error, recovering...", data);
                hlsInstance.recoverMediaError();
                break;
              default:
                console.error("Fatal HLS error, falling back to standard progressive MP4 source", data);
                videoNode.src = getVideoUrlByQuality(rawUrl, quality);
                break;
            }
          }
        });
      } else if (videoNode.canPlayType('application/vnd.apple.mpegurl')) {
        videoNode.src = hlsUrl;
      } else {
        videoNode.src = getVideoUrlByQuality(rawUrl, quality);
      }
    } else {
      videoNode.src = getVideoUrlByQuality(rawUrl, quality);
    }

    return () => {
      if (hlsInstance) {
        hlsInstance.destroy();
      }
    };
  }, [videoNode, selectedLessonDetails?.videoUrl, quality, shouldAutoPlay]);

  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [showMobileVolume, setShowMobileVolume] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showControls, setShowControls] = useState(true)
  const controlsTimeoutRef = useRef(null)

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setShowControls(false);
      }
    }, 2500);
  };

  const handleMouseLeave = () => {
    if (videoRef.current && !videoRef.current.paused) {
      setShowControls(false);
    }
  };

  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
    };
  }, []);

  // Sync fullscreen state
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = () => {
    if (!videoContainerRef.current) return;
    if (!document.fullscreenElement) {
      videoContainerRef.current.requestFullscreen().catch((err) => {
        console.error("Fullscreen error:", err);
      });
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const formatTime = (timeInSeconds) => {
    if (isNaN(timeInSeconds)) return "0:00";
    const mins = Math.floor(timeInSeconds / 60);
    const secs = Math.floor(timeInSeconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  const handleQualityChange = (newQuality) => {
    if (!videoRef.current || !selectedLessonDetails?.videoUrl) return;
    
    const time = videoRef.current.currentTime;
    const isPaused = videoRef.current.paused;
    
    seekOnLoadRef.current = { time, isPaused };
    setIsBuffering(true);
    setQuality(newQuality);
  };

  const handleToggleLessonCompletion = async (lessonId) => {
    if (!lessonId || !id) return;
    const numericLessonId = Number(lessonId);
    
    // Optimistic Update: toggle state immediately
    let wasComplete = false;
    setCompletedLessonIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(numericLessonId)) {
        newSet.delete(numericLessonId);
        wasComplete = true;
      } else {
        newSet.add(numericLessonId);
        wasComplete = false;
      }
      return newSet;
    });

    try {
      const res = await axiosClient.patch(`/courses/${id}/lessons/${numericLessonId}/progress/toggle`);
      if (res.data && res.data.status === 'success') {
        const isComplete = res.data.data.lessonProgress.is_complete;
        setCompletedLessonIds(prev => {
          const newSet = new Set(prev);
          if (isComplete) {
            newSet.add(numericLessonId);
          } else {
            newSet.delete(numericLessonId);
          }
          return newSet;
        });
      }
    } catch (err) {
      console.error("Failed to toggle lesson progress, rolling back state:", err);
      // Rollback the optimistic update on failure
      setCompletedLessonIds(prev => {
        const newSet = new Set(prev);
        if (wasComplete) {
          newSet.add(numericLessonId);
        } else {
          newSet.delete(numericLessonId);
        }
        return newSet;
      });
    }
  };

  const [notification, setNotification] = useState(null)
  const [showCancelConfirmation, setShowCancelConfirmation] = useState(false)

  const showLocalAlert = (title, message, type = 'info') => {
    setNotification({ title, message, type });
  }
  
  // 1. Fetch Course details
  useEffect(() => {
    if (!id) return;
    
    setLoading(true);
    
    // If the user is authenticated, we fetch both the course details and the sections
    // (which includes the quiz questions) in parallel. Otherwise, just fetch the course details.
    const fetchPromises = [courseAPI.getCourseById(id)];
    if (isAuthenticated) {
      fetchPromises.push(axiosClient.get(`/course/${id}/sections`).catch(err => {
        console.error("Failed to load sections with quizzes:", err);
        return null;
      }));
    }

    Promise.all(fetchPromises)
      .then(([courseRes, sectionsRes]) => {
        if (courseRes && courseRes.data && courseRes.data.course) {
          const courseData = courseRes.data.course;
          
          if (sectionsRes && sectionsRes.data && sectionsRes.data.sections) {
            courseData.sections = sectionsRes.data.sections;
          }
          
          setCourse(courseData);
          if (courseData.sections) {
            setExpandedSections(new Set(courseData.sections.map(s => s.id)));
          }
          
          // Auto-select the clicked lesson from session storage or fallback to the first lesson
          const storedLessonId = sessionStorage.getItem('playLessonId');
          const storedSectionId = sessionStorage.getItem('playLessonSectionId');
          sessionStorage.removeItem('playLessonId');
          sessionStorage.removeItem('playLessonSectionId');
          
          let targetLesson = null;
          if (storedLessonId && storedSectionId && courseData.sections) {
            for (const sec of courseData.sections) {
              if (String(sec.id) === String(storedSectionId)) {
                const found = sec.lessons?.find(l => String(l.id) === String(storedLessonId));
                if (found) {
                  targetLesson = { ...found, sectionId: sec.id };
                  break;
                }
              }
            }
          }

          if (targetLesson) {
            setSelectedLesson(targetLesson);
          } else {
            const firstSection = courseData.sections?.[0];
            const firstLesson = firstSection?.lessons?.[0];
            if (firstLesson) {
              setSelectedLesson({
                ...firstLesson,
                sectionId: firstSection.id
              });
            }
          }
        }
      })
      .catch(err => {
        console.error("Failed to load course preview:", err);
        setError(err.response?.data?.message || err.message || "Failed to load course details");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id, isAuthenticated]);

  // 2. Fetch Enrollment status
  useEffect(() => {
    if (!isAuthenticated) {
      setIsEnrolled(false);
      setCheckingEnrollment(false);
      return;
    }

    setCheckingEnrollment(true);
    // Fetch student's enrolled courses to check if enrolled
    axiosClient.get('/enrollments/my-courses')
      .then(res => {
        if (res.data && res.data.data) {
          // Check if this course ID matches any enrolled course
          const enrolledList = res.data.data;
          const match = enrolledList.some(item => String(item.courseId) === String(id));
          if (match) {
            setIsEnrolled(true);
          }
        }
      })
      .catch(err => console.error("Failed to load enrolled courses:", err))
      .finally(() => {
        setCheckingEnrollment(false);
      });
  }, [id, isAuthenticated]);

  // Fetch completed lessons
  useEffect(() => {
    if (!isAuthenticated || !id) {
      setCompletedLessonIds(new Set());
      return;
    }

    axiosClient.get(`/courses/${id}/progress/lessons`)
      .then(res => {
        if (res.data && res.data.data) {
          const ids = new Set(res.data.data.map(item => item.lessonId));
          setCompletedLessonIds(ids);
        }
      })
      .catch(err => console.error("Failed to load completed lessons:", err));
  }, [id, isAuthenticated, isEnrolled]);

  // Fetch completed quiz sections from backend (DB-persisted, replaces localStorage)
  useEffect(() => {
    if (!isAuthenticated || !id) {
      setCompletedQuizIds(new Set());
      return;
    }

    axiosClient.get(`/courses/${id}/progress/quizzes`)
      .then(res => {
        if (res.data && res.data.data) {
          // Build set of "quiz-{sectionId}" strings matching our local format
          const ids = new Set(res.data.data.map(item => `quiz-${item.sectionId}`));
          setCompletedQuizIds(ids);
        }
      })
      .catch(err => console.error("Failed to load completed quizzes:", err));
  }, [id, isAuthenticated, isEnrolled]);

  // Check if course belongs to user (enrolled, admin, or teacher owner)
  const hasFullAccess = isEnrolled || isPaymentApproved || (currentUser && currentUser.role === 'admin') || isCreator;

  // 3. Fetch Lesson details when selectedLesson changes
  useEffect(() => {
    setVideoError(null);
    setIsBuffering(false);
    seekOnLoadRef.current = null;
    if (!selectedLesson) {
      setSelectedLessonDetails(null);
      return;
    }

    if (selectedLesson.isQuiz) {
      setSelectedLessonDetails(null);
      return;
    }

    const canAccess = selectedLesson.is_free_preview || hasFullAccess;
    if (!canAccess) {
      setSelectedLessonDetails(null);
      return;
    }

    // Fetch details to get the video URL
    const token = sessionStorage.getItem('accessToken');
    if (!selectedLesson.is_free_preview && !token) {
      setSelectedLessonDetails(null);
      return;
    }

    setVideoLoading(true);
    axiosClient.get(`/section/${selectedLesson.sectionId}/lesson/${selectedLesson.id}`)
      .then(res => {
        if (res.data && res.data.lesson) {
          setSelectedLessonDetails(res.data.lesson);
        }
      })
      .catch(err => {
        console.error("Failed to load lesson video details:", err);
        setSelectedLessonDetails(null);
      })
      .finally(() => {
        setVideoLoading(false);
      });

  }, [selectedLesson, hasFullAccess]);



  // PayWay Payment state
  const [showPaymentOverlay, setShowPaymentOverlay] = useState(false);
  const [showPaymentMethodModal, setShowPaymentMethodModal] = useState(false);
  const [paymentPolling, setPaymentPolling] = useState(false);
  const [paymentError, setPaymentError] = useState(null);
  const [activeTranId, setActiveTranId] = useState("");
  const [pollingIntervalId, setPollingIntervalId] = useState(null);
  const [selectedPayMethod, setSelectedPayMethod] = useState("khqr");
  const [showStripeIframeModal, setShowStripeIframeModal] = useState(false);
  const [stripeIframeUrl, setStripeIframeUrl] = useState("");

  useEffect(() => {
    const handleStripeMessage = (e) => {
      const data = e.data;
      if (data && data.type === 'stripe_payment_success') {
        setShowStripeIframeModal(false);
        if (data.transactionId || data.tran_id) {
          setActiveTranId(data.transactionId || data.tran_id);
        }
        isPaymentApprovedRef.current = true;
        setIsPaymentApproved(true);
        setIsEnrolled(true);
        setPaymentPolling(false);
        setEnrolling(false);
        setShowPaymentOverlay(true);
      } else if (data && data.type === 'close_stripe_modal') {
        setShowStripeIframeModal(false);
      }
    };
    window.addEventListener('message', handleStripeMessage);
    return () => window.removeEventListener('message', handleStripeMessage);
  }, []);

  const handleClosePaymentMethodModal = () => {
    setShowPaymentMethodModal(false);
  };

  const cleanupAbaPaywayDom = () => {
    try {
      if (window.AbaPayway && typeof window.AbaPayway.closeCheckout === "function") {
        window.AbaPayway.closeCheckout(false);
      }
    } catch (e) {
      console.warn("AbaPayway.closeCheckout error:", e);
    }

    const selectors = [
      "#aba_main_modal",
      "#aba-checkout",
      ".aba-checkout-desktop",
      ".aba-modal-backdrop",
      ".aba_checkout_column",
      "#aba_webservice",
      'iframe[name="aba_webservice"]',
      'iframe[src*="payway"]',
      "#aba_merchant_request",
      ".aba-modal-close",
      ".aba-close-button",
      "#aba_checkout_open_exit_modal_mini_app"
    ];

    selectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => el.remove());
    });

    document.body.style.overflow = 'visible';
    document.body.style.overflowY = 'visible';
    document.body.classList.remove('modal-open');
  };

  const handleForceCloseCheckout = (isExplicitCancel = false) => {
    if (pollingIntervalId) {
      clearInterval(pollingIntervalId);
    }

    const currentTranId = activeTranId;
    cleanupAbaPaywayDom();

    if (isPaymentApproved) {
      setPaymentPolling(false);
      setShowPaymentOverlay(true);
      return;
    }

    if (currentTranId) {
      getPaymentStatus(currentTranId)
        .then(res => {
          const paymentStatus = res?.data?.payment?.status?.toUpperCase();
          if (paymentStatus === 'APPROVED' || paymentStatus === 'SUCCESS') {
            setPaymentPolling(false);
            setIsEnrolled(true);
            setIsPaymentApproved(true);
            setShowPaymentOverlay(true);
          } else if (isExplicitCancel) {
            setPaymentPolling(false);
            setPaymentError("Payment checkout session was closed.");
            setShowPaymentOverlay(true);
          } else {
            setPaymentPolling(true);
            setPaymentError(null);
            let verifyAttempts = 0;
            const maxVerifyAttempts = 5;
            const verifyInterval = setInterval(() => {
              verifyAttempts++;
              getPaymentStatus(currentTranId)
                .then(r => {
                  const s = r?.data?.payment?.status?.toUpperCase();
                  if (s === 'APPROVED' || s === 'SUCCESS') {
                    clearInterval(verifyInterval);
                    setPaymentPolling(false);
                    setIsEnrolled(true);
                    setIsPaymentApproved(true);
                    setShowPaymentOverlay(true);
                  } else if (s === 'DECLINED' || s === 'CANCELLED') {
                    clearInterval(verifyInterval);
                    setPaymentPolling(false);
                    setPaymentError(`Your payment was ${s.toLowerCase()}.`);
                    setShowPaymentOverlay(true);
                  } else if (verifyAttempts >= maxVerifyAttempts) {
                    clearInterval(verifyInterval);
                    setPaymentPolling(false);
                    setPaymentError("We are still verifying your payment. If you have been charged, please refresh the page in a few moments or check your classroom.");
                    setShowPaymentOverlay(true);
                  }
                })
                .catch(() => {
                  if (verifyAttempts >= maxVerifyAttempts) {
                    clearInterval(verifyInterval);
                    setPaymentPolling(false);
                    setPaymentError("Verification failed. Please contact support if you were charged.");
                    setShowPaymentOverlay(true);
                  }
                });
            }, 1500);
          }
        })
        .catch(() => {
          setPaymentPolling(false);
          setPaymentError(isExplicitCancel ? "Payment was cancelled." : "Verification failed. Please refresh.");
          setShowPaymentOverlay(true);
        });
    } else {
      setPaymentPolling(false);
      if (isExplicitCancel) {
        setPaymentError("Payment checkout session was closed.");
        setShowPaymentOverlay(true);
      }
    }
  };

  // Cleanup polling interval on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalId) {
        clearInterval(pollingIntervalId);
      }
    };
  }, [pollingIntervalId]);

  // Listen to messages from ABA PayWay iframe
  useEffect(() => {
    const handlePayWayMessage = (event) => {
      if (event.data && (event.data.type === "aba_payment_success" || event.data.type === "payment_success")) {
        isPaymentApprovedRef.current = true;
        setIsPaymentApproved(true);
        setIsEnrolled(true);
        setPaymentPolling(false);
        setEnrolling(false);
        return;
      }

      if (event.origin && event.origin.includes("payway.com.kh")) {
        console.log("PayWay postMessage received:", event.data);
        const data = event.data;
        if (
          data === "completed" ||
          data === "success" ||
          (data && (data.action === "completed" || data.status === "APPROVED" || data.status === "SUCCESS"))
        ) {
          // Keep PayWay popup open so the student can see ABA's native Success UI
          isPaymentApprovedRef.current = true;
          setIsPaymentApproved(true);
          setIsEnrolled(true);
          setPaymentPolling(false);
          setEnrolling(false);
          return;
        }

        if (
          data === "close" || 
          data === "cancel" || 
          (data && (data.action === "close" || data.status === "CANCELLED" || data.status === "DECLINED"))
        ) {
          const isApproved = isPaymentApprovedRef.current || isPaymentApproved;
          if (!isApproved) {
            handleForceCloseCheckout();
          } else {
            // User closed after viewing the ABA success screen
            cleanupAbaPaywayDom();
            isPaymentApprovedRef.current = true;
            setIsPaymentApproved(true);
            setIsEnrolled(true);
            setPaymentPolling(false);
            setEnrolling(false);
          }
        }
      }
    };

    window.addEventListener("message", handlePayWayMessage);
    return () => {
      window.removeEventListener("message", handlePayWayMessage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pollingIntervalId, showPaymentOverlay, activeTranId, isPaymentApproved]);

  // Temporary override for window.confirm to bypass ABA Payway's native confirm alert
  useEffect(() => {
    if (showPaymentOverlay) {
      const originalConfirm = window.confirm;
      
      window.confirm = (message) => {
        if (message && (message.toLowerCase().includes("close") || message.toLowerCase().includes("sure"))) {
          setTimeout(() => {
            handleForceCloseCheckout();
          }, 10);
          return true;
        }
        return originalConfirm(message);
      };

      return () => {
        window.confirm = originalConfirm;
      };
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showPaymentOverlay]);

  // Listen for Escape key to close the success modal
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && showPaymentOverlay && !paymentPolling) {
        setShowPaymentOverlay(false);
        setPaymentError(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showPaymentOverlay, paymentPolling]);

  const initiatePayWayCheckout = (payway) => {
    loadAbaScript(); // Start loading PayWay script dynamically
    const existingForm = document.getElementById(payway.id);
    if (existingForm) {
      existingForm.remove();
    }

    const form = document.createElement('form');
    form.id = payway.id;
    form.method = payway.method || 'POST';
    form.action = payway.action;
    form.target = payway.target || 'aba_webservice';
    form.style.display = 'none';

    Object.keys(payway.fields).forEach(key => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = payway.fields[key];
      form.appendChild(input);
    });

    document.body.appendChild(form);

    let attempts = 0;
    const maxAttempts = 12; // Poll every 500ms for up to 6 seconds
    const checkInterval = setInterval(() => {
      attempts++;
      if (typeof window.AbaPayway !== 'undefined') {
        clearInterval(checkInterval);
        window.AbaPayway.checkout();
      } else if (attempts >= maxAttempts) {
        clearInterval(checkInterval);
        console.error("AbaPayway plugin not found after 6 seconds.");
        showAlert(
          'Plugin Blocked or Offline', 
          'ABA PayWay checkout plugin could not be loaded. This is often caused by slow network connections, or blocked by adblockers/privacy extensions (e.g. Brave Shield, uBlock Origin). Please disable adblockers, check your internet connection, and try again.', 
          'error'
        );
      }
    }, 500);
  };

  const checkPaymentStatus = (tranId, activeInterval) => {
    getPaymentStatus(tranId)
      .then(res => {
        const paymentStatus = res?.data?.payment?.status?.toUpperCase();
        if (paymentStatus === 'APPROVED' || paymentStatus === 'SUCCESS') {
          isPaymentApprovedRef.current = true;
          setIsPaymentApproved(true);
          setIsEnrolled(true);
          if (activeInterval) clearInterval(activeInterval);
          setPaymentPolling(false);
          setEnrolling(false);
          // Keep PayWay popup open so user can interact with ABA's own Success UI
        } else if (paymentStatus === 'DECLINED' || paymentStatus === 'CANCELLED') {
          if (activeInterval) clearInterval(activeInterval);
          setPaymentPolling(false);
          setEnrolling(false);
          cleanupAbaPaywayDom();
          setPaymentError(`Your payment was ${paymentStatus.toLowerCase()}.`);
          setShowPaymentOverlay(true);
        }
      })
      .catch(err => {
        console.error("Error verifying payment status:", err);
        // Note: we don't clear interval on transient network errors, only log it
      });
  };

  const startPolling = (tranId) => {
    let attempts = 0;
    const maxAttempts = 100; // Polling for ~5 minutes

    const interval = setInterval(() => {
      attempts++;
      if (attempts > maxAttempts) {
        clearInterval(interval);
        setPaymentPolling(false);
        cleanupAbaPaywayDom();
        setPaymentError("Payment verification timed out. If you already completed payment, please check your classroom or contact support.");
        setShowPaymentOverlay(true);
        return;
      }

      checkPaymentStatus(tranId, interval);
    }, 1500);

    return interval;
  };

  const handleEnrollDirect = () => {
    const token = sessionStorage.getItem('accessToken');
    if (!token) {
      navigate('/login');
      return;
    }

    if (enrolling || paymentPolling) return;

    const priceNum = parseFloat(course?.price || 0);

    // 1. FREE COURSE ENROLLMENT FLOW
    if (priceNum === 0) {
      setEnrolling(true);
      setPaymentError(null);
      enrollInFreeCourse(id)
        .then(() => {
          setIsEnrolled(true);
          setShowPaymentOverlay(true);
          setPaymentPolling(false);
        })
        .catch(err => {
          console.error("Failed to enroll in free course:", err);
          const errMsg = err.response?.data?.message || err.message || "Failed to enroll";
          showAlert('Enrollment Failed', errMsg, 'error');
        })
        .finally(() => {
          setEnrolling(false);
        });
      return;
    }

    // 2. PAID COURSE FLOW — show payment selector modal
    setPaymentError(null);
    setSelectedPayMethod("khqr");
    setShowPaymentMethodModal(true);
  };

  const handleSelectPaymentMethod = (paymentOption) => {
    if (enrolling || paymentPolling) return;
    setEnrolling(true);
    setPaymentError(null);
    setIsPaymentApproved(false);
    setShowPaymentMethodModal(false);

    initiatePayment(id, paymentOption, window.location.href, window.location.href)
      .then(res => {
        if (res?.status === 'success' && res?.data?.alreadyPaid) {
          const paymentData = res.data.payment;
          setIsPaymentApproved(true);
          setIsEnrolled(true);
          setActiveTranId(paymentData?.transaction_id || "");
          setShowPaymentOverlay(true);
          setPaymentPolling(false);
          return;
        }

        if (res?.status === 'success' && res?.data?.payway) {
          const paywayData = res.data.payway;
          const tranId = paywayData.fields?.tran_id;
          setActiveTranId(tranId);
          setShowPaymentOverlay(false);
          setPaymentPolling(true);
          initiatePayWayCheckout(paywayData);
          const intervalId = startPolling(tranId);
          setPollingIntervalId(intervalId);
        } else {
          throw new Error("Invalid payment initiation response");
        }
      })
      .catch(err => {
        console.error("Failed to initiate payment:", err);
        const errMsg = err.response?.data?.message || err.message || "Failed to initiate payment";
        showLocalAlert('Payment Failed', errMsg, 'error');
      })
      .finally(() => {
        setEnrolling(false);
      });
  };

  const handleDownloadReceipt = (tranId, amountPaid, courseTitle, payMethod) => {
    const formattedDate = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    const isStripe = payMethod === 'stripe' || (tranId && tranId.startsWith("pi_"));

    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a5",
      });

      const margin = 15;
      const pageWidth = doc.internal.pageSize.getWidth();
      const contentWidth = pageWidth - (margin * 2);

      // Draw header background block (White `#ffffff`)
      doc.setFillColor(255, 255, 255);
      doc.rect(0, 0, pageWidth, 25, "F");

      // Header Title (Navbar style)
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.setTextColor(0, 0, 0); // Black for Plov
      doc.text("Plov", margin, 16);
      
      const plovWidth = doc.getTextWidth("Plov");
      doc.setTextColor(250, 204, 21); // Yellow-400 for Dev
      doc.text("Dev", margin + plovWidth, 16);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(0, 0, 0);
      doc.text("PAYMENT RECEIPT", pageWidth - margin - 32, 15);

      // Date section
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`Issued on: ${formattedDate}`, margin, 35);

      // Add divider line
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(margin, 38, pageWidth - margin, 38);

      // Details header
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      doc.text("Receipt Details", margin, 46);

      // Truncate course title if too long to fit row
      const displayCourseTitle = courseTitle.length > 25 ? courseTitle.substring(0, 22) + "..." : courseTitle;

      // Grid rows
      const startY = 54;
      const rowHeight = 8;
      const rows = [
        { label: "Transaction ID", value: tranId || 'N/A' },
        { label: "Payment Method", value: isStripe ? "Stripe (Visa)" : "ABA PAYWAY" },
        { label: "Product/Course", value: displayCourseTitle },
        { label: "Status", value: "SUCCESSFUL" }
      ];

      rows.forEach((row, index) => {
        const currentY = startY + (index * rowHeight);
        
        // Row label
        doc.setFont("helvetica", "normal");
        doc.setTextColor(148, 163, 184);
        doc.text(row.label, margin, currentY);
        
        // Row value
        doc.setTextColor(51, 65, 85);
        if (row.label === "Status") {
          doc.setFont("helvetica", "bold");
          doc.setTextColor(16, 185, 129);
        } else {
          doc.setFont("helvetica", "normal");
        }
        
        const valueStr = row.value;
        const textWidth = doc.getTextWidth(valueStr);
        doc.text(valueStr, pageWidth - margin - textWidth, currentY);
        
        // Divider
        doc.setDrawColor(241, 245, 249);
        doc.line(margin, currentY + 3, pageWidth - margin, currentY + 3);
      });

      // Total Paid section
      const totalY = startY + (rows.length * rowHeight) + 4;
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, totalY - 4, contentWidth, 14, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      doc.text("Total Paid", margin + 4, totalY + 4);

      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42); // Dark slate
      const totalStr = `$${parseFloat(amountPaid || 0).toFixed(2)}`;
      const totalWidth = doc.getTextWidth(totalStr);
      doc.text(totalStr, pageWidth - margin - 4 - totalWidth, totalY + 4.5);

      // Footer
      const footerY = totalY + 24;
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text("Thank you for your learning journey with PlovDev!", pageWidth / 2, footerY, { align: "center" });
      doc.text("For support, please contact us at support@plovdev.com", pageWidth / 2, footerY + 5, { align: "center" });

      doc.save(`receipt-${tranId || 'payment'}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
      // Fallback to text file in case of any issues
      const receiptText = `========================================
            PLOVDEV RECEIPT
========================================
Status:         SUCCESSFUL
Date/Time:      ${formattedDate}
Transaction ID: ${tranId || 'N/A'}
Payment Method: ${isStripe ? 'Stripe (Visa)' : 'ABA PAYWAY'}
Course:         ${courseTitle}
----------------------------------------
Amount Paid:    $${parseFloat(amountPaid || 0).toFixed(2)}
========================================
Thank you for your learning journey!
PlovDev Team.
`;
      const blob = new Blob([receiptText], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `receipt-${tranId || 'payment'}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  const handleCancelCheckout = () => {
    setShowCancelConfirmation(true);
  };

  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== "undefined") {
      const tabParam = new URLSearchParams(window.location.search).get("tab");
      if (tabParam === "qa") {
        return "qa";
      }
      if (window.innerWidth < 1024) {
        return "curriculum";
      }
    }
    return "about";
  });
  const [qaCount, setQaCount] = useState(0);

  useEffect(() => {
    const tabParam = new URLSearchParams(location.search).get("tab");
    if (tabParam === "qa") {
      setActiveTab("qa");
    }
  }, [location.search]);

  useEffect(() => {
    setQaCount(0);
  }, [selectedLesson, activeTab]);

  if (loading || checkingEnrollment) {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center mt-28">
        <div className="text-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-400 mx-auto mb-4"></div>
          <p className="text-slate-600 font-semibold">Loading classroom...</p>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center mt-28 p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full text-center border border-slate-100">
          <span className="text-5xl mb-4 block">⚠️</span>
          <h2 className="text-xl font-bold text-slate-800 mb-2">Failed to load course</h2>
          <p className="text-sm text-slate-500 mb-6">{error || "Course not found"}</p>
          <button 
            onClick={() => navigate('/courses')}
            className="w-full bg-yellow-400 hover:bg-yellow-500 text-slate-955 font-bold py-2.5 rounded-lg transition-colors"
          >
            Back to courses
          </button>
        </div>
      </div>
    );
  }

  // allLessons, allQuizzes, and completion indicators are computed at the top of the component
  const renderCurriculum = (isMobile = false) => {
    const listContent = (
      <div className={`overflow-y-auto divide-y divide-slate-100 ${isMobile ? 'max-h-[400px]' : ''}`}>
        {course?.sections && course.sections.length > 0 ? (
          course.sections.map((section, sIdx) => {
            const isExpanded = expandedSections.has(section.id);
            return (
              <div key={section.id} className="p-3">
                <div 
                  onClick={() => toggleSection(section.id)}
                  className="flex justify-between items-center cursor-pointer select-none py-1.5 group"
                >
                  <h4 className="font-bold text-xs text-slate-505 hover:text-slate-700 transition-colors uppercase tracking-wider font-sans">
                    Section {sIdx + 1}: {section.title}
                  </h4>
                  <span className="text-slate-400 group-hover:text-slate-655 transition-transform duration-200">
                    <ChevronDown className={`w-5 h-5 transform transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} strokeWidth={2.5} />
                  </span>
                </div>
                
                {isExpanded && (
                  <div className="flex flex-col gap-1.5 mt-2 transition-all duration-200">
                    {section.lessons && section.lessons.length > 0 ? (
                      section.lessons.map((lesson, lIdx) => {
                        const isSelected = selectedLesson?.id === lesson.id;
                        const canPlay = lesson.is_free_preview || hasFullAccess;
                        
                        return (
                          <div
                            key={lesson.id}
                            onClick={() => {
                              setShouldAutoPlay(true);
                              setSelectedLesson({ ...lesson, sectionId: section.id });
                            }}
                            className={`w-full text-left p-2.5 rounded-xl transition-all flex items-center justify-between border cursor-pointer ${
                              isSelected 
                                ? "bg-yellow-50 border-yellow-300 text-yellow-955" 
                                : "bg-white border-transparent hover:bg-slate-50 text-slate-700"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {canPlay ? (
                                <input
                                  type="checkbox"
                                  checked={completedLessonIds.has(lesson.id)}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={() => {
                                    handleToggleLessonCompletion(lesson.id);
                                  }}
                                  className="w-5 h-5 rounded text-yellow-500 focus:ring-yellow-400 border-slate-300 cursor-pointer accent-yellow-500 shrink-0"
                                />
                              ) : (
                                <Lock size={13} className="text-slate-300 shrink-0" />
                              )}
                              <span className={`text-xs font-semibold truncate font-sans ${completedLessonIds.has(lesson.id) ? "text-slate-400" : ""}`}>
                                {lIdx + 1}. {lesson.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {lesson.is_free_preview && !hasFullAccess && (
                                <span className="text-[9px] bg-green-50 text-green-600 border border-green-200 px-1.5 py-0.5 rounded font-bold uppercase font-sans">
                                  Free
                                </span>
                              )}
                              <span className="text-[10px] text-slate-400 font-sans">
                                {lesson.duration_secs 
                                  ? `${Math.floor(lesson.duration_secs / 60)}m`
                                  : "0m"}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-[10px] text-slate-400 italic pl-4">No lessons in this section</p>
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
                              sectionId: section.id
                            })}
                            className={`w-full text-left p-2.5 rounded-xl transition-all flex items-center justify-between border cursor-pointer ${
                                isQuizSelected
                                  ? "bg-yellow-50 border-yellow-300 text-yellow-955"
                                  : "bg-white border-transparent hover:bg-slate-50 text-slate-705"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {hasFullAccess ? (
                                  <input
                                    type="checkbox"
                                    checked={completedQuizIds.has(`quiz-${section.id}`)}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={() => {
                                      handleToggleQuizCompletion(`quiz-${section.id}`);
                                    }}
                                    className="w-5 h-5 rounded text-yellow-500 focus:ring-yellow-400 border-slate-300 cursor-pointer accent-yellow-500 shrink-0"
                                  />
                                ) : (
                                  <span className="w-6 h-6 flex items-center justify-center rounded-lg bg-amber-400/10 shrink-0">
                                    <LuNotebookPen className="w-4 h-4 text-amber-400" />
                                  </span>
                                )}
                                <span className={`text-xs font-bold truncate font-sans ${completedQuizIds.has(`quiz-${section.id}`) ? "text-slate-400 line-through font-medium" : ""}`}>
                                  {quizData.title || "Quiz"}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[9px] bg-yellow-50 text-yellow-600 border border-yellow-200 px-1.5 py-0.5 rounded font-extrabold uppercase font-sans">
                                  Quiz
                                </span>
                              </div>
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
              No curriculum sections found
            </div>
          )}
        </div>
    );

    if (isMobile) {
      return listContent;
    }

    return (
      <div className="bg-white rounded-2xl shadow-sm border border-slate-300 overflow-hidden flex flex-col max-h-[600px]">
        {/* Header */}
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center font-sans">
          <h3 className="font-bold text-slate-805 text-sm">Course Curriculum</h3>
          <span className="text-[10px] bg-yellow-100 text-yellow-805 font-bold px-2 py-0.5 rounded-full">
            {course?.sections?.length || 0} Sections
          </span>
        </div>
        {listContent}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col mt-28">
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Course Header */}
        <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <span className="text-xs font-bold text-amber-800 dark:text-amber-300 uppercase tracking-widest bg-amber-100 dark:bg-amber-950/40 px-2.5 py-1 rounded-full font-sans">
              {course.category?.[0]?.name || "Classroom"}
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 mt-2">
              {course.title_en}
            </h1>
            <p className="text-sm text-slate-505 mt-1">
              Instructor: <span className="font-semibold text-slate-700">{course.teacher?.fullName}</span>
            </p>
          </div>

          {isCreator ? (
            <button
              disabled={true}
              className="px-6 py-3 bg-slate-100 border border-slate-200 text-slate-500 text-sm font-bold rounded-xl cursor-not-allowed flex items-center justify-center gap-2 font-sans"
            >
              <Check className="w-5 h-5 text-emerald-500" strokeWidth={3} />
              Your Course
            </button>
          ) : hasFullAccess || isPaymentApproved ? (
            <button
              disabled={true}
              className="px-6 py-3 bg-slate-100 border border-slate-200 text-slate-400 text-sm font-bold rounded-xl cursor-not-allowed flex items-center justify-center gap-2 font-sans"
            >
              <Check className="w-5 h-5 text-emerald-505" strokeWidth={3} />
              Enrolled
            </button>
          ) : (
            <button
              onClick={handleEnrollDirect}
              disabled={enrolling || paymentPolling}
              className="px-6 py-3 bg-yellow-400 hover:bg-yellow-500 disabled:bg-slate-300 text-slate-950 text-sm font-bold rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              {enrolling || paymentPolling ? "Processing..." : "Enroll in Course"}
            </button>
          )}
        </div>

        {/* Learning Hub Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-4 gap-6 lg:gap-8">
          
          {/* Left Panel: Video Screen + Details */}
          <div className="lg:col-span-2 xl:col-span-3 flex flex-col gap-6 order-2 lg:order-1">
            
            {selectedLesson?.isQuiz ? (
              <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-300 min-h-[500px]">
                <h2 className="text-xl font-extrabold text-slate-800 mb-6 border-b border-slate-100 pb-4">
                  {selectedLesson.title}
                </h2>
                <SectionQuiz 
                  quiz={selectedLesson.quiz} 
                  onComplete={() => {
                    handleQuizComplete(selectedLesson.id);
                    if (course?.sections) {
                      const allItems = getAllCurriculumItems(course.sections);
                      const currentIndex = allItems.findIndex(item => String(item.id) === String(selectedLesson.id));
                      if (currentIndex !== -1 && currentIndex < allItems.length - 1) {
                        const nextItem = allItems[currentIndex + 1];
                        setShouldAutoPlay(true);
                        setSelectedLesson(nextItem);
                      }
                    }
                  }}
                />
              </div>
            ) : (
              <>
                {/* Aspect Video Player */}
                <div 
                  ref={videoContainerRef}
                  className="w-full aspect-video bg-slate-950 rounded-2xl overflow-hidden shadow-2xl relative border border-slate-900 group"
                  onMouseMove={handleMouseMove}
                  onMouseLeave={handleMouseLeave}
                >
                  {videoError ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-305 bg-slate-900 p-6 text-center gap-4 z-10">
                      <span className="text-3xl animate-bounce">⚠️</span>
                      <p className="text-sm font-semibold max-w-md">{videoError}</p>
                      <button
                        onClick={() => {
                          setVideoError(null);
                          setIsBuffering(false);
                          if (videoRef.current) {
                            videoRef.current.load();
                          }
                        }}
                        className="px-5 py-2 bg-yellow-400 hover:bg-yellow-500 text-slate-950 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        Reload Video
                      </button>
                    </div>
                  ) : null}

                  {isBuffering && !videoError && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 text-white z-10 pointer-events-none">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-yellow-400"></div>
                    </div>
                  )}

                  {showResumeBanner && !videoError && (
                    <div className="absolute top-4 left-4 bg-slate-900/90 border border-slate-700/50 backdrop-blur-md px-3 py-1.5 rounded-lg text-white text-[11px] font-semibold flex items-center gap-1.5 z-10">
                      <span className="w-2 h-2 rounded-full bg-yellow-400 animate-ping"></span>
                      Resumed play from {resumedTime}
                    </div>
                  )}

              {videoLoading ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300 gap-3">
                  <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-cyan-400 font-sans"></div>
                  <span className="text-sm font-medium">Loading video player...</span>
                </div>
              ) : selectedLessonDetails?.videoUrl ? (
                <>
                  <video
                    ref={setVideoRef}
                    onContextMenu={(e) => e.preventDefault()}
                    autoPlay={shouldAutoPlay}
                    preload="metadata"
                    playsInline
                    onClick={() => {
                      setShowMoreMenu(false);
                      setShowSpeedMenu(false);
                      setShowQualityMenu(false);
                      if (videoRef.current) {
                        if (videoRef.current.paused) {
                          videoRef.current.play();
                        } else {
                          videoRef.current.pause();
                        }
                      }
                    }}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onVolumeChange={() => {
                      if (videoRef.current) {
                        setVolume(videoRef.current.volume);
                        setIsMuted(videoRef.current.muted);
                      }
                    }}
                    onTimeUpdate={() => {
                      if (!videoRef.current || !selectedLesson) return;
                      if (seekOnLoadRef.current) return;
                      const time = videoRef.current.currentTime;
                      setCurrentTime(time);
                      if (time > 3) {
                        localStorage.setItem(`plovdev_progress_${selectedLesson.id}`, time.toString());
                      }
                    }}
                    onLoadedMetadata={() => {
                      if (!videoRef.current || !selectedLesson) return;
                      
                      // Restore playback speed
                      videoRef.current.playbackRate = playbackSpeed;

                      // Synchronize duration
                      if (videoRef.current && !isNaN(videoRef.current.duration) && videoRef.current.duration > 0) {
                        setDuration(videoRef.current.duration);
                      }

                      if (seekOnLoadRef.current) {
                        const { time, isPaused } = seekOnLoadRef.current;
                        seekOnLoadRef.current = null;
                        videoRef.current.currentTime = time;
                        if (!isPaused) {
                          videoRef.current.play().catch(() => {});
                        }
                        return;
                      }

                      if (lastSeekedLessonRef.current === selectedLesson.id) return;
                      lastSeekedLessonRef.current = selectedLesson.id;

                      const saved = localStorage.getItem(`plovdev_progress_${selectedLesson.id}`);
                      if (saved) {
                        const time = parseFloat(saved);
                        if (time > 5 && time < videoRef.current.duration - 15) {
                          videoRef.current.currentTime = time;
                          const mins = Math.floor(time / 60);
                          const secs = Math.floor(time % 60);
                          const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
                          setResumedTime(formatted);
                          setShowResumeBanner(true);
                          setTimeout(() => setShowResumeBanner(false), 4000);
                        }
                      }
                    }}
                    onDurationChange={() => {
                      if (videoRef.current && !isNaN(videoRef.current.duration) && videoRef.current.duration > 0) {
                        setDuration(videoRef.current.duration);
                      }
                    }}
                    onEnded={async () => {
                      if (!selectedLesson) return;
                      const lessonId = Number(selectedLesson.id);
                      localStorage.removeItem(`plovdev_progress_${selectedLesson.id}`);
                      localStorage.removeItem(`plovdev_progress_${lessonId}`);
                      
                      // Auto mark as completed when the video reaches 100% (ends)
                      if (!completedLessonIds.has(lessonId)) {
                        try {
                          const res = await axiosClient.patch(`/courses/${id}/lessons/${lessonId}/progress/toggle`);
                          if (res.data && res.data.status === 'success') {
                            setCompletedLessonIds(prev => {
                              const newSet = new Set(prev);
                              newSet.add(lessonId);
                              return newSet;
                            });
                          } else {
                            // Fallback local tick
                            setCompletedLessonIds(prev => {
                              const newSet = new Set(prev);
                              newSet.add(lessonId);
                              return newSet;
                            });
                          }
                        } catch (err) {
                          console.error("Failed to auto-toggle lesson progress on end, falling back to local tick:", err);
                          // Fallback local tick
                          setCompletedLessonIds(prev => {
                            const newSet = new Set(prev);
                            newSet.add(lessonId);
                            return newSet;
                          });
                        }
                      }

                      // Auto navigate to the next curriculum item (lesson or quiz)
                      if (course?.sections) {
                        const allItems = getAllCurriculumItems(course.sections);
                        const currentIndex = allItems.findIndex(item => String(item.id) === String(selectedLesson.id));
                        if (currentIndex !== -1 && currentIndex < allItems.length - 1) {
                          const nextItem = allItems[currentIndex + 1];
                          setShouldAutoPlay(true);
                          setSelectedLesson(nextItem);
                        }
                      }
                    }}
                    onError={(e) => {
                      const currentSrc = e.target.src;
                      if (!currentSrc || currentSrc === "" || currentSrc === window.location.href || currentSrc.endsWith('/preview')) {
                        return;
                      }
                      console.error("Video element failed to load source URL:", currentSrc);
                      setVideoError("The video file failed to load. This might be due to a slow network, Cloudinary transfer rate limit, or an expired link. Please try reloading the video.");
                    }}
                    onWaiting={() => setIsBuffering(true)}
                    onPlaying={() => setIsBuffering(false)}
                    onSeeking={() => setIsBuffering(true)}
                    onSeeked={() => setIsBuffering(false)}
                    className="w-full h-full object-contain"
                  />

                  {/* Custom controls bar overlay */}
                  {!videoError && (
                    <div 
                      className={`absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end transition-opacity duration-300 z-10 ${
                        showControls || !isPlaying || showMoreMenu || showSpeedMenu || showQualityMenu ? 'opacity-100' : 'opacity-0 pointer-events-none'
                      }`}
                      onClick={(e) => {
                        if (e.target === e.currentTarget) {
                          setShowMoreMenu(false);
                          setShowSpeedMenu(false);
                          setShowQualityMenu(false);
                          if (videoRef.current) {
                            if (isPlaying) {
                              videoRef.current.pause();
                            } else {
                              videoRef.current.play();
                            }
                          }
                        }
                      }}
                    >
                      <div className="w-full px-2 sm:px-4 pb-2 sm:pb-4 pt-10 flex flex-col gap-2.5 sm:gap-3" onClick={(e) => e.stopPropagation()}>
                        {/* Seek Bar (Timeline) */}
                        <div className="flex items-center gap-2 group/timeline relative w-full">
                          <input
                            type="range"
                            min={0}
                            max={duration || 100}
                            value={seekOnLoadRef.current ? seekOnLoadRef.current.time : currentTime}
                            onChange={(e) => {
                              const seekTime = parseFloat(e.target.value);
                              if (videoRef.current) {
                                videoRef.current.currentTime = seekTime;
                              }
                              setCurrentTime(seekTime);
                            }}
                            className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-white hover:h-2 transition-all outline-none"
                            style={{
                              background: `linear-gradient(to right, #ffffff 0%, #ffffff ${((seekOnLoadRef.current ? seekOnLoadRef.current.time : currentTime) / (duration || 1)) * 100}%, #475569 ${((seekOnLoadRef.current ? seekOnLoadRef.current.time : currentTime) / (duration || 1)) * 100}%, #475569 100%)`
                            }}
                          />
                        </div>

                        {/* Buttons row */}
                        <div className="flex items-center justify-between text-white select-none gap-2">
                          {/* Left side: Play, Volume, Time */}
                          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
                            {/* Play/Pause */}
                            <button
                              onClick={() => {
                                if (!videoRef.current) return;
                                if (isPlaying) {
                                  videoRef.current.pause();
                                } else {
                                  videoRef.current.play();
                                }
                              }}
                              className="hover:text-slate-300 transition cursor-pointer p-1 shrink-0"
                            >
                              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                            </button>

                            {/* Volume */}
                            <div className="flex items-center gap-1.5 sm:gap-2 group/volume shrink-0 relative">
                              <button
                                onClick={() => {
                                  if (window.innerWidth < 640) {
                                    setShowMobileVolume(!showMobileVolume);
                                  } else {
                                    if (!videoRef.current) return;
                                    const nextMuted = !isMuted;
                                    videoRef.current.muted = nextMuted;
                                    setIsMuted(nextMuted);
                                  }
                                }}
                                className="hover:text-slate-300 transition cursor-pointer p-1"
                              >
                                {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                              </button>
                              <input
                                type="range"
                                min={0}
                                max={1}
                                step={0.05}
                                value={isMuted ? 0 : volume}
                                onChange={(e) => {
                                  const nextVol = parseFloat(e.target.value);
                                  if (videoRef.current) {
                                    videoRef.current.volume = nextVol;
                                    videoRef.current.muted = nextVol === 0;
                                  }
                                  setVolume(nextVol);
                                  setIsMuted(nextVol === 0);
                                }}
                                className="w-16 h-1 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-white outline-none transition-all hidden sm:block"
                                style={{
                                  background: `linear-gradient(to right, #ffffff 0%, #ffffff ${(isMuted ? 0 : volume) * 100}%, #475569 ${(isMuted ? 0 : volume) * 100}%, #475569 100%)`
                                }}
                              />

                              {/* Mobile Vertical Volume Popup */}
                              {showMobileVolume && (
                                <>
                                  <div 
                                    className="fixed inset-0 z-40 sm:hidden" 
                                    onClick={() => setShowMobileVolume(false)} 
                                  />
                                  <div className="absolute bottom-12 left-1/2 -translate-x-1/2 bg-slate-950/95 backdrop-blur-md border border-slate-700/80 rounded-2xl p-3 flex flex-col items-center gap-3 z-50 shadow-xl sm:hidden animate-in fade-in-0 slide-in-from-bottom-2 duration-150">
                                    <input
                                      type="range"
                                      min={0}
                                      max={1}
                                      step={0.05}
                                      value={isMuted ? 0 : volume}
                                      onChange={(e) => {
                                        const nextVol = parseFloat(e.target.value);
                                        if (videoRef.current) {
                                          videoRef.current.volume = nextVol;
                                          videoRef.current.muted = nextVol === 0;
                                        }
                                        setVolume(nextVol);
                                        setIsMuted(nextVol === 0);
                                      }}
                                      className="h-24 w-1 cursor-pointer accent-white"
                                      style={{
                                        WebkitAppearance: 'slider-vertical',
                                        writingMode: 'bt-lr',
                                      }}
                                    />
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (!videoRef.current) return;
                                        const nextMuted = !isMuted;
                                        videoRef.current.muted = nextMuted;
                                        setIsMuted(nextMuted);
                                      }}
                                      className="text-white hover:text-slate-300 transition cursor-pointer p-1"
                                    >
                                      {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>

                            {/* Time display */}
                            <div className="text-[10px] sm:text-xs font-medium font-mono truncate shrink-0">
                              {formatTime(seekOnLoadRef.current ? seekOnLoadRef.current.time : currentTime)} / {formatTime(duration)}
                            </div>
                          </div>

                          {/* Right side: Speed, Settings, Fullscreen */}
                          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                            {/* Playback Speed (3-dots) */}
                            <div className="relative">
                              <button
                                onClick={() => {
                                  setShowMoreMenu(!showMoreMenu);
                                  setShowSpeedMenu(false);
                                  setShowQualityMenu(false);
                                }}
                                className={`hover:text-slate-300 transition cursor-pointer p-1 ${showMoreMenu ? 'text-white font-bold' : ''}`}
                                title="More Options"
                              >
                                <MoreVertical className="w-5 h-5" />
                              </button>

                              {showMoreMenu && (
                                <div className="absolute bottom-9 right-0 w-44 bg-slate-900/95 border border-slate-700/60 backdrop-blur-lg rounded-xl shadow-2xl py-1 text-white text-xs z-30 font-sans">
                                  {!showSpeedMenu ? (
                                    <div className="flex flex-col">
                                      <div className="px-2.5 py-1.5 border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                                        Options
                                      </div>
                                      <button
                                        onClick={() => {
                                          if (videoRef.current) {
                                            if (document.pictureInPictureElement) {
                                              document.exitPictureInPicture();
                                            } else {
                                              videoRef.current.requestPictureInPicture().catch(err => console.error(err));
                                            }
                                          }
                                          setShowMoreMenu(false);
                                        }}
                                        className="w-full text-left px-3 py-2.5 hover:bg-white/10 hover:text-white transition-colors flex items-center gap-2 cursor-pointer"
                                      >
                                        <Tv className="w-4 h-4 text-slate-400" />
                                        <span>Picture-in-Picture</span>
                                      </button>
                                      <button
                                        onClick={() => {
                                          setShowSpeedMenu(true);
                                        }}
                                        className="w-full text-left px-3 py-2.5 hover:bg-white/10 hover:text-white transition-colors flex items-center gap-2 cursor-pointer"
                                      >
                                        <Clock className="w-4 h-4 text-slate-400" />
                                        <span className="flex-1">Playback Speed</span>
                                        <span className="text-[10px] text-slate-400">{playbackSpeed}x</span>
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex flex-col">
                                      <div className="flex items-center gap-1.5 px-2 py-1.5 border-b border-slate-800">
                                        <button 
                                          onClick={() => setShowSpeedMenu(false)}
                                          className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors"
                                        >
                                          <ChevronLeft className="w-3.5 h-3.5" />
                                        </button>
                                        <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Playback Speed</span>
                                      </div>
                                      {[0.5, 0.75, 1, 1.25, 1.5, 2].map((speedVal) => (
                                        <button
                                          key={speedVal}
                                          onClick={() => {
                                            if (videoRef.current) {
                                              videoRef.current.playbackRate = speedVal;
                                            }
                                            setPlaybackSpeed(speedVal);
                                            setShowMoreMenu(false);
                                            setShowSpeedMenu(false);
                                          }}
                                          className={`w-full text-left px-3 py-2 hover:bg-white/10 hover:text-white transition-colors flex items-center justify-between cursor-pointer ${
                                            playbackSpeed === speedVal ? 'text-white font-bold bg-white/20' : ''
                                          }`}
                                        >
                                          <span>{speedVal}x</span>
                                          {playbackSpeed === speedVal && <span className="w-1.5 h-1.5 rounded-full bg-white"></span>}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Quality (Gear) */}
                            <div className="relative flex items-center">
                              {quality !== "auto" && (
                                <span className="text-[9px] bg-white/20 text-slate-300 px-1 py-0.5 rounded font-semibold font-sans mr-1 select-none pointer-events-none">
                                  {quality}
                                </span>
                              )}
                              <button
                                onClick={() => {
                                  setShowQualityMenu(!showQualityMenu);
                                  setShowSpeedMenu(false);
                                  setShowMoreMenu(false);
                                }}
                                className={`hover:text-slate-300 transition cursor-pointer p-1 ${showQualityMenu ? 'text-white font-bold' : ''}`}
                                title="Quality"
                              >
                                <Settings className="w-5 h-5" />
                              </button>

                              {showQualityMenu && (
                                <div className="absolute bottom-9 right-0 w-32 bg-slate-900/95 border border-slate-700/60 backdrop-blur-lg rounded-xl shadow-2xl py-1 text-white text-xs z-30 font-sans">
                                  <div className="flex flex-col">
                                    <div className="px-2.5 py-1.5 border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                                      Quality
                                    </div>
                                    {[
                                      { label: "Auto", value: "auto" },
                                      { label: "1080p", value: "1080p" },
                                      { label: "720p", value: "720p" },
                                      { label: "480p", value: "480p" },
                                      { label: "360p", value: "360p" }
                                    ].map((item) => (
                                      <button
                                        key={item.value}
                                        onClick={() => {
                                          handleQualityChange(item.value);
                                          setShowQualityMenu(false);
                                        }}
                                        className={`w-full text-left px-3 py-2 hover:bg-white/10 hover:text-white transition-colors flex items-center justify-between cursor-pointer ${
                                          quality === item.value ? 'text-white font-bold bg-white/20' : ''
                                        }`}
                                      >
                                        <span>{item.label}</span>
                                        {quality === item.value && <span className="w-1.5 h-1.5 rounded-full bg-white"></span>}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Fullscreen */}
                            <button
                              onClick={handleToggleFullscreen}
                              className="hover:text-slate-300 transition cursor-pointer p-1"
                              title="Fullscreen"
                            >
                              {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </>
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-slate-200 bg-slate-900/90 backdrop-blur-sm">
                      {selectedLesson ? (
                        <>
                          <Lock className="h-14 w-14 text-yellow-400 mb-4 animate-pulse" />
                          <h3 className="text-lg font-bold">This lesson is locked</h3>
                          <p className="text-xs text-slate-404 mt-1 max-w-sm font-sans">
                            {!sessionStorage.getItem('accessToken')
                              ? "Please log in and enroll to access this lesson."
                              : !(hasFullAccess || isPaymentApproved) 
                                ? "Please enroll in the course to unlock full syllabus access."
                                : "Log in is required to preview this free lesson."}
                          </p>
                          {!(hasFullAccess || isPaymentApproved) && (
                            <button
                              onClick={handleEnrollDirect}
                              disabled={enrolling || paymentPolling}
                              className="mt-5 px-5 py-2 bg-yellow-400 hover:bg-yellow-500 disabled:bg-slate-400 disabled:cursor-not-allowed text-slate-950 text-xs font-bold rounded-lg transition-colors shadow-lg cursor-pointer font-sans"
                            >
                              {enrolling || paymentPolling ? "Processing..." : "Enroll to Unlock"}
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          <BookOpen className="h-14 w-14 text-yellow-500 mb-4" />
                          <h3 className="text-lg font-bold">Select a lesson to begin</h3>
                          <p className="text-xs text-slate-400 mt-1">
                            Choose any lesson from the curriculum list on the right.
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Currently playing info & Q&A tab */}
                {selectedLesson && (
                  <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-300">
                    <div className="flex justify-between items-start border-b border-slate-100 pb-4 mb-4">
                      <div>
                        <span className="text-xs font-bold text-slate-400 font-sans">CURRENT LESSON</span>
                        <h2 className="text-xl font-bold text-slate-800 mt-1">
                          {selectedLesson.title}
                        </h2>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full flex items-center gap-1 font-sans">
                          <Clock size={12} />
                          {selectedLesson.duration_secs 
                            ? `${Math.floor(selectedLesson.duration_secs / 60)}m ${selectedLesson.duration_secs % 60}s`
                            : "00:00"}
                        </span>
                        

                      </div>
                    </div>

                    <div className="flex border-b border-slate-100 mb-4 font-sans overflow-x-auto scrollbar-hide whitespace-nowrap flex-nowrap">
                      <button
                        onClick={() => setActiveTab("curriculum")}
                        className={`lg:hidden px-4 py-2 text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
                          activeTab === "curriculum"
                            ? "border-yellow-400 text-yellow-600"
                            : "border-transparent text-slate-505 hover:text-slate-700"
                        }`}
                      >
                        Curriculum
                      </button>
                      <button
                        onClick={() => setActiveTab("about")}
                        className={`px-4 py-2 text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                          activeTab === "about"
                            ? "border-yellow-400 text-yellow-600"
                            : "border-transparent text-slate-505 hover:text-slate-700"
                        }`}
                      >
                        About
                      </button>
                      <button
                        onClick={() => setActiveTab("qa")}
                        className={`px-4 py-2 text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
                          activeTab === "qa"
                            ? "border-yellow-400 text-yellow-600"
                            : "border-transparent text-slate-505 hover:text-slate-700"
                        }`}
                      >
                        Q & A
                        {qaCount > 0 && (
                          <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-0.5 rounded-full font-sans shrink-0">
                            {qaCount}
                          </span>
                        )}
                      </button>
                      <button
                        onClick={() => setActiveTab("review")}
                        className={`px-4 py-2 text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                          activeTab === "review"
                            ? "border-yellow-400 text-yellow-600"
                            : "border-transparent text-slate-505 hover:text-slate-700"
                        }`}
                      >
                        Rate & Review
                      </button>
                    </div>

                    {activeTab === "about" ? (
                      <div className="space-y-4">
                        <h4 className="text-sm font-bold text-slate-700 mb-1">About this course</h4>
                        <div className="overflow-hidden border border-slate-200 rounded-xl">
                          <table className="min-w-full divide-y divide-slate-200 text-sm font-sans">
                            <tbody className="divide-y divide-slate-200 bg-white">
                              <tr className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-4 py-3 font-semibold text-slate-500 w-1/4">Course Title</td>
                                <td className="px-4 py-3 text-slate-800 font-medium">{course?.title_en || course?.title || "N/A"}</td>
                              </tr>
                              <tr className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-4 py-3 font-semibold text-slate-500 w-1/4">Description</td>
                                <td className="px-4 py-3 text-slate-600 leading-relaxed whitespace-pre-wrap">{course?.description || "No description available."}</td>
                              </tr>
                              {course?.teacher?.fullName && (
                                <tr className="hover:bg-slate-50/50 transition-colors">
                                  <td className="px-4 py-3 font-semibold text-slate-500 w-1/4">Instructor</td>
                                  <td className="px-4 py-3 text-slate-800">{course.teacher.fullName}</td>
                                </tr>
                              )}
                              {course?.category?.[0]?.name && (
                                <tr className="hover:bg-slate-50/50 transition-colors">
                                  <td className="px-4 py-3 font-semibold text-slate-500 w-1/4">Category</td>
                                  <td className="px-4 py-3 text-slate-800">
                                    <span className="inline-block bg-amber-50 text-amber-700 text-xs px-2.5 py-0.5 rounded-full font-semibold border border-amber-100">
                                      {course.category[0].name}
                                    </span>
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : activeTab === "qa" ? (
                      <QuizForm
                        selectedLesson={selectedLesson}
                        course={course}
                        currentUser={currentUser}
                        navigate={navigate}
                        showAlert={showAlert}
                        onCountChange={setQaCount}
                        isCreator={isCreator}
                      />
                    ) : activeTab === "review" ? (
                      <CourseReview 
                        courseId={id} 
                        isCreator={isCreator}
                        showFormOnly={true} 
                      />
                    ) : activeTab === "curriculum" ? (
                      <div className="lg:hidden flex flex-col gap-4">
                        {renderCurriculum(true)}
                        {/* Claim Certificate Button on Mobile */}
                        <button
                          disabled={!hasCompletedAll || isCreator}
                          onClick={() => navigate(`/course/${id}/certificate`)}
                          className={`w-full py-3 px-4 rounded-xl text-sm font-bold shadow-md transition-all duration-200 text-center font-sans ${
                            hasCompletedAll && !isCreator
                              ? "bg-yellow-400 hover:bg-yellow-500 text-slate-950 cursor-pointer hover:shadow-lg"
                              : "bg-yellow-50/50 text-slate-400 border border-slate-200 cursor-not-allowed"
                          }`}
                        >
                          Claim Certificate
                        </button>
                        {isCreator ? (
                          <p className="text-[10px] text-red-500 text-center font-semibold leading-relaxed font-sans px-1">
                            Instructors cannot claim certificates for their own courses.
                          </p>
                        ) : !hasCompletedAll ? (
                          <p className="text-[10px] text-slate-450 text-center font-medium leading-relaxed font-sans px-1">
                            Complete all lessons and quizzes in this course to claim your certificate.
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right Panel: Scrollable Syllabus / Curriculum */}


          <div className="hidden lg:flex lg:col-span-1 xl:col-span-1 flex-col gap-4 order-1 lg:order-2">
            {renderCurriculum(false)}
            {/* Claim Certificate Button */}
            <button
              disabled={!hasCompletedAll || isCreator}
              onClick={() => navigate(`/course/${id}/certificate`)}
              className={`w-full py-3 px-4 rounded-xl text-sm font-bold shadow-md transition-all duration-200 text-center font-sans mt-4 ${
                hasCompletedAll && !isCreator
                  ? "bg-yellow-400 hover:bg-yellow-500 text-slate-955 cursor-pointer hover:shadow-lg"
                  : "bg-yellow-50/50 text-slate-400 border border-slate-200 cursor-not-allowed"
              }`}
            >
              Claim Certificate
            </button>
            {isCreator ? (
              <p className="text-[10px] text-red-500 text-center mt-2.5 font-semibold leading-relaxed font-sans px-1">
                Instructors cannot claim certificates for their own courses.
              </p>
            ) : !hasCompletedAll ? (
              <p className="text-[10px] text-slate-450 text-center mt-2.5 font-medium leading-relaxed font-sans px-1">
                Complete all lessons and quizzes in this course to claim your certificate.
              </p>
            ) : null}
          </div>
        </div>
      </main>


      {/* === CUSTOM PAYMENT METHOD SELECTOR MODAL === */}
      {showPaymentMethodModal && (() => {
        const priceNum = parseFloat(course?.price || 0);
        const originalPriceNum = course?.original_price ? parseFloat(course.original_price) : null;
        const hasDiscount = originalPriceNum && priceNum < originalPriceNum;
        const discountPercent = hasDiscount ? Math.round((1 - priceNum / originalPriceNum) * 100) : 0;
        const discountAmount = hasDiscount ? (originalPriceNum - priceNum) : 0;

        return (
          <div
            className="fixed inset-0 z-[300] flex items-center justify-center p-4 font-sans animate-fade-in bg-black/55 backdrop-blur-sm payment-modal-backdrop"
            onClick={handleClosePaymentMethodModal}
          >
            <div
              className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden border border-slate-100"
              style={{ animation: 'plovPayModalIn 0.3s cubic-bezier(0.16,1,0.3,1) forwards' }}
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-6 pt-6 pb-4 border-b border-slate-100 relative">
                <button 
                  onClick={handleClosePaymentMethodModal}
                  className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-full hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" strokeWidth={2.5} />
                </button>
                
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
                    <ClipboardCheck className="w-5 h-5 text-amber-600 dark-white-icon" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">Enrollment Details</h3>
                    <p className="text-[11px] text-slate-400">Review your course and pricing details</p>
                  </div>
                </div>
              </div>

              {/* Content Container */}
              <div className="p-6 space-y-4">
                
                {/* Course Card */}
                <div className="bg-slate-50/70 rounded-2xl p-4 border border-slate-100">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Selected Course</p>
                    <p className="text-sm font-extrabold text-slate-800 line-clamp-2">{course?.title_en || course?.title}</p>
                    <p className="text-xs text-slate-550 mt-1">by {course?.teacher?.fullName || 'Instructor'}</p>
                  </div>

                  {/* Pricing Breakdown */}
                  <div className="mt-3 pt-3 border-t border-slate-200/60 space-y-1.5 text-xs">
                    {hasDiscount && (
                      <>
                        <div className="flex justify-between items-center text-slate-500">
                          <span>Original Price</span>
                          <span className="line-through">${originalPriceNum.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center text-red-500 font-semibold">
                          <span>Discount ({discountPercent}% off)</span>
                          <span>-${discountAmount.toFixed(2)}</span>
                        </div>
                      </>
                    )}
                    <div className="flex justify-between items-center text-slate-800 pt-1">
                      <span className="font-bold">Total Price</span>
                      <span className="text-base font-extrabold text-slate-900">${priceNum.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
                 {/* Payment Method Selector Tabs */}
                <div className="flex gap-2 mb-4">
                  <button
                    type="button"
                    onClick={() => setSelectedPayMethod("khqr")}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                      selectedPayMethod === "khqr"
                        ? "bg-amber-500 border-amber-500 text-white shadow-sm"
                        : "bg-slate-50 border-slate-200 text-slate-650 hover:bg-slate-100"
                    }`}
                  >
                    ABA KHQR
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPayMethod("stripe")}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                      selectedPayMethod === "stripe"
                        ? "bg-amber-500 border-amber-500 text-white shadow-sm"
                        : "bg-slate-50 border-slate-200 text-slate-650 hover:bg-slate-100"
                    }`}
                  >
                    Credit Card
                  </button>
                </div>

                <div className="relative overflow-hidden transition-all duration-300">
                  {/* ABA KHQR View */}
                  <div
                    className={`transition-all duration-500 ease-in-out transform ${
                      selectedPayMethod === "khqr"
                        ? "opacity-100 translate-x-0 pointer-events-auto h-auto relative"
                        : "opacity-0 -translate-x-8 pointer-events-none h-0 absolute overflow-hidden w-full"
                    }`}
                  >
                    <div className="space-y-4">
                      {/* Payment Method Selected */}
                      <div className="space-y-2 text-left">
                        <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Payment Method</h4>
                        <div className="border border-slate-200 bg-slate-50/50 rounded-2xl p-4 flex items-start gap-3 relative">
                          <div className="absolute top-4 right-4 w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center">
                            <Check className="w-3.5 h-3.5 text-white" strokeWidth={3.5} />
                          </div>
                          
                          <div className="shrink-0 w-10 h-10 rounded-xl bg-amber-400 flex items-center justify-center shadow-sm">
                          <Grid3x3 className="w-5 h-5 text-white dark-white-icon" />
                        </div>
                        <div className="flex-1 min-w-0 pr-6">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-slate-800">ABA KHQR</p>
                              <span className="rounded bg-red-650 px-1.5 py-0.5 text-[9px] font-extrabold text-white leading-none">KHQR</span>
                            </div>
                            <p className="text-[10px] text-slate-550 mt-1 leading-normal">Scan the KHQR code via ABA Mobile or any banking app supporting KHQR.</p>
                          </div>
                        </div>
                      </div>

                      {/* Confirm Enroll Button */}
                      <div className="pt-2">
                        <button
                          onClick={() => handleSelectPaymentMethod('')}
                          disabled={enrolling}
                          className="group w-full bg-amber-400 hover:bg-amber-500 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-900 font-extrabold py-3.5 px-4 rounded-xl shadow-md transition-all duration-200 cursor-pointer text-sm text-center flex items-center justify-center gap-2 border-none"
                        >
                            <span>{enrolling ? "Processing..." : "Enroll"}</span>
                            {!enrolling && (
                              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={2.5} />
                            )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Stripe Credit Card View */}
                  <div
                    className={`transition-all duration-500 ease-in-out transform ${
                      selectedPayMethod === "stripe"
                        ? "opacity-100 translate-x-0 pointer-events-auto h-auto relative"
                        : "opacity-0 translate-x-8 pointer-events-none h-0 absolute overflow-hidden w-full"
                    }`}
                  >
                    <div className="space-y-4">
                      {/* Payment Method Selected */}
                      <div className="space-y-2 text-left">
                        <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Payment Method</h4>
                        <div className="border border-slate-200 bg-slate-50/50 rounded-2xl p-4 flex items-start gap-3 relative">
                            <div className="absolute top-4 right-4 w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center">
                              <Check className="w-3.5 h-3.5 text-white" strokeWidth={3.5} />
                            </div>
                          
                          <div className="shrink-0 w-10 h-10 rounded-xl bg-cyan-600 flex items-center justify-center shadow-sm">
                            <CreditCard className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex-1 min-w-0 pr-6">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-bold text-slate-800">Credit / Debit Card</p>
                              <span className="rounded bg-cyan-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white leading-none text-center">Stripe</span>
                            </div>
                            <p className="text-[10px] text-slate-550 mt-1 leading-normal">Pay securely with Visa, Mastercard, or other cards via Stripe secure portal.</p>
                          </div>
                        </div>
                      </div>

                      {/* Confirm Enroll Button */}
                      <div className="pt-2">
                        <button
                          onClick={() => {
                          setShowPaymentMethodModal(false);
                          setStripeIframeUrl(`/payment?courseId=${course?.id || ''}&amount=${course?.price || ''}&title=${encodeURIComponent(course?.title_en || course?.title || '')}`);
                          setShowStripeIframeModal(true);
                        }}
                        className="group w-full bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold py-3.5 px-4 rounded-xl shadow-md transition-all duration-200 cursor-pointer text-sm text-center flex items-center justify-center gap-2 border-none"
                      >
                            <span>Proceed to Pay</span>
                            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={2.5} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                <div className="flex items-center gap-1.5">
                  <Lock className={`w-3.5 h-3.5 ${selectedPayMethod === 'stripe' ? 'text-amber-600' : 'text-amber-500'}`} strokeWidth={2.5} />
                  <span>Secured by {selectedPayMethod === 'stripe' ? 'Stripe' : 'ABA PayWay'}</span>
                </div>
                <button
                  onClick={handleClosePaymentMethodModal}
                  className="hover:text-slate-650 transition-colors font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        );
      })()}
      {showPaymentOverlay && paymentPolling && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] w-full max-w-lg px-4 font-sans">
          <div className="bg-slate-900 text-white rounded-2xl shadow-2xl px-5 py-4 flex items-center gap-4 border border-slate-700/60 backdrop-blur-md">
            {/* Animated spinner */}
            <div className="shrink-0 w-9 h-9 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
              <div className="w-4 h-4 rounded-full border-[2.5px] border-amber-400 border-t-transparent animate-spin" />
            </div>
            {/* Text */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white leading-tight">Secure payment in progress…</p>
              <p className="text-xs text-slate-400 mt-0.5 truncate">Complete your payment in the ABA PayWay window above</p>
            </div>
            {/* Cancel button */}
            <button
              onClick={handleCancelCheckout}
              className="shrink-0 text-xs font-semibold text-slate-400 hover:text-white border border-slate-600 hover:border-slate-400 rounded-lg px-3 py-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* === SUCCESS / ERROR: Full centered modal (only shown after payment resolves) === */}
      {showPaymentOverlay && !paymentPolling && (
        <div 
          onClick={() => {
            setShowPaymentOverlay(false);
            setPaymentError(null);
          }}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[500] flex items-center justify-center p-4"
        >
          <style>{`
            @keyframes card-spring-in {
              0% { opacity: 0; transform: scale(0.88) translateY(24px); }
              60% { opacity: 1; transform: scale(1.02) translateY(-4px); }
              100% { opacity: 1; transform: scale(1) translateY(0); }
            }
            @keyframes badge-pop {
              0% { opacity: 0; transform: translate(-50%, -50%) scale(0.2); }
              55% { opacity: 1; transform: translate(-50%, -50%) scale(1.22); }
              75% { transform: translate(-50%, -50%) scale(0.94); }
              100% { transform: translate(-50%, -50%) scale(1); }
            }
            @keyframes ripple-ring {
              0% { transform: translate(-50%, -50%) scale(0.8); opacity: 0.9; }
              100% { transform: translate(-50%, -50%) scale(1.85); opacity: 0; }
            }
            @keyframes draw-check {
              0% { stroke-dashoffset: 100; }
              100% { stroke-dashoffset: 0; }
            }
            .animate-card-spring {
              animation: card-spring-in 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards;
            }
            .animate-badge-pop {
              animation: badge-pop 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) 0.15s both;
            }
            .animate-ripple {
              animation: ripple-ring 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;
            }
            .animate-draw-check {
              animation: draw-check 0.65s cubic-bezier(0.65, 0, 0.45, 1) 0.45s both;
            }
            @media print {
              body * {
                visibility: hidden;
              }
              #print-receipt-card, #print-receipt-card * {
                visibility: visible;
              }
              #print-receipt-card {
                position: absolute;
                left: 0;
                top: 0;
                width: 100%;
              }
              .no-print {
                display: none !important;
              }
            }
          `}</style>
          <div 
            onClick={(e) => e.stopPropagation()}
            id="print-receipt-card" 
            className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200/80 flex flex-col items-center text-center relative overflow-hidden animate-card-spring"
          >
            {paymentError ? (
              <div className="p-6 sm:p-8 flex flex-col items-center text-center w-full">
                {/* Top Banner Accent */}
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-500 to-rose-500" />

                <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center border border-red-100 shadow-sm mb-6 mt-2">
                  <div className="w-14 h-14 bg-red-500 rounded-full flex items-center justify-center shadow-md shadow-red-200 animate-scale-in">
                    <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3.5">
                      <path className="animate-draw-check" strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" strokeDasharray="48" strokeDashoffset="48" />
                    </svg>
                  </div>
                </div>

                <h1 className="text-xl font-semibold text-slate-900 leading-tight">Payment Failed!</h1>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed max-w-[280px]">{paymentError}</p>
                
                <div className="w-full mt-6 flex flex-col gap-3 no-print">
                  <button
                    onClick={() => {
                      setPaymentError(null);
                      setShowPaymentOverlay(false);
                      setShowPaymentMethodModal(true);
                    }}
                    className="w-full h-12 rounded-xl bg-[#0b4a75] hover:bg-[#08385a] text-white font-bold transition duration-200 cursor-pointer flex items-center justify-center gap-2 text-sm shadow-sm"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Retry Payment</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowPaymentOverlay(false);
                      setPaymentError(null);
                    }}
                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-3 px-4 rounded-xl transition-all duration-200 cursor-pointer text-xs text-center"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full flex flex-col items-center">
                {/* Illustrated Landscape Header matching Success UI */}
                <div className="relative w-full h-44 sm:h-48 bg-[#edf5fc] overflow-hidden flex items-center justify-center border-b border-slate-100">
                  <svg
                    viewBox="0 0 400 180"
                    className="w-full h-full object-cover"
                    preserveAspectRatio="none"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <rect width="400" height="180" fill="#f0f6fb" />
                    <path
                      d="M-20 180 C 80 140, 160 150, 240 135 C 320 120, 380 145, 420 180 Z"
                      fill="#e3eff8"
                    />
                    <path
                      d="M-20 180 C 60 160, 150 165, 250 150 C 340 135, 390 160, 420 180 Z"
                      fill="#edf5fa"
                    />

                    {/* Left Cactus */}
                    <g stroke="#5b7496" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
                      <line x1="82" y1="92" x2="82" y2="135" />
                      <path d="M 82 114 L 68 114 L 68 96" />
                      <path d="M 82 122 L 96 122 L 96 104" />
                    </g>

                    {/* Right Cactus */}
                    <g stroke="#97adc7" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
                      <line x1="320" y1="102" x2="320" y2="135" />
                      <path d="M 320 120 L 310 120 L 310 108" />
                      <path d="M 320 125 L 330 125 L 330 112" />
                    </g>

                    {/* Center Flagpole & Flag */}
                    <line x1="145" y1="36" x2="145" y2="145" stroke="#3578b8" strokeWidth="2.5" strokeLinecap="round" />
                    <polygon points="142,36 148,36 145,43" fill="#3578b8" />
                    <path
                      d="M 145 44 C 185 40, 220 52, 275 42 L 275 106 C 220 116, 185 104, 145 108 Z"
                      fill="#ffffff"
                      fillOpacity="0.85"
                      stroke="#d4e4f2"
                      strokeWidth="1.5"
                    />
                  </svg>

                  {/* Celebratory Ripple Aura behind Green Badge */}
                  <div className="absolute top-1/2 left-1/2 w-20 h-20 rounded-full bg-emerald-400/30 animate-ripple pointer-events-none" />
                  <div className="absolute top-1/2 left-1/2 w-20 h-20 rounded-full bg-emerald-300/20 animate-ripple [animation-delay:0.6s] pointer-events-none" />

                  {/* Center Green Checkmark Badge with spring pop and animated stroke */}
                  <div className="absolute top-1/2 left-1/2 w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-[#2ebd7e] shadow-[0_6px_20px_rgba(46,189,126,0.45)] flex items-center justify-center border-4 border-white animate-badge-pop">
                    <svg className="w-8 h-8 sm:w-9 sm:h-9 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <path
                        className="animate-draw-check"
                        d="M5 13l4 4L19 7"
                        pathLength="100"
                        strokeDasharray="100"
                        strokeDashoffset="100"
                      />
                    </svg>
                  </div>
                </div>

                <div className="p-6 sm:p-8 flex flex-col items-center text-center w-full">
                  <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
                    Success
                  </h1>
                  <p className="text-sm text-slate-500 mt-2 mb-5 leading-relaxed max-w-xs">
                    Please download the receipt to view your order in details.
                  </p>

                  {/* Receipt Card */}
                  <div className="w-full bg-slate-50/80 rounded-2xl border border-slate-100 p-4 text-left space-y-2.5 text-xs text-slate-650">
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-1.5"><Hash className="w-3.5 h-3.5 text-slate-400" /> Transaction ID</span>
                      <span className="text-slate-800 font-mono font-medium">{activeTranId || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5 text-slate-400" /> Payment Method</span>
                      <span className="text-slate-800 font-medium uppercase">{selectedPayMethod === 'stripe' ? 'STRIPE (Visa)' : 'ABA PAYWAY'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5 text-slate-400" /> Course</span>
                      <span className="text-slate-800 font-medium truncate max-w-[200px]">{course?.title_en || course?.title}</span>
                    </div>
                    <div className="border-t border-slate-200/70 my-2 pt-2 flex justify-between items-center">
                      <span className="text-xs font-semibold text-slate-400">Amount Paid</span>
                      <span className="text-base font-bold text-[#0b4a75]">${course?.price ? parseFloat(course.price).toFixed(2) : '0.00'}</span>
                    </div>
                  </div>

                  {/* Action Buttons matching screenshot */}
                  <div className="w-full mt-6 flex flex-col gap-3 no-print">
                    <button
                      onClick={() => handleDownloadReceipt(activeTranId, course?.price, course?.title_en || course?.title, selectedPayMethod)}
                      className="w-full py-3.5 px-4 rounded-xl border-2 border-[#38a17e] text-[#2ba37a] hover:bg-[#38a17e]/5 font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download Receipt</span>
                    </button>

                    <button
                      onClick={() => {
                        setShowPaymentOverlay(false);
                        setPaymentError(null);
                      }}
                      className="w-full py-3.5 px-4 rounded-xl bg-[#48a98c] hover:bg-[#3b9378] text-white font-bold text-sm transition-all duration-200 shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Continue shopping</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Premium Notification Modal */}
      {notification && (
        <div 
          className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4 transition-all duration-200 animate-in fade-in"
          onClick={() => setNotification(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 flex flex-col items-center text-center relative overflow-hidden animate-in fade-in-0 zoom-in-95 duration-200 font-sans"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header indicator line */}
            <div className={`absolute top-0 left-0 right-0 h-1.5 ${
              notification.type === 'error' ? 'bg-rose-500' : notification.type === 'success' ? 'bg-emerald-500' : 'bg-amber-500'
            }`} />
            
            {/* Icon */}
            {notification.type === 'error' ? (
              <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center text-rose-500 border border-rose-100 mb-4 mt-2 shrink-0">
                <AlertTriangle className="w-6 h-6" strokeWidth={2.5} />
              </div>
            ) : notification.type === 'success' ? (
              <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 border border-emerald-100 mb-4 mt-2 shrink-0">
                <Check className="w-6 h-6" strokeWidth={2.5} />
              </div>
            ) : (
              <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center text-amber-500 border border-amber-100 mb-4 mt-2 shrink-0">
                <Info className="w-6 h-6" strokeWidth={2.5} />
              </div>
            )}

            <h3 className="text-sm font-bold text-slate-800 mb-1">
              {notification.title}
            </h3>
            
            <p className="text-xs text-slate-500 mb-5 leading-relaxed px-2">
              {notification.message}
            </p>

            <button
              onClick={() => setNotification(null)}
              className={`w-full font-bold py-2.5 px-4 rounded-xl transition-all duration-200 shadow-md ${
                notification.type === 'error' 
                  ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-100 hover:shadow-lg' 
                  : notification.type === 'success' 
                    ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-100 hover:shadow-lg' 
                    : 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-100 hover:shadow-lg'
              } cursor-pointer text-xs`}
            >
              Acknowledge
            </button>
          </div>
        </div>
      )}

      {/* Premium Confirm Checkout Cancellation Modal */}
      {showCancelConfirmation && (
        <div 
          className="fixed inset-0 bg-slate-950/40 backdrop-blur-md z-[210] flex items-center justify-center p-4 transition-all duration-200 animate-in fade-in"
          onClick={() => setShowCancelConfirmation(false)}
        >
          <div 
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 flex flex-col items-center text-center relative overflow-hidden animate-in fade-in-0 zoom-in-95 duration-200 font-sans"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Warning indicator line */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-amber-500" />
            
            {/* Warning Icon */}
            <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center text-amber-500 border border-amber-100 mb-4 mt-2 shrink-0 animate-pulse">
              <AlertTriangle className="w-6 h-6" strokeWidth={2.5} />
            </div>

            <h3 className="text-sm font-bold text-slate-800 mb-1">
              Cancel Enrollment?
            </h3>
            
            <p className="text-xs text-slate-500 mb-5 leading-relaxed px-2">
              Are you sure you want to close the checkout session? Any active pending transaction details for this course will be closed.
            </p>

            <div className="flex gap-3 w-full">
              <button
                onClick={() => setShowCancelConfirmation(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 px-4 rounded-xl transition-all duration-200 cursor-pointer text-xs"
              >
                No, Continue
              </button>
              <button
                onClick={() => {
                  setShowCancelConfirmation(false);
                  handleForceCloseCheckout(true);
                }}
                className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-bold py-2.5 px-4 rounded-xl transition-all duration-200 shadow-md shadow-amber-100 hover:shadow-lg cursor-pointer text-xs"
              >
                Yes, Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stripe Iframe Checkout Modal */}
      {showStripeIframeModal && (
        <div
          className="fixed inset-0 z-[300] flex items-center justify-center p-4 font-sans animate-fade-in bg-black/55 backdrop-blur-sm payment-modal-backdrop"
          onClick={() => setShowStripeIframeModal(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg h-[650px] overflow-hidden shadow-2xl relative flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <span className="text-slate-900 text-sm font-bold">Secure Card Payment</span>
              <button
                onClick={() => setShowStripeIframeModal(false)}
                className="text-slate-500 hover:text-slate-900 transition cursor-pointer p-1 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </div>
            
            {/* Iframe */}
            <iframe
              src={stripeIframeUrl}
              className="w-full flex-1 border-none"
              title="Stripe Payment Gateway"
            />
          </div>
        </div>
      )}

      {/* Course Completion Success Modal */}
      {showCompletionModal && (
        <div 
          className="fixed inset-0 bg-slate-950/45 backdrop-blur-sm z-[300] flex items-center justify-center p-4 transition-all duration-200 animate-in fade-in"
          onClick={() => setShowCompletionModal(false)}
        >
          <div 
            className="bg-white rounded-3xl max-w-sm w-full p-8 shadow-2xl border border-slate-100 flex flex-col items-center text-center relative overflow-hidden animate-in fade-in-0 zoom-in-95 duration-200 font-sans"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Green success circle icon */}
            <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 border border-emerald-100 mb-6 shrink-0">
              <Check className="w-8 h-8" strokeWidth={3} />
            </div>

            <h3 className="text-xl font-extrabold text-slate-900 mb-2">
              Success
            </h3>
            
            <p className="text-sm text-slate-500 mb-8 leading-relaxed px-4">
              You have completed the course and earned a certificate! 🎓
            </p>

            <button
              onClick={() => setShowCompletionModal(false)}
              className="w-full bg-slate-950 hover:bg-slate-900 text-white font-bold py-3 px-6 rounded-xl transition-all duration-200 shadow-md cursor-pointer text-sm font-sans"
            >
              Okay
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default CoursePreview
