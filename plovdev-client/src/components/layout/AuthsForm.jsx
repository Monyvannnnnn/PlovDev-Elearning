import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { loginService, registerService, googleLoginService } from "../../services/Auth.service";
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



const handleGoogleLoginOrSignup = () => {
  // Delegates the redirect entirely to Auth.service.js
  googleLoginService();
};

const SocialButtons = () => (
  <div>
    {[{ icon: <GoogleIcon />, label: "Continue with Google" }].map(
      ({ icon, label }) => (
        <button
          onClick={handleGoogleLoginOrSignup}
          key={label}
          type="button"
          aria-label={label}
          className="flex w-full items-center justify-center gap-3 rounded-full border border-white/45 bg-white/22 py-3 text-sm font-semibold text-slate-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_10px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl transition-colors duration-300 ease-out hover:border-white/70 hover:bg-white/30"
        >
          <span className="h-5 w-5">{icon}</span>
          <span>{label}</span>
        </button>
      )
    )}
  </div>
);

export default function AuthsForm() {
  const [tab, setTab] = useState("signin");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const isSignin = tab === "signin";
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const [emailSignIn, setEmailSignIn] = useState("");
  const [passwordSignIn, setPasswordSingIn] = useState("");

  const handleSignup = async () => {
    try {
      setLoading(true);
      const user = await registerService({ fullName, email, password });
      navigate("/otp", { state: { email, userId: user?.userId, fromSignup: true } });
    } catch (error) {
      setError(error.message || "Sign up failed!");
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await loginService({ email: emailSignIn, password: passwordSignIn });
      console.log("AuthsForm: Login successful! Received accessToken:", data.accessToken);
      await login(data.accessToken); // store token in memory via AuthContext
      navigate("/");
    } catch (error) {
      setError(error.message || "Sign in failed!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-4 py-6 font-sans">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.85),_transparent_32%),radial-gradient(circle_at_bottom_right,_rgba(250,204,21,0.28),_transparent_30%),linear-gradient(135deg,_rgba(252,231,243,0.65),_rgba(219,234,254,0.7)_55%,_rgba(254,249,195,0.72))]" />
      <div className="relative w-full max-w-[28rem] space-y-5 rounded-3xl border border-white/35 bg-white/14 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_25px_70px_rgba(15,23,42,0.18)] backdrop-blur-[28px] md:p-7">
        <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-white/60" />
        <div className="relative flex rounded-full border border-white/35 bg-white/18 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_24px_rgba(15,23,42,0.08)] backdrop-blur-xl">
          <div
            className={`absolute inset-y-1 w-[calc(50%-0.25rem)] rounded-full border border-white/70 bg-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_8px_20px_rgba(15,23,42,0.08)] backdrop-blur-md transition-transform duration-300 ease-out ${
              isSignin ? "translate-x-0" : "translate-x-full"
            }`}
          />
          <button
            type="button"
            onClick={() => setTab("signin")}
            className={`relative z-10 flex-1 rounded-full py-1.5 text-sm font-semibold transition-colors duration-300 ${
              isSignin
                ? "text-slate-900"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setTab("signup")}
            className={`relative z-10 flex-1 rounded-full py-1.5 text-sm font-semibold transition-colors duration-300 ${
              isSignin
                ? "text-slate-500 hover:text-slate-700"
                : "text-slate-900"
            }`}
          >
            Sign Up Free
          </button>
        </div>

        <div className="relative min-h-[32rem]">
          <section
            className={`absolute inset-0 space-y-4 transition-all duration-400 ease-out ${
              isSignin
                ? "translate-x-0 opacity-100"
                : "-translate-x-8 opacity-0 pointer-events-none"
            }`}
          >
            <div>
              <h1 className="text-xl font-bold text-gray-900">Welcome back</h1>
              <p className="mt-1 text-xs text-slate-600">
                Sign in to continue your learning journey.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-800">
                  Email
                </label>
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={emailSignIn}
                  onChange={(e) => setEmailSignIn(e.target.value)}
                  className="w-full rounded-xl border border-white/40 bg-white/20 px-4 py-2.5 text-sm text-slate-800 outline-none shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl transition placeholder:text-slate-500 focus:border-yellow-200/90 focus:ring-2 focus:ring-yellow-200/70"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-sm font-semibold text-gray-800">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => navigate("/forgotpassword")}
                    className="text-xs font-medium text-amber-600 transition hover:text-amber-700"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={passwordSignIn}
                    onChange={(e) => setPasswordSingIn(e.target.value)}
                    className="w-full rounded-xl border border-white/40 bg-white/20 px-4 py-2.5 pr-11 text-sm text-slate-800 outline-none shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl transition placeholder:text-slate-500 focus:border-yellow-200/90 focus:ring-2 focus:ring-yellow-200/70"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors duration-200 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5 text-gray-400" /> : <Eye className="w-5 h-5 text-gray-400" />}
                  </button>
                </div>
              </div>
            </div>

            {error && isSignin && (
              <p className="rounded-xl bg-red-50/80 px-4 py-2.5 text-xs font-medium text-red-600 border border-red-200/60">
                {error}
              </p>
            )}

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-white/40" />
              <span className="text-xs text-slate-600">or sign in with</span>
              <div className="h-px flex-1 bg-white/40" />
            </div>

            <SocialButtons />

            <button
              onClick={handleSignIn}
              disabled={loading}
              className="group w-full rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-300 to-yellow-300 py-3 text-sm font-bold text-slate-900 shadow-sm shadow-amber-500/20 transition-colors duration-300 ease-out hover:from-amber-400 hover:to-yellow-400 active:from-amber-500 active:to-yellow-500 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span className="inline-flex items-center gap-2">
                <span>{loading ? "Signing in…" : "Sign In"}</span>
                {!loading && (
                  <span className="transition-transform duration-300 ease-out group-hover:translate-x-1 group-active:translate-x-0.5">
                    &rarr;
                  </span>
                )}
              </span>
            </button>

            <p className="text-center text-xs text-slate-600">
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => setTab("signup")}
                className="font-semibold text-amber-600 transition hover:text-amber-700"
              >
                Sign up free
              </button>
            </p>
          </section>

          <section
            className={`absolute inset-0 space-y-4 transition-all duration-400 ease-out ${
              isSignin
                ? "translate-x-8 opacity-0 pointer-events-none"
                : "translate-x-0 opacity-100"
            }`}
          >
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                Create Your Account
              </h1>
              <p className="mt-1 text-xs text-slate-600">
                Fill in your details to get started.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-800">
                  Username
                </label>
                <input
                  type="text"
                  placeholder="Enter your username"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-white/40 bg-white/20 px-4 py-2.5 text-sm text-slate-800 outline-none shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl transition placeholder:text-slate-500 focus:border-yellow-200/90 focus:ring-2 focus:ring-yellow-200/70"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-800">
                  Email
                </label>
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-white/40 bg-white/20 px-4 py-2.5 text-sm text-slate-800 outline-none shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl transition placeholder:text-slate-500 focus:border-yellow-200/90 focus:ring-2 focus:ring-yellow-200/70"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-800">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-white/40 bg-white/20 px-4 py-2.5 pr-11 text-sm text-slate-800 outline-none shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl transition placeholder:text-slate-500 focus:border-yellow-200/90 focus:ring-2 focus:ring-yellow-200/70"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors duration-200 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5 text-gray-400" /> : <Eye className="w-5 h-5 text-gray-400" />}
                  </button>
                </div>
              </div>
            </div>

            {error && !isSignin && (
              <p className="rounded-xl bg-red-50/80 px-4 py-2.5 text-xs font-medium text-red-600 border border-red-200/60">
                {error}
              </p>
            )}

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-white/40" />
              <span className="text-xs text-slate-600">or sign up with</span>
              <div className="h-px flex-1 bg-white/40" />
            </div>

            <SocialButtons />

            <button
              onClick={handleSignup}
              disabled={loading}
              className="group w-full rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-300 to-yellow-300 py-3 text-sm font-bold text-slate-900 shadow-sm shadow-amber-500/20 transition-colors duration-300 ease-out hover:from-amber-400 hover:to-yellow-400 active:from-amber-500 active:to-yellow-500 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span className="inline-flex items-center gap-2">
                <span>{loading ? "Creating account…" : "Sign up"}</span>
                {!loading && (
                  <span className="transition-transform duration-300 ease-out group-hover:translate-x-1 group-active:translate-x-0.5">
                    &rarr;
                  </span>
                )}
              </span>
            </button>

            <p className="text-center text-xs text-slate-600">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => setTab("signin")}
                className="font-semibold text-amber-600 transition hover:text-amber-700"
              >
                Sign in
              </button>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
