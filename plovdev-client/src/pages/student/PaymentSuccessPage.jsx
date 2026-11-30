import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Home, RotateCcw, CreditCard, Hash, Calendar, ArrowRight, ShieldCheck, Download, Printer } from "lucide-react";
import { jsPDF } from "jspdf";

export default function PaymentSuccessPage() {
  const location = useLocation();
  const navigate = useNavigate();

  // Extract payment details from route state, fallback to query parameters, or default values
  const queryParams = new URLSearchParams(location.search);
  
  const state = location.state || {};
  const status = state.status || queryParams.get("status") || "success";
  const tranId = state.tranId || queryParams.get("tran_id") || "N/A";
  const amount = state.amount || queryParams.get("amount") || "0.00";
  const courseTitle = state.courseTitle || queryParams.get("course_title") || "Course Subscription";
  const courseId = state.courseId || queryParams.get("course_id") || "";
  const errorMessage = state.error || queryParams.get("error") || "Your transaction could not be processed.";
  const paymentMethod = state.paymentMethod || queryParams.get("payment_method") || (tranId && tranId.startsWith("pi_") ? "stripe" : "aba");
  const isStripe = paymentMethod === "stripe";

  // If rendered inside ABA PayWay popup/iframe, notify parent
  useEffect(() => {
    if (window.self !== window.top) {
      window.parent.postMessage({ type: "aba_payment_success", tranId, courseId }, "*");
    }
  }, [tranId, courseId]);

  const handleDownloadReceipt = () => {
    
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
        { label: "Transaction ID", value: tranId },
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
      const totalStr = `$${parseFloat(amount).toFixed(2)}`;
      const totalWidth = doc.getTextWidth(totalStr);
      doc.text(totalStr, pageWidth - margin - 4 - totalWidth, totalY + 4.5);

      // Footer
      const footerY = totalY + 24;
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text("Thank you for your learning journey with PlovDev!", pageWidth / 2, footerY, { align: "center" });
      doc.text("For support, please contact us at support@plovdev.com", pageWidth / 2, footerY + 5, { align: "center" });

      doc.save(`receipt-${tranId}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
      // Fallback to text file in case of any issues
      const receiptText = `========================================
            PLOVDEV RECEIPT
========================================
Status:         SUCCESSFUL
Date/Time:      ${formattedDate}
Transaction ID: ${tranId}
Payment Method: ${isStripe ? 'Stripe (Visa)' : 'ABA PAYWAY'}
Course:         ${courseTitle}
----------------------------------------
Amount Paid:    $${parseFloat(amount).toFixed(2)}
========================================
Thank you for your learning journey!
PlovDev Team.
`;
      const blob = new Blob([receiptText], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `receipt-${tranId}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  const handleDone = () => {
    if (courseId) {
      navigate(`/course/${courseId}/preview`);
    } else {
      navigate("/");
    }
  };

  const handleRetry = () => {
    if (courseId) {
      navigate(`/courses/${courseId}`);
    } else {
      navigate("/courses");
    }
  };

  const formattedDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* CSS custom animations */}
      <style>{`
        @keyframes card-spring-in {
          0% {
            opacity: 0;
            transform: scale(0.88) translateY(24px);
          }
          60% {
            opacity: 1;
            transform: scale(1.02) translateY(-4px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        @keyframes badge-pop {
          0% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(0.2);
          }
          55% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1.22);
          }
          75% {
            transform: translate(-50%, -50%) scale(0.94);
          }
          100% {
            transform: translate(-50%, -50%) scale(1);
          }
        }
        @keyframes ripple-ring {
          0% {
            transform: translate(-50%, -50%) scale(0.8);
            opacity: 0.9;
          }
          100% {
            transform: translate(-50%, -50%) scale(1.85);
            opacity: 0;
          }
        }
        @keyframes draw-check {
          0% {
            stroke-dashoffset: 100;
          }
          100% {
            stroke-dashoffset: 0;
          }
        }
        @keyframes fade-in-up {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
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
        .animate-fade-in-up {
          animation: fade-in-up 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.3s both;
        }
        @media print {
          body * {
            visibility: hidden;
          }
          main, main * {
            visibility: visible;
          }
          main {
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

      {/* ABA/Stripe Header Bar */}
      <header className="bg-[#0b4a75] text-white py-4 px-6 shadow-md no-print">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-white text-[#0b4a75] font-black px-2.5 py-1 rounded text-lg tracking-wider shadow-sm">
              ABA
            </div>
            <span className="font-semibold text-sm tracking-wide text-cyan-400">PAYWAY</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-300 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Secure Payment Gateway</span>
          </div>
        </div>
      </header>

      {/* Main container */}
      <main className="flex-1 flex items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-[0_20px_60px_rgba(15,23,42,0.12)] border border-slate-200/80 overflow-hidden animate-card-spring">
          {status === "success" ? (
            <>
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
                  {/* Soft background dunes */}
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

              <div className="p-6 sm:p-8 flex flex-col items-center text-center">
                {/* Title & Message */}
                <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
                  Success
                </h1>
                <p className="text-slate-500 mt-2 text-sm max-w-xs leading-relaxed">
                  Please download the receipt to view your order in details.
                </p>

                {/* Receipt Details Card */}
                <div className="w-full bg-slate-50/80 rounded-2xl border border-slate-100/90 p-4 mt-6 text-left space-y-2.5 text-xs text-slate-650">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5" /> Transaction ID
                    </span>
                    <span className="font-semibold text-slate-700 font-mono tracking-tight bg-slate-200/50 px-2 py-0.5 rounded text-[11px] truncate max-w-[180px]">
                      {tranId}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5" /> Payment Method
                    </span>
                    <span className="font-semibold text-slate-700 uppercase">
                      {isStripe ? "Stripe (Visa)" : "ABA PAYWAY"}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" /> Date & Time
                    </span>
                    <span className="font-semibold text-slate-700">
                      {formattedDate}
                    </span>
                  </div>

                  <div className="border-t border-slate-200/70 my-2" />

                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-slate-500">
                      Amount Paid
                    </span>
                    <span className="text-base font-extrabold text-[#0b4a75]">
                      ${parseFloat(amount).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Action Buttons matching screenshot */}
                <div className="w-full mt-6 flex flex-col gap-3 no-print">
                  <button
                    onClick={handleDownloadReceipt}
                    className="w-full py-3.5 px-4 rounded-xl border-2 border-[#38a17e] text-[#2ba37a] hover:bg-[#38a17e]/5 font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Receipt</span>
                  </button>

                  <button
                    onClick={handleDone}
                    className="w-full py-3.5 px-4 rounded-xl bg-[#48a98c] hover:bg-[#3b9378] text-white font-bold text-sm transition-all duration-200 shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Continue shopping</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="p-8 flex flex-col items-center text-center">
              <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center border border-red-100 shadow-sm shadow-red-100/50 mb-6">
                <div className="w-18 h-18 bg-red-500 rounded-full flex items-center justify-center shadow-md shadow-red-200 animate-scale-in">
                  <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3.5">
                    <path className="animate-draw-check" strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" strokeDasharray="48" strokeDashoffset="48" />
                  </svg>
                </div>
              </div>

              <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
                Payment Failed
              </h1>
              <p className="text-slate-500 mt-2 text-sm max-w-xs leading-relaxed">
                {errorMessage}
              </p>

              <div className="w-full mt-8 flex flex-col gap-3 no-print">
                <button
                  onClick={handleRetry}
                  className="w-full text-white font-semibold py-3.5 px-4 rounded-xl transition-all duration-200 shadow-md hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer text-sm bg-[#0b4a75] hover:bg-[#08385a] shadow-blue-100"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retry Payment</span>
                </button>
                <button
                  onClick={handleDone}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold py-3.5 px-4 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer text-sm"
                >
                  <Home className="w-4 h-4" />
                  <span>Go to Homepage</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center text-xs text-slate-400 border-t border-slate-100 no-print">
        <p>© {new Date().getFullYear()} PlovDev. All rights reserved.</p>
        <p className="mt-1.5 text-slate-350">If you experience any issues, please contact our support.</p>
      </footer>
    </div>
  );
}
