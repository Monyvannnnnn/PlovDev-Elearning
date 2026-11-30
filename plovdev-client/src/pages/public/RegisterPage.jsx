import React, { useState } from "react";
import { registerService, googleLoginService } from "../../services/Auth.service";
import { Eye, EyeOff } from "lucide-react";

const GoogleIcon = () => (
  <svg
    viewBox="0 0 24 24"
    className="w-full h-5"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      fill="#4285F4"
    />
    <path
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      fill="#34A853"
    />
    <path
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      fill="#FBBC05"
    />
    <path
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      fill="#EA4335"
    />
  </svg>
);

const RegisterPage = ({ onNavigate }) => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const handleGoogleSignup = () => {
    googleLoginService();
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (!fullName || !email || !password) {
      setError("Please fill in all fields.");
      return;
    }
    if (password.length < 8) {
      setError("Weak password: at least 8 characters required");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const user = await registerService({ fullName, email, password });
      setSuccessMsg("Account created! Redirecting to OTP verification...");
      setTimeout(() => {
        onNavigate("otp", { email, userId: user?.userId, fromSignup: true });
      }, 1500);
    } catch (err) {
      setError(err.message || "Sign up failed!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 pt-28 pb-16 font-sans">
      {/* Background Gradients */}
      <div className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.85),_transparent_32%),radial-gradient(circle_at_bottom_right,_rgba(250,204,21,0.28),_transparent_30%),linear-gradient(135deg,_rgba(252,231,243,0.65),_rgba(219,234,254,0.7)_55%,_rgba(254,249,195,0.72))]" />

      <div className="relative w-full max-w-[28rem] space-y-6 rounded-3xl border border-white/35 bg-white/14 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_25px_70px_rgba(15,23,42,0.18)] backdrop-blur-[28px] md:p-8 animate-entrance">
        {/* Headings */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Create Your Account</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Fill in your details to get started for free.
          </p>
        </div>

        {/* Notification Toast */}
        {error && (
          <div className="rounded-xl border border-red-200/50 bg-red-50/50 px-4 py-2.5 text-xs font-semibold text-red-600 backdrop-blur-md">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="rounded-xl border border-green-200/50 bg-green-50/50 px-4 py-2.5 text-xs font-semibold text-green-600 backdrop-blur-md">
            {successMsg}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label htmlFor="reg-username" className="mb-1 block text-sm font-semibold text-gray-800 cursor-pointer">
              Username
            </label>
            <input
              id="reg-username"
              type="text"
              placeholder="Enter your username"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-white/40 bg-white/20 px-4 py-2.5 text-base md:text-sm text-slate-800 outline-none shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl transition placeholder:text-slate-500 focus:border-yellow-200/90 focus:ring-2 focus:ring-yellow-200/70"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1 block text-sm font-semibold text-gray-800 cursor-pointer">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-white/40 bg-white/20 px-4 py-2.5 text-base md:text-sm text-slate-800 outline-none shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl transition placeholder:text-slate-500 focus:border-yellow-200/90 focus:ring-2 focus:ring-yellow-200/70"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="mb-1 block text-sm font-semibold text-gray-800 cursor-pointer">
              Password
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-white/40 bg-white/20 px-4 py-2.5 pr-11 text-base md:text-sm text-slate-800 outline-none shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl transition placeholder:text-slate-500 focus:border-yellow-200/90 focus:ring-2 focus:ring-yellow-200/70"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors duration-200 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-5 h-5 text-gray-400" /> : <Eye className="w-5 h-5 text-gray-400" />}
              </button>
            </div>
            {password && password.length < 8 && (
              <p className="mt-1.5 text-xs text-red-500 font-medium">
                Weak password: at least 8 characters required
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 py-2">
            <div className="h-px flex-1 bg-white/40" />
            <span className="text-xs text-slate-600">or sign up with</span>
            <div className="h-px flex-1 bg-white/40" />
          </div>

          {/* Social Sign Up */}
          <button
            onClick={handleGoogleSignup}
            type="button"
            className="flex w-full items-center justify-center gap-3 rounded-full border border-white/45 bg-white/22 py-3 text-sm font-semibold text-slate-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_10px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl transition-colors duration-300 ease-out hover:border-white/70 hover:bg-white/30"
          >
            <span className="h-5 w-5"><GoogleIcon /></span>
            <span>Continue with Google</span>
          </button>

          {/* Action Button */}
          <button
            type="submit"
            disabled={loading}
            className="group w-full rounded-full border border-yellow-400 bg-yellow-400 hover:bg-yellow-500 py-3 text-sm font-bold text-slate-900 shadow-sm shadow-yellow-500/20 transition-all duration-300 ease-out disabled:opacity-50 login-submit-btn cursor-pointer"
          >
            {loading ? (
              <span>Signing up...</span>
            ) : (
              <span className="inline-flex items-center gap-2">
                <span>Sign Up</span>
                <span className="transition-transform duration-300 ease-out group-hover:translate-x-1 group-active:translate-x-0.5">
                  &rarr;
                </span>
              </span>
            )}
          </button>
        </form>

        {/* Footer Links */}
        <p className="text-center text-xs text-slate-600">
          Already have an account?{" "}
          <button
            onClick={() => onNavigate("login")}
            className="font-bold text-amber-600 transition hover:text-amber-700 bg-transparent border-none cursor-pointer"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;