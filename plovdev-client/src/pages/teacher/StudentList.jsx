import { useEffect, useState, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  UserCircle, ChevronRight, ChevronLeft, Search, ChevronDown, Check
} from "lucide-react";
import { getTeacherStudents } from "../../services/Course.service";

// Custom dropdown for showing number of rows
const LimitDropdown = ({ limit, onLimitChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative inline-block text-left font-sans flex-shrink-0">
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center justify-between gap-3 px-5 py-2.5 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-800 shadow-sm transition-all duration-200 cursor-pointer focus:outline-none hover:bg-slate-50 w-full sm:w-auto min-w-[110px]"
      >
        <span>Show {limit}</span>
        <ChevronDown size={14} className={`text-slate-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 bg-white rounded-2xl border border-slate-100 shadow-[0_10px_40px_rgba(15,23,42,0.12)] py-1.5 min-w-[120px] overflow-hidden animate-entrance">
          {[5, 10, 20, 50].map((opt) => {
            const isSelected = opt === limit;
            return (
              <button
                key={opt}
                onClick={() => {
                  onLimitChange(opt);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between px-5 py-2.5 text-xs font-bold transition-all cursor-pointer bg-transparent border-none text-left ${
                  isSelected 
                    ? 'bg-amber-50/60 text-slate-900' 
                    : 'text-slate-650 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <span>Show {opt}</span>
                {isSelected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 ml-2" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// Custom dropdown for filtering by course (styled like recruiter dropdowns)
const CourseDropdown = ({ selected, options, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative inline-block text-left font-sans flex-shrink-0">
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center justify-between gap-3 px-5 py-2.5 rounded-full border-2 border-amber-400 bg-white text-xs font-bold text-slate-900 shadow-sm transition-all duration-200 cursor-pointer focus:outline-none hover:bg-slate-50 min-w-[190px]"
      >
        <span className="truncate max-w-[150px]">{selected === "all" ? "All Courses" : selected}</span>
        <ChevronDown size={14} className={`text-slate-600 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-2 z-50 bg-white rounded-2xl border border-slate-100 shadow-[0_10px_40px_rgba(15,23,42,0.12)] py-1.5 min-w-[210px] max-h-[280px] overflow-y-auto overflow-x-hidden animate-entrance instructor-scroll">
          <button
            onClick={() => {
              onChange("all");
              setOpen(false);
            }}
            className={`w-full flex items-center justify-between px-5 py-2.5 text-xs font-bold transition-all cursor-pointer bg-transparent border-none text-left ${
              selected === "all" 
                ? 'bg-amber-50/60 text-slate-900' 
                : 'text-slate-650 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span>All Courses</span>
            {selected === "all" && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 ml-2" />
            )}
          </button>
          
          {options.map((title) => {
            const isSelected = selected === title;
            return (
              <button
                key={title}
                onClick={() => {
                  onChange(title);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between px-5 py-2.5 text-xs font-bold transition-all cursor-pointer bg-transparent border-none text-left ${
                  isSelected 
                    ? 'bg-amber-50/60 text-slate-900' 
                    : 'text-slate-650 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <span className="truncate pr-2">{title}</span>
                {isSelected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 ml-2" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default function StudentList() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get("search") || "";
  const [search, setSearch] = useState(queryParam);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState("all");

  useEffect(() => {
    setSearch(queryParam);
  }, [queryParam]);

  const handleSearchChange = (val) => {
    setSearch(val);
    if (val) {
      setSearchParams({ search: val });
    } else {
      setSearchParams({});
    }
  };

  // Fetch students from the database
  useEffect(() => {
    let isMounted = true;
    const fetchStudents = async () => {
      setLoading(true);
      try {
        const data = await getTeacherStudents();
        if (isMounted) {
          setStudents(data || []);
        }
      } catch (err) {
        console.error("Failed to load students:", err);
        if (isMounted) {
          setError("Failed to retrieve student records.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    fetchStudents();
    return () => {
      isMounted = false;
    };
  }, []);

  // Reset page on search or course filter change or limit change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedCourse, itemsPerPage]);

  // Unique course list for dropdown
  const courseOptions = Array.from(
    new Set(students.map((s) => s.courseTitle).filter(Boolean))
  ).sort();

  // Filtering — name & email only, course dropdown separate
  const q = search.toLowerCase().trim();

  const filtered = students
    .filter((s) => {
      const name = (s.studentName || "").toLowerCase();
      const matchesSearch = !q || name.includes(q);
      const matchesCourse = selectedCourse === "all" || s.courseTitle === selectedCourse;
      return matchesSearch && matchesCourse;
    })
    .sort((a, b) => {
      if (!q) return 0;
      const aPrefix = (a.studentName || "").toLowerCase().startsWith(q);
      const bPrefix = (b.studentName || "").toLowerCase().startsWith(q);
      if (aPrefix && !bPrefix) return -1;
      if (!aPrefix && bPrefix) return 1;
      return 0;
    });

  // Pagination
  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * itemsPerPage;
  const paginatedStudents = filtered.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="h-full overflow-y-auto instructor-scroll flex flex-col gap-6 pb-6 w-full max-w-full font-sans">

      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner animate-entrance">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-955 dark:text-white tracking-tight font-jakarta">Student List</h1>
          <p className="text-xs text-slate-800 dark:text-slate-350 font-semibold mt-1">Monitor and review student enrollments in your courses.</p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-650 rounded-xl border border-red-200 text-sm font-semibold">
          {error}
        </div>
      )}

      {/* Search & filters row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 my-2">
        {/* Left filters: Search & Course Dropdown */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
          {/* Search box */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search student..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-11 pr-5 py-3 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-900 placeholder-slate-450 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all shadow-sm"
            />
          </div>

          {/* Course filter dropdown */}
          <CourseDropdown
            selected={selectedCourse}
            options={courseOptions}
            onChange={setSelectedCourse}
          />
        </div>

        {/* Right filters: Limit dropdown */}
        <div className="flex items-center gap-3 self-end sm:self-auto">
          <LimitDropdown
            limit={itemsPerPage}
            onLimitChange={setItemsPerPage}
          />
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden w-full mt-2">
        <div className="overflow-x-auto w-full">
          {loading ? (
            <div className="text-center py-20 text-gray-400 font-medium">
              <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              Loading student records...
            </div>
          ) : (
            <>
              <table className="min-w-full divide-y divide-slate-100 text-left text-slate-700 text-[11px] font-semibold font-sans">
                <thead className="bg-slate-50 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Student Name</th>
                    <th className="px-6 py-4">Email</th>
                    <th className="px-6 py-4">Course Name</th>
                    <th className="px-6 py-4">Enroll Date</th>
                    <th className="px-6 py-4 text-center">Progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {paginatedStudents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-16 text-slate-405 font-medium">
                        No students found matching your filters.
                      </td>
                    </tr>
                  ) : (
                    paginatedStudents.map((student) => {
                      const progress = student.score ? parseInt(student.score.split('/')[0]) || 0 : 0;
                      const isCompleted = progress >= 100;
                      return (
                        <tr
                          key={student.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="px-6 py-4 font-bold text-slate-900 text-xs">
                            <div className="flex items-center gap-3">
                              {student.profileUrl ? (
                                <img
                                  src={student.profileUrl}
                                  alt={student.studentName}
                                  className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-100"
                                />
                              ) : (
                                <UserCircle className="w-7 h-7 text-slate-400 shrink-0" />
                              )}
                              <span className="truncate max-w-[150px]">{student.studentName}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-slate-600 font-semibold">{student.studentEmail}</td>
                          <td className="px-6 py-4 text-slate-800 font-bold text-xs">
                            <span className="truncate max-w-[200px] inline-block">{student.courseTitle}</span>
                          </td>
                          <td className="px-6 py-4 text-slate-500">
                            {student.enrolledAt ? new Date(student.enrolledAt).toLocaleDateString(undefined, {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            }) : 'N/A'}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    isCompleted ? "bg-emerald-500" : "bg-amber-400"
                                  }`}
                                  style={{ width: `${Math.min(100, progress)}%` }}
                                />
                              </div>
                              <span
                                className={`text-[10px] font-bold shrink-0 min-w-[24px] text-right ${
                                  isCompleted ? "text-emerald-600" : "text-amber-500"
                                }`}
                              >
                                {progress}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>

              {/* Pagination footer */}
              <div className="flex justify-between items-center px-6 py-4 border-t border-slate-100 bg-slate-50/30 text-xs rounded-b-xl">
                <span className="text-slate-500 font-semibold">
                  {filtered.length === 0
                    ? 'Showing 0 to 0 of 0 entries'
                    : `Showing ${(activePage - 1) * itemsPerPage + 1} to ${Math.min(activePage * itemsPerPage, filtered.length)} of ${filtered.length} entries`}
                </span>
                <span className="text-slate-400 font-semibold text-[11px]">
                  Page {activePage} of {totalPages}
                </span>
                <div className="flex items-center gap-1 font-semibold">
                  <button
                    disabled={activePage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors duration-150 ${
                      activePage === 1
                        ? 'text-slate-300 cursor-not-allowed'
                        : 'text-slate-500 hover:text-slate-900 cursor-pointer hover:bg-slate-100'
                    }`}
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setCurrentPage(p)}
                      className={`w-8 h-8 flex items-center justify-center text-[11px] font-bold rounded-lg transition-all duration-150 ${
                        activePage === p
                          ? 'bg-amber-500 text-white shadow-sm cursor-default'
                          : 'text-slate-500 hover:text-slate-900 cursor-pointer hover:bg-slate-100'
                      }`}
                    >
                      {p}
                    </button>
                  ))}

                  <button
                    disabled={activePage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors duration-150 ${
                      activePage === totalPages
                        ? 'text-slate-300 cursor-not-allowed'
                        : 'text-slate-500 hover:text-slate-900 cursor-pointer hover:bg-slate-100'
                    }`}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
