import { useState } from "react";
import { AlertTriangle, Calendar, ShieldCheck, Check, FileText, CircleDollarSign, Shield, X } from "lucide-react";

const WarningTriangle = () => <AlertTriangle className="w-10 h-10 text-amber-500" />;

const CalendarIcon = () => <Calendar className="w-4 h-4 text-amber-500" strokeWidth={2} />;

const ShieldCheckIcon = () => <ShieldCheck className="w-4 h-4 text-amber-500" strokeWidth={2} />;

const CheckIcon = () => <Check className="w-3 h-3 text-white" strokeWidth={2} />;

const DocIcon = () => <FileText className="w-5 h-5 text-gray-400" strokeWidth={1.8} />;

const CoinIcon = () => <CircleDollarSign className="w-5 h-5 text-gray-400" strokeWidth={1.8} />;

const ShieldIcon = () => <Shield className="w-4 h-4 text-gray-400" strokeWidth={1.8} />;

const notices = [
  {
    icon: <CalendarIcon />,
    text: "Payouts are processed once a month.",
  },
  {
    icon: <ShieldCheckIcon />,
    text: "Make sure your bank information is correct to avoid payment delays.",
  },
];

export default function AlmostThere({ onBack, onContinue, loading }) {
  const [checked, setChecked] = useState({ instructor: false, revenue: false });
  const [showTermsModal, setShowTermsModal] = useState(false);

  const toggle = (id) =>
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));

  const allChecked = Object.values(checked).every(Boolean);

  const terms = [
    {
      id: "instructor",
      icon: <DocIcon />,
      title: "Instructor Terms of Service",
      description: (
        <>
          I have read and agree to the Instructor Terms of Service.{" "}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowTermsModal(true);
            }}
            className="text-amber-500 hover:text-amber-600 hover:underline font-semibold focus:outline-none"
          >
            View Document
          </button>
        </>
      ),
    },
    {
      id: "revenue",
      icon: <CoinIcon />,
      title: "Revenue Share",
      description: (
        <>
          I understand the platform takes a{" "}
          <strong className="text-red-600 font-extrabold">40%</strong>{" "}
          commission on each course sale.
        </>
      ),
    },
  ];

  return (
    <div
      className="bg-white rounded-3xl shadow-xl w-full max-w-[500px] px-6 pt-7 pb-6"
      style={{ fontFamily: "'DM Sans', 'Nunito', sans-serif" }}
    >
      {/* Warning Icon & Title */}
      <div className="flex flex-col items-center mb-5">
        <WarningTriangle />
        <h1 className="text-[20px] font-bold text-gray-900 mt-3">
          Important things to know
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Please review the details and agree below.
        </p>
      </div>

      {/* Notices */}
      <div className="space-y-2.5 mb-5">
        {notices.map((item, i) => (
          <div
            key={i}
            className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-2xl px-3.5 py-2.5 text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-white border border-amber-100 flex items-center justify-center flex-shrink-0 shadow-sm">
              {item.icon}
            </div>
            <p className="text-xs text-gray-700 leading-relaxed pt-0.5">{item.text}</p>
          </div>
        ))}
      </div>

      {/* Term Cards */}
      <div className="space-y-3 mb-5">
        {terms.map(({ id, icon, title, description }) => (
          <div
            key={id}
            onClick={() => toggle(id)}
            className={`flex items-start gap-3.5 border rounded-2xl px-4 py-4 cursor-pointer transition-all duration-200 text-left ${
              checked[id]
                ? "border-yellow-400/40 bg-yellow-400/5"
                : "border-gray-200 bg-white hover:border-gray-300"
            }`}
          >
            {/* Left icon */}
            <div className="w-9 h-9 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center flex-shrink-0 mt-0.5">
              {icon}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-800 mb-0.5">{title}</p>
              <div className="text-xs text-gray-500 leading-relaxed">{description}</div>
            </div>

            {/* Checkbox */}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); toggle(id); }}
              className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 border-2 transition-all duration-200 mt-0.5 ${
                checked[id]
                  ? "bg-yellow-400 border-yellow-400"
                  : "bg-white border-gray-300 hover:border-yellow-400"
              }`}
            >
              {checked[id] && <CheckIcon />}
            </button>
          </div>
        ))}
      </div>

      {/* Policy note */}
      <div className="flex items-start gap-2 mb-6 px-1 text-left">
        <ShieldIcon />
        <p className="text-[11px] text-gray-400 leading-relaxed">
          By continuing, you agree to our policies and terms. You can review them anytime.
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={loading}
          className={`flex-1 py-3.5 rounded-2xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 ${
            loading ? "opacity-50 cursor-not-allowed" : ""
          }`}
        >
          Back
        </button>
        <button
          type="button"
          onClick={allChecked && !loading ? onContinue : undefined}
          disabled={!allChecked || loading}
          className={`flex-1 py-3.5 rounded-2xl text-sm font-bold transition-all duration-200 ${
            allChecked && !loading
              ? "bg-yellow-400 hover:bg-yellow-500 text-slate-950 shadow-md shadow-yellow-100 hover:scale-[1.02] cursor-pointer"
              : "bg-gray-200 text-gray-400 cursor-not-allowed"
          }`}
        >
          {loading ? "Saving..." : "Continue"}
        </button>
      </div>

      {/* Terms of Service Modal */}
      {showTermsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setShowTermsModal(false)}
          />
          
          {/* Dialog Box */}
          <div className="relative w-full max-w-lg rounded-2xl border border-white/20 bg-white p-6 shadow-2xl backdrop-blur-md transition-all duration-300 scale-100 flex flex-col max-h-[80vh]">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-4">
              <h3 className="text-lg font-bold text-gray-900">Instructor Terms of Service</h3>
              <button 
                onClick={() => setShowTermsModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" strokeWidth={2} />
              </button>
            </div>
            
            <div className="overflow-y-auto pr-2 text-sm text-gray-600 space-y-4 leading-relaxed flex-1 text-left">
              <h4 className="font-bold text-gray-900">1. Instructor Onboarding & Verification</h4>
              <p><strong>1.1 Account Registration</strong><br/>
              To submit courses, you must create an instructor profile. You agree to provide accurate, current, and complete information, including:
              your full legal name, valid contact details (email/phone), and correct bank account details (ABA Bank) and active KHQR code.</p>
              
              <p><strong>1.2 Profile Verification</strong><br/>
              PlovDev reserves the right to verify your identity, educational credentials, and professional background before approving your profile or courses.</p>

              <h4 className="font-bold text-gray-900">2. Course Submission & Quality Standards</h4>
              <p><strong>2.1 Content Ownership</strong><br/>
              You retain ownership of the copyright in your courses and materials. However, by submitting content, you grant PlovDev a non-exclusive, worldwide, royalty-free license to host, market, stream, transcribe, and sub-license the content to students.</p>
              
              <p><strong>2.2 Quality Guidelines</strong><br/>
              All courses must meet the PlovDev Quality Standard Checklist (clear audio, video resolution of at least 720p, structured curriculum split into lessons and quizzes, and original content).</p>

              <h4 className="font-bold text-gray-900">3. Revenue Share, Commission, & Payouts</h4>
              <p><strong>3.1 Pricing</strong><br/>
              You can determine the pricing tier of your courses within the guidelines set by the platform. You may also offer free preview chapters.</p>
              
              <p><strong>3.2 Revenue Split</strong><br/>
              For every course sale processed on the platform:
              Instructor receives 60% of the net sale amount. PlovDev retains a 40% commission to cover hosting, maintenance, marketing, and processing services.</p>

              <p><strong>3.3 Payout Schedule</strong><br/>
              Payouts are processed on a monthly rolling cycle following the date of course sale, paid directly through local bank transfers (ABA Bank) based on the payout details and KHQR provided on your instructor settings.</p>

              <p><strong>3.4 No Monetary Refunds</strong><br/>
              PlovDev does not offer monetary or cash refunds to students. If a student purchase fails due to a technical error, the platform will resolve the system issue and ensure the student successfully receives full access. Consequently, instructor earnings are protected and will not be deducted for cash refunds.</p>

              <h4 className="font-bold text-gray-900">4. Instructor Code of Conduct</h4>
              <p>You agree not to post offensive, unlawful, defamatory, or hateful content; submit plagiarized materials; direct students away from the platform (disintermediation); or send spam/promotional messaging in private Q&A forums.</p>

              <h4 className="font-bold text-gray-900">5. Account Suspension & Termination</h4>
              <p>PlovDev may suspend or delete your account or hold payouts if you violate these terms. You can request the removal of your courses at any time, but students who already purchased them will retain lifetime access.</p>
            </div>

            <div className="border-t border-gray-100 pt-4 mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setChecked(prev => ({ ...prev, instructor: true }));
                  setShowTermsModal(false);
                }}
                className="px-5 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-slate-955 font-bold text-sm rounded-xl shadow-md transition-all duration-200 cursor-pointer"
              >
                Accept and Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
