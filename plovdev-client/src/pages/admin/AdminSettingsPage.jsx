import React, { useState, useEffect } from 'react'
import { Sun, Moon, Eye, EyeOff, CheckCircle, AlertTriangle, ShieldAlert } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { changePasswordService, withdrawService } from '../../services/Auth.service'
import { injectAdminDarkMode } from '../../utils/theme'
import { useNotification } from '../../context/NotificationContext'

const AdminSettingsPage = () => {
  const { showAlert } = useNotification();
  useEffect(() => {
    const sidebar = document.querySelector("nav > ul.w-\\[250px\\]");
    if (!sidebar) return undefined;

    const key = "admin-mobile-sidebar-scroll-left";
    const saveScroll = () => sessionStorage.setItem(key, String(sidebar.scrollLeft));

    const restoreScroll = () => {
      sidebar.scrollLeft = Number(sessionStorage.getItem(key) || 0);
    };

    requestAnimationFrame(restoreScroll);
    setTimeout(restoreScroll, 50);

    sidebar.addEventListener("scroll", saveScroll, { passive: true });
    sidebar.addEventListener("click", saveScroll, true);

    return () => {
      saveScroll();
      sidebar.removeEventListener("scroll", saveScroll);
      sidebar.removeEventListener("click", saveScroll, true);
    };
  }, []);

  // Appearance State
  const [isDarkMode, setIsDarkMode] = useState(
    localStorage.getItem('admin-dark-mode') === 'true'
  );

  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    localStorage.setItem('admin-dark-mode', String(newMode));
    injectAdminDarkMode(newMode);
  };


  const { user, accessToken, clearSession } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });
  const [submitting, setSubmitting] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawPassword, setWithdrawPassword] = useState("");
  const [withdrawConfirmText, setWithdrawConfirmText] = useState("");
  const [deleteAcknowledged, setDeleteAcknowledged] = useState(false);
  const [withdrawError, setWithdrawError] = useState("");
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const passwordRules = {
    length: newPassword.length >= 8,
    uppercase: /[A-Z]/.test(newPassword),
    lowercase: /[a-z]/.test(newPassword),
    number: /[0-9]/.test(newPassword),
  };
  const isNewPasswordDifferent = newPassword !== "" && newPassword !== currentPassword;
  const isPasswordValid = Object.values(passwordRules).every(Boolean) && isNewPasswordDifferent;

  const handleWithdrawAccount = async (e) => {
    e.preventDefault();
    setWithdrawError("");

    if (!deleteAcknowledged) {
      setWithdrawError("You must acknowledge that account deletion is permanent.");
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
      const data = await withdrawService({ password: withdrawPassword }, accessToken);
      clearSession();
      setShowWithdrawModal(false);
      navigate("/", { replace: true });
      showAlert(data.message || "Account successfully deleted.", "success");
    } catch (err) {
      setWithdrawError(err.message || "Failed to withdraw account. Please check your credentials.");
    } finally {
      setSubmittingWithdraw(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });

    if (!currentPassword || !newPassword || !confirmPassword) {
      setMessage({ type: "error", text: "All password fields are required." });
      return;
    }

    if (!isPasswordValid) {
      setMessage({ type: "error", text: "Your new password does not meet the complexity requirements." });
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage({ type: "error", text: "Passwords do not match." });
      return;
    }

    setSubmitting(true);
    try {
      await changePasswordService({ oldPassword: currentPassword, newPassword }, accessToken);
      setMessage({ type: "success", text: "Password changed successfully! Logging out for security..." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        clearSession();
        navigate("/login");
      }, 2000);
    } catch (err) {
      setMessage({ type: "error", text: err.message || "Failed to change password." });
    } finally {
      setSubmitting(false);
    }
  };




  return (
    <div className="flex flex-col gap-8 pb-12 max-w-4xl mx-auto w-full px-4 sm:px-0">
      <style>{`
        .admin-setting-action-button,
        .admin-setting-action-button:hover,
        .admin-setting-action-button:active,
        .admin-setting-action-button:focus {
          background-color: #facc15 !important;
          color: #0f172a !important;
          border-color: #eab308 !important;
        }
      `}</style>

      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-slate-900">Settings</h1>
        <NavLink
          to="/admin/profile"
          className="bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold py-2.5 px-5 rounded-xl shadow-sm duration-200 text-sm border-none no-underline"
        >
          Back to Profile
        </NavLink>
      </div>

      {/* Appearance Section */}
      <div className="border border-amber-400 rounded-2xl p-5 sm:p-10 w-full bg-white shadow-sm transition-colors duration-300">
        <h2 className="text-2xl font-bold text-gray-900 mb-8">Appearance</h2>
        <div className="flex items-center justify-between p-4 border border-gray-100 rounded-xl bg-gray-50">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${isDarkMode ? "bg-indigo-500/20 text-indigo-400" : "bg-yellow-500/20 text-yellow-500"}`}>
              {isDarkMode ? <Moon size={20} /> : <Sun size={20} />}
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">Dark Mode</p>
              <p className="text-xs text-gray-500">Toggle dark background across all pages</p>
            </div>
          </div>
          <button
            onClick={toggleDarkMode}
            className={`relative w-14 h-7 rounded-full transition-colors duration-300 focus:outline-none shrink-0 ${isDarkMode ? "bg-indigo-600" : "bg-gray-300"}`}
          >
            <div className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform duration-300 transform ${isDarkMode ? "translate-x-7" : "translate-x-0 shadow-sm"}`} />
          </button>
        </div>
        {/* Dangerous Zone (Account Deletion) */}
        <div className="border border-red-400 rounded-2xl p-5 sm:p-8 w-full bg-white shadow-sm transition-colors duration-300 mt-8">
          <h2 className="text-xl font-bold text-red-600 flex items-center gap-2 border-b border-gray-100 pb-3 mb-6">
            <ShieldAlert size={20} /> Dangerous Zone
          </h2>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="space-y-1">
              <p className="text-sm font-bold text-gray-900">Delete Account / Close Membership</p>
              <p className="text-xs text-slate-500 max-w-md leading-relaxed">
                Permanently delete all profile files, enrolled courses, certificates, and user history. This action is irreversible.
              </p>
            </div>
            <button
              type="button"
              onClick={() => { setShowWithdrawModal(true); setWithdrawPassword(""); setWithdrawConfirmText(""); setWithdrawError(""); setDeleteAcknowledged(false); }}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-5 rounded-xl shadow-md hover:shadow-red-500/20 transition text-sm border-none cursor-pointer whitespace-nowrap"
            >
              Delete Account
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Modal: Account Deletion */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setShowWithdrawModal(false)}
          />
          <div className="relative w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-2xl backdrop-blur-xl transition-all duration-300 scale-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-950 text-center">Confirm Account Deletion</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Are you absolutely sure you want to delete your account? This will permanently delete your profile, credentials, active learning files, and courses. This action cannot be undone.
              </p>
            </div>

            {withdrawError && (
              <div className="p-3 rounded-lg text-xs font-semibold bg-red-50 text-red-700 border border-red-200 mt-2">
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
                  className="mt-1 border-gray-300 rounded focus:ring-red-500 cursor-pointer"
                />
                <label htmlFor="acknowledge-delete" className="text-xs font-semibold text-red-950 cursor-pointer select-none leading-relaxed">
                  I acknowledge that account deletion is permanent, irreversible, and will delete all my courses, profile media, certificates, and user history.
                </label>
              </div>

              {/* Text confirmation */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Type <span className="font-bold text-red-600">DELETE MY ACCOUNT</span> to confirm:
                </label>
                <input
                  type="text"
                  required
                  value={withdrawConfirmText}
                  onChange={(e) => setWithdrawConfirmText(e.target.value)}
                  placeholder="DELETE MY ACCOUNT"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 bg-white outline-none focus:ring-2 focus:ring-red-400 placeholder-gray-300 transition-all font-semibold"
                />
              </div>

              {/* Current password for local auth */}
              {user?.auth_provider === "local" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Confirm with your Current Password:</label>
                  <input
                    type="password"
                    required
                    value={withdrawPassword}
                    onChange={(e) => setWithdrawPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 bg-white outline-none focus:ring-2 focus:ring-red-400 placeholder-gray-300 transition-all"
                  />
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWithdrawModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    submittingWithdraw ||
                    !deleteAcknowledged ||
                    withdrawConfirmText !== "DELETE MY ACCOUNT" ||
                    (user?.auth_provider === "local" && !withdrawPassword)
                  }
                  className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-red-700 disabled:opacity-50"
                >
                  {submittingWithdraw ? "Deleting..." : "Delete Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Form */}
      <div className="border border-amber-400 rounded-2xl p-5 sm:p-10 w-full bg-white shadow-sm transition-colors duration-300">
        <h2 className="text-2xl font-bold text-gray-900 mb-8">Change Password</h2>

        <form onSubmit={handlePasswordChange} className="flex flex-col gap-5">
          {message.text && (
            <div className={`p-4 rounded-xl text-sm font-semibold border ${message.type === "success" ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-red-50 text-red-800 border-red-200"}`}>
              {message.text}
            </div>
          )}

          {/* Password Guidelines panel */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <p className="text-xs font-bold text-slate-700">New Password Requirements:</p>
            <ul className="text-[11px] font-semibold text-slate-500 space-y-1.5 list-none p-0 m-0">
              <li className="flex items-center gap-1.5">
                <CheckCircle size={12} className={passwordRules.length ? "text-emerald-500" : "text-slate-350"} />
                At least 8 characters
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle size={12} className={passwordRules.uppercase ? "text-emerald-500" : "text-slate-350"} />
                At least 1 uppercase letter (A-Z)
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle size={12} className={passwordRules.lowercase ? "text-emerald-500" : "text-slate-350"} />
                At least 1 lowercase letter (a-z)
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle size={12} className={passwordRules.number ? "text-emerald-500" : "text-slate-350"} />
                At least 1 numerical digit (0-9)
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle size={12} className={isNewPasswordDifferent ? "text-emerald-500" : "text-slate-350"} />
                Different from current password
              </li>
            </ul>
          </div>

          {/* Current Password */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2">Current Password</label>
            <div className="relative">
              <input
                type={showPasswords.current ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••"
                className="w-full border border-gray-200 rounded-xl pl-4 pr-11 py-3 text-sm text-slate-700 bg-white outline-none focus:ring-2 focus:ring-yellow-400 placeholder-slate-300 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 bg-transparent border-none cursor-pointer"
              >
                {showPasswords.current ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2">New Password</label>
            <div className="relative">
              <input
                type={showPasswords.new ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••"
                className="w-full border border-gray-200 rounded-xl pl-4 pr-11 py-3 text-sm text-slate-700 bg-white outline-none focus:ring-2 focus:ring-yellow-400 placeholder-slate-300 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 bg-transparent border-none cursor-pointer"
              >
                {showPasswords.new ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2">Confirm Password</label>
            <div className="relative">
              <input
                type={showPasswords.confirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••"
                className="w-full border border-gray-200 rounded-xl pl-4 pr-11 py-3 text-sm text-slate-700 bg-white outline-none focus:ring-2 focus:ring-yellow-400 placeholder-slate-300 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 bg-transparent border-none cursor-pointer"
              >
                {showPasswords.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting || !isPasswordValid}
            className="admin-setting-action-button w-full bg-yellow-400 hover:bg-yellow-500 text-black rounded-xl py-3 text-sm font-bold transition-colors mt-2 border-none cursor-pointer disabled:opacity-50"
          >
            {submitting ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>

    </div>
  )
}

export default AdminSettingsPage
