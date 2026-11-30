import React from "react";
import GetAllCourse from "../../components/courses/GetAllCourse";

const CoursesPage = () => {
  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 mt-28 mb-20 overflow-hidden">
      {/* Premium Catalog Header */}
      <div className="text-left mb-10 mt-6 relative select-none">


        <span className="text-xs font-semibold tracking-wider text-yellow-500 uppercase border border-yellow-500/30 px-3.5 py-1.5 rounded-full select-none">
          Catalog Explorer
        </span>
        <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mt-4 mb-2 font-outfit">
          Explore All Skill Paths
        </h1>
        <p className="text-slate-500 text-sm md:text-base mt-2 max-w-xl leading-relaxed">
          Unlock high-demand tech skills in web development, programming languages, and databases with structured pathways.
        </p>
      </div>

      {/* Courses Catalog Directory Grid Box */}
      <div className="w-full">
        <GetAllCourse showFilters={true} infiniteScroll={true} />
      </div>
    </div>
  );
};

export default CoursesPage;
