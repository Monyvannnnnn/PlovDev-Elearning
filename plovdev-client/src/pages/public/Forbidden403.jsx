import React from "react";
import { ShieldAlert, ArrowLeft, Home } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Forbidden403() {
  const navigate = useNavigate();

  return (
    <div className="relative flex min-h-[80vh] w-full items-center justify-center overflow-hidden px-4 py-16 font-sans">
      {/* Background gradients */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full bg-red-500/10 blur-[80px]" />
        <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-80 h-80 rounded-full bg-amber-500/10 blur-[100px]" />
      </div>

      {/* Main Card */}
      <div className="relative w-full max-w-lg rounded-3xl border border-red-200/40 bg-white/70 p-8 shadow-xl backdrop-blur-md text-center animate-in fade-in zoom-in-95 duration-300">
        <div className="space-y-6">
          {/* Animated Shield Icon */}
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-red-50 text-red-500 border border-red-100 shadow-sm animate-bounce duration-1000">
            <ShieldAlert className="h-10 w-10" />
          </div>

          {/* Heading */}
          <div className="space-y-2">
            <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">403</h1>
            <h2 className="text-xl font-bold text-slate-800">Access Forbidden</h2>
            <p className="text-sm text-slate-500 leading-relaxed max-w-md mx-auto">
              You do not have the required permissions to access this directory or resource. Please contact your system administrator if you believe this is an error.
            </p>
          </div>

          {/* Divider */}
          <div className="h-px w-full bg-slate-100" />

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 active:bg-slate-100 cursor-pointer"
            >
              <ArrowLeft size={16} />
              Go Back
            </button>
            <button
              onClick={() => navigate("/")}
              className="flex items-center justify-center gap-2 rounded-xl bg-yellow-400 hover:bg-yellow-500 text-slate-900 px-5 py-3 text-sm font-bold transition-all shadow-sm active:scale-98 cursor-pointer border-none"
            >
              <Home size={16} />
              Back to Homepage
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
