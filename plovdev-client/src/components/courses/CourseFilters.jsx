import React, { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const CourseFilters = ({ categories, activeCategory, onSelectCategory }) => {
  const scrollContainerRef = useRef(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);

  const checkScroll = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setShowLeftArrow(scrollLeft > 2);
      setShowRightArrow(scrollLeft + clientWidth < scrollWidth - 5);
    }
  };

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) {
      checkScroll();
      container.addEventListener('scroll', checkScroll);
      window.addEventListener('resize', checkScroll);
      
      // Also observe changes in child items to trigger scroll update
      const resizeObserver = new ResizeObserver(() => {
        checkScroll();
      });
      resizeObserver.observe(container);

      return () => {
        container.removeEventListener('scroll', checkScroll);
        window.removeEventListener('resize', checkScroll);
        resizeObserver.disconnect();
      };
    }
  }, [categories]);

  const scroll = (direction) => {
    if (scrollContainerRef.current) {
      const scrollAmount = 240;
      scrollContainerRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  return (
    <div className="relative w-full border-b border-slate-100 dark:border-slate-800">
      {/* Left Fade Overlay + Button */}
      {showLeftArrow && (
        <div className="absolute left-0 top-0 bottom-0 w-14 bg-gradient-to-r from-white via-white/85 to-transparent dark:from-[#131313] dark:via-[#131313]/85 dark:to-transparent z-10 flex items-center pl-2 pointer-events-none">
          <button
            onClick={() => scroll('left')}
            className="w-8 h-8 rounded-full border border-slate-200 bg-white dark:bg-[#262625] dark:border-slate-700 text-slate-600 dark:text-slate-300 shadow-md hover:text-yellow-500 hover:border-yellow-500 dark:hover:text-yellow-400 dark:hover:border-yellow-400 flex items-center justify-center cursor-pointer transition-all duration-200 active:scale-95 pointer-events-auto"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Scrollable Container */}
      <div
        ref={scrollContainerRef}
        className="px-4 md:px-8 py-4 md:py-6 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex gap-3 flex-nowrap items-center min-w-max">
          <button
            onClick={() => onSelectCategory("All Courses")}
            className={`px-5 py-2.5 rounded-full whitespace-nowrap border text-xs md:text-sm font-semibold transition-all duration-300 ${
              activeCategory === "All Courses"
                ? "category-pill-active text-slate-900 bg-yellow-400 border-transparent font-bold shadow-md shadow-yellow-400/20 scale-[1.02]"
                : "category-pill-inactive border-slate-200 bg-slate-50 text-slate-600 hover:bg-white hover:border-yellow-500 hover:text-slate-900 hover:shadow-sm"
            }`}
          >
            All Courses
          </button>
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => onSelectCategory(category)}
              className={`px-5 py-2.5 rounded-full whitespace-nowrap border text-xs md:text-sm font-semibold transition-all duration-300 ${
                activeCategory === category
                  ? "category-pill-active text-slate-900 bg-yellow-400 border-transparent font-bold shadow-md shadow-yellow-400/20 scale-[1.02]"
                  : "category-pill-inactive border-slate-200 bg-slate-50 text-slate-600 hover:bg-white hover:border-yellow-500 hover:text-slate-900 hover:shadow-sm"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Right Fade Overlay + Button */}
      {showRightArrow && (
        <div className="absolute right-0 top-0 bottom-0 w-14 bg-gradient-to-l from-white via-white/85 to-transparent dark:from-[#131313] dark:via-[#131313]/85 dark:to-transparent z-10 flex items-center justify-end pr-2 pointer-events-none">
          <button
            onClick={() => scroll('right')}
            className="w-8 h-8 rounded-full border border-slate-200 bg-white dark:bg-[#262625] dark:border-slate-700 text-slate-600 dark:text-slate-300 shadow-md hover:text-yellow-500 hover:border-yellow-500 dark:hover:text-yellow-400 dark:hover:border-yellow-400 flex items-center justify-center cursor-pointer transition-all duration-200 active:scale-95 pointer-events-auto"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default CourseFilters;