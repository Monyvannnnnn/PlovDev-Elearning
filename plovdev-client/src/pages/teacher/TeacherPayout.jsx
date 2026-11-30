import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Star, Download, Upload, X, ChevronDown
} from "lucide-react";
import { getTeacherPayouts, updatePayoutDetails } from "../../services/Course.service";
import { getUserProfileService } from "../../services/Profile.service";
import { useAuth } from "../../hooks/useAuth";
import jsQR from "jsqr";

export default function TeacherPayout() {
  const { accessToken } = useAuth();

  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [savedProfile, setSavedProfile] = useState(null);

  // Stats / Lists
  const [lifetimeEarnings, setLifetimeEarnings] = useState(0);
  const [nextExpectedPayout, setNextExpectedPayout] = useState(0);
  const [payoutHistory, setPayoutHistory] = useState([]);
  const [coursesList, setCoursesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Bank Info States
  const [bankName, setBankName] = useState("ABA");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [khqrUrl, setKhqrUrl] = useState(null);
  const [khqrFile, setKhqrFile] = useState(null);
  const [khqrPreview, setKhqrPreview] = useState(null);
  const [qrError, setQrError] = useState("");

  const isAccountNumberValid = (bank, accNum) => {
    if (!accNum) return false;
    const clean = accNum.replace(/\s/g, "");
    if (bank === "ABA" || bank === "Sathapana") {
      return /^\d{9}$/.test(clean);
    }
    if (bank === "ACLEDA") {
      return /^\d{16}$/.test(clean);
    }
    if (bank === "Wing") {
      return /^\d{9,10}$/.test(clean);
    }
    if (bank === "Canadia") {
      return /^\d{12}$/.test(clean);
    }
    if (bank === "CPBank" || bank === "J Trust Royal") {
      return /^\d{10}$/.test(clean);
    }
    return /^\d{8,18}$/.test(clean);
  };

  const isAccountNameValid = (name) => {
    if (!name) return false;
    const trimmed = name.trim();
    return trimmed.length >= 3 && /^[a-zA-Z0-9\s.]+$/.test(trimmed);
  };

  const handleDownloadReceipt = async (url, payoutId) => {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch file");
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      
      let ext = "pdf";
      try {
        const parts = url.split('.');
        const candidate = parts[parts.length - 1].split('?')[0].toLowerCase();
        if (['pdf', 'png', 'jpg', 'jpeg', 'gif', 'webp'].includes(candidate)) {
          ext = candidate;
        }
      } catch (err) { /* TODO */ }

      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', `payout-receipt-${payoutId || 'file'}.${ext}`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Direct download failed, opening in new tab instead:", error);
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const isFormatCorrect = isAccountNumberValid(bankName, accountNumber);
  const isNameCorrect = isAccountNameValid(accountName);
  const isQrCorrect = (khqrPreview || khqrUrl) && !qrError;
  const isFormValid = isFormatCorrect && isNameCorrect && isQrCorrect;

  const [toastMsg, setToastMsg] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const openEditModal = () => {
    if (savedProfile) {
      setBankName(savedProfile.payoutAccount || "ABA");
      setAccountName(savedProfile.accountName || "");
      setAccountNumber(savedProfile.accountNumber || "");
      setKhqrUrl(savedProfile.khqr_url || null);
    }
    setKhqrFile(null);
    setKhqrPreview(null);
    setQrError("");
    setShowEditModal(true);
  };

  // Fetch Payouts and User Profile Bank Details
  useEffect(() => {
    let isMounted = true;
    const fetchPayoutData = async () => {
      setLoading(true);
      try {
        const [payoutsData, profileData] = await Promise.all([
          getTeacherPayouts(),
          getUserProfileService(accessToken)
        ]);

        if (isMounted) {
          if (payoutsData) {
            setLifetimeEarnings(payoutsData.stats?.lifetimeEarnings || 0);
            setNextExpectedPayout(payoutsData.stats?.nextExpectedPayout || 0);
            setPayoutHistory(payoutsData.payoutHistory || []);
            setCoursesList(payoutsData.courses || []);
          }

          if (profileData && profileData.userProfile) {
            const p = profileData.userProfile;
            setSavedProfile(p);
            setBankName(p.payoutAccount || "ABA");
            setAccountName(p.accountName || "");
            setAccountNumber(p.accountNumber || "");
            setKhqrUrl(p.khqr_url || null);
          }
        }
      } catch (err) {
        console.error("Failed to load payout data:", err);
        if (isMounted) {
          setError("Failed to retrieve payout metrics.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchPayoutData();

    return () => {
      isMounted = false;
    };
  }, [accessToken]);

  // KHQR File Handler
  const handleKhqrFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setQrError("");

      const reader = new FileReader();
      reader.onload = (event) => {
        setKhqrPreview(event.target.result);

        const image = new Image();
        image.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(image, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

          try {
            const qrCode = jsQR(imageData.data, imageData.width, imageData.height);
            if (qrCode) {
              const qrText = qrCode.data;
              const isValidKHQR = qrText.startsWith("000201") && qrText.includes("29");
              if (isValidKHQR) {
                setKhqrFile(file);
              } else {
                setQrError("Valid QR code detected, but it is not a valid KHQR bank code.");
                setKhqrFile(null);
              }
            } else {
              setQrError("No readable QR code found. Please upload a clear KHQR image.");
              setKhqrFile(null);
            }
          } catch (err) {
            console.error("QR Decoding error:", err);
            setQrError("Error parsing the image. Please try another file.");
            setKhqrFile(null);
          }
        };
        image.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  // Submit Bank/KHQR edits
  const handleSaveChanges = async () => {
    if (!isFormValid) {
      showToast("Please fix the validation errors before saving.");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("bankName", bankName);
      formData.append("accountName", accountName.trim());
      formData.append("accountNumber", accountNumber.trim());
      if (khqrFile) {
        formData.append("khqr", khqrFile);
      }

      const result = await updatePayoutDetails(formData);
      if (result && result.status === "success") {
        const updated = {
          payoutAccount: result.data.bankName,
          accountName: result.data.accountName,
          accountNumber: result.data.accountNumber,
          khqr_url: result.data.khqrUrl,
        };
        setSavedProfile(updated);
        setBankName(updated.payoutAccount || "ABA");
        setAccountName(updated.accountName || "");
        setAccountNumber(updated.accountNumber || "");
        setKhqrUrl(updated.khqr_url || null);
        setKhqrFile(null);
        setKhqrPreview(null);
        setQrError("");
        setShowEditModal(false);
        showToast("Payment details updated successfully!");
      }
    } catch (err) {
      console.error("Failed to update payout details:", err);
      showToast("Failed to save payout configuration.");
    }
  };

  return (
    <div className="h-full overflow-y-auto instructor-scroll flex flex-col gap-6 pb-6 w-full max-w-full font-sans">

      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner animate-entrance">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-955 dark:text-white tracking-tight font-jakarta">Payout Settings</h1>
          <p className="text-xs text-slate-805 dark:text-slate-350 font-semibold mt-1">Configure your bank deposit details and review payouts history.</p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-650 rounded-xl border border-red-200 text-sm font-semibold">
          {error}
        </div>
      )}

      {toastMsg && (
        <div className="mb-6 p-4 bg-amber-50 text-amber-700 rounded-xl border border-amber-200 text-sm font-semibold">
          {toastMsg}
        </div>
      )}

      {/* Financial Summary panel */}
      <div className="bg-white rounded-2xl shadow-md border border-slate-100 p-6 flex flex-col md:flex-row justify-start gap-12 md:gap-24">
        <div>
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest font-jakarta mb-1">Next Expected Payout</p>
          <p className="text-3xl font-black text-slate-900 leading-none">
            ${loading ? "..." : nextExpectedPayout.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-[10px] text-slate-400 font-semibold mt-1.5 mb-4">Payout processing (60% revenue share)</p>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => setShowHistoryModal(true)}
              className="text-xs font-bold text-cyan-600 hover:text-cyan-800 transition-colors cursor-pointer bg-transparent border-none p-0 outline-none"
            >
              View Payout History
            </button>
            <span className="text-slate-300">|</span>
            <button
              onClick={openEditModal}
              className="text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer bg-transparent border-none p-0 outline-none"
            >
              Edit Payout Details
            </button>
          </div>
        </div>
        <div className="h-px md:h-12 w-full md:w-px bg-slate-100" />
        <div>
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest font-jakarta mb-1">Lifetime Earnings</p>
          <p className="text-3xl font-black text-slate-900 leading-none">
            ${loading ? "..." : lifetimeEarnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      {/* Course Revenue Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden w-full mt-2">
        <div className="overflow-x-auto w-full">
          {loading ? (
            <div className="text-center py-20 text-gray-400 font-medium">
              <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              Loading payout course revenue metrics...
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-4 px-6">Course</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6">Student</th>
                  <th className="py-4 px-6">Revenue</th>
                  <th className="py-4 px-6">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                {coursesList.map((course, index) => (
                  <tr key={course.id || index} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        {course.thumbnailUrl ? (
                          <img src={course.thumbnailUrl} alt={course.title_en} className="w-12 h-9 rounded-md object-cover flex-shrink-0 border border-slate-100" />
                        ) : (
                          <div className="w-12 h-9 bg-amber-400 rounded-md flex-shrink-0" />
                        )}
                        <div>
                          <p className="font-bold text-slate-800 leading-tight">{course.title_en}</p>
                          <span className="text-[10px] text-slate-400 font-normal mt-0.5 inline-block">{course.totalLessons ?? 0} Lessons</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${course.status === "published" ? "bg-green-50 text-green-600 border-green-105" : "bg-yellow-50 text-amber-500 border-yellow-105"}`}>
                        {course.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-800 font-bold">{course.studentCount ?? 0}</td>
                    <td className="py-4 px-6 text-slate-850 font-bold">${(course.revenue ?? 0).toLocaleString()}</td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-1 font-bold">
                        <span className="text-slate-700">{(course.avgRating ?? 0).toFixed(1)}</span>
                        <Star size={11} className="text-amber-400 fill-amber-400" />
                      </div>
                    </td>
                  </tr>
                ))}
                {coursesList.length === 0 && (
                  <tr>
                    <td colSpan="5" className="text-center py-16 text-slate-400">
                      No published courses found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Payment History Modal */}
      {showHistoryModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowHistoryModal(false)} />
          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-4xl overflow-hidden border border-slate-100 flex flex-col max-h-[90vh] animate-entrance">
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-base font-extrabold text-slate-805 tracking-tight font-jakarta">Payout History</h3>
              <button onClick={() => setShowHistoryModal(false)} className="w-8 h-8 rounded-full hover:bg-slate-200/60 transition-colors flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer border-none bg-transparent">
                <X size={18} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50 text-xs font-extrabold uppercase tracking-wider text-slate-900">
                    {["Date", "Billing Period", "Amount (USD)", "Payment Method", "Status", "Receipt"].map((h) => (
                      <th key={h} className="py-3 px-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-900">
                  {payoutHistory.map((row, index) => (
                    <tr key={row.id || index} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-4 text-slate-900">
                        {row.date ? new Date(row.date).toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric' }) : "N/A"}
                      </td>
                      <td className="py-4 px-4 text-slate-900">{row.billingPeriod}</td>
                      <td className="py-4 px-4 text-slate-900 font-bold">${row.amount.toFixed(2)}</td>
                      <td className="py-4 px-4 text-slate-900 uppercase font-semibold">{row.bankName || row.paymentMethod}</td>
                      <td className="py-4 px-4">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${(row.status === "Paid" || row.status === "APPROVED") ? "bg-green-50 text-green-600 border-green-100" : "bg-yellow-50 text-amber-500 border-yellow-105"
                          }`}>
                          {row.status}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        {row.receiptUrl ? (
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              handleDownloadReceipt(row.receiptUrl, row.id);
                            }}
                            className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 font-bold transition-colors cursor-pointer border-none bg-transparent p-1"
                            title="Download Receipt"
                          >
                            <Download size={14} /> Download
                          </button>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {payoutHistory.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center py-12 text-slate-400">
                        No payouts processed yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end px-6 py-4 border-t border-slate-100 bg-slate-50/50">
              <button
                onClick={() => setShowHistoryModal(false)}
                className="py-2.5 px-5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl border-none cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Edit Payment Details Modal */}
      {showEditModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowEditModal(false)} />
          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-4xl overflow-hidden border border-slate-100 flex flex-col max-h-[90vh] animate-entrance">
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-base font-extrabold text-slate-805 tracking-tight font-jakarta">Edit Payout Details</h3>
              <button onClick={() => setShowEditModal(false)} className="w-8 h-8 rounded-full hover:bg-slate-200/60 transition-colors flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer border-none bg-transparent">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {/* Bank Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Bank Name</label>
                <div className="relative">
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-sm text-slate-800 outline-none focus:border-amber-300 focus:ring-2 focus:ring-amber-200/50 transition-all cursor-pointer appearance-none"
                  >
                    <option value="ABA">ABA Bank</option>
                    <option value="ACLEDA">ACLEDA Bank</option>
                    <option value="Wing">Wing Bank</option>
                    <option value="Canadia">Canadia Bank</option>
                    <option value="Sathapana">Sathapana Bank</option>
                    <option value="CPBank">CPBank</option>
                    <option value="J Trust Royal">J Trust Royal Bank</option>
                  </select>
                  <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Account Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Account Name</label>
                <input
                  type="text"
                  placeholder="Full name on the bank account"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className={`w-full bg-slate-50 border rounded-xl py-2.5 px-4 text-sm text-slate-800 placeholder-slate-400 outline-none focus:ring-2 transition-all font-semibold ${accountName && !isNameCorrect
                      ? "border-red-400 focus:border-red-400 focus:ring-red-100"
                      : "border-slate-200 focus:border-amber-300 focus:ring-amber-200/50"
                    }`}
                />
                {accountName && !isNameCorrect && (
                  <p className="text-[10px] text-red-500 mt-1.5 ml-0.5 font-semibold">
                    Account name must be at least 3 characters and contain only letters and numbers.
                  </p>
                )}
              </div>

              {/* Account Number */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Account Number</label>
                <input
                  type="text"
                  placeholder="Enter your account number"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className={`w-full bg-slate-50 border rounded-xl py-2.5 px-4 text-sm text-slate-800 placeholder-slate-400 outline-none focus:ring-2 transition-all font-semibold ${accountNumber && !isFormatCorrect
                      ? "border-red-400 focus:border-red-400 focus:ring-red-100"
                      : "border-slate-200 focus:border-amber-300 focus:ring-amber-200/50"
                    }`}
                />
                {accountNumber && !isFormatCorrect && (
                  <p className="text-[10px] text-red-500 mt-1.5 ml-0.5 font-semibold">
                    {bankName === "ABA" || bankName === "Sathapana"
                      ? `${bankName} Bank account number must be exactly 9 digits.`
                      : bankName === "ACLEDA"
                        ? "ACLEDA Bank account number must be exactly 16 digits."
                        : bankName === "Canadia"
                          ? "Canadia Bank account number must be exactly 12 digits."
                          : bankName === "CPBank" || bankName === "J Trust Royal"
                            ? `${bankName} Bank account number must be exactly 10 digits.`
                            : bankName === "Wing"
                              ? "Wing Bank account number must be 9 or 10 digits."
                              : "Invalid account number format."}
                  </p>
                )}
              </div>

              {/* KHQR Upload */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">KHQR Upload</label>
                <label className="border-2 border-dashed border-slate-200 hover:border-amber-300 rounded-xl p-6 flex flex-col items-center justify-center gap-2 bg-slate-50/50 cursor-pointer hover:bg-slate-50 transition-colors w-full">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleKhqrFileChange}
                    className="hidden"
                  />
                  {khqrPreview || khqrUrl ? (
                    <div className="relative w-64 h-80 border border-slate-200 rounded-xl overflow-hidden bg-white flex items-center justify-center p-2 shadow-sm">
                      <img src={khqrPreview || khqrUrl} alt="KHQR Scan Preview" className="max-w-full max-h-full object-contain rounded-lg" />
                    </div>
                  ) : (
                    <>
                      <Upload size={20} className="text-slate-400" />
                      <p className="text-xs font-bold text-slate-700">Click to upload KHQR image</p>
                      <p className="text-[10px] text-slate-400">PNG, JPG, or WEBP up to 5MB</p>
                    </>
                  )}
                </label>
                {qrError && (
                  <p className="text-xs text-red-500 mt-2 font-semibold">
                    {qrError}
                  </p>
                )}
              </div>
            </div>

            {/* Buttons */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
              <button
                onClick={() => setShowEditModal(false)}
                className="py-2.5 px-4 bg-white hover:bg-slate-100 text-slate-655 font-bold text-xs rounded-xl border border-slate-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveChanges}
                disabled={!isFormValid}
                className={`py-2.5 px-5 font-bold text-xs rounded-xl border-none transition-all duration-200 cursor-pointer shadow-md ${isFormValid
                    ? "bg-slate-900 hover:bg-black text-white shadow-slate-100"
                    : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                  }`}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
