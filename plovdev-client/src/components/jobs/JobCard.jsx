import { useState, useEffect } from 'react'
import { ChevronRight } from 'lucide-react'
import { MdFavoriteBorder, MdFavorite } from 'react-icons/md'
import { IoLocationOutline } from 'react-icons/io5'
import { toggleFavoriteJobService } from '../../services/Job.service'
import { useAuth } from '../../hooks/useAuth'
import { useNavigate } from 'react-router-dom'
const formatTimeAgo = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 30) return `${diffDay}d ago`;

  return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
};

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
      if (container.childNodes.length === 0) container.remove();
    });
  }, 3000);
};

const JobCard = ({ job, onClick, initialIsFavorite = false, onFavoriteToggle, isApplied = false }) => {
  const [isFavorite, setIsFavorite] = useState(initialIsFavorite);
  const [isLoading, setIsLoading] = useState(false);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setIsFavorite(initialIsFavorite);
  }, [initialIsFavorite]);

  if (!job) return null;

  // Format salary
  let salaryDisplay = "Negotiable";
  if (job.salary_min && job.salary_max) {
    salaryDisplay = `$${parseInt(job.salary_min).toLocaleString()} - $${parseInt(job.salary_max).toLocaleString()}`;
  } else if (job.salary_min) {
    salaryDisplay = `$${parseInt(job.salary_min).toLocaleString()}`;
  }

  // Parse skills array/JSON
  let skillsList = [];
  if (Array.isArray(job.skills)) {
    skillsList = job.skills;
  } else if (typeof job.skills === 'string') {
    try {
      skillsList = JSON.parse(job.skills);
    } catch (e) {
      skillsList = job.skills.split(',').map(s => s.trim());
    }
  }

  const logoSrc = job.company_logo || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60";

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick?.();
    }
  };

  const handleFavoriteClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    if (isLoading) return;

    try {
      setIsLoading(true);
      const newFav = !isFavorite;
      setIsFavorite(newFav);
      await toggleFavoriteJobService(job.id);

      if (newFav) {
        showToast("Job added to favorites!");
      } else {
        showToast("Job removed from favorites!");
      }

      if (onFavoriteToggle) {
        onFavoriteToggle(job.id, newFav);
      }
    } catch (err) {
      console.error("Failed to toggle job favorite:", err);
      setIsFavorite(isFavorite);
      showToast("Failed to update favorites.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      className="bg-white border border-gray-300 rounded-xl p-6 shadow-sm hover:shadow-md transition-all duration-300 ease-out cursor-pointer flex flex-col md:flex-row justify-between items-start md:items-center gap-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/50 focus-visible:ring-offset-2 w-full text-slate-800 relative overflow-hidden"
      aria-label={`Job opportunity: ${job.title} at ${job.company_name}`}
    >
      {isApplied && (
        <div className="absolute top-0 right-0 w-16 h-16 overflow-hidden pointer-events-none z-10">
          <div className="absolute top-[12px] right-[-24px] w-[90px] bg-emerald-500 text-white text-[8px] font-black uppercase tracking-wider text-center py-1 rotate-45 shadow-sm">
            Applied
          </div>
        </div>
      )}

      <div className="flex gap-5 items-start md:items-center w-full md:w-auto">
        <div className="w-16 h-16 bg-slate-50 rounded-xl overflow-hidden flex items-center justify-center shrink-0 border border-gray-200 shadow-sm">
          <img
            src={logoSrc}
            alt={`${job.company_name} logo`}
            className="object-cover w-full h-full"
            onError={(e) => {
              e.target.src = "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60";
            }}
          />
        </div>

        <div className="text-left space-y-1.5 w-full min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold text-lg text-slate-900 leading-snug hover:text-orange-500 transition-colors duration-300 break-all break-words line-clamp-2">{job.title}</h3>
            <span className="px-3 py-1 bg-orange-50 text-orange-500 rounded-full text-[10px] font-semibold uppercase tracking-wider border border-orange-200 shrink-0">
              {job.emp_type}
            </span>
          </div>
          <p className="text-sm text-slate-600 font-medium break-all break-words line-clamp-1">{job.company_name}</p>

          {skillsList.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {skillsList.slice(0, 4).map((skill, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-0.5 bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-[10px] font-semibold"
                >
                  {skill}
                </span>
              ))}
              {skillsList.length > 4 && (
                <span className="px-2.5 py-0.5 bg-slate-50 border border-slate-200 text-slate-400 rounded-lg text-[10px] font-semibold">
                  +{skillsList.length - 4} more
                </span>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-2 pt-1.5 text-[10px] font-bold">
            {job.expires_at && (
              <span className="text-gray-500">
                Deadline: {new Date(job.expires_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            )}
            {job.expires_at && (job.publishedAt || job.createdAt) && (
              <span className="text-gray-300 font-normal">•</span>
            )}
            {(job.publishedAt || job.createdAt) && (
              <span className="text-emerald-600">
                Posted {formatTimeAgo(job.publishedAt || job.createdAt)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col items-end gap-3 w-full md:w-auto pt-4 md:pt-0 border-t md:border-t-0 border-slate-100 shrink-0">
        <button
          type="button"
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          onClick={handleFavoriteClick}
          disabled={isLoading}
          className={`transition-colors duration-200 self-end ${
            isLoading ? "opacity-40 cursor-not-allowed" : "cursor-pointer"
          }`}
        >
          {isFavorite ? (
            <MdFavorite className="text-[22px] text-red-500" />
          ) : (
            <MdFavoriteBorder className="text-[22px] text-gray-300 hover:text-red-400" />
          )}
        </button>

        <div className="text-right">
          <div className="font-bold text-lg text-slate-900">
            {salaryDisplay}
          </div>
          <div className="text-slate-500 text-xs font-semibold flex items-center gap-1 mt-1 justify-end max-w-full min-w-0">
            <IoLocationOutline className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate max-w-[180px] sm:max-w-[220px]" title={job.location}>{job.location}</span>
          </div>
        </div>

        {/* View Role */}
        <div className="flex items-center gap-1 text-xs font-semibold text-orange-500 hover:translate-x-0.5 transition-transform duration-200">
          <span>View Role</span>
          <ChevronRight size={14} className="shrink-0" />
        </div>

      </div>
    </div>
  )
}

export default JobCard