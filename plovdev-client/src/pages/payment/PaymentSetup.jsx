import { useState } from "react";
import { Lock, Check, Upload } from "lucide-react";
import jsQR from "jsqr";

export default function PaymentSetup({ form, setForm, onContinue, onBack, loading }) {
  const [confirmed, setConfirmed] = useState(false);
  const [focused, setFocused] = useState("");
  const [qrError, setQrError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleKhqrFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setQrError("");

      const reader = new FileReader();
      reader.onload = (event) => {
        setForm((prev) => ({
          ...prev,
          khqrPreview: event.target.result,
        }));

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
                setForm((prev) => ({
                  ...prev,
                  khqrFile: file,
                }));
              } else {
                setQrError("Valid QR code detected, but it is not a valid KHQR bank code.");
                setForm((prev) => ({ ...prev, khqrFile: null }));
              }
            } else {
              setQrError("No readable QR code found. Please upload a clear KHQR image.");
              setForm((prev) => ({ ...prev, khqrFile: null }));
            }
          } catch (err) {
            console.error("QR Decoding error:", err);
            setQrError("Error parsing the image. Please try another file.");
            setForm((prev) => ({ ...prev, khqrFile: null }));
          }
        };
        image.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const isAccountNumberValid = (bank, accNum) => {
    if (!accNum) return false;
    const clean = accNum.replace(/\s/g, ""); // remove spaces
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

  const isFormatCorrect = isAccountNumberValid(form.bankName, form.accountNumber);
  const isNameCorrect = isAccountNameValid(form.accountHolder);

  const inputClass = (field) =>
    `w-full px-3.5 py-3 rounded-xl border text-sm text-gray-800 bg-white outline-none transition-all duration-200 ${
      focused === field
        ? "border-yellow-400/60 ring-2 ring-yellow-400/10"
        : "border-gray-200 hover:border-gray-300"
    }`;

  const isQrValid = !qrError && form.khqrFile !== null;
  const isQrPresent = isQrValid || (!form.khqrFile && form.khqrPreview && !qrError);

  const isValid = confirmed && isNameCorrect && form.bankName?.trim() && isFormatCorrect && isQrPresent && !loading;

  return (
    <div
      className="bg-white rounded-3xl shadow-xl w-full max-w-[500px] px-6 pt-7 pb-6"
      style={{ fontFamily: "'DM Sans', 'Nunito', sans-serif" }}
    >
      {/* Header */}
      <h1 className="text-[18px] font-bold text-gray-900 leading-snug">
        Let's set up your payment method
      </h1>
      <p className="text-xs text-gray-500 mt-1 mb-5">
        Your earnings will be sent to this bank account.
      </p>

      {/* Account Holder Name */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-gray-500 mb-1.5 ml-0.5">
          Account Holder Name
        </label>
        <input
          type="text"
          value={form.accountHolder}
          onChange={handleChange("accountHolder")}
          onFocus={() => setFocused("accountHolder")}
          onBlur={() => setFocused("")}
          placeholder="Full name"
          disabled={loading}
          className={`${inputClass("accountHolder")} ${
            form.accountHolder && !isNameCorrect ? "border-red-400 focus:border-red-400 focus:ring-red-100" : ""
          }`}
        />
        {form.accountHolder && !isNameCorrect && (
          <p className="text-[10px] text-red-500 mt-1.5 mb-2 ml-0.5 font-semibold">
            Account name must be at least 3 characters and contain only letters and numbers.
          </p>
        )}
        {submitted && !form.accountHolder && (
          <p className="text-[10px] text-red-500 mt-1.5 mb-2 ml-0.5 font-semibold">
            Account holder name is required.
          </p>
        )}
      </div>

      {/* Bank Name + Account Number */}
      <div className="mb-4 flex gap-3">
        <div className="flex-1">
          <label className="block text-xs font-medium text-gray-500 mb-1.5 ml-0.5">
            Bank Name
          </label>
          <select
            value={form.bankName}
            onChange={handleChange("bankName")}
            disabled={loading}
            className="w-full px-3.5 py-3 rounded-xl border text-sm text-gray-800 bg-white outline-none transition-all duration-200 border-gray-200 hover:border-gray-300 focus:border-yellow-400/60 focus:ring-2 focus:ring-yellow-400/10 cursor-pointer animate-none"
          >
            <option value="ABA">ABA Bank</option>
            <option value="ACLEDA">ACLEDA Bank</option>
            <option value="Wing">Wing Bank</option>
            <option value="Canadia">Canadia Bank</option>
            <option value="Sathapana">Sathapana Bank</option>
            <option value="CPBank">CPBank</option>
            <option value="J Trust Royal">J Trust Royal Bank</option>
          </select>
        </div>
        <div className="flex-1">
          <label className="block text-xs font-medium text-gray-500 mb-1.5 ml-0.5">
            Account Number
          </label>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={form.accountNumber}
            onChange={(e) => {
              const digitsOnly = e.target.value.replace(/\D/g, "");
              setForm((prev) => ({ ...prev, accountNumber: digitsOnly }));
            }}
            onFocus={() => setFocused("accountNumber")}
            onBlur={() => setFocused("")}
            disabled={loading}
            placeholder={
              form.bankName === "ABA" || form.bankName === "Sathapana"
                ? "9 digits"
                : form.bankName === "ACLEDA"
                ? "16 digits"
                : form.bankName === "Canadia"
                ? "12 digits"
                : form.bankName === "CPBank" || form.bankName === "J Trust Royal"
                ? "10 digits"
                : form.bankName === "Wing"
                ? "9 or 10 digits"
                : "Account number"
            }
            className={`${inputClass("accountNumber")} ${
              form.accountNumber && !isFormatCorrect ? "border-red-400 focus:border-red-400 focus:ring-red-100" : ""
            }`}
          />
        </div>
      </div>

      {form.accountNumber && !isFormatCorrect && (
        <p className="text-[10px] text-red-500 mt-1 mb-2 ml-0.5">
          {form.bankName === "ABA" || form.bankName === "Sathapana"
            ? `${form.bankName} Bank account number must be exactly 9 digits.`
            : form.bankName === "ACLEDA"
            ? "ACLEDA Bank account number must be exactly 16 digits."
            : form.bankName === "Canadia"
            ? "Canadia Bank account number must be exactly 12 digits."
            : form.bankName === "CPBank" || form.bankName === "J Trust Royal"
            ? `${form.bankName} Bank account number must be exactly 10 digits.`
            : form.bankName === "Wing"
            ? "Wing Bank account number must be 9 or 10 digits."
            : "Invalid account number format."}
        </p>
      )}

      {/* KHQR Upload */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-gray-500 mb-1.5 ml-0.5">
          KHQR Code Image
        </label>
        <label className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center gap-2 bg-yellow-400/5 cursor-pointer hover:bg-slate-50 transition-colors w-full ${loading ? "opacity-60 cursor-not-allowed" : ""} ${
          submitted && !isQrPresent ? "border-red-400 hover:border-red-400" : "border-gray-200 hover:border-yellow-400"
        }`}>
          <input
            type="file"
            accept="image/*"
            onChange={handleKhqrFileChange}
            disabled={loading}
            className="hidden"
          />
          {form.khqrPreview ? (
            <div className="relative w-60 h-72 border border-gray-200 rounded-xl overflow-hidden bg-white flex items-center justify-center p-2 shadow-sm">
              <img src={form.khqrPreview} alt="KHQR Preview" className="max-w-full max-h-full object-contain rounded-lg" />
            </div>
          ) : (
            <div className="flex flex-col items-center py-2">
              <Upload className="w-5 h-5 text-gray-400 mb-1" />
              <span className="text-xs font-semibold text-gray-600">Click to upload your KHQR image</span>
              <span className="text-[10px] text-gray-450 mt-0.5">PNG, JPG or WEBP up to 5MB</span>
            </div>
          )}
        </label>
      </div>
      {qrError && (
        <p className="text-[10px] text-red-500 mt-1 mb-3 ml-0.5">
          {qrError}
        </p>
      )}
      {submitted && !isQrPresent && !qrError && (
        <p className="text-[10px] text-red-500 mt-1 mb-3 ml-0.5 font-semibold">
          Please upload a valid KHQR image.
        </p>
      )}

      {/* Security Notice */}
      <div className="flex gap-3 bg-yellow-400/5 border border-yellow-400/10 rounded-xl px-4 py-3 mb-5">
        <Lock className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Your bank information is encrypted and secure.
          We never store your full bank details.
        </p>
      </div>

      {/* Confirmation Checkbox */}
      <label className="flex items-center gap-3 cursor-pointer mb-6 select-none">
        <button
          type="button"
          onClick={() => !loading && setConfirmed((v) => !v)}
          disabled={loading}
          className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 border-2 transition-all duration-200 ${
            confirmed
              ? "bg-yellow-400 border-yellow-400"
              : "bg-white border-gray-300 hover:border-yellow-400"
          }`}
        >
          {confirmed && <Check className="w-3 h-3 text-white" />}
        </button>
        <span className="text-sm text-gray-700">
          I confirm this payment method is correct
        </span>
      </label>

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
          onClick={() => {
            setSubmitted(true);
            if (isValid) onContinue();
          }}
          disabled={loading}
          className={`flex-1 py-3.5 rounded-2xl text-sm font-bold transition-all duration-200 shadow-md ${
            isValid && !loading
              ? "bg-yellow-400 hover:bg-yellow-500 text-slate-955 shadow-yellow-100 hover:scale-[1.02] cursor-pointer"
              : "bg-gray-200 text-gray-400 cursor-not-allowed shadow-none"
          }`}
        >
          {loading ? "Saving..." : "Continue"}
        </button>
      </div>
    </div>
  );
}
