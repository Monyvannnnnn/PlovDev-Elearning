import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAllCourses, getAllCategories, getFavoriteCoursesService } from "../../services/Course.service";
import { useSearchParams } from "react-router-dom";
import CourseCard from "./CourseCard";
import CourseFilters from "./CourseFilters";
import { useAuth } from "../../hooks/useAuth";
import CourseCardSkeleton from "./CourseCardSkeleton";

const normalizeCategory = (value) => (value || "").toString().trim().toLowerCase();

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

const extractList = (payload, keys = []) => {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }
  return [];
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

const GetAllCourse = ({ limit, showFilters = false, title, subtitle, infiniteScroll = false }) => {
  const [activeCategory, setActiveCategory] = useState("All Courses");
  const { isAuthenticated } = useAuth();
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get("search") || "";

  // 1. Fetch categories
  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: getAllCategories,
    enabled: showFilters,
  });

  const activeCategoryId = useMemo(() => {
    if (activeCategory === "All Courses") return null;
    const catList = extractList(categoriesData, ["categories", "category", "data"]);
    const found = catList.find(c => pickCategoryLabel(c) === activeCategory);
    return found ? found.id : null;
  }, [activeCategory, categoriesData]);

  // 2. Fetch all courses (limit 1000 to fetch the entire catalog for client-side infinite scroll)
  const { data: coursesData, isLoading: coursesLoading } = useQuery({
    queryKey: ["courses"],
    queryFn: () => getAllCourses({ limit: 1000 }),
    enabled: true,
  });

  // 3. Fetch favorites
  const { data: favData, isLoading: favLoading } = useQuery({
    queryKey: ["favorites"],
    queryFn: () => getFavoriteCoursesService().catch(err => {
      console.error("Error fetching favorites:", err);
      return [];
    }),
    enabled: isAuthenticated,
  });

  const coursesList = useMemo(() => {
    return extractList(coursesData, [
      "courses",
      "course",
      "data",
      "results",
      "items",
    ]);
  }, [coursesData]);

  const favoriteIds = useMemo(() => {
    return (favData || []).map(item => item.courseId);
  }, [favData]);

  const categories = useMemo(() => {
    if (!showFilters) return [];

    const list = extractList(categoriesData, [
      "categories",
      "category",
      "data",
      "results",
      "items",
    ]);

    // Show all categories that have at least one course associated in the DB
    const filteredDbCategories = list
      .filter((category) => category && category.courses && category.courses.length > 0)
      .map((category) => pickCategoryLabel(category))
      .filter(Boolean);

    return [...new Set(filteredDbCategories)];
  }, [categoriesData, showFilters]);

  // Handle category change and search query via derived state (useMemo)
  const displayCourses = useMemo(() => {
    let filteredList = coursesList;

    // 1. Filter by category
    if (showFilters && activeCategory !== "All Courses") {
      const selectedCategory = normalizeCategory(activeCategory);
      filteredList = filteredList.filter((course) => {
        const courseCategories = getCategoryNamesFromCourse(course).map((name) =>
          normalizeCategory(name)
        );
        return courseCategories.includes(selectedCategory);
      });
    }

    // 2. Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase().trim();
      filteredList = filteredList.filter((course) => {
        const title = (course?.title_en || "").toLowerCase();
        const desc = (course?.description || "").toLowerCase();
        const teacher = (course?.teacher?.fullName || "").toLowerCase();
        const courseCategories = getCategoryNamesFromCourse(course).map((name) =>
          name.toLowerCase()
        );
        
        return (
          title.includes(query) ||
          desc.includes(query) ||
          teacher.includes(query) ||
          courseCategories.some((cat) => cat.includes(query))
        );
      });
    }

    return filteredList;
  }, [coursesList, activeCategory, showFilters, searchQuery]);

  const loading = coursesLoading || (showFilters && categoriesLoading) || (isAuthenticated && favLoading);

  const [visibleCount, setVisibleCount] = useState(8);
  const observerRef = useRef(null);

  useEffect(() => {
    setVisibleCount(8);
  }, [activeCategory, searchQuery]);

  const coursesToRender = limit 
    ? displayCourses.slice(0, limit) 
    : (infiniteScroll ? displayCourses.slice(0, visibleCount) : displayCourses);

  // Callback ref to attach observer when element mounts
  const lastElementRef = useCallback((node) => {
    if (!infiniteScroll) return;
    if (observerRef.current) {
      observerRef.current.disconnect();
    }
    if (node) {
      const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && visibleCount < displayCourses.length) {
          setVisibleCount((prev) => prev + 8);
        }
      }, { rootMargin: "150px" });
      observer.observe(node);
      observerRef.current = observer;
    }
  }, [infiniteScroll, visibleCount, displayCourses.length]);

  return (
    <div className="w-full">
      {showFilters && categories.length > 0 && (
        <CourseFilters
          categories={categories}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
        />
      )}

      <div className="w-full mt-12 mb-16">
        {(title || subtitle || (showFilters && activeCategory)) && (
          <div className="text-center md:text-left mb-8">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight font-outfit">
              {title || (showFilters ? activeCategory : "Featured Courses")}
            </h2>
            {subtitle && (
              <p className="text-slate-500 text-sm mt-2 max-w-xl leading-relaxed">{subtitle}</p>
            )}
          </div>
        )}

        {loading && coursesList.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 justify-items-center gap-4 max-sm:gap-2">
            {Array.from({ length: limit || 8 }).map((_, idx) => (
              <CourseCardSkeleton key={idx} />
            ))}
          </div>
        ) : coursesToRender.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 justify-items-center gap-4 max-sm:gap-2">
              {coursesToRender.map((c) => (
                <CourseCard
                  key={c.id}
                  id={c.id}
                  img={c.thumbnailUrl}
                  title={c.title_en}
                  description={c.description}
                  duration={
                    c.total_duration_secs > 0
                      ? c.total_duration_secs
                      : (c.sections || []).reduce(
                          (acc, s) =>
                            acc +
                            (s.lessons || []).reduce(
                              (sum, l) => sum + (Number(l.duration_secs) || 0),
                              0
                            ),
                          0
                        )
                  }
                  teacher={c.teacher?.fullName || "Unknown"}
                  rating={c.avgRating}
                  student={c.totalStudents}
                  reviewCount={c.totalReview}
                  price={c.price}
                  oldPrice={c.original_price}
                  initialIsFavorite={favoriteIds.includes(c.id)}
                />
              ))}
            </div>
             {infiniteScroll && (
              <div ref={lastElementRef} className="w-full min-h-[10px]" />
            )}
          </>
        ) : (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center shadow-xs">
            <p className="text-slate-500 text-sm">No courses currently available.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default GetAllCourse;