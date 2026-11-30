import { useState, useEffect } from "react";
import PaymentSetup from "./PaymentSetup";
import AlmostThere from "./AlmostThere";
import { AlertTriangle, Check } from "lucide-react";
import { updatePayoutDetails } from "../../services/Course.service";
import { useAuth } from "../../hooks/useAuth";
import { useNotification } from "../../context/NotificationContext";



export default function PaymentStepper({ isWizard, onBackToGetStarted }) {
  const { login, user } = useAuth();
  const { showAlert } = useNotification();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    country: "Cambodia",
    accountHolder: "",
    bankName: "ABA",
    accountNumber: "",
    khqrFile: null,
    khqrPreview: null,
  });

  useEffect(() => {
    if (user?.userProfile) {
      const profile = user.userProfile;
      setForm((prev) => ({
        ...prev,
        accountHolder: prev.accountHolder || profile.accountName || "",
        bankName: prev.bankName === "ABA" && profile.payoutAccount ? profile.payoutAccount : prev.bankName,
        accountNumber: prev.accountNumber || profile.accountNumber || "",
        khqrPreview: prev.khqrPreview || profile.khqr_url || null,
      }));
    }
  }, [user]);

  const handlePaymentContinue = () => {
    setStep(2);
  };

  const handlePaymentSetupSubmit = async () => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("bankName", form.bankName);
      formData.append("accountName", form.accountHolder);
      formData.append("accountNumber", form.accountNumber);
      if (form.khqrFile) {
        formData.append("khqr", form.khqrFile);
      }

      await updatePayoutDetails(formData);

      // Refresh user profile in Auth Context
      const token = sessionStorage.getItem("accessToken");
      if (token && login) {
        await login(token);
      }

      setStep(3);
    } catch (err) {
      console.error("Error setting up payment details:", err);
      showAlert(err.message || "Failed to set up payment details. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  };



  const content = (
    <div className="w-full max-w-[500px] flex flex-col items-center">
      {/* Stepper Header */}
      <div className="bg-white rounded-3xl shadow-md w-full px-6 py-4 flex justify-between items-center mb-6">
        <Step number={1} title="Agreement" currentStep={step} isWarning={step === 1} />
        <div className="h-0.5 w-8 bg-gray-200 flex-shrink-0" />
        <Step number={2} title="Details" currentStep={step} />
        <div className="h-0.5 w-8 bg-gray-200 flex-shrink-0" />
        <Step number={3} title="Done" currentStep={step} />
      </div>

      {/* Content */}
      <div className="w-full flex justify-center">
        {step === 1 && (
          <AlmostThere
            onBack={() => {
              if (isWizard && onBackToGetStarted) {
                onBackToGetStarted();
              } else {
                window.location.href = "/";
              }
            }}
            onContinue={handlePaymentContinue}
            loading={loading}
          />
        )}
        {step === 2 && (
          <PaymentSetup
            form={form}
            setForm={setForm}
            onContinue={handlePaymentSetupSubmit}
            onBack={() => setStep(1)}
            loading={loading}
          />
        )}
        {step === 3 && (
          <div className="bg-white rounded-3xl shadow-xl w-full px-6 py-10 flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-yellow-400/20 rounded-full flex items-center justify-center mb-6">
              <Check className="w-8 h-8 text-yellow-400" strokeWidth={2.5} />
            </div>
            <h1 className="text-xl font-bold text-gray-900 leading-tight">
              All Set!
            </h1>
            <p className="text-sm text-gray-500 mt-2 leading-relaxed">
              Your payment setup and instructor agreement are complete. You're ready to start sharing your skills!
            </p>
            <button
              onClick={() => { window.location.href = "/instructor"; }}
              className="w-full mt-8 py-4 bg-yellow-400 hover:bg-yellow-500 text-slate-955 font-bold rounded-2xl shadow-lg shadow-yellow-100 hover:scale-[1.02] transition-all duration-200 cursor-pointer"
            >
              Go to Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );

  if (isWizard) {
    return content;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-start items-center p-4">
      {content}
    </div>
  );
}

function Step({ number, title, currentStep, isWarning }) {
  const completed = currentStep > number;
  const active = currentStep === number;

  return (
    <div className="flex items-center gap-2">
      <div
        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300
        ${
          isWarning
            ? "bg-amber-100 text-amber-600"
            : completed
              ? "bg-yellow-400 text-slate-955"
              : active
                ? "bg-yellow-400 text-slate-955 ring-2 ring-yellow-400/20"
                : "bg-gray-100 text-gray-400"
        }`}
      >
        {isWarning ? (
          <AlertTriangle />
        ) : completed ? (
          "✓"
        ) : (
          number
        )}
      </div>
      <span className={`text-xs font-semibold ${active || isWarning ? "text-gray-900" : "text-gray-400"}`}>{title}</span>
    </div>
  );
}
