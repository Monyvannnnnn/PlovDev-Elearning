import React, { useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { useNotification } from "../../context/NotificationContext";
import axiosClient from "../../api/axiosClient";
import { Star, ChevronDown, ChevronUp } from "lucide-react";
import { FaStar, FaStarHalfAlt } from "react-icons/fa";

// ─── Star Rating ──────────────────────────────────────────────────────────────
export const StarRating = ({ rating = 5, count, size = 'sm' }) => {
  const safeRating = Number(rating) || 0;
  const fullStars = Math.floor(safeRating);
  const hasHalfStar = safeRating - fullStars >= 0.1;
  
  return (
    <div className="flex items-center gap-1">
      <span className={`${size === 'sm' ? 'text-xs' : 'text-sm'} font-semibold text-gray-700`}>
        {safeRating.toFixed(1)}
      </span>
      <div className="flex items-center gap-[2px]">
        {Array.from({ length: 5 }).map((_, i) => {
          const isFull = i < fullStars;
          const isHalf = i === fullStars && hasHalfStar;
          
          const iconSizeClass = size === 'sm' ? 'text-[11px] md:text-xs' : 'text-xs md:text-sm';
          
          if (isFull) {
            return <FaStar key={i} className={`${iconSizeClass} text-yellow-400`} />;
          } else if (isHalf) {
            return <FaStarHalfAlt key={i} className={`${iconSizeClass} text-yellow-400`} />;
          } else {
            return <FaStar key={i} className={`${iconSizeClass} text-gray-300`} />;
          }
        })}
      </div>
      {count !== undefined && count !== null && (
        <span className={`${size === 'sm' ? 'text-xs' : 'text-sm'} text-gray-500 ml-1`}>
          ({count} ratings)
        </span>
      )}
    </div>
  );
};

// ─── Format Time Ago ──────────────────────────────────────────────────────────
const formatTimeAgo = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr; // Fallback to raw string if invalid (e.g. mock reviews)

  const now = new Date();
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 5) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 30) return `${diffDay}d ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

// ─── Review Card ──────────────────────────────────────────────────────────────
const ReviewCard = ({ review }) => {
  const profileImage = review.profileUrl || review.user?.userProfile?.profileUrl || review.avatar || review.user?.profileUrl || review.userProfile?.profileUrl;
  const initial = review.name ? review.name.replace(/^-/, '').charAt(0).toUpperCase() : 'U';
  const displayTime = review.createdAt ? formatTimeAgo(review.createdAt) : (review.time || "Just now");

  return (
    <div className="border border-gray-300 rounded-2xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow duration-200 bg-white">
      <div className="flex items-start sm:items-center gap-3 sm:gap-4 mb-3">
        {profileImage ? (
          <img 
            src={profileImage} 
            alt={review.name}
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border border-gray-200 shadow-sm shrink-0"
          />
        ) : (
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-amber-100 border border-amber-200 text-amber-800 font-bold flex items-center justify-center shadow-inner text-base shrink-0">
            {initial}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm sm:text-base font-bold text-gray-800 truncate">{review.name}</p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <StarRating rating={review.rating} size="md" />
            <span className="text-xs text-gray-400">{displayTime}</span>
          </div>
        </div>
      </div>
      <p className="text-sm text-gray-600 leading-relaxed mt-4 sm:mt-5 break-words">{review.comment}</p>
    </div>
  );
};

// ─── Course Review Section Component ──────────────────────────────────────────
const CourseReview = ({ courseId, isCreator, reviewsList = [], onReviewsUpdate, hideForm = false, showFormOnly = false }) => {
  const { user, isAuthenticated } = useAuth();
  const { showAlert } = useNotification();
  
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [currentUserProfile, setCurrentUserProfile] = useState(null);
  const [visibleCount, setVisibleCount] = useState(6);

  React.useEffect(() => {
    if (!isAuthenticated) return;
    
    const fetchUserProfile = async () => {
      try {
        const token = sessionStorage.getItem("accessToken");
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const response = await axiosClient.get('/user/me/profile', { headers });
        if (response?.data?.userProfile) {
          setCurrentUserProfile(response.data.userProfile);
        }
      } catch (err) {
        console.error("Failed to load user profile in CourseReview:", err);
      }
    };

    fetchUserProfile();
  }, [isAuthenticated]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (rating === 0) {
      showAlert("Please select a rating star.", "warning");
      return;
    }
    if (!comment.trim()) {
      showAlert("Please enter your comment.", "warning");
      return;
    }

    try {
      setSubmitting(true);
      const newReviewPayload = {
        rating,
        comment: comment.trim(),
      };

      let addedReview;
      try {
        const response = await axiosClient.post(`/courses/${courseId}/reviews`, newReviewPayload);
        if (response?.data) {
          addedReview = response.data;
        }
      } catch (postErr) {
        console.error("Backend submission failed:", postErr);
        const errMsg = postErr.response?.data?.message || "Failed to submit review. Please try again.";
        showAlert(errMsg, "error");
        return; // Stop here, do not mock success if backend rejected it
      }

      const currentUserProfileUrl = currentUserProfile?.profileUrl || user?.userProfile?.profileUrl || user?.profileUrl || user?.avatar || user?.avatarUrl || user?.userProfile?.avatarUrl || null;

      if (!addedReview.createdAt) {
        addedReview.createdAt = new Date().toISOString();
      }
      if (!addedReview.profileUrl && !addedReview.user?.userProfile?.profileUrl) {
        addedReview.profileUrl = currentUserProfileUrl;
      }
      if (!addedReview.name) {
        addedReview.name = user?.fullName || "Anonymous Student";
      }

      // If showFormOnly is true, we might not have reviewsList in parent scope.
      // Load current cache first to prevent overwriting/losing other reviews.
      let baseReviews = reviewsList;
      if (showFormOnly && (!reviewsList || reviewsList.length === 0)) {
        try {
          const cached = localStorage.getItem(`course_reviews_${courseId}`);
          if (cached) {
            baseReviews = JSON.parse(cached);
          }
        } catch (e) {
          baseReviews = [];
        }
      }

      const updatedReviews = [addedReview, ...baseReviews];
      if (onReviewsUpdate) {
        onReviewsUpdate(updatedReviews);
      }
      localStorage.setItem(`course_reviews_${courseId}`, JSON.stringify(updatedReviews));

      setRating(0);
      setComment("");
      showAlert("Review submitted successfully!", "success");
    } catch (err) {
      console.error(err);
      showAlert("Failed to submit review. Please try again.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const userReviews = reviewsList.filter(r => !String(r.id).startsWith('mock-'));
  const totalReviews = userReviews.length;
  const avgRating = totalReviews > 0 
    ? userReviews.reduce((acc, r) => acc + r.rating, 0) / totalReviews 
    : 0.0;

  return (
    <div className={showFormOnly ? "space-y-4" : "mt-8 space-y-5 sm:space-y-6"}>
      {/* Header section with overall score */}
      {!showFormOnly && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pb-4 border-b border-gray-300">
          <StarRating rating={avgRating} size="lg" />
          <span className="text-base font-semibold text-gray-700">
            {totalReviews} {totalReviews === 1 ? 'rating' : 'ratings'}
          </span>
        </div>
      )}

      {/* Review input form */}
      {!hideForm && (
        isAuthenticated ? (
          isCreator ? (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 text-center shadow-sm font-sans">
              <p className="text-xs font-semibold text-slate-500">You cannot review your own course.</p>
            </div>
          ) : (
            <div className="bg-slate-50/50 border border-gray-300 rounded-2xl p-4 sm:p-5 shadow-sm">
              <h4 className="text-sm font-bold text-gray-800 mb-3">Rate & Review this Course</h4>
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => {
                      const starValue = i + 1;
                      return (
                        <button
                          type="button"
                          key={i}
                          className="p-1 -ml-1 text-gray-300 hover:scale-110 transition-all focus:outline-none cursor-pointer border-none bg-transparent"
                          onMouseEnter={() => setHoverRating(starValue)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => setRating(starValue)}
                        >
                          <Star
                            className={`w-7 h-7 transition-colors duration-150 ${
                              starValue <= (hoverRating || rating) ? 'text-yellow-400 fill-current' : 'text-gray-300'
                            }`}
                          />
                        </button>
                      );
                    })}
                    {rating > 0 && (
                      <span className="text-xs font-semibold text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded ml-2">
                        {rating === 1 && "Poor"}
                        {rating === 2 && "Fair"}
                        {rating === 3 && "Good"}
                        {rating === 4 && "Very Good"}
                        {rating === 5 && "Excellent"}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <textarea
                    rows="3"
                    className="w-full text-xs text-gray-800 placeholder-gray-400 bg-white border border-gray-200 rounded-xl p-3 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 focus:outline-none transition-all duration-200"
                    placeholder="Share your experience and thoughts about this course..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting || rating === 0 || !comment.trim()}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all disabled:opacity-40 disabled:pointer-events-none cursor-pointer border-none shadow-sm"
                  >
                    {submitting ? "Submitting..." : "Submit Review"}
                  </button>
                </div>
              </form>
            </div>
          )
        ) : (
          <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 text-center">
            <p className="text-xs text-slate-500">Please log in to rate and review this course.</p>
          </div>
        )
      )}

      {/* Reviews Grid */}
      {!showFormOnly && reviewsList.filter(r => !String(r.id).startsWith('mock-')).length > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {reviewsList
              .filter(r => !String(r.id).startsWith('mock-'))
              .slice(0, visibleCount)
              .map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
          </div>
          {reviewsList.filter(r => !String(r.id).startsWith('mock-')).length > 6 && (
            <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4 mt-6">
              {reviewsList.filter(r => !String(r.id).startsWith('mock-')).length > visibleCount && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(prev => prev + 6)}
                  className="px-6 py-2.5 bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 hover:text-gray-900 font-bold text-xs rounded-xl transition-all shadow-sm flex items-center gap-2 cursor-pointer hover:shadow"
                >
                  Show More Reviews
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                </button>
              )}
              {visibleCount > 6 && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(6)}
                  className="px-6 py-2.5 bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 hover:text-gray-900 font-bold text-xs rounded-xl transition-all shadow-sm flex items-center gap-2 cursor-pointer hover:shadow"
                >
                  Show Less Reviews
                  <ChevronUp className="w-4 h-4 text-gray-500" />
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CourseReview;
