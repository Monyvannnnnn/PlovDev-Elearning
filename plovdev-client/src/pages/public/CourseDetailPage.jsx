import React, { useState, useEffect, useRef, useCallback } from "react";
import Hls from "hls.js";
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useCourseById } from '../../hooks/useCourses'
import { useAuth } from '../../hooks/useAuth'
import axiosClient from '../../api/axiosClient'
import { getOptimizedCloudinaryUrl } from '../../utils/cloudinary'
import { useNotification } from '../../context/NotificationContext'
import { enrollInFreeCourse, initiatePayment, checkPaymentStatus as getPaymentStatus } from '../../services/Payment.service'
import { jsPDF } from "jspdf";
import { loadAbaScript } from "../../utils/abaScriptLoader";
import { CreditCard, Settings, MoreVertical, Tv, ChevronLeft, Clock, Volume2, VolumeX, Maximize, Minimize, Play, Pause, Check, X, Lock, BookOpen, ArrowRight, ChevronRight, Download, Printer, Info, AlertTriangle, Grid3x3, RefreshCw, Loader, ClipboardCheck } from "lucide-react";
import CourseReview, { StarRating } from './CourseReview';





// ─── CourseDetailPage ───────────────────────────────────────────────────────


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

const CourseDetailPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { user: currentUser } = useAuth();
  const { course, isEnrolled, setIsEnrolled, loading, error, refetch } = useCourseById(id);
  const [enrolling, setEnrolling] = useState(false);
  const [isPaymentApproved, setIsPaymentApproved] = useState(false);
  const isPaymentApprovedRef = useRef(false);
  useEffect(() => {
    isPaymentApprovedRef.current = isPaymentApproved;
  }, [isPaymentApproved]);

  const [selectedSectionForPopup, setSelectedSectionForPopup] = useState(null);

  const isCreator = course && currentUser && (
    String(course.teacherId) === String(currentUser.id) || 
    String(course.teacher?.id) === String(currentUser.id) ||
    String(course.userId) === String(currentUser.id) ||
    String(course.user_id) === String(currentUser.id)
  );
  const hasFullAccess = isEnrolled || isPaymentApproved || (currentUser && currentUser.role === 'admin') || isCreator;
  const { showAlert } = useNotification();
  const [isSyllabusOpen, setIsSyllabusOpen] = useState(false);
  const [notification, setNotification] = useState(null);
  const [showCancelConfirmation, setShowCancelConfirmation] = useState(false);
  const [reviewsList, setReviewsList] = useState([]);
  const [quality, setQuality] = useState("auto");
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const videoRef = useRef(null);
  const [videoNode, setVideoNode] = useState(null);
  
  const setVideoRef = useCallback((node) => {
    videoRef.current = node;
    setVideoNode(node);
  }, []);
  const seekOnLoadRef = useRef(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  const videoContainerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const controlsTimeoutRef = useRef(null);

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

  // Scroll to reviews section when tab=reviews is in the URL
  useEffect(() => {
    if (searchParams.get("tab") === "reviews" && course) {
      const timer = setTimeout(() => {
        const el = document.getElementById("reviews-section");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [searchParams, course]);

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

  useEffect(() => {
    if (!id) return;

    // Clear local reviews cache on load to allow re-reviewing/testing timestamps
    localStorage.removeItem(`course_reviews_${id}`);

    const fetchReviews = async () => {
      try {
        const response = await axiosClient.get(`/courses/${id}/reviews`);
        let serverReviews = [];
        if (response?.data && Array.isArray(response.data)) {
          serverReviews = response.data;
        } else {
          throw new Error("Invalid reviews data");
        }

        // Keep local reviews from cache if they exist
        const cached = localStorage.getItem(`course_reviews_${id}`);
        let localReviews = [];
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            localReviews = parsed.filter(
              r => String(r.id).startsWith('local-') &&
                   r.name !== '-BigDuckDev' &&
                   !String(r.id).startsWith('mock-') &&
                   !String(r.id).startsWith('new-mock-')
            );
          } catch (e) {
            // Ignore
          }
        }

        // Filter out any mock reviews that might come from server (just in case)
        const filteredServerReviews = serverReviews.filter(
          r => r.name !== '-BigDuckDev' &&
               !String(r.id).startsWith('mock-') &&
               !String(r.id).startsWith('new-mock-')
        );

        const combined = [...localReviews, ...filteredServerReviews];

        setReviewsList(combined);
        localStorage.setItem(`course_reviews_${id}`, JSON.stringify(combined));
      } catch (err) {
        console.log("Falling back to local storage for reviews:", err);
        const cached = localStorage.getItem(`course_reviews_${id}`);
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            // Filter out old -BigDuckDev, mock-, and new-mock- reviews, keeping only user reviews
            const userOnlyReviews = parsed.filter(
              r => r.name !== '-BigDuckDev' &&
                   !String(r.id).startsWith('mock-') &&
                   !String(r.id).startsWith('new-mock-')
            );
            
            setReviewsList(userOnlyReviews);
            localStorage.setItem(`course_reviews_${id}`, JSON.stringify(userOnlyReviews));
          } catch (e) {
            setReviewsList([]);
            localStorage.setItem(`course_reviews_${id}`, JSON.stringify([]));
          }
        } else {
          setReviewsList([]);
          localStorage.setItem(`course_reviews_${id}`, JSON.stringify([]));
        }
      }
    };

    fetchReviews();
  }, [id]);



  const totalReviews = reviewsList.length;
  const avgRating = totalReviews > 0 
    ? reviewsList.reduce((acc, r) => acc + r.rating, 0) / totalReviews 
    : 0.0;


  const showLocalAlert = (title, message, type = 'info') => {
    setNotification({ title, message, type });
  };

  const handleOpenSyllabus = (section) => {
    setSelectedSectionForPopup(section);
    setTimeout(() => {
      setIsSyllabusOpen(true);
    }, 10);
  };

  const handleCloseSyllabus = () => {
    setIsSyllabusOpen(false);
    setTimeout(() => {
      setSelectedSectionForPopup(null);
    }, 300);
  };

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

  const [showVideoModal, setShowVideoModal] = useState(false);
  const [videoModalUrl] = useState("");
  const [videoModalLoading] = useState(false);
  const [videoModalTitle] = useState("");
  const [videoModalError] = useState("");

  // HLS stream manager for preview modal
  useEffect(() => {
    if (!videoNode || !videoModalUrl || videoModalUrl === "") return;

    const rawUrl = videoModalUrl;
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
  }, [videoNode, videoModalUrl, quality]);

  const handleQualityChange = (newQuality) => {
    if (!videoRef.current || !videoModalUrl) return;
    
    const time = videoRef.current.currentTime;
    const isPaused = videoRef.current.paused;
    
    seekOnLoadRef.current = { time, isPaused };
    setQuality(newQuality);
  };

  const handleOpenPreviewVideo = async () => {
    // Find first section lesson with is_free_preview = true
    const firstFreeLesson = course?.sections
      ?.flatMap(sec => (sec.lessons || []).map(l => ({ ...l, sectionId: sec.id })))
      ?.find(l => l.is_free_preview);

    if (firstFreeLesson) {
      sessionStorage.setItem('playLessonId', firstFreeLesson.id);
      sessionStorage.setItem('playLessonSectionId', firstFreeLesson.sectionId);
    } else {
      // If no free preview lesson, try to get the very first lesson as a fallback
      const firstAnyLesson = course?.sections
        ?.flatMap(sec => (sec.lessons || []).map(l => ({ ...l, sectionId: sec.id })))?.[0];
      if (firstAnyLesson) {
        sessionStorage.setItem('playLessonId', firstAnyLesson.id);
        sessionStorage.setItem('playLessonSectionId', firstAnyLesson.sectionId);
      }
    }
    navigate(`/course/${id}/preview`);
  };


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
        refetch(true);
      } else if (data && data.type === 'close_stripe_modal') {
        setShowStripeIframeModal(false);
      }
    };
    window.addEventListener('message', handleStripeMessage);
    return () => window.removeEventListener('message', handleStripeMessage);
  }, [refetch, setIsEnrolled]);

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
      refetch(true);
      return;
    }

    if (currentTranId) {
      // Immediate single check before falling back
      getPaymentStatus(currentTranId)
        .then(res => {
          const paymentStatus = res?.data?.payment?.status?.toUpperCase();
          if (paymentStatus === 'APPROVED' || paymentStatus === 'SUCCESS') {
            setPaymentPolling(false);
            setIsPaymentApproved(true);
            setShowPaymentOverlay(true);
            refetch(true);
          } else if (isExplicitCancel) {
            setPaymentPolling(false);
            setPaymentError("Payment checkout session was closed.");
            setShowPaymentOverlay(true);
          } else {
            // Background verify loop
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
                    setIsPaymentApproved(true);
                    setShowPaymentOverlay(true);
                    refetch(true);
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
        refetch(true);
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
          refetch(true);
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
            refetch(true);
          }
        }
      }
    };

    window.addEventListener("message", handlePayWayMessage);
    return () => {
      window.removeEventListener("message", handlePayWayMessage);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pollingIntervalId, showPaymentOverlay, activeTranId, isPaymentApproved, setIsEnrolled, refetch]);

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
          refetch(true);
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

  const handleEnroll = () => {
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
          isPaymentApprovedRef.current = true;
          setIsPaymentApproved(true);
          setIsEnrolled(true);
          setPaymentPolling(false);
          setEnrolling(false);
          refetch(true);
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

    const successRedirectUrl = `${window.location.origin}/course/${id}/preview?payment=success`;
    initiatePayment(id, paymentOption, window.location.href, successRedirectUrl)
      .then(res => {
        if (res?.status === 'success' && res?.data?.alreadyPaid) {
          const paymentData = res.data.payment;
          isPaymentApprovedRef.current = true;
          setIsPaymentApproved(true);
          setIsEnrolled(true);
          setEnrolling(false);
          setPaymentPolling(false);
          setActiveTranId(paymentData?.transaction_id || "");
          refetch(true);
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

  const handleCancelCheckout = () => {
    setShowCancelConfirmation(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-transparent flex flex-col mt-28 animate-pulse">
        <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-10">
          <div className="flex flex-col lg:flex-row gap-10">
            {/* Left Column Skeleton */}
            <div className="flex-1 min-w-0 space-y-6">
              {/* Category & Badge */}
              <div className="flex items-center gap-2">
                <div className="h-5 bg-slate-200 rounded-md w-24" />
                <div className="h-5 bg-slate-200 rounded-md w-20" />
              </div>
              {/* Title */}
              <div className="h-9 bg-slate-200 rounded-md w-3/4" />
              {/* Subtitle / Description */}
              <div className="space-y-2">
                <div className="h-4 bg-slate-200 rounded-md w-full" />
                <div className="h-4 bg-slate-200 rounded-md w-5/6" />
              </div>
              {/* Star Rating & Students */}
              <div className="h-5 bg-slate-200 rounded-md w-40" />
              {/* Created By & Date */}
              <div className="h-4 bg-slate-200 rounded-md w-48" />
              {/* What you'll learn */}
              <div className="border border-gray-200 rounded-xl p-5 space-y-3">
                <div className="h-5 bg-slate-200 rounded-md w-32 mb-2" />
                <div className="h-4 bg-slate-200 rounded-md w-full" />
                <div className="h-4 bg-slate-200 rounded-md w-11/12" />
                <div className="h-4 bg-slate-200 rounded-md w-4/5" />
              </div>
            </div>

            {/* Right Column Sticky Card Skeleton */}
            <div className="lg:w-80 shrink-0">
              <div className="border border-gray-300 rounded-xl overflow-hidden shadow-sm bg-white">
                {/* Preview Thumbnail Box */}
                <div className="h-44 bg-slate-200 w-full" />
                {/* Details Pad */}
                <div className="p-5 space-y-4">
                   {/* Price */}
                  <div className="h-8 bg-slate-200 rounded-md w-28" />
                  {/* Buttons */}
                  <div className="h-12 bg-slate-200 rounded-xl w-full" />
                  <div className="h-12 bg-slate-200 rounded-xl w-full" />
                  {/* Lists */}
                  <div className="space-y-2">
                    <div className="h-4 bg-slate-200 rounded-md w-full" />
                    <div className="h-4 bg-slate-200 rounded-md w-5/6" />
                    <div className="h-4 bg-slate-200 rounded-md w-4/5" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }
  if (error) return <div className="mt-40 text-center text-red-500">Error: {error}</div>
  if (!course) return <div className="mt-40 text-center">Course not found</div>

  const learnPoints = course.what_you_learn ? course.what_you_learn.split('\n') : [];
  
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
      durationText = `${hrs}h ${mins}m on-demand video`;
    } else {
      durationText = `${mins}m on-demand video`;
    }
  } else {
    durationText = '12h 4m on-demand video'; // general fallback if completely empty
  }

  const totalQuizzes = course.sections?.length || 0;
  const quizzesText = totalQuizzes > 0 ? `${totalQuizzes} Quiz${totalQuizzes === 1 ? '' : 'zes'}` : 'Interactive Quizzes';

  const includes = [
    { icon: '🎬', text: durationText },
    { icon: '📝', text: quizzesText },
    { icon: '📚', text: `${totalLessons} Lesson${totalLessons === 1 ? '' : 's'}` },
    { icon: '📱', text: 'Access on desktop and mobile' },
    { icon: '🏅', text: 'Certificate of completion' },
  ];

  return (
    <div className="min-h-screen bg-transparent flex flex-col mt-20 md:mt-28">
      <main className="flex-1 max-w-6xl mx-auto w-full px-3 sm:px-4 py-5 md:py-10">

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-10">

          {/* ── Left Column ── */}
          <div className="flex-1 min-w-0">

            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="text-xs sm:text-sm font-semibold text-yellow-500">{course.category?.[0]?.name || 'Course'}</span>
              <span className="bg-orange-400 text-white text-xs font-bold px-2 py-0.5 rounded">
                Best Seller
              </span>
            </div>

            {/* Title */}
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-3 leading-tight break-words">
              {course.title_en}
            </h1>

            {/* Subtitle */}
            <p className="text-sm sm:text-lg text-gray-700 mb-3 leading-relaxed sm:leading-snug break-words">
              {course.description}
            </p>

            {/* Rating + students */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2">
              <StarRating rating={avgRating} count={totalReviews} />
              <span className="text-sm text-gray-500">{course.totalStudents || 0} students</span>
            </div>

            {/* Created by */}
            <p className="text-sm text-gray-500 mb-2">
              Created by{' '}
              <a href="#" className="text-amber-500 hover:underline font-medium">
                {course.teacher?.fullName || '#Teacher Name'}
              </a>
            </p>

            {/* Last updated */}
            <div className="flex items-center gap-1 text-xs sm:text-sm text-gray-500 mb-5 sm:mb-6">
              <span>🗓</span>
              <span>Last updated on {new Date(course.updatedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
            </div>

            {/* What you'll learn */}
            <div className="border border-gray-300 rounded-xl p-4 sm:p-5 mb-6 sm:mb-8 bg-white">
              <h2 className="text-base font-bold text-gray-900 mb-4">What you'll learn</h2>
              <ul className="space-y-2">
                {learnPoints.map((point, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="mt-0.5 text-gray-400">•</span>
                    <span className="min-w-0 break-words">{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Course Curriculum */}
            <div className="border border-gray-300 rounded-xl p-4 sm:p-5 mb-6 sm:mb-8 bg-white">
              <h2 className="text-base font-bold text-gray-900 mb-4">Course Curriculum</h2>
              <div className="space-y-2.5">
                {course.sections && course.sections.length > 0 ? (
                  course.sections.map((section, idx) => (
                    <button
                      key={section.id}
                      onClick={() => handleOpenSyllabus(section)}
                      className="w-full text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-3 sm:px-4 py-3 bg-gray-50 hover:bg-gray-100/80 border border-gray-200/60 rounded-xl transition-all font-sans group cursor-pointer"
                    >
                      <div className="flex items-start sm:items-center gap-2 sm:gap-3 min-w-0">
                        <span className="shrink-0 text-[10px] sm:text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
                          Section {idx + 1}
                        </span>
                        <span className="text-sm font-semibold text-gray-800 group-hover:text-amber-600 transition-colors min-w-0 break-words">
                          {section.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-gray-500 sm:shrink-0 sm:pl-3">
                        <span>{section.lessons?.length || 0} lessons</span>
                        <span>•</span>
                        <span className="text-[10px] text-amber-600 group-hover:translate-x-0.5 transition-transform font-bold font-sans">View &rarr;</span>
                      </div>
                    </button>
                  ))
                ) : (
                  <p className="text-sm text-gray-500 italic">No curriculum sections available for this course.</p>
                )}
              </div>
            </div>

            {/* Reviews */}
            <div id="reviews-section">
              <CourseReview 
                courseId={id} 
                isCreator={isCreator}
                reviewsList={reviewsList} 
                onReviewsUpdate={(newReviews) => setReviewsList(newReviews)} 
                hideForm={true}
              />
            </div>

          </div>

          {/* ── Right Column: Sticky Card ── */}
          <div className="w-full lg:w-80 shrink-0 order-first lg:order-none">
            <div className="lg:sticky lg:top-24 border border-gray-300 rounded-xl overflow-hidden shadow-sm bg-white">

              {/* Preview thumbnail */}
              <div 
                className="relative h-48 sm:h-56 lg:h-44 flex flex-col items-center justify-center gap-2 cursor-pointer group"
                onClick={handleOpenPreviewVideo}
              >
                <img 
                  src={getOptimizedCloudinaryUrl(course.thumbnailUrl, { width: 500 }) || 'https://via.placeholder.com/400x300?text=Preview'} 
                  alt={`${course.title_en || 'Course'} thumbnail preview`}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/40 md:group-hover:bg-black/50 transition-colors"></div>
                <div className="relative z-10 w-14 h-14 bg-white/20 rounded-full flex items-center justify-center md:group-hover:scale-105 transition-transform backdrop-blur-sm">
                  <Play className="w-6 h-6 text-white ml-1" fill="currentColor" />
                </div>
                <span className="relative z-10 text-white font-semibold text-sm">Preview this course</span>
              </div>

              <div className="p-5 bg-white">
                {/* Price */}
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-4">
                  <span className="text-2xl font-extrabold text-gray-900">${course.price ? parseFloat(course.price).toFixed(2) : '14.99'}</span>
                  {course.original_price && parseFloat(course.price) < parseFloat(course.original_price) && (
                    <span className="text-sm text-gray-400 line-through">${parseFloat(course.original_price).toFixed(2)}</span>
                  )}
                  {course.original_price && parseFloat(course.price) < parseFloat(course.original_price) && (
                    <span className="text-sm font-bold text-red-500">{Math.round((1 - parseFloat(course.price) / parseFloat(course.original_price)) * 100)}%OFF</span>
                  )}
                </div>

                {/* CTA buttons */}
                {isCreator ? (
                  <button 
                    disabled={true}
                    className="w-full bg-slate-100 border border-slate-200 text-slate-500 font-bold py-3 rounded-lg mb-4 cursor-not-allowed flex items-center justify-center gap-2 font-sans"
                  >
                    <Check className="w-5 h-5 text-emerald-500" strokeWidth={3} />
                    Your Course
                  </button>
                ) : hasFullAccess ? (
                  <button 
                    onClick={() => navigate(`/course/${id}/preview`)}
                    className="w-full bg-yellow-400 hover:bg-yellow-500 text-slate-955 font-bold py-3.5 rounded-lg mb-5 transition-colors font-sans cursor-pointer flex items-center justify-center gap-2 shadow-sm text-base"
                  >
                    <Check className="w-5 h-5 text-emerald-600" strokeWidth={3} />
                    <span>Enter Classroom &rarr;</span>
                  </button>
                ) : (
                  <>
                    <button 
                      onClick={handleEnroll}
                      disabled={enrolling || paymentPolling}
                      className="w-full bg-yellow-400 hover:bg-yellow-500 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-955 font-bold py-3 rounded-lg mb-3 transition-colors font-sans cursor-pointer"
                    >
                      {enrolling || paymentPolling ? "Processing..." : "Enroll Now"}
                    </button>
                    <button 
                      onClick={handleOpenPreviewVideo}
                      className="w-full border border-gray-300 hover:border-gray-400 text-gray-800 font-semibold py-3 rounded-lg mb-5 transition-colors cursor-pointer"
                    >
                      Try Free Preview
                    </button>
                  </>
                )}

                {/* Includes */}
                <ul className="space-y-2">
                  {includes.map(({ icon, text }) => (
                  <li key={text} className="flex items-start gap-2 text-sm text-gray-600">
                    <span className="shrink-0">{icon}</span>
                    <span className="min-w-0 break-words">{text}</span>
                  </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Lessons Popup Modal */}
      {selectedSectionForPopup && (
        <div 
          className={`fixed inset-0 bg-slate-950/40 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-3 sm:p-4 transition-opacity duration-300 ease-in-out ${
            isSyllabusOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          onClick={handleCloseSyllabus}
        >
          <div 
            className={`bg-white rounded-3xl max-w-lg w-full max-h-[88vh] p-4 sm:p-6 shadow-2xl relative border border-slate-100 flex flex-col overflow-hidden font-sans transition-all duration-300 ease-out ${
              isSyllabusOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-4'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button 
              onClick={handleCloseSyllabus}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-all border border-slate-100 shadow-sm cursor-pointer hover:rotate-90 duration-200"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" strokeWidth={2.5} />
            </button>

            {/* Header badges */}
            <div className="flex flex-wrap items-center gap-2 mb-2 pr-10">
              <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider bg-amber-50 border border-amber-100/50 px-2.5 py-0.5 rounded-full">
                {hasFullAccess ? 'Classroom Syllabus' : 'Syllabus Preview'}
              </span>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-slate-100 border border-slate-200/50 px-2.5 py-0.5 rounded-full">
                {selectedSectionForPopup.lessons?.length || 0} Lessons
              </span>
            </div>

            {/* Header info */}
            <div className="flex items-start gap-3 mt-1 mb-5">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 border border-amber-100 shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0 pr-8 sm:pr-6">
                <h3 className="text-base font-bold text-slate-800 leading-snug">
                  {selectedSectionForPopup.title}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {hasFullAccess 
                    ? "Choose any lesson below to instantly jump to that part of the course." 
                    : "Overview of key lessons and preview options in this section."}
                </p>
              </div>
            </div>

            {/* Scrollable Lessons List */}
            <div className="flex-1 overflow-y-auto pr-1 -mr-2 space-y-2.5 max-h-[50vh] scrollbar-thin">
              {selectedSectionForPopup.lessons && selectedSectionForPopup.lessons.length > 0 ? (
                selectedSectionForPopup.lessons.map((lesson, idx) => {
                  const isUnlocked = hasFullAccess || lesson.is_free_preview;
                  
                  const handleLessonClick = () => {
                    if (isUnlocked) {
                      sessionStorage.setItem('playLessonId', lesson.id);
                      sessionStorage.setItem('playLessonSectionId', selectedSectionForPopup.id);
                      handleCloseSyllabus();
                      navigate(`/course/${id}/preview`);
                    }
                  };

                  return (
                    <div 
                      key={lesson.id} 
                      onClick={handleLessonClick}
                      className={`flex items-start sm:items-center justify-between gap-3 p-3 sm:p-3.5 rounded-2xl border transition-all duration-200 group ${
                        isUnlocked 
                          ? 'border-slate-100 bg-slate-50/40 hover:bg-yellow-50/25 hover:border-yellow-200/60 cursor-pointer' 
                          : 'border-slate-100 bg-slate-50/10 opacity-75'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Icon status */}
                        {isUnlocked ? (
                          <div className="w-8 h-8 rounded-xl bg-yellow-50 text-yellow-600 flex items-center justify-center shrink-0 border border-yellow-100/50 group-hover:scale-105 transition-transform">
                            <Play className="w-4 h-4 ml-0.5" fill="currentColor" />
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center shrink-0 border border-slate-200/50">
                            <Lock className="w-3.5 h-3.5" strokeWidth={2.5} />
                          </div>
                        )}
                        
                        {/* Details */}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-700 truncate leading-normal pr-2">
                            {lesson.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                            <span>Lesson {idx + 1}</span>
                            <span>•</span>
                            <span>{lesson.duration_secs ? `${Math.floor(lesson.duration_secs / 60)}m` : '08:45'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right Tag / Play action */}
                      <div className="shrink-0 ml-0 sm:ml-2">
                        {isUnlocked ? (
                          <div className="flex items-center gap-1">
                            <span className="hidden sm:inline text-[10px] text-yellow-600 font-bold opacity-0 group-hover:opacity-100 transition-opacity duration-200 mr-1">
                              Watch Now &rarr;
                            </span>
                            {lesson.is_free_preview && !hasFullAccess ? (
                              <span className="text-[9px] bg-emerald-50 text-emerald-600 border border-emerald-200/50 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider group-hover:bg-emerald-100/50">
                                Free
                              </span>
                            ) : (
                              <span className="text-[9px] bg-yellow-50 text-yellow-600 border border-yellow-200/50 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider group-hover:bg-yellow-100/50">
                                Playable
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[9px] bg-slate-100 text-slate-500 border border-slate-200/50 px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider">
                            Locked
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8">
                  <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 mx-auto mb-2 border border-slate-100">
                  <AlertTriangle className="w-5 h-5" />
                  </div>
                  <p className="text-xs text-slate-404 italic">No lessons in this section yet.</p>
                </div>
              )}
            </div>

            {/* Bottom Footer Action */}
            {hasFullAccess || isPaymentApproved ? (
              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs bg-yellow-50/20 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 p-4 sm:p-6 rounded-b-3xl font-sans">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <span className="text-slate-600 font-semibold">
                    {currentUser?.role === 'admin' 
                      ? "Admin Access" 
                      : isCreator 
                        ? "Instructor Access" 
                        : "Active Student Enrollment"}
                  </span>
                </div>
                <button 
                  onClick={() => {
                    handleCloseSyllabus();
                    navigate(`/course/${id}/preview`);
                  }}
                  className="bg-yellow-400 hover:bg-yellow-500 text-slate-955 font-bold px-4 py-2 rounded-xl transition-all duration-200 shadow-md shadow-yellow-100/50 hover:shadow-lg cursor-pointer"
                >
                  Enter Classroom &rarr;
                </button>
              </div>
            ) : (
              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <span className="text-slate-400 font-medium">Unlock full syllabus access</span>
                <button 
                  onClick={() => {
                    handleCloseSyllabus();
                    handleEnroll();
                  }}
                  className="text-yellow-600 hover:text-yellow-700 font-extrabold hover:underline transition-all cursor-pointer flex items-center gap-0.5"
                >
                  Enroll Now
                  <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.5} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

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
                    <ClipboardCheck className="w-5 h-5 text-amber-600" />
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

                {selectedPayMethod === "khqr" && (
                  <>
                    {/* Payment Method Selected */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-450 uppercase tracking-wider">Payment Method</h4>
                      <div className="border border-slate-200 bg-slate-50/50 rounded-2xl p-4 flex items-start gap-3 relative">
                        <div className="absolute top-4 right-4 w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 text-white" strokeWidth={3.5} />
                        </div>
                        
                        <div className="shrink-0 w-10 h-10 rounded-xl bg-amber-400 flex items-center justify-center shadow-sm">
                          <Grid3x3 className="w-5 h-5 text-white" />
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
                  </>
                )}

                {selectedPayMethod === "stripe" && (
                  <>
                    {/* Payment Method Selected */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-450 uppercase tracking-wider">Payment Method</h4>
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
                          setStripeIframeUrl(`/payment?courseId=${course?.id || ''}&amount=${priceNum}&title=${encodeURIComponent(course?.title_en || course?.title || '')}`);
                          setShowStripeIframeModal(true);
                        }}
                        className="group w-full bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold py-3.5 px-4 rounded-xl shadow-md transition-all duration-200 cursor-pointer text-sm text-center flex items-center justify-center gap-2 border-none"
                      >
                        <span>Proceed to Pay</span>
                        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={2.5} />
                      </button>
                    </div>
                  </>
                )}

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

      {/* === PAYMENT IN PROGRESS: Slim floating bottom bar (non-blocking) === */}
      {showPaymentOverlay && paymentPolling && (
        <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-[200] w-full max-w-lg px-3 sm:px-4 font-sans">
          <div className="bg-slate-900 text-white rounded-2xl shadow-2xl px-4 sm:px-5 py-4 flex items-start sm:items-center gap-3 sm:gap-4 border border-slate-700/60 backdrop-blur-md">
            {/* Animated lock icon */}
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

                <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center border border-red-100 shadow-sm mb-5 mt-2">
                  <div className="w-14 h-14 bg-red-500 rounded-full flex items-center justify-center shadow-md shadow-red-200 animate-scale-in">
                    <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3.5">
                      <path className="animate-draw-check" strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" strokeDasharray="48" strokeDashoffset="48" />
                    </svg>
                  </div>
                </div>

                <h3 className="text-xl font-extrabold text-slate-800 mb-2">Payment Failed</h3>
                <p className="text-sm text-slate-500 mb-5 leading-relaxed max-w-xs">{paymentError}</p>
                
                <div className="w-full mt-4 flex flex-col gap-2.5 no-print">
                  <button
                    onClick={() => {
                      setPaymentError(null);
                      setShowPaymentOverlay(false);
                      setShowPaymentMethodModal(true);
                    }}
                    className="w-full bg-[#0b4a75] hover:bg-[#08385a] text-white font-bold py-3 px-4 rounded-xl shadow-md transition-all duration-200 cursor-pointer text-xs text-center flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5 animate-pulse" strokeWidth={2.5} />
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
                  <h3 className="text-3xl font-bold text-slate-800 tracking-tight">
                    Success
                  </h3>
                  <p className="text-sm text-slate-500 mt-2 mb-5 leading-relaxed max-w-xs">
                    Please download the receipt to view your order in details.
                  </p>

                  {/* Receipt Card */}
                  <div className="w-full bg-slate-50/80 rounded-2xl border border-slate-100 p-4 text-left space-y-2.5 text-xs text-slate-650">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
                      <span className="text-slate-400">Transaction ID</span>
                      <span className="font-semibold text-slate-700 font-mono bg-slate-200/50 px-2 py-0.5 rounded text-[10px] break-all">
                        {activeTranId || 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Payment Method</span>
                      <span className="font-semibold text-slate-700 uppercase">
                        {selectedPayMethod === 'stripe' ? 'STRIPE' : 'ABA PAYWAY'}
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
                      <span className="text-slate-400">Course</span>
                      <span className="font-semibold text-slate-700 sm:truncate sm:max-w-[200px] break-words">{course?.title_en || course?.title}</span>
                    </div>
                    <div className="border-t border-slate-200/70 my-2" />
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-semibold text-slate-500">Amount Paid</span>
                      <span className="font-extrabold text-[#0b4a75] text-base">
                        ${course?.price ? parseFloat(course.price).toFixed(2) : '0.00'}
                      </span>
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
                        navigate(`/course/${id}/preview`);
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
          className="fixed inset-0 z-[300] flex items-center justify-center p-3 sm:p-4 font-sans animate-fade-in bg-black/55 backdrop-blur-sm payment-modal-backdrop"
          onClick={() => setShowStripeIframeModal(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg h-[82vh] max-h-[650px] overflow-hidden shadow-2xl relative flex flex-col"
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

      {/* Video Preview Modal */}
      {showVideoModal && (
        <div
          className="fixed inset-0 z-[400] flex items-center justify-center p-2 sm:p-4 font-sans animate-fade-in"
          style={{ background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(8px)' }}
          onClick={() => setShowVideoModal(false)}
        >
          <div
            className="bg-slate-950 border border-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl relative flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-3 sm:p-4 border-b border-slate-900 bg-slate-950">
              <span className="text-white text-sm font-bold truncate max-w-[80%]">
                Preview Lesson: {videoModalTitle}
              </span>
              <button
                onClick={() => setShowVideoModal(false)}
                className="text-slate-400 hover:text-white transition cursor-pointer p-1.5 rounded-full hover:bg-slate-900"
              >
                <X className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </div>
            
            {/* Video / Loader container */}
            <div 
              ref={videoContainerRef}
              className="w-full aspect-video bg-black flex items-center justify-center relative group"
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
            >
              {videoModalLoading ? (
                <div className="flex flex-col items-center gap-3">
                  <Loader className="w-8 h-8 animate-spin text-amber-500" />
                  <span className="text-slate-400 text-xs font-semibold">Loading video preview...</span>
                </div>
              ) : videoModalError ? (
                <div className="text-center p-6 text-slate-400">
                  <p className="text-sm font-bold text-red-500 mb-2">Error Playing Video</p>
                  <p className="text-xs">{videoModalError}</p>
                </div>
              ) : videoModalUrl ? (
                <>
                  <video
                    ref={setVideoRef}
                    onContextMenu={(e) => e.preventDefault()}
                    autoPlay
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
                      if (!videoRef.current) return;
                      setCurrentTime(videoRef.current.currentTime);
                    }}
                    onLoadedMetadata={() => {
                      if (!videoRef.current) return;
                      
                      // Restore playback speed
                      videoRef.current.playbackRate = playbackSpeed;

                      // Synchronize duration
                      setDuration(videoRef.current.duration);

                      if (seekOnLoadRef.current) {
                        const { time, isPaused } = seekOnLoadRef.current;
                        seekOnLoadRef.current = null;
                        videoRef.current.currentTime = time;
                        if (!isPaused) {
                          videoRef.current.play().catch(() => {});
                        }
                      }
                    }}
                    onDurationChange={() => {
                      if (videoRef.current) {
                        setDuration(videoRef.current.duration);
                      }
                    }}
                    className="w-full h-full object-contain"
                  />

                  {/* Custom controls bar overlay */}
                  {!videoModalError && (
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
                      <div className="w-full px-3 sm:px-4 pb-3 sm:pb-4 pt-10 flex flex-col gap-3" onClick={(e) => e.stopPropagation()}>
                        {/* Seek Bar (Timeline) */}
                        <div className="flex items-center gap-2 group/timeline relative w-full">
                          <input
                            type="range"
                            min={0}
                            max={duration || 100}
                            value={currentTime}
                            onChange={(e) => {
                              const seekTime = parseFloat(e.target.value);
                              if (videoRef.current) {
                                videoRef.current.currentTime = seekTime;
                              }
                              setCurrentTime(seekTime);
                            }}
                            className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-white hover:h-2 transition-all outline-none"
                            style={{
                              background: `linear-gradient(to right, #ffffff 0%, #ffffff ${(currentTime / (duration || 1)) * 100}%, #475569 ${(currentTime / (duration || 1)) * 100}%, #475569 100%)`
                            }}
                          />
                        </div>

                        {/* Buttons row */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-white select-none">
                          {/* Left side: Play, Volume, Time */}
                          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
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
                              className="hover:text-slate-300 transition cursor-pointer p-1"
                            >
                              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                            </button>

                            {/* Volume */}
                            <div className="hidden sm:flex items-center gap-2 group/volume">
                              <button
                                onClick={() => {
                                  if (!videoRef.current) return;
                                  const nextMuted = !isMuted;
                                  videoRef.current.muted = nextMuted;
                                  setIsMuted(nextMuted);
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
                                className="w-16 h-1 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-white outline-none transition-all"
                                style={{
                                  background: `linear-gradient(to right, #ffffff 0%, #ffffff ${(isMuted ? 0 : volume) * 100}%, #475569 ${(isMuted ? 0 : volume) * 100}%, #475569 100%)`
                                }}
                              />
                            </div>

                            {/* Time display */}
                            <div className="text-[11px] sm:text-xs font-medium font-mono truncate">
                              {formatTime(currentTime)} / {formatTime(duration)}
                            </div>
                          </div>

                          {/* Right side: Speed, Settings, Fullscreen */}
                          <div className="flex items-center justify-end gap-2 sm:gap-3">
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
                            <div className="relative">
                              <button
                                onClick={() => {
                                  setShowQualityMenu(!showQualityMenu);
                                  setShowSpeedMenu(false);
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
                <div className="text-center p-6 text-slate-400">
                  <p className="text-xs">No video URL available.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CourseDetailPage 
