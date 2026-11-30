import React, { useRef, useState, useEffect, useLayoutEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useCourseById } from '../../hooks/useCourses';
import { useAuth } from '../../hooks/useAuth';
import { getMyCertificates, getMyEnrolledCourses } from '../../services/Course.service';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { Download } from 'lucide-react';
import signatureImg from '../../image/signature (1).png';
import badgeImg from '../../image/pngtree-golden-laurel-wreath-with-premium-quality-ribbon-vector-for-award-certificate-png-image_19332998.webp';
import borderImg from '../../image/border.png';

export default function Certificate() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const queryStudentName = searchParams.get('studentName');
  const queryIssuedOn = searchParams.get('issuedOn');
  const queryCredentialId = searchParams.get('credentialId');
  const { user, isAuthenticated } = useAuth();
  const { course, loading: courseLoading, error: courseError } = useCourseById(id);
  const [certData, setCertData] = useState(null);
  const [enrollmentData, setEnrollmentData] = useState(null);
  const [loadingCert, setLoadingCert] = useState(false);
  const printRef = useRef(null);
  const [downloading, setDownloading] = useState(false);
  const containerRef = useRef(null);
  const [scale, setScale] = useState(() => {
    if (typeof window !== "undefined") {
      const parentWidth = Math.min(window.innerWidth - 32, 768);
      return parentWidth / 768;
    }
    return 1;
  });

  useLayoutEffect(() => {
    if (courseLoading || loadingCert) return;

    const handleResize = () => {
      if (!containerRef.current) return;
      const parentWidth = containerRef.current.getBoundingClientRect().width;
      const baseWidth = 768;
      if (parentWidth < baseWidth) {
        setScale(parentWidth / baseWidth);
      } else {
        setScale(1);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [courseLoading, loadingCert]);

  useEffect(() => {
    if (isAuthenticated) {
      setLoadingCert(true);
      Promise.all([
        getMyCertificates(),
        getMyEnrolledCourses().catch(() => [])
      ])
        .then(([certs, enrollments]) => {
          if (certs && Array.isArray(certs)) {
            const found = certs.find(c => String(c.courseId) === String(id) || String(c.course?.id) === String(id));
            if (found) {
              setCertData(found);
            }
          }
          if (enrollments && Array.isArray(enrollments)) {
            const foundEnrollment = enrollments.find(e => String(e.courseId) === String(id) || String(e.course?.id) === String(id));
            if (foundEnrollment) {
              setEnrollmentData(foundEnrollment);
            }
          }
        })
        .catch(err => console.error("Error fetching certificates/enrollments:", err))
        .finally(() => setLoadingCert(false));
    }
  }, [id, isAuthenticated]);

  const handleDownloadPDF = async () => {
    if (!printRef.current) return;
    setDownloading(true);
    try {
      // Ensure all custom fonts are fully loaded and rendered
      if (typeof document !== 'undefined' && document.fonts) {
        await document.fonts.ready;
      }
      const element = printRef.current;
      const canvas = await html2canvas(element, {
        scale: 2.5, 
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false
      });
      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });
      
      // A4 dimensions
      pdf.addImage(imgData, 'PNG', 0, 0, 297, 210);
      pdf.save(`certificate-${course?.title_en || 'completion'}.pdf`);
    } catch (err) {
      console.error("Failed to generate certificate PDF:", err);
    } finally {
      setDownloading(false);
    }
  };

  const isCreator = course && user && (
    String(course.teacherId) === String(user.id) || 
    String(course.teacher?.id) === String(user.id) ||
    String(course.userId) === String(user.id) ||
    String(course.user_id) === String(user.id)
  );

  if (courseLoading || loadingCert) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center mt-28">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-400 mb-4"></div>
        <p className="text-slate-605 font-semibold">Loading certificate details...</p>
      </div>
    );
  }

  if (courseError || !course) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 mt-28">
        <div className="bg-white rounded-2xl shadow-md p-8 max-w-md w-full text-center border border-gray-100">
          <span className="text-5xl mb-4 block">⚠️</span>
          <h2 className="text-xl font-bold text-slate-800 mb-2">Certificate Error</h2>
          <p className="text-sm text-slate-500 mb-6">{courseError || "Course not found"}</p>
        </div>
      </div>
    );
  }

  if (isCreator) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 mt-28 font-sans">
        <div className="bg-white rounded-2xl shadow-md p-8 max-w-md w-full text-center border border-gray-100">
          <span className="text-5xl mb-4 block">⚠️</span>
          <h2 className="text-xl font-bold text-slate-800 mb-2">Access Denied</h2>
          <p className="text-sm text-slate-500 mb-6">Instructors cannot claim certificates for their own courses.</p>
        </div>
      </div>
    );
  }

  const issuedDate = queryIssuedOn || (certData?.issued_at 
    ? new Date(certData.issued_at).toLocaleDateString("en-US", { year: 'numeric', month: 'long', day: 'numeric' })
    : enrollmentData
      ? new Date(enrollmentData.updatedAt || enrollmentData.createdAt || new Date()).toLocaleDateString("en-US", { year: 'numeric', month: 'long', day: 'numeric' })
      : new Date().toLocaleDateString("en-US", { year: 'numeric', month: 'long', day: 'numeric' }));

  const certDateObj = new Date(certData?.issued_at || enrollmentData?.updatedAt || enrollmentData?.createdAt || new Date());
  const yyyy = certDateObj.getFullYear();
  const mm = String(certDateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(certDateObj.getDate()).padStart(2, '0');
  const fallbackCredId = `${yyyy}${mm}${dd}${String(id).padStart(4, '0')}`;

  const credentialId = queryCredentialId || certData?.verification_id || (enrollmentData
    ? (enrollmentData.verification_id || fallbackCredId)
    : fallbackCredId);
  const displayCredentialId = /^\d+$/.test(credentialId)
    ? credentialId
    : (() => {
        const suffix = typeof credentialId === 'string' ? credentialId.replace(/\D/g, '').slice(-4) : String(id);
        const paddedSuffix = suffix ? suffix.padStart(4, '0') : String(id).padStart(4, '0');
        return `${yyyy}${mm}${dd}${paddedSuffix}`;
      })();

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center py-12 px-4 sm:px-8 mt-20 font-sans">

      <div ref={containerRef} className="w-full max-w-3xl flex flex-col items-center gap-8">
        
        <div 
          className="w-full flex justify-center overflow-hidden"
          style={{ height: `${543 * scale}px` }}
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
            className="shadow-md relative overflow-hidden flex flex-col certificate-card-area"
          >
            {/* Inner Card Border (matching original design) */}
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
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
                    Created on
                  </div>
                  <div className="text-sm text-slate-808 mt-1 font-semibold">
                    {issuedDate}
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
                  {queryStudentName || user?.fullName || "Student"}
                </h1>

                <p className="text-slate-550 text-sm mb-2 font-medium">
                  has successfully completed the course
                </p>

                <h2 className="text-lg font-bold text-slate-805 mb-3">
                  {course.title_en}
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
                    <p className="text-md font-bold text-black">Chhourn Crymunyvann</p>
                    <p className="text-[11px] text-slate-500 font-semibold">Co-Founder of PlovDev</p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* ================= HIDDEN PRINT/CAPTURE FULL RESOLUTION CERTIFICATE CONTAINER ================= */}
        {/* Rendered in normal flow but completely hidden visually via positioning off-screen to allow fonts to load and render correctly */}
        <div style={{ position: 'absolute', left: '-9999px', top: '-9999px', width: '768px', height: '543px', zIndex: -100, pointerEvents: 'none', overflow: 'hidden' }}>
          <div 
            ref={printRef}
            style={{ width: '768px', height: '543px' }}
            className="box-border flex flex-col font-sans"
          >
            <div 
              style={{ 
                width: '768px', 
                height: '543px',
                backgroundImage: `url(${borderImg})`,
                backgroundSize: '100% 100%',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                backgroundColor: 'white',
              }}
              className="relative overflow-hidden flex flex-col certificate-card-area"
            >
              <div className="py-16 px-24 flex-1 flex flex-col justify-between relative z-10">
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
                <div className="w-full flex items-start justify-between">
                  <div className="text-2xl font-extrabold tracking-tight">
                    <span className="text-slate-900 font-sans">Plov</span>
                    <span className="text-yellow-400 font-sans">Dev</span>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] whitespace-nowrap">
                      Created on
                    </div>
                    <div className="text-sm text-slate-808 mt-1 font-semibold whitespace-nowrap">
                      {issuedDate}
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

                  <h1 className="text-3xl font-extrabold text-slate-900 mb-4 tracking-tight w-full break-words">
                    {queryStudentName || user?.fullName || "Student"}
                  </h1>

                  <p className="text-slate-550 text-sm mb-2 font-medium">
                    has successfully completed the course
                  </p>

                  <h2 className="text-lg font-bold text-slate-805 mb-3 w-full break-words">
                    {course.title_en}
                  </h2>

                </div>

                {/* Footer */}
                <div className="w-full flex justify-between items-end gap-4">
                  {/* Credential info */}
                  <div className="text-left shrink-0">
                    <p className="text-[13px] text-slate-650 mb-2 whitespace-nowrap">
                      <span className="font-bold">Credential ID:</span> {displayCredentialId}
                    </p>
                    <div className="border-t border-slate-300 pt-2 min-w-[180px]">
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
                    <div className="border-t border-slate-300 pt-2 min-w-[130px]">
                      <p className="text-md font-bold text-black whitespace-nowrap">Chhourn Crymunyvann</p>
                      <p className="text-[11px] text-slate-500 font-semibold whitespace-nowrap">Co-Founder of PlovDev</p>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={handleDownloadPDF}
          disabled={downloading}
          className="px-8 py-3.5 bg-yellow-400 hover:bg-yellow-500 disabled:bg-slate-200 text-slate-955 text-sm font-bold rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 font-sans"
        >
          {downloading ? (
            <>
              <div className="w-4 h-4 rounded-full border-2 border-slate-950 border-t-transparent animate-spin" />
              <span>Generating PDF...</span>
            </>
          ) : (
            <>
              <Download size={16} />
              <span>Download Certificate</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}