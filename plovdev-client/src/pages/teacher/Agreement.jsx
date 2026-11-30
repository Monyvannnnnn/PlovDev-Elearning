import { useState } from "react";
import { Play, GraduationCap, Settings, TrendingUp, Globe, ShieldCheck } from "lucide-react";
import coder from "../../assets/a-children-learning-coding-or-computer-programming-flat-illustration-coding-for-kids-basic-computer-programing-can-be-used-for-web-landing-page-social-media-promotion-etc-vector.jpg";
const GradCap = () => <GraduationCap className="w-5 h-5" strokeWidth={1.8} />;

const GlobeIcon = () => <Globe className="w-5 h-5" strokeWidth={1.8} />;

const ShieldIcon = () => <ShieldCheck className="w-5 h-5" strokeWidth={1.8} />;

const features = [
  {
    icon: <GradCap />,
    title: "Earn from your knowledge",
    desc: "Create high quality courses and earn",
    color: "bg-amber-500/20 text-amber-600 dark:text-amber-400",
  },
  {
    icon: <GlobeIcon />,
    title: "Reach thousands of students",
    desc: "Share your skills with a global audience",
    color: "bg-amber-500/20 text-amber-600 dark:text-amber-400",
  },
  {
    icon: <ShieldIcon />,
    title: "Secure & Reliable payouts",
    desc: "Get paid safely and on time",
    color: "bg-amber-500/20 text-amber-600 dark:text-amber-400",
  },
];

// Floating decoration badges around illustration
const FloatingBadge = ({ className, style, children }) => (
  <div
    className={`absolute flex items-center justify-center rounded-xl shadow-md bg-white/90 backdrop-blur-sm border border-gray-100 ${className}`}
    style={style}
  >
    {children}
  </div>
);

const Agreement = ({ onSuccess, isWizard }) => {
  const [hovered, setHovered] = useState(false);

  const handleGetStarted = () => {
    if (isWizard && onSuccess) {
      onSuccess();
    } else {
      window.location.href = "/instructor";
    }
  };

  const content = (
    <div
      className="bg-white rounded-3xl shadow-xl w-full max-w-[500px] overflow-hidden"
      style={{ fontFamily: "'DM Sans', 'Nunito', sans-serif" }}
    >
      {/* Illustration Section */}
      <div className="relative bg-gradient-to-br from-amber-50 via-yellow-50 to-sky-50 h-56 flex items-center justify-center overflow-hidden">
        {/* Decorative blobs */}
        <div className="absolute -top-6 -left-6 w-28 h-28 bg-[#f59e0b]/10 rounded-full opacity-50" />
        <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-sky-100 rounded-full opacity-50" />

        {/* Floating decorations */}
        <FloatingBadge
          className="top-5 left-7 w-10 h-10 animate-bounce"
          style={{ animationDuration: "3s" }}
        >
          <Play className="w-4 h-4 text-amber-500 fill-amber-500" />
        </FloatingBadge>

        <FloatingBadge className="top-5 right-10 w-10 h-10">
          <GraduationCap className="w-5 h-5 text-amber-500" />
        </FloatingBadge>

        <FloatingBadge
          className="bottom-8 left-6 w-10 h-10 animate-spin"
          style={{ animationDuration: "12s" }}
        >
          <Settings className="w-5 h-5 text-amber-500" />
        </FloatingBadge>

        <FloatingBadge className="bottom-6 right-8 w-10 h-10">
          <TrendingUp className="w-5 h-5 text-amber-500" />
        </FloatingBadge>

        {/* Person illustration (SVG) */}
        <div className="relative z-10">
          <img
            src={coder}
            alt=""
            className="w-40 h-40 object-cover rounded-full shadow-lg"
          />
        </div>
      </div>

      {/* Content */}
      <div className="px-7 pt-6 pb-7">
        {/* Heading */}
        <div className="text-center mb-2">
          <h1 className="text-[22px] font-bold text-gray-900 leading-tight tracking-tight">
            Start Teaching on <span className="text-[#f59e0b]">PlovDev</span>
          </h1>
          <p className="text-sm text-gray-500 mt-2 leading-relaxed">
            Before you can create and sell courses, we need
            <br />
            to set up your payment details and verify your account.
          </p>
        </div>

        {/* Feature list */}
        <div className="mt-6 space-y-4">
          {features.map(({ icon, title, desc, color }) => (
            <div key={title} className="flex items-center gap-3.5">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${color}`}
              >
                {icon}
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-800">{title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-8">
          <button
            onClick={handleGetStarted}
            className="w-full py-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-base tracking-wide transition-all duration-300 shadow-lg shadow-[#f59e0b]/20 hover:scale-[1.015] active:scale-[0.985] outline-none border-none cursor-pointer flex items-center justify-center"
          >
            Get Started
          </button>
          <p className="text-center text-xs text-gray-400 mt-3">
            It only takes a few minutes
          </p>
        </div>
      </div>
    </div>
  );

  if (isWizard) {
    return content;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 font-sans">
      {content}
    </div>
  );
};

export default Agreement;
