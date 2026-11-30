import { useEffect, useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { getMyEnrolledCourses, getMyCertificates } from "../../services/Course.service";
import { useAuth } from "../../hooks/useAuth";
import signatureImg from "../../image/signature (1).png";
import badgeImg from "../../image/pngtree-golden-laurel-wreath-with-premium-quality-ribbon-vector-for-award-certificate-png-image_19332998.webp";
import borderImg from "../../image/border.png";

function Certificate({
  studentName = "JOHN DOE",
  courseName = "Web Development Immersive",
  issuedOn = "May 26, 2026",
  credentialId = "20260526992",
  signatoryName = "Chhourn Crymunyvann",
  signatoryTitle = "Co-Founder of PlovDev",
  onDownload,
  highlighted = false,
}) {
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);

  const displayCredentialId = /^\d+$/.test(credentialId)
    ? credentialId
    : (() => {
        const parsedDate = Date.parse(issuedOn);
        const certDateObj = isNaN(parsedDate) ? new Date() : new Date(parsedDate);
        const yyyy = certDateObj.getFullYear();
        const mm = String(certDateObj.getMonth() + 1).padStart(2, '0');
        const dd = String(certDateObj.getDate()).padStart(2, '0');
        const suffix = typeof credentialId === 'string' ? credentialId.replace(/\D/g, '').slice(-4) : "0001";
        const paddedSuffix = suffix ? suffix.padStart(4, '0') : "0001";
        return `${yyyy}${mm}${dd}${paddedSuffix}`;
      })();

  useEffect(() => {
    const handleResize = () => {
      if (!containerRef.current) return;
      const parentWidth = containerRef.current.getBoundingClientRect().width;
      const maxAvailableWidth = parentWidth - 48; // subtract margin space
      const baseWidth = 768;
      if (maxAvailableWidth < baseWidth) {
        setScale(maxAvailableWidth / baseWidth);
      } else {
        setScale(1);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div ref={containerRef} className="w-full flex flex-col items-center">
      <div 
        className="w-full flex justify-center mt-6"
        style={{ 
          height: `${(543 + 96) * scale}px`,
          paddingTop: `${48 * scale}px`,
          paddingBottom: `${48 * scale}px`
        }}
      >
        <div 
          style={{ 
            width: '768px', 
            height: '543px', 
            transform: `scale(${scale})`, 
            transformOrigin: 'top center',
            flexShrink: 0,
            backgroundImage: `url(${borderImg})`,
            backgroundSize: '100% 100%',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            backgroundColor: 'white',
          }}
          className={`shadow-md relative overflow-hidden flex flex-col certificate-card-area ${
            highlighted ? "animate-pulse-highlight" : ""
          }`}
        >
          {/* Inner border */}
          <div className="flex-1 flex flex-col justify-between relative z-10 p-24">
            {/* Watermark Background Wreath */}
            <div 
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-0"
              style={{ opacity: 0.30 }}
            >
              <img 
                src={badgeImg} 
                alt="Watermark" 
                className="w-80 h-80 object-contain"
              />
            </div>

        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="text-2xl font-extrabold tracking-tight">
            <span className="text-slate-900 font-sans">Plov</span>
            <span className="text-yellow-400 font-sans">Dev</span>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] leading-none">
              Created on
            </div>
            <div className="text-sm text-slate-808 mt-1 font-semibold">
              {issuedOn}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="text-center px-4 flex-1 flex flex-col justify-center my-6">
          <div className="text-[20px] font-bold text-amber-400 uppercase mb-5 flex items-center justify-center gap-1.5 font-sans">
            <span>Certificate of Completion</span>
          </div>

          <p className="text-slate-505 text-sm mb-2 font-medium">
            This is to certify that
          </p>

          <h1 className="text-3xl font-extrabold text-slate-900 mb-4 tracking-tight">
            {studentName}
          </h1>

          <p className="text-slate-550 text-sm mb-2 font-medium">
            has successfully completed the course
          </p>

          <h2 className="text-lg font-bold text-slate-805 mb-3">
            {courseName}
          </h2>
        </div>

        {/* Footer */}
        <div className="flex justify-between items-end gap-4">
          {/* Credential info */}
          <div className="text-left shrink-0">
            <p className="text-[13px] text-slate-650 mb-2 whitespace-nowrap">
              <span className="font-bold">Credential ID:</span> {displayCredentialId}
            </p>
            <div className="border-t border-slate-200 pt-2 min-w-[180px]">
              <p className="text-[11px] text-slate-400 leading-normal font-medium whitespace-nowrap">
                Confirmed by PlovDev Academy.
              </p>
            </div>
          </div>

          {/* Signature */}
          <div className="text-right shrink-0">
            <div className="h-10 flex items-center justify-end mb-2">
              <img src={signatureImg} alt="Signature" className="h-10 object-contain" />
            </div>
            <div className="border-t border-slate-200 pt-2 min-w-[130px]">
              <p className="text-md font-bold text-black">{signatoryName}</p>
              <p className="text-[11px] text-slate-500 font-semibold">{signatoryTitle}</p>
            </div>
          </div>
            </div>
          </div>
        </div>
      </div>
      {onDownload && (
        <div className="w-full flex justify-center mt-6">
          <button
            onClick={onDownload}
            className="flex items-center gap-2 bg-yellow-400 hover:bg-yellow-500 text-slate-955 font-bold text-xs px-8 py-3.5 rounded-xl transition-all cursor-pointer shadow-md hover:shadow-lg border-none"
          >
            View & Download PDF
          </button>
        </div>
      )}
    </div>
  );
}

export default function TeacherLearning() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const getTabFromSearch = (search) => {
    return new URLSearchParams(search).get("tab") || "In Process";
  };

  const [activeTab, setActiveTab] = useState(getTabFromSearch(location.search));
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [highlightedCertId, setHighlightedCertId] = useState(null);

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const tab = searchParams.get("tab") || "In Process";
    const courseId = searchParams.get("courseId");
    setActiveTab(tab);

    if (tab === "Certificate" && courseId && !loading) {
      setHighlightedCertId(courseId);
      const timer = setTimeout(() => {
        const element = document.getElementById(`cert-card-${courseId}`);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 150);

      const clearTimer = setTimeout(() => {
        setHighlightedCertId(null);
      }, 2200);

      return () => {
        clearTimeout(timer);
        clearTimeout(clearTimer);
      };
    }
  }, [location.search, loading]);

  const handleTabClick = (tabLabel) => {
    setActiveTab(tabLabel);
    navigate(`/mylearning?tab=${tabLabel}`);
  };

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      setLoading(true);
      try {
        const [enrolledData, certsData] = await Promise.all([
          getMyEnrolledCourses(),
          getMyCertificates()
        ]);
        if (isMounted) {
          setEnrolledCourses(enrolledData || []);
          setCertificates(certsData || []);
        }
      } catch (err) {
        console.error("Error fetching learning data:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    fetchData();
    return () => {
      isMounted = false;
    };
  }, []);

  const inProcessCourses = enrolledCourses.filter(enrollment => {
    const pct = parseFloat(enrollment.course?.course_progress?.[0]?.percentage || 0);
    return pct < 100 && !enrollment.isCompleted;
  });

  const completedCoursesList = enrolledCourses.filter(enrollment => {
    const pct = parseFloat(enrollment.course?.course_progress?.[0]?.percentage || 0);
    return pct >= 100 || enrollment.isCompleted;
  });

  // Dynamically merge certificates from database and completed courses
  const allDisplayCertificates = [...certificates];
  completedCoursesList.forEach(enrollment => {
    const course = enrollment.course || {};
    const hasCert = certificates.some(cert => 
      String(cert.courseId) === String(course.id) || 
      String(cert.course?.id) === String(course.id)
    );
    if (!hasCert) {
      const certDate = new Date(enrollment.updatedAt || enrollment.createdAt || new Date());
      const yyyy = certDate.getFullYear();
      const mm = String(certDate.getMonth() + 1).padStart(2, '0');
      const dd = String(certDate.getDate()).padStart(2, '0');
      const mockVerId = enrollment.verification_id || `${yyyy}${mm}${dd}${String(course.id).padStart(4, '0')}`;
      
      allDisplayCertificates.push({
        id: `virtual-cert-${course.id}`,
        courseId: course.id,
        course: {
          id: course.id,
          title_en: course.title_en,
          description_en: course.description,
          teacher: course.teacher
        },
        issued_at: enrollment.updatedAt || enrollment.createdAt || new Date().toISOString(),
        verification_id: mockVerId
      });
    }
  });

  const tabs = [
    { label: "In Process", count: inProcessCourses.length },
    { label: "Complete", count: completedCoursesList.length },
    { label: "Certificate", count: allDisplayCertificates.length },
  ];

  return (
    <div className="flex flex-col gap-6 pt-28 pb-12 w-full max-w-full font-sans">
      <style>{`
        @keyframes flash-highlight {
          0% {
            box-shadow: 0 0 0 0 rgba(148, 163, 184, 0);
          }
          50% {
            box-shadow: 0 0 35px 12px rgba(148, 163, 184, 0.55);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(148, 163, 184, 0);
          }
        }
        .animate-pulse-highlight {
          animation: flash-highlight 2s ease-in-out;
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in {
          animation: fadeIn 0.4s ease-out forwards;
        }
      `}</style>
      
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner animate-entrance">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-955 dark:text-white tracking-tight font-jakarta">My Learning</h1>
          <p className="text-xs text-slate-800 dark:text-slate-350 font-semibold mt-1">Access your enrolled courses and view your academic achievements.</p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-6 my-2 border-b border-slate-200">
        {tabs.map((tab) => (
          <button
            key={tab.label}
            onClick={() => handleTabClick(tab.label)}
            className={`pb-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === tab.label
                ? "border-amber-500 text-amber-600"
                : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="border border-slate-100 rounded-2xl bg-white p-6 flex flex-col gap-4 animate-pulse">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-4 bg-white border border-slate-100 rounded-xl p-4 shadow-sm">
              <div className="w-32 h-20 bg-slate-200 rounded-lg flex-shrink-0" />
              <div className="flex-1 min-w-0 text-left space-y-2">
                <div className="h-4 bg-slate-200 rounded-md w-1/3" />
                <div className="h-3 bg-slate-200 rounded-md w-1/4" />
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-slate-200 rounded-full h-2" />
                  <div className="h-3 bg-slate-200 rounded-md w-10" />
                </div>
              </div>
              <div className="h-10 bg-slate-200 rounded-xl w-32 flex-shrink-0" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* In Process Tab */}
          {activeTab === "In Process" && (
            <div className="flex flex-col gap-4 w-full animate-fade-in">
              {inProcessCourses.length === 0 ? (
                <div className="text-center py-16 text-slate-400 font-bold text-xs">
                  No courses currently in progress. Go learn something!
                </div>
              ) : (
                inProcessCourses.map((enrollment) => {
                  const course = enrollment.course || {};
                  const progressPct = parseFloat(course.course_progress?.[0]?.percentage || 0);
                  const upNextTitle = course.upNextLesson?.title 
                    ? `Lesson ${course.upNextLesson.position}: ${course.upNextLesson.title}`
                    : "Ready to start";

                  return (
                    <div key={enrollment.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-300">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className="w-32 h-20 bg-slate-100 rounded-xl flex-shrink-0 overflow-hidden flex items-center justify-center border border-slate-100">
                          {course.thumbnailUrl ? (
                            <img src={course.thumbnailUrl} alt={course.title_en} className="w-full h-full object-cover" />
                          ) : (
                            <div className="text-[10px] text-slate-400 uppercase font-semibold">No Image</div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 text-left">
                          <p className="font-bold text-slate-800 text-sm mb-0.5 truncate">{course.title_en}</p>
                          <p className="text-[10px] text-slate-400 font-semibold mb-2">Up next: {upNextTitle}</p>
                          <div className="flex items-center gap-3">
                            <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                              <div className="bg-amber-400 h-2 rounded-full" style={{ width: `${progressPct}%` }} />
                            </div>
                            <span className="text-[10px] text-slate-500 font-bold whitespace-nowrap">{progressPct.toFixed(0)}% complete</span>
                          </div>
                        </div>
                      </div>
                      <div className="w-full sm:w-auto sm:flex-shrink-0 max-sm:mt-2">
                        <button
                          onClick={() => navigate(`/course/${course.id}/preview`)}
                          className="w-full sm:w-auto justify-center flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-5 py-3 rounded-xl transition-all cursor-pointer border-none shadow-sm whitespace-nowrap"
                        >
                          Resume Video
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Complete Tab */}
          {activeTab === "Complete" && (
            <div className="flex flex-col gap-4 w-full animate-fade-in">
              {completedCoursesList.length === 0 ? (
                <div className="text-center py-16 text-slate-400 font-bold text-xs">
                  No completed courses yet. Keep on studying!
                </div>
              ) : (
                completedCoursesList.map((enrollment) => {
                  const course = enrollment.course || {};
                  const progressPct = parseFloat(course.course_progress?.[0]?.percentage || 100);

                  return (
                    <div key={enrollment.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-300">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className="w-32 h-20 bg-slate-100 rounded-xl flex-shrink-0 overflow-hidden flex items-center justify-center border border-slate-100">
                          {course.thumbnailUrl ? (
                            <img src={course.thumbnailUrl} alt={course.title_en} className="w-full h-full object-cover" />
                          ) : (
                            <div className="text-[10px] text-slate-400 uppercase font-semibold">No Image</div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 text-left">
                          <p className="font-bold text-slate-805 text-sm mb-0.5 truncate">{course.title_en}</p>
                          <p className="text-[10px] text-green-550 font-bold mb-2">Completed</p>
                          <div className="flex items-center gap-3">
                            <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                              <div className="bg-green-500 h-2 rounded-full w-full" />
                            </div>
                            <span className="text-[10px] text-slate-500 font-bold whitespace-nowrap">{progressPct.toFixed(0)}% complete</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2 w-full sm:w-auto sm:flex-shrink-0 max-sm:mt-2">
                        <button
                          onClick={() => {
                            const cId = course.id || enrollment.courseId;
                            navigate(`/mylearning?tab=Certificate&courseId=${cId}`);
                          }}
                          className="flex-1 sm:flex-none justify-center flex items-center gap-2 bg-amber-400 hover:bg-amber-500 text-slate-955 font-bold text-xs px-5 py-3 rounded-xl transition-all cursor-pointer border-none shadow-sm whitespace-nowrap"
                        >
                          View Certificate
                        </button>
                        <button
                          onClick={() => navigate(`/course/${course.id}/preview`)}
                          className="flex-1 sm:flex-none justify-center flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-5 py-3 rounded-xl transition-all cursor-pointer border-none shadow-sm whitespace-nowrap"
                        >
                          Rewatch
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Certificate Tab */}
          {activeTab === "Certificate" && (
            <div className="flex flex-col gap-8 w-full animate-fade-in">
              {allDisplayCertificates.map((cert) => {
                const certCourseId = String(cert.courseId || cert.course?.id);
                const isHighlighted = String(highlightedCertId) === certCourseId;
                return (
                  <div 
                    id={`cert-card-${certCourseId}`} 
                    key={cert.id} 
                    className="w-full"
                  >
                    <Certificate
                      key={cert.id}
                      highlighted={isHighlighted}
                      studentName={user?.fullName || "Student"}
                      courseName={cert.course?.title_en || "Course"}
                      issuedOn={new Date(cert.issued_at).toLocaleDateString("en-US", { year: 'numeric', month: 'long', day: 'numeric' })}
                      credentialId={cert.verification_id}
                      signatoryName="Chhourn Crymunyvann"
                      signatoryTitle="Co-Founder of PlovDev"
                      onDownload={() => {
                        const cId = cert.courseId || cert.course?.id;
                        const sName = user?.fullName || "Student";
                        const certDate = new Date(cert.issued_at || new Date());
                        const yyyy = certDate.getFullYear();
                        const mm = String(certDate.getMonth() + 1).padStart(2, '0');
                        const dd = String(certDate.getDate()).padStart(2, '0');
                        const credId = cert.verification_id || `${yyyy}${mm}${dd}${String(cId).padStart(4, '0')}`;
                        const issued = new Date(cert.issued_at).toLocaleDateString("en-US", { year: 'numeric', month: 'long', day: 'numeric' });
                        navigate(`/course/${cId}/certificate?studentName=${encodeURIComponent(sName)}&credentialId=${encodeURIComponent(credId)}&issuedOn=${encodeURIComponent(issued)}`);
                      }}
                    />
                  </div>
                );
              })}
              {allDisplayCertificates.length === 0 && (
                <div className="text-center py-20 text-slate-400 font-bold text-xs bg-white border border-slate-100 rounded-2xl shadow-sm">
                  No certificates earned yet.
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
