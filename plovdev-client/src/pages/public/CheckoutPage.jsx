import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { 
  Loader2, 
  AlertCircle,
  CreditCard,
  ArrowLeft,
  Hash,
  Calendar,
  Download,
  Printer,
  ArrowRight,
  Grid3x3,
  X
} from "lucide-react";
import axiosClient from "../../api/axiosClient";
import { initiatePayment, checkPaymentStatus } from "../../services/Payment.service";
import { jsPDF } from "jspdf";
import { loadAbaScript } from "../../utils/abaScriptLoader";


export default function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const courseId = searchParams.get("courseId");
  const amountParam = searchParams.get("amount");

  const [loading, setLoading] = useState(true);

  
  // Set default values requested in the mock design
  const [price, setPrice] = useState(1471.40);
  const [planName, setPlanName] = useState("Data Science");
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [transactionId, setTransactionId] = useState(null);

  // Payment method selection & ABA states
  const [paymentMethod, setPaymentMethod] = useState("stripe"); // 'stripe' or 'aba'
  const [abaLoading, setAbaLoading] = useState(false);
  const [pollingIntervalId, setPollingIntervalId] = useState(null);
  const [abaError, setAbaError] = useState("");
  const [paymentPolling, setPaymentPolling] = useState(false);
  const [showStripeIframeModal, setShowStripeIframeModal] = useState(false);
  const [stripeIframeUrl, setStripeIframeUrl] = useState("");

  useEffect(() => {
    const handleMessage = (e) => {
      if (e.data && (e.data.type === 'payment_success' || e.data.type === 'aba_payment_success')) {
        setTransactionId(e.data.transactionId || e.data.tranId);
      } else if (e.data && e.data.type === 'close_stripe_modal') {
        setShowStripeIframeModal(false);
      } else if (e.origin && e.origin.includes('payway.com.kh')) {
        const data = e.data;
        if (
          data === 'completed' ||
          data === 'success' ||
          (data && (data.action === 'completed' || data.status === 'APPROVED' || data.status === 'SUCCESS'))
        ) {
          // Keep PayWay popup open to show its own native success UI
        }
        if (
          data === 'close' || 
          data === 'cancel' || 
          (data && (data.action === 'close' || data.status === 'CANCELLED' || data.status === 'DECLINED'))
        ) {
          cleanupAbaPaywayDom();
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // ABA Payway Dom cleanup helper
  const cleanupAbaPaywayDom = () => {
    try {
      if (window.AbaPayway && typeof window.AbaPayway.closeCheckout === "function") {
        window.AbaPayway.closeCheckout(false);
      }
    } catch (e) {
      console.warn("AbaPayway.closeCheckout error:", e);
    }

    const selectors = [
      "#aba_main_modal",
      "#aba-checkout",
      ".aba-checkout-desktop",
      ".aba-modal-backdrop",
      ".aba_checkout_column",
      "#aba_webservice",
      'iframe[name="aba_webservice"]',
      'iframe[src*="payway"]',
      "#aba_merchant_request",
      ".aba-modal-close",
      ".aba-close-button",
      "#aba_checkout_open_exit_modal_mini_app"
    ];

    selectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => el.remove());
    });

    document.body.style.overflow = 'visible';
    document.body.style.overflowY = 'visible';
    document.body.classList.remove('modal-open');
  };

  useEffect(() => {
    return () => {
      if (pollingIntervalId) {
        clearInterval(pollingIntervalId);
      }
      cleanupAbaPaywayDom();
    };
  }, [pollingIntervalId]);

  // Load purchase target details (e.g. course or custom amount)
  useEffect(() => {
    const initializeCheckout = async () => {
      setLoading(true);
      try {
        let checkoutPrice = 1471.40;
        let checkoutPlan = "Data Science";

        if (amountParam) {
          const amt = parseFloat(amountParam);
          if (!isNaN(amt)) {
            checkoutPrice = amt;
          }
          checkoutPlan = searchParams.get("title") || searchParams.get("plan") || "Course Enrollment";
        }

        if (courseId) {
          // Fetch course details
          const response = await axiosClient.get(`/courses/${courseId}`);
          if (response?.data) {
            const courseData = response.data?.course || response.data;
            // Only use API price if amountParam wasn't specified or was 0
            const apiPrice = parseFloat(courseData?.price || 0);
            if (checkoutPrice === 1471.40 || !checkoutPrice) {
              checkoutPrice = apiPrice;
            }
            checkoutPlan = courseData?.title_en || courseData?.title || checkoutPlan;
          }
        }

        setPrice(checkoutPrice);
        setPlanName(checkoutPlan);
      } catch (error) {
        console.error("Initialization error:", error);
      } finally {
        setLoading(false);
      }
    };

    initializeCheckout();
  }, [courseId, amountParam, searchParams]);

  const initiatePayWayCheckout = (payway) => {
    loadAbaScript(); // Start loading PayWay script dynamically
    const existingForm = document.getElementById(payway.id);
    if (existingForm) {
      existingForm.remove();
    }

    const form = document.createElement("form");
    form.id = payway.id;
    form.method = payway.method || "POST";
    form.action = payway.action;
    form.target = payway.target || "aba_webservice";
    form.style.display = "none";

    Object.keys(payway.fields).forEach(key => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = key;
      input.value = payway.fields[key];
      form.appendChild(input);
    });

    document.body.appendChild(form);

    let attempts = 0;
    const maxAttempts = 12;
    const checkInterval = setInterval(() => {
      attempts++;
      if (typeof window.AbaPayway !== "undefined") {
        clearInterval(checkInterval);
        window.AbaPayway.checkout();
      } else if (attempts >= maxAttempts) {
        clearInterval(checkInterval);
        console.error("AbaPayway plugin not found after 6 seconds.");
        setAbaError("ABA PayWay plugin could not be loaded. Please disable adblockers and try again.");
      }
    }, 500);
  };

  const startPolling = (tranId) => {
    let attempts = 0;
    const maxAttempts = 100;

    const interval = setInterval(async () => {
      attempts++;
      if (attempts > maxAttempts) {
        clearInterval(interval);
        setPaymentPolling(false);
        cleanupAbaPaywayDom();
        setAbaError("Payment verification timed out. If you already completed payment, please check your dashboard.");
        return;
      }

      try {
        const res = await checkPaymentStatus(tranId);
        const paymentStatus = res?.data?.payment?.status?.toUpperCase();
        if (paymentStatus === "APPROVED" || paymentStatus === "SUCCESS") {
          clearInterval(interval);
          setPaymentPolling(false);
          setTransactionId(tranId);
          // Keep PayWay popup open so user can interact with ABA's own Success UI
        }
      } catch (err) {
        console.error("Error verifying payment status:", err);
      }
    }, 1500);

    return interval;
  };

  const handleAbaPayment = async () => {
    if (abaLoading || paymentPolling) return;
    setAbaLoading(true);
    setAbaError("");

    try {
      const res = await initiatePayment(courseId || "", "", window.location.href, window.location.href);
      if (res?.status === "success" && res?.data?.alreadyPaid) {
        const paymentData = res.data.payment;
        setTransactionId(paymentData?.transaction_id || "");
        setPaymentSuccess(true);
        return;
      }

      if (res?.status === "success" && res?.data?.payway) {
        const paywayData = res.data.payway;
        const tranId = paywayData.fields?.tran_id;
        setPaymentPolling(true);
        initiatePayWayCheckout(paywayData);
        
        const interval = startPolling(tranId);
        setPollingIntervalId(interval);
      } else {
        throw new Error("Invalid payment response from server.");
      }
    } catch (err) {
      console.error("Failed to initiate ABA payment:", err);
      setAbaError(err.response?.data?.message || err.message || "Failed to initiate ABA payment");
    } finally {
      setAbaLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6">
        <Loader2 className="w-10 h-10 animate-spin text-white mb-4" />
        <p className="text-slate-400 text-sm font-medium">Loading checkout secure session...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      {paymentSuccess ? (
        <SuccessScreen 
          planName={planName} 
          price={price} 
          transactionId={transactionId} 
          paymentMethod={paymentMethod}
          onBack={() => navigate("/")} 
        />
      ) : (
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
          
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => navigate(-1)} 
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-all cursor-pointer flex items-center justify-center"
                aria-label="Go Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <p className="text-slate-400 text-xs uppercase tracking-wider">
                  Secure Checkout
                </p>
                <h1 className="text-white text-lg font-semibold">
                  {planName}
                </h1>
              </div>
            </div>

            <CreditCard className="w-5 h-5 text-slate-400" />
          </div>

          {/* Order Summary */}
          <div className="p-6 border-b border-slate-800">
            <div className="flex justify-between mb-2">
              <span className="text-slate-400">
                Course
              </span>

              <span className="text-white">
                {planName}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-400">
                Total
              </span>

              <span className="text-2xl font-bold text-white">
                ${price.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Payment Method Selector Tabs */}
          <div className="px-6 pt-5">
            <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-850">
              <button
                type="button"
                onClick={() => {
                  if (paymentPolling) return;
                  setPaymentMethod("stripe");
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer ${
                  paymentMethod === "stripe"
                    ? "bg-slate-850 text-white shadow-md border border-slate-800"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                Credit Card
              </button>
              <button
                type="button"
                onClick={() => {
                  if (paymentPolling) return;
                  setPaymentMethod("aba");
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer ${
                  paymentMethod === "aba"
                    ? "bg-slate-850 text-white shadow-md border border-slate-800"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Grid3x3 className="w-3.5 h-3.5 fill-current" />
                ABA PayWay
              </button>
            </div>
          </div>

          {/* Form views with animation */}
          <div className="p-6 relative overflow-hidden min-h-[220px]">
            {/* Credit Card View */}
            <div
              className={`transition-all duration-500 ease-in-out transform ${
                paymentMethod === "stripe"
                  ? "opacity-100 translate-x-0 pointer-events-auto h-auto relative"
                  : "opacity-0 -translate-x-8 pointer-events-none h-0 absolute overflow-hidden w-[calc(100%-3rem)]"
              }`}
            >
              <div className="space-y-5">
                <div className="border border-slate-800 bg-slate-950/40 rounded-2xl p-5 flex items-start gap-4">
                  <div className="shrink-0 w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/35 flex items-center justify-center shadow-lg shadow-cyan-950/40">
                    <CreditCard className="w-6 h-6 text-cyan-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-white">Credit / Debit Card</p>
                      <span className="rounded bg-cyan-500/20 border border-cyan-500/30 px-1.5 py-0.5 text-[9px] font-extrabold text-cyan-400 uppercase tracking-wider">Stripe</span>
                    </div>
                    <p className="text-[11px] text-slate-405 mt-1.5 leading-relaxed">
                      Pay securely with Visa, Mastercard, or other cards via Stripe secure portal.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setStripeIframeUrl(`/payment?courseId=${courseId || ""}&amount=${price}&title=${encodeURIComponent(planName)}`);
                    setShowStripeIframeModal(true);
                  }}
                  className="w-full bg-white hover:opacity-90 text-black font-semibold py-3 px-4 rounded-xl transition duration-200 cursor-pointer flex items-center justify-center gap-2 text-sm"
                >
                  <span>Pay with Credit Card</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>


            {/* ABA View */}
            <div
              className={`transition-all duration-500 ease-in-out transform ${
                paymentMethod === "aba"
                  ? "opacity-100 translate-x-0 pointer-events-auto h-auto relative"
                  : "opacity-0 translate-x-8 pointer-events-none h-0 absolute overflow-hidden w-[calc(100%-3rem)]"
              }`}
            >
              <div className="space-y-5">
                <div className="border border-slate-800 bg-slate-950/40 rounded-2xl p-5 flex items-start gap-4">
                  <div className="shrink-0 w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/35 flex items-center justify-center shadow-lg shadow-cyan-950/40">
                    <Grid3x3 className="w-6 h-6 text-cyan-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-white">ABA KHQR</p>
                      <span className="rounded bg-rose-500/20 border border-rose-500/30 px-1.5 py-0.5 text-[9px] font-extrabold text-rose-400 uppercase tracking-wider">KHQR</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                      Scan the KHQR code via ABA Mobile or any banking app supporting KHQR, or choose PayWay instant pay.
                    </p>
                  </div>
                </div>

                {paymentPolling && (
                  <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 text-center space-y-3">
                    <Loader2 className="w-6 h-6 animate-spin text-cyan-500 mx-auto" />
                    <div>
                      <p className="text-xs text-white font-semibold">Waiting for Payment Approval</p>
                      <p className="text-[10px] text-slate-400 mt-1">Please complete the transaction in the ABA PayWay window.</p>
                    </div>
                  </div>
                )}

                {abaError && (
                  <div className="flex gap-2.5 bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-left">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <p className="text-[11px] text-red-400 leading-normal font-semibold">{abaError}</p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleAbaPayment}
                  disabled={abaLoading || paymentPolling}
                  className="w-full h-12 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold transition duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {abaLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Initializing PayWay...</span>
                    </>
                  ) : paymentPolling ? (
                    "Polling Status..."
                  ) : (
                    <>
                      <span>Pay with ABA PayWay</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Stripe Iframe Checkout Modal */}
      {showStripeIframeModal && (
        <div
          className="fixed inset-0 z-[300] flex items-center justify-center p-4 font-sans animate-fade-in"
          style={{ background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setShowStripeIframeModal(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg h-[650px] overflow-hidden shadow-2xl relative flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <span className="text-slate-900 text-sm font-bold">Secure Card Payment</span>
              <button
                onClick={() => setShowStripeIframeModal(false)}
                className="text-slate-500 hover:text-slate-900 transition cursor-pointer p-1 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" strokeWidth="2.5" />
              </button>
            </div>
            
            {/* Iframe */}
            <iframe
              src={stripeIframeUrl}
              className="w-full flex-1 border-none"
              title="Stripe Payment Gateway"
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Premium Success Screen Component ───────────────────────────────────────
function SuccessScreen({ planName, price, transactionId, paymentMethod, onBack }) {
  const isStripe = paymentMethod === "stripe";
  
  const formattedDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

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

      doc.setFillColor(255, 255, 255); // White
      doc.rect(0, 0, pageWidth, 25, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.setTextColor(0, 0, 0); // Black
      doc.text("Plov", margin, 16);
      
      const plovWidth = doc.getTextWidth("Plov");
      doc.setTextColor(250, 204, 21); // Yellow-400
      doc.text("Dev", margin + plovWidth, 16);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(0, 0, 0);
      doc.text("PAYMENT RECEIPT", pageWidth - margin - 32, 15);

      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`Issued on: ${formattedDate}`, margin, 35);

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(margin, 38, pageWidth - margin, 38);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      doc.text("Receipt Details", margin, 46);

      const displayCourseTitle = planName.length > 25 ? planName.substring(0, 22) + "..." : planName;

      const startY = 54;
      const rowHeight = 8;
      const rows = [
        { label: "Transaction ID", value: transactionId || "N/A" },
        { label: "Payment Method", value: isStripe ? "Stripe (Visa)" : "ABA PAYWAY" },
        { label: "Product/Course", value: displayCourseTitle },
        { label: "Status", value: "SUCCESSFUL" }
      ];

      rows.forEach((row, index) => {
        const currentY = startY + (index * rowHeight);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(148, 163, 184);
        doc.text(row.label, margin, currentY);
        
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
        
        doc.setDrawColor(241, 245, 249);
        doc.line(margin, currentY + 3, pageWidth - margin, currentY + 3);
      });

      const totalY = startY + (rows.length * rowHeight) + 4;
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, totalY - 4, contentWidth, 14, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      doc.text("Total Paid", margin + 4, totalY + 4);

      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42); 
      const totalStr = `$${parseFloat(price).toFixed(2)}`;
      const totalWidth = doc.getTextWidth(totalStr);
      doc.text(totalStr, pageWidth - margin - 4 - totalWidth, totalY + 4.5);

      const footerY = totalY + 24;
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text("Thank you for your learning journey with PlovDev!", pageWidth / 2, footerY, { align: "center" });
      doc.text("For support, please contact us at support@plovdev.com", pageWidth / 2, footerY + 5, { align: "center" });

      doc.save(`receipt-${transactionId || "N/A"}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden p-8 flex flex-col items-center text-center shadow-2xl relative">
      <style>{`
        @keyframes scale-in {
          0% { transform: scale(0.3); opacity: 0; }
          70% { transform: scale(1.1); }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes draw-check {
          0% { stroke-dashoffset: 48; }
          100% { stroke-dashoffset: 0; }
        }
        .animate-scale-in {
          animation: scale-in 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        .animate-draw-check {
          stroke-dasharray: 48;
          stroke-dashoffset: 48;
          animation: draw-check 0.6s cubic-bezier(0.65, 0, 0.45, 1) 0.3s forwards;
        }
      `}</style>
      
      <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800" />
      
      <div className="w-20 h-20 bg-[#026357]/15 rounded-full flex items-center justify-center border border-[#026357]/30 shadow-sm mb-6 shadow-[#026357]/10">
        <div className="w-14 h-14 bg-[#026357] rounded-full flex items-center justify-center shadow-md shadow-[#026357]/45 animate-scale-in">
          <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3.5">
            <path className="animate-draw-check" strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" strokeDasharray="48" strokeDashoffset="48" />
          </svg>
        </div>
      </div>
      
      <h1 className="text-xl font-semibold text-white leading-tight">
        Payment Successful!
      </h1>
      
      <p className="text-sm text-slate-400 mt-2 leading-relaxed max-w-[280px]">
        You are now enrolled in <span className="text-white font-semibold">{planName}</span>.
      </p>

      {/* Receipt Details Card */}
      <div className="w-full bg-[#111827] border border-slate-800 rounded-xl p-4 mt-6 text-left space-y-2.5 text-xs text-slate-400">
        <div className="flex justify-between items-center">
          <span className="flex items-center gap-1.5"><Hash className="w-3.5 h-3.5 text-slate-500" /> Transaction ID</span>
          <span className="text-white font-mono">{transactionId || "pi_N/A"}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5 text-slate-500" /> Payment Method</span>
          <span className="text-white">
            {paymentMethod === "stripe" ? "Stripe (Visa)" : "ABA PAYWAY"}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-slate-500" /> Date & Time</span>
          <span className="text-white">
            {formattedDate}
          </span>
        </div>
        <div className="border-t border-slate-800 my-2 pt-2 flex justify-between items-center">
          <span className="text-xs font-semibold text-slate-500">
            Amount Paid
          </span>
          <span className="text-lg font-bold text-white">
            ${price.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="w-full mt-8 flex flex-col gap-3.5 no-print">
        <div className="flex gap-2.5">
          <button
            onClick={handleDownloadReceipt}
            className="flex-1 bg-slate-850 hover:bg-slate-800 border border-slate-800 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer text-xs"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Download</span>
          </button>
          <button
            onClick={handlePrintReceipt}
            className="flex-1 bg-slate-850 hover:bg-slate-800 border border-slate-800 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer text-xs"
          >
            <Printer className="w-3.5 h-3.5 text-slate-400" />
            <span>Print</span>
          </button>
        </div>
        
        <button
          onClick={onBack}
          className="w-full h-12 rounded-xl bg-white hover:opacity-90 text-black font-semibold transition duration-200 cursor-pointer flex items-center justify-center gap-2 text-sm"
        >
          <span>Return to App</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
