import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MdFavoriteBorder, MdFavorite } from "react-icons/md";
import { FaStar, FaStarHalfAlt } from "react-icons/fa";
import { toggleFavoriteCourseService } from "../../services/Course.service";
import { useAuth } from "../../hooks/useAuth";

const showToast = (message, type = "success") => {
  let container = document.getElementById("global-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "global-toast-container";
    container.className = "fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 pointer-events-none";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `px-5 py-3 rounded-xl shadow-xl text-sm font-semibold pointer-events-auto transition-all duration-300 transform translate-y-5 opacity-0 flex items-center gap-2 border ${
    type === "success" 
      ? "bg-slate-900/90 border-slate-800 text-white" 
      : "bg-red-600/90 border-red-500 text-white"
  }`;
  
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove("translate-y-5", "opacity-0");
  });

  setTimeout(() => {
    toast.classList.add("translate-y-5", "opacity-0");
    toast.addEventListener("transitionend", () => {
      toast.remove();
      if (container.childNodes.length === 0) {
        container.remove();
      }
    });
  }, 3000);
};
import { getOptimizedCloudinaryUrl } from "../../utils/cloudinary";

export default function CourseCard({
  id,
  img,
  title,
  teacher,
  duration,
  description,
  rating,

  price,
  oldPrice,
  initialIsFavorite = false,
  onFavoriteToggle,
  reviewCount,
}) {
  const [isFavorite, setIsFavorite] = useState(initialIsFavorite);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setIsFavorite(initialIsFavorite);
  }, [initialIsFavorite]);

  const handleFavoriteClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    try {
      const newFav = !isFavorite;
      setIsFavorite(newFav);
      await toggleFavoriteCourseService(id);
      
      if (newFav) {
        showToast("Course added to favorites!");
      } else {
        showToast("Course removed from favorites!");
      }

      if (onFavoriteToggle) {
        onFavoriteToggle(id, newFav);
      }
    } catch (err) {
      console.error("Failed to toggle favorite:", err);
      setIsFavorite(isFavorite);
      showToast("Failed to update favorites.", "error");
    }
  };

  const safeRating = Number(rating) || 0;
  const hasRating = safeRating > 0;
  const fullStars = Math.floor(safeRating);
  const hasHalfStar = safeRating - fullStars >= 0.1;
  const visibleFullStars = Math.min(fullStars, 5);
  const showHalfStar = visibleFullStars < 5 && hasHalfStar;
  const formattedRating = hasRating ? Math.floor(safeRating * 10) / 10 : 0;

  const formatDuration = (secs) => {
    const totalSecs = Number(secs) || 0;
    if (totalSecs <= 0) return "0 mins";
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    if (hrs > 0) {
      return `${hrs}h ${mins}m`;
    }
    return `${mins} mins`;
  };

  return (
    <Link
      to={`/courses/${id}`}
      className="group w-full max-w-[290px] max-sm:max-w-none border border-gray-200 rounded-2xl relative bg-white block text-inherit no-underline md:hover:text-inherit
        shadow-[0_2px_12px_rgba(0,0,0,0.08)]
        transition-[transform,box-shadow,border-color] duration-300 ease-out
        active:scale-[0.99] md:active:scale-100
        md:hover:-translate-y-2
        md:hover:shadow-[0_16px_40px_rgba(0,0,0,0.14)]
        md:hover:border-orange-200"
    >
      <div className="rounded-2xl overflow-hidden">
      {/* Image wrapper with zoom effect */}
      <div className="relative overflow-hidden">
        <img
          alt={title || "Course thumbnail"}
          className="h-[190px] max-sm:h-[120px] lg:h-[220px] xl:h-[240px] w-full object-cover rounded-t-2xl"
          src={
            getOptimizedCloudinaryUrl(img, { width: 400 }) ||
            "https://i.pinimg.com/1200x/01/7c/44/017c44c97a38c1c4999681e28c39271d.jpg"
          }
        />

        {/* Subtle gradient overlay on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent opacity-0 md:group-hover:opacity-100 rounded-t-2xl" />

        <button
          type="button"
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          onClick={handleFavoriteClick}
          className="absolute top-3 right-3 h-9 w-9 rounded-full bg-white/95 shadow-md flex items-center justify-center active:scale-95 cursor-pointer"
        >
          {isFavorite ? (
            <MdFavorite className="text-[22px] text-red-500" />
          ) : (
            <MdFavoriteBorder className="text-[22px] text-slate-400 hover:text-red-400" />
          )}
        </button>

        <div className="absolute bottom-3 left-3 max-w-[75%] bg-black/75 backdrop-blur-sm text-white px-3 py-1 rounded-lg text-xs md:text-sm truncate">
          {formatDuration(duration)}
        </div>
      </div>

      <div className="p-4 max-sm:p-3 md:p-5">
        <div className="text-orange-500 text-base max-sm:text-xs lg:text-lg font-bold line-clamp-2">
          {title}
        </div>
        <div className="text-sm max-sm:text-[10px] text-gray-600 mt-1 line-clamp-2 max-sm:leading-tight">{description}</div>
        <div className="text-xs max-sm:text-[10px] md:text-sm text-gray-400 mt-1 truncate">{teacher}</div>

        <div className="flex flex-col sm:flex-row justify-between sm:items-center mt-3 gap-1 md:gap-2">
          <div className="text-[10px] md:text-xs text-orange-500 flex gap-1 items-center min-w-0">
            {hasRating ? (
              <>
                <span>{formattedRating.toFixed(1)}</span>
                <span className="flex items-center gap-[2px]">
                  {Array.from({ length: visibleFullStars }).map((_, index) => (
                    <FaStar key={`star-${index}`} className="text-[11px] md:text-xs text-yellow-400" />
                  ))}
                  {showHalfStar && <FaStarHalfAlt className="text-[11px] md:text-xs text-yellow-400" />}
                </span>
                <span className="text-gray-400 ml-1">({reviewCount || 0})</span>
              </>
            ) : (
              <span className="text-gray-400 whitespace-nowrap">No rating</span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 max-sm:mt-0.5">
            <div className="font-bold text-sm max-sm:text-xs md:text-base truncate max-w-[92px] md:max-w-[110px]">
              {price}
            </div>
            {oldPrice && parseFloat(price) < parseFloat(oldPrice) && (
              <div className="text-[10px] md:text-xs text-red-500 line-through decoration-red-500 decoration-2 truncate max-w-[92px] md:max-w-[110px] discount-price-red">
                {oldPrice}
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
    </Link>
  );
}
