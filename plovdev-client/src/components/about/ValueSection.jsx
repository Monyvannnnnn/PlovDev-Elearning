import { Eye, Target, ScrollText } from "lucide-react";

const ValueSection = () => {
  return (
    <>
      <style>{`
        .value-item:hover .value-eye {
          animation: eye-blink 0.5s ease-in-out;
        }
        .value-item:hover .target-ripple {
          animation: target-ripple 0.9s ease-out;
        }
        .value-item:hover .value-target {
          animation: target-focus 0.7s ease-in-out;
        }
        .value-item:hover .value-certificate {
          animation: cert-unroll 0.55s ease-in-out;
        }
        @keyframes eye-blink {
          0%, 100% { transform: scaleY(1); }
          45% { transform: scaleY(0.12); }
        }
        @keyframes target-ripple {
          0% { transform: scale(0.45); opacity: 0.6; }
          100% { transform: scale(1.6); opacity: 0; }
        }
        @keyframes target-focus {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
        @keyframes cert-unroll {
          0%, 100% { transform: rotate(0deg) scale(1); }
          50% { transform: rotate(-6deg) scale(1.06); }
        }

        /* Dark mode ValueSection cards */
        html.dark .value-item {
          background-color: #262625 !important;
          border-color: #4b4a48 !important;
        }
        html.dark .value-item:hover {
          background-color: #1e1e1d !important;
          border-color: #facc15 !important;
        }
        html.dark .value-icon-box {
          background-color: rgba(250,204,21,0.08) !important;
        }
        html.dark .value-item h3 {
          color: #ffffff !important;
        }
        html.dark .value-item p {
          color: #a4a4a4 !important;
        }
        html.dark .value-item svg {
          color: #facc15 !important;
        }
        html.dark .value-item .target-ripple {
          border-color: #facc15 !important;
        }
      `}</style>

      <div className="grid grid-cols-3 max-lg:grid-cols-2 max-sm:grid-cols-1 text-center px-0 my-24 gap-8 animate-entrance">

        {/* Card 1 — Vision */}
        <div className="value-item cursor-pointer border border-slate-200/60 bg-white/60 hover:bg-white rounded-2xl p-8 transition-all duration-300 hover:-translate-y-1 backdrop-blur-md flex flex-col items-center hover:border-yellow-500/80">
          <div className="value-icon-box w-12 h-12 rounded-2xl flex items-center justify-center mb-6 bg-yellow-50 text-yellow-500">
            <Eye className="value-eye w-6 h-6 origin-center" strokeWidth={1.75} />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-3">Our Vision</h3>
          <p className="text-slate-500 text-sm leading-relaxed">
            We envision a world where anyone with the desire to learn has the
            tools and opportunities to succeed—regardless of location,
            background, or financial situation.
          </p>
        </div>

        {/* Card 2 — Mission */}
        <div className="value-item cursor-pointer border border-slate-200/60 bg-white/60 hover:bg-white rounded-2xl p-8 transition-all duration-300 hover:-translate-y-1 backdrop-blur-md flex flex-col items-center hover:border-yellow-500/80">
          <div className="value-icon-box w-12 h-12 rounded-2xl flex items-center justify-center mb-6 relative bg-yellow-50 text-yellow-500">
            <Target className="value-target w-6 h-6 relative z-10" strokeWidth={1.75} />
            <span className="target-ripple pointer-events-none absolute h-6 w-6 rounded-full border border-yellow-500 opacity-0" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-3">Our Mission</h3>
          <p className="text-slate-500 text-sm leading-relaxed">
            To make learning flexible, affordable, and impactful by connecting
            learners with expert knowledge and practical skills that matter in
            the real world.
          </p>
        </div>

        {/* Card 3 — Certificate & Job Board */}
        <div className="value-item cursor-pointer border border-slate-200/60 bg-white/60 hover:bg-white rounded-2xl p-8 transition-all duration-300 hover:-translate-y-1 backdrop-blur-md flex flex-col items-center hover:border-yellow-500/80">
          <div className="value-icon-box w-12 h-12 rounded-2xl flex items-center justify-center mb-6 bg-yellow-50 text-yellow-500">
            <ScrollText className="value-certificate w-6 h-6" strokeWidth={1.75} />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-3">Certificate &amp; Job Board</h3>
          <p className="text-slate-500 text-sm leading-relaxed">
            Earn a verifiable PDF certificate on completion. Then use the
            PlovDev Job Board to apply directly to hiring partners in Cambodia.
          </p>
        </div>

      </div>
    </>
  );
};

export default ValueSection;