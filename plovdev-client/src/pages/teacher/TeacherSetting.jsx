import { useState } from "react";
import { createPortal } from "react-dom";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Sun, Moon, AlertTriangle, 
  ShieldAlert, CheckCircle, Info, Eye, EyeOff
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { changePasswordService, withdrawService } from "../../services/Auth.service";
import { useNotification } from "../../context/NotificationContext";
import { injectAdminDarkMode } from "../../utils/theme";

export default function TeacherSetting() {
  const { user, accessToken, clearSession } = useAuth();
  const navigate = useNavigate();
  const { showAlert } = useNotification();

  // Security (Change Password) Fields
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });
  const [submittingPassword, setSubmittingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState({ type: "", text: "" });

  // Security (Account Withdrawal) Fields
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawPassword, setWithdrawPassword] = useState("");
  const [withdrawConfirmText, setWithdrawConfirmText] = useState("");
  const [deleteAcknowledged, setDeleteAcknowledged] = useState(false);
  const [withdrawError, setWithdrawError] = useState("");
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);
  const [withdrawStep, setWithdrawStep] = useState(1);
  const [withdrawReason, setWithdrawReason] = useState("");
  const [withdrawFeedback, setWithdrawFeedback] = useState("");

  // Appearance Theme state
  const [isDarkMode, setIsDarkMode] = useState(
    typeof window !== "undefined" && localStorage.getItem('admin-dark-mode') === 'true'
  );

  // Password Rules validation helpers
  const passwordRules = {
    length: newPassword.length >= 8,
  };
  const isNewPasswordDifferent = newPassword !== "" && newPassword !== currentPassword;
  const isPasswordValid = Object.values(passwordRules).every(Boolean) && isNewPasswordDifferent;

  // Submit Password Change
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordMessage({ type: "", text: "" });

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordMessage({ type: "error", text: "All password fields are required." });
      return;
    }

    if (!isPasswordValid) {
      setPasswordMessage({ type: "error", text: "Your new password does not meet the complexity requirements." });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: "error", text: "Passwords do not match." });
      return;
    }

    setSubmittingPassword(true);
    try {
      await changePasswordService({ oldPassword: currentPassword, newPassword }, accessToken);
      setPasswordMessage({ type: "success", text: "Password changed successfully! Logging out for security..." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        clearSession();
        navigate("/login");
      }, 2000);
    } catch (err) {
      setPasswordMessage({ type: "error", text: err.message || "Failed to change password." });
    } finally {
      setSubmittingPassword(false);
    }
  };

  // Submit Account Withdrawal (Deletion)
  const handleWithdrawAccount = async (e) => {
    e.preventDefault();
    setWithdrawError("");

    if (!deleteAcknowledged) {
      setWithdrawError("You must acknowledge that this action is permanent.");
      return;
    }

    if (withdrawConfirmText !== "DELETE MY ACCOUNT") {
      setWithdrawError("Please type 'DELETE MY ACCOUNT' to confirm account deletion.");
      return;
    }

    if (user?.auth_provider === "local" && !withdrawPassword) {
      setWithdrawError("Current password is required to delete your account.");
      return;
    }

    setSubmittingWithdraw(true);
    try {
      const data = await withdrawService({ 
        password: withdrawPassword, 
        reason: withdrawReason, 
        feedback: withdrawFeedback 
      }, accessToken);
      setShowWithdrawModal(false);
      await showAlert(data.message || "Account successfully deleted.", "success");
      clearSession();
      navigate("/", { replace: true });
    } catch (err) {
      setWithdrawError(err.message || "Failed to withdraw account. Please check your credentials.");
    } finally {
      setSubmittingWithdraw(false);
    }
  };

  // Dark Mode Custom Switch Toggle
  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    injectAdminDarkMode(newMode);
    localStorage.setItem('admin-dark-mode', newMode ? 'true' : 'false');
  };

  return (
    <div className="relative w-full h-full overflow-y-auto instructor-scroll">
      <div className="flex-1 flex flex-col gap-6 pb-6 font-sans relative px-4 sm:px-0">
        
        {/* Header banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-100/85 p-6 rounded-2xl shadow-sm">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight font-jakarta">Settings</h1>
            <p className="text-xs text-slate-500 font-semibold mt-1">Configure your dashboard theme preference, security details, and account settings.</p>
          </div>
          <NavLink
            to="/myprofile"
            className="bg-slate-100 hover:bg-slate-200 text-slate-750 font-bold py-2.5 px-5 rounded-xl shadow-sm duration-200 text-xs border-none no-underline transition-all self-start md:self-auto"
          >
            Back to Profile
          </NavLink>
        </div>

        <div className="space-y-6">
          
          {/* SECTION 1: APPEARANCE */}
          <div className="border border-slate-100/85 rounded-2xl p-6 w-full bg-white shadow-sm transition-colors duration-300">
            <h2 className="text-sm font-bold text-slate-800 tracking-wide font-jakarta uppercase mb-4 border-b border-slate-100 pb-3">Appearance</h2>
            <div className="flex items-center justify-between p-4 border border-slate-100 rounded-xl bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${isDarkMode ? "bg-indigo-500/10 text-indigo-500" : "bg-amber-500/10 text-amber-600"}`}>
                  {isDarkMode ? <Moon size={18} /> : <Sun size={18} />}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">Dark Interface Theme</p>
                  <p className="text-[10px] font-semibold text-slate-400">Toggle dark visual theme across application</p>
                </div>
              </div>
              <button 
                onClick={toggleDarkMode}
                className={`relative w-12 h-6 rounded-full transition-colors duration-205 focus:outline-none border-none cursor-pointer shrink-0 ${isDarkMode ? "bg-amber-500" : "bg-slate-200"}`}
              >
                <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform duration-205 transform ${isDarkMode ? "translate-x-6" : "translate-x-0 shadow-sm"}`} />
              </button>
            </div>
          </div>

          {/* SECTION 2: CHANGE PASSWORD */}
          <div className="border border-slate-100/85 rounded-2xl p-6 w-full bg-white shadow-sm transition-colors duration-300">
            <h2 className="text-sm font-bold text-slate-800 tracking-wide font-jakarta uppercase mb-4 border-b border-slate-100 pb-3">Change Password</h2>

            {passwordMessage.text && (
              <div className={`mb-6 p-4 rounded-xl text-xs font-semibold border flex items-center gap-2.5 ${
                passwordMessage.type === "success" ? "bg-emerald-50 text-emerald-850 border-emerald-200" : "bg-red-50 text-red-850 border-red-200"
              }`}>
                <CheckCircle size={16} className={passwordMessage.type === "success" ? "text-emerald-500" : "text-red-500"} />
                {passwordMessage.text}
              </div>
            )}

            {user?.auth_provider === "google" ? (
              <div className="p-4 rounded-xl border border-sky-100 dark:border-yellow-500/30 bg-sky-50/50 dark:bg-transparent text-xs font-semibold text-sky-855 dark:text-yellow-400 flex items-start gap-2.5 leading-relaxed">
                <Info size={16} className="text-sky-500 dark:text-yellow-400 shrink-0 mt-0.5" />
                <span>This account is authenticated through Google OAuth. Password configurations are managed directly through Google Account security options.</span>
              </div>
            ) : (
              <form onSubmit={handlePasswordChange} className="space-y-4">
                
                {/* Password Guidelines panel */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <p className="text-xs font-bold text-slate-700">New Password Requirements:</p>
                  <ul className="text-[11px] font-semibold text-slate-550 space-y-1.5 list-none p-0 m-0">
                    <li className="flex items-center gap-1.5">
                      <CheckCircle size={12} className={passwordRules.length ? "text-emerald-500" : "text-slate-350"} />
                      At least 8 characters
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle size={12} className={isNewPasswordDifferent ? "text-emerald-500" : "text-slate-350"} />
                      Different from current password
                    </li>
                  </ul>
                </div>

                {/* Current Password */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Current Password</label>
                  <div className="relative">
                    <input
                      type={showPasswords.current ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full border border-slate-200 rounded-xl pl-4 pr-11 py-2.5 text-xs font-semibold text-slate-800 bg-white outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 placeholder-slate-350 transition-all font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer"
                    >
                      {showPasswords.current ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                {/* New Password */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">New Password</label>
                  <div className="relative">
                    <input
                      type={showPasswords.new ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full border border-slate-200 rounded-xl pl-4 pr-11 py-2.5 text-xs font-semibold text-slate-800 bg-white outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 placeholder-slate-350 transition-all font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer"
                    >
                      {showPasswords.new ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Confirm New Password</label>
                  <div className="relative">
                    <input
                      type={showPasswords.confirm ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full border border-slate-200 rounded-xl pl-4 pr-11 py-2.5 text-xs font-semibold text-slate-800 bg-white outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 placeholder-slate-350 transition-all font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer"
                    >
                      {showPasswords.confirm ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingPassword || !isPasswordValid}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white rounded-xl py-3 text-xs font-bold transition-all border-none cursor-pointer disabled:opacity-50 mt-2 shadow-sm"
                >
                  {submittingPassword ? "Updating Password..." : "Update Password"}
                </button>
              </form>
            )}
          </div>

          {/* SECTION 4: DANGEROUS ZONE (ACCOUNT DELETION) */}
          <div className="border border-red-100 rounded-2xl p-6 w-full bg-white shadow-sm transition-colors duration-300">
            <h2 className="text-sm font-bold text-red-600 flex items-center gap-2 border-b border-red-50 pb-3 mb-6">
              <ShieldAlert size={18} /> Dangerous Zone
            </h2>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-800">Delete Account / Close Membership</p>
                <p className="text-[11px] font-semibold text-slate-500 max-w-md leading-relaxed">
                  Permanently delete all profile files, enrolled courses, certificates, and user history. This action is irreversible.
                </p>
              </div>
              <button
                type="button"
                onClick={() => { 
                  setShowWithdrawModal(true); 
                  setWithdrawStep(1); 
                  setWithdrawReason(""); 
                  setWithdrawFeedback(""); 
                  setWithdrawPassword(""); 
                  setWithdrawConfirmText(""); 
                  setWithdrawError(""); 
                  setDeleteAcknowledged(false); 
                }}
                className="bg-transparent border border-red-200 hover:bg-red-50 text-red-600 hover:text-red-700 font-bold py-2.5 px-5 rounded-xl duration-200 text-xs cursor-pointer whitespace-nowrap transition-all"
              >
                Delete Account
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* CONFIRM MODAL: ACCOUNT DELETION */}
      {showWithdrawModal && (() => {
        const isTeacher = user?.userProfile?.is_verified || false;
        const surveyReasons = isTeacher 
          ? [
              "The platform commission fees are too high",
              "I am not getting enough student engagement",
              "The course creation tools are difficult to use",
              "I am migrating my courses to another platform",
              "Other (please specify below)"
            ]
          : [
              "I have completed all my courses",
              "I found the pricing too high",
              "The interface is too complicated",
              "I don't have enough time to study",
              "Other (please specify below)"
            ];

        return createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            <div 
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300"
              onClick={() => setShowWithdrawModal(false)}
            />
            <div className="relative w-full max-w-md rounded-2xl border border-slate-100/80 bg-white p-6 shadow-2xl backdrop-blur-xl transition-all duration-300 scale-100 animate-in fade-in zoom-in-95 duration-200">
              <div className="text-center space-y-4">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-500">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                
                {withdrawStep === 1 ? (
                  <div className="space-y-4 text-left">
                    <div className="space-y-1 text-center">
                      <h3 className="text-base font-bold text-slate-955">We're sad to see you go</h3>
                      <p className="text-[11px] font-semibold text-slate-500 leading-relaxed">
                        Please help us improve PlovDev by letting us know why you want to delete your account.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">Reason for leaving *</label>
                      <select
                        required
                        value={withdrawReason}
                        onChange={(e) => setWithdrawReason(e.target.value)}
                        className="w-full border border-slate-205 rounded-xl px-4 py-2.5 text-xs text-slate-800 bg-white outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 font-semibold cursor-pointer"
                      >
                        <option value="" disabled>Select a reason...</option>
                        {surveyReasons.map((r, idx) => (
                          <option key={idx} value={r}>{r}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">Any additional feedback? (Optional)</label>
                      <textarea
                        value={withdrawFeedback}
                        onChange={(e) => setWithdrawFeedback(e.target.value)}
                        placeholder="Tell us how we can improve..."
                        rows={3}
                        className="w-full border border-slate-205 rounded-xl px-4 py-2.5 text-xs text-slate-800 bg-white outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 font-semibold resize-none"
                      />
                    </div>

                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowWithdrawModal(false)}
                        className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={!withdrawReason}
                        onClick={() => setWithdrawStep(2)}
                        className="flex-1 rounded-xl bg-red-500 hover:bg-red-600 text-white border-none py-2.5 text-xs font-bold shadow-sm transition disabled:opacity-50 cursor-pointer"
                      >
                        Continue
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="space-y-1 text-left">
                      <h3 className="text-base font-bold text-slate-950 text-center">Confirm Account Deletion</h3>
                      <p className="text-[11px] font-semibold text-slate-500 leading-relaxed text-center">
                        Are you absolutely sure? This will permanently delete your profile, credentials, learning history, and courses.
                      </p>
                    </div>

                    {withdrawError && (
                      <div className="p-3 rounded-lg text-xs font-semibold bg-red-50 text-red-700 border border-red-200 text-left">
                        {withdrawError}
                      </div>
                    )}

                    <form onSubmit={handleWithdrawAccount} className="space-y-4 pt-2">
                      {/* Acknowledgment Checkbox */}
                      <div className="flex items-start gap-2.5 text-left bg-red-50/50 p-3 rounded-xl border border-red-100">
                        <input
                          type="checkbox"
                          id="acknowledge-delete"
                          checked={deleteAcknowledged}
                          onChange={(e) => setDeleteAcknowledged(e.target.checked)}
                          className="mt-1 border-slate-300 rounded focus:ring-red-500 cursor-pointer"
                        />
                        <label htmlFor="acknowledge-delete" className="text-[11px] font-bold text-red-950 cursor-pointer select-none leading-relaxed">
                          I acknowledge that account deletion is permanent, irreversible, and will delete my courses, profile media, certificates, and user history.
                        </label>
                      </div>

                      {/* Text confirmation */}
                      <div>
                        <label className="block text-xs font-bold text-slate-750 text-left mb-1.5">
                          Type <span className="font-bold text-red-650">DELETE MY ACCOUNT</span> to confirm:
                        </label>
                        <input
                          type="text"
                          required
                          value={withdrawConfirmText}
                          onChange={(e) => setWithdrawConfirmText(e.target.value)}
                          placeholder="DELETE MY ACCOUNT"
                          className="w-full border border-slate-205 rounded-xl px-4 py-2.5 text-xs text-slate-800 bg-white outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 placeholder-slate-350 transition-all font-bold"
                        />
                      </div>

                      {/* Current password (only for local auth) */}
                      {user?.auth_provider === "local" && (
                        <div>
                          <label className="block text-xs font-bold text-slate-755 text-left mb-1.5">Confirm with your Current Password:</label>
                          <input
                            type="password"
                            required
                            value={withdrawPassword}
                            onChange={(e) => setWithdrawPassword(e.target.value)}
                            placeholder="•••••"
                            className="w-full border border-slate-205 rounded-xl px-4 py-2.5 text-xs text-slate-850 bg-white outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 placeholder-slate-350 transition-all"
                          />
                        </div>
                      )}

                      <div className="flex gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setWithdrawStep(1)}
                          className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                        >
                          Back
                        </button>
                        <button
                          type="submit"
                          disabled={
                            submittingWithdraw ||
                            !deleteAcknowledged ||
                            withdrawConfirmText !== "DELETE MY ACCOUNT" ||
                            (user?.auth_provider === "local" && !withdrawPassword)
                          }
                          className="flex-1 rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-red-700 active:bg-red-800 cursor-pointer border-none disabled:opacity-50"
                        >
                          {submittingWithdraw ? "Deleting..." : "Delete Account"}
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        );
      })()}
    </div>
  );
}
