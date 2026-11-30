import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import { 
  Loader2, 
  AlertCircle,
  CreditCard,
  ArrowLeft,
  Hash,
  Calendar,
  Download,
  Printer,
  ArrowRight
} from "lucide-react";
import CheckoutForm from "../../components/payment/CheckoutForm";
import axiosClient from "../../api/axiosClient";
import { checkPaymentStatus } from "../../services/Payment.service";
import { jsPDF } from "jspdf";

const stripePromise = loadStripe(
  import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "pk_test_51PlovDevPlaceholder"
);

const stripeAppearance = {
  theme: "flat",
  variables: {
    colorPrimary: "#0f172a",
    colorBackground: "#ffffff",
    colorText: "#1e293b",
    colorDanger: "#ef4444",
    colorTextPlaceholder: "#94A3B8",
    borderRadius: "12px",
  },
};

export default function PaymentPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const courseId = searchParams.get("courseId");
  const amountParam = searchParams.get("amount");
  const planParam = searchParams.get("title") || searchParams.get("plan");

  const [loading, setLoading] = useState(true);
  const [clientSecret, setClientSecret] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  
  const [price, setPrice] = useState(0);
  const [planName, setPlanName] = useState("Course Subscription");
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [transactionId, setTransactionId] = useState(null);

  useEffect(() => {
    const initializePayment = async () => {
      setLoading(true);
      setErrorMsg("");
      try {
        let checkoutPrice = 0;
        let checkoutPlan = planParam || "Course Enrollment";

        if (amountParam) {
          const amt = parseFloat(amountParam);
          if (!isNaN(amt)) {
            checkoutPrice = amt;
          }
        }

        if (courseId) {
          // Fetch course details
          try {
            const response = await axiosClient.get(`/courses/${courseId}`);
            if (response?.data) {
              const courseData = response.data?.course || response.data;
              const apiPrice = parseFloat(courseData?.price || 0);
              // Only use API price if amountParam wasn't specified or was 0
              if (!checkoutPrice || checkoutPrice === 0) {
                checkoutPrice = apiPrice;
              }
              checkoutPlan = courseData?.title_en || courseData?.title || checkoutPlan;
            }
          } catch (apiErr) {
            console.warn("Could not fetch course details from API, using parameters:", apiErr);
          }
        }

        setPrice(checkoutPrice);
        setPlanName(checkoutPlan);

        // Fetch client secret
        const payload = { amount: checkoutPrice };
        if (courseId) {
          payload.courseId = courseId;
        }

        const resIntent = await axiosClient.post("/create-payment-intent", payload);
        if (resIntent.data && resIntent.data.clientSecret) {
          setClientSecret(resIntent.data.clientSecret);
        } else {
          setErrorMsg("Payment server did not return a valid secure token. Please try again.");
        }
      } catch (err) {
        console.error("Payment initialization error:", err);
        setErrorMsg("Failed to connect to secure payment gateway. Please verify your backend is running.");
      } finally {
        setLoading(false);
      }
    };

    initializePayment();
  }, [courseId, amountParam, planParam]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 font-sans">
        <Loader2 className="w-10 h-10 animate-spin text-slate-800 mb-4" />
        <p className="text-slate-500 text-sm font-medium">Loading checkout secure session...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-4 font-sans">
      {paymentSuccess ? (
        <SuccessScreen 
          planName={planName} 
          price={price} 
          transactionId={transactionId} 
          onBack={() => {
            if (window.parent) {
              window.parent.postMessage({ type: 'close_stripe_modal' }, '*');
            } else {
              navigate("/");
            }
          }} 
        />
      ) : (
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xl animate-fade-in">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => navigate(-1)} 
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-850 transition-all cursor-pointer flex items-center justify-center"
                aria-label="Go Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <p className="text-slate-500 text-xs uppercase tracking-wider">Secure Payment</p>
                <h1 className="text-slate-900 text-lg font-semibold truncate max-w-[220px]">{planName}</h1>
              </div>
            </div>
            <CreditCard className="w-5 h-5 text-slate-500" />
          </div>

          {/* Order Summary */}
          <div className="p-6 border-b border-slate-200">
            <div className="flex justify-between mb-2 text-sm">
              <span className="text-slate-500">Product/Course</span>
              <span className="text-slate-900 font-medium truncate max-w-[200px]">{planName}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Total Price</span>
              <span className="text-2xl font-bold text-slate-900">${price.toFixed(2)}</span>
            </div>
          </div>

          {/* Card Element Form Container */}
          <div className="p-6">
            {errorMsg ? (
              <div className="flex gap-2.5 bg-red-50 border border-red-200 rounded-xl p-4 text-left">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-red-700 font-semibold">Gateway Connection Error</p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{errorMsg}</p>
                  <button 
                    onClick={() => window.location.reload()}
                    className="mt-3 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 px-3 py-1.5 rounded-lg transition cursor-pointer"
                  >
                    Retry Connection
                  </button>
                </div>
              </div>
            ) : clientSecret ? (
              <Elements stripe={stripePromise} options={{ clientSecret, appearance: stripeAppearance }}>
                <CheckoutForm 
                  course={{ price }} 
                  clientSecret={clientSecret}
                  onCancel={() => navigate(-1)} 
                  onSuccess={async (id) => {
                    setTransactionId(id);
                    setPaymentSuccess(true);
                    if (window.parent) {
                      window.parent.postMessage({ type: 'payment_success', transactionId: id }, '*');
                    }
                    try {
                      await checkPaymentStatus(id);
                    } catch (err) {
                      console.error("Backend verifying failed:", err);
                    }
                  }} 
                />
              </Elements>
            ) : (
              <div className="text-center text-xs text-slate-500 py-8 flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                <span>Initializing Elements...</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Premium Success Screen Component ───────────────────────────────────────
function SuccessScreen({ planName, price, transactionId, onBack }) {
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
        { label: "Payment Method", value: "Stripe (Visa)" },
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
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl overflow-hidden p-8 flex flex-col items-center text-center shadow-xl relative">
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
      
      <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200" />
      
      <div className="w-20 h-20 bg-[#026357]/10 rounded-full flex items-center justify-center border border-[#026357]/20 shadow-sm mb-6 shadow-[#026357]/5">
        <div className="w-14 h-14 bg-[#026357] rounded-full flex items-center justify-center shadow-md shadow-[#026357]/30 animate-scale-in">
          <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3.5">
            <path className="animate-draw-check" strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" strokeDasharray="48" strokeDashoffset="48" />
          </svg>
        </div>
      </div>
      
      <h1 className="text-xl font-semibold text-slate-900 leading-tight">
        Payment Successful!
      </h1>
      
      <p className="text-sm text-slate-500 mt-2 leading-relaxed max-w-[280px]">
        You are now enrolled in <span className="text-slate-900 font-semibold">{planName}</span>.
      </p>

      {/* Receipt Details Card */}
      <div className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 mt-6 text-left space-y-2.5 text-xs text-slate-500">
        <div className="flex justify-between items-center">
          <span className="flex items-center gap-1.5"><Hash className="w-3.5 h-3.5 text-slate-400" /> Transaction ID</span>
          <span className="text-slate-800 font-mono font-medium">{transactionId || "pi_N/A"}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5 text-slate-400" /> Payment Method</span>
          <span className="text-slate-800 font-medium">Stripe (Visa)</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-slate-400" /> Date & Time</span>
          <span className="text-slate-800 font-medium">{formattedDate}</span>
        </div>
        <div className="border-t border-slate-200 my-2 pt-2 flex justify-between items-center">
          <span className="text-xs font-semibold text-slate-400">Amount Paid</span>
          <span className="text-lg font-bold text-slate-900">${price.toFixed(2)}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="w-full mt-8 flex flex-col gap-3.5 no-print">
        <div className="flex gap-2.5">
          <button
            onClick={handleDownloadReceipt}
            className="flex-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer text-xs"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Download</span>
          </button>
          <button
            onClick={handlePrintReceipt}
            className="flex-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer text-xs"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            <span>Print</span>
          </button>
        </div>
        
        <button
          onClick={onBack}
          className="w-full h-12 rounded-xl bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold transition duration-200 cursor-pointer flex items-center justify-center gap-2 text-sm shadow-sm"
        >
          <span>Return to App</span>
          <ArrowRight className="w-4 h-4 text-slate-900" />
        </button>
      </div>
    </div>
  );
}
