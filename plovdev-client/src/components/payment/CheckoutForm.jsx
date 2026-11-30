import React, { useState } from "react";
import { 
  useStripe,
  useElements,
  PaymentElement 
} from "@stripe/react-stripe-js";
import { Lock, Loader2, AlertCircle } from "lucide-react";

export default function CheckoutForm({ course, clientSecret, onCancel, onSuccess }) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const priceNum = parseFloat(course?.price || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/payment-success`,
        },
        redirect: "if_required",
      });

      if (result.error) {
        setError(result.error.message);
        setLoading(false);
      } else if (result.paymentIntent && result.paymentIntent.status === "succeeded") {
        setLoading(false);
        if (onSuccess) {
          onSuccess(result.paymentIntent.id);
        }
      } else {
        setLoading(false);
        setError("Payment could not be completed successfully.");
      }
    } catch (err) {
      console.error("Stripe payment error:", err);
      setError(err.message || "An unexpected error occurred.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 font-sans text-left">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <PaymentElement options={{ layout: "tabs" }} />
      </div>

      <div className="flex justify-between items-center text-xs font-bold text-slate-500 uppercase tracking-wider bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-3.5 mt-2">
        <span>Amount to Pay</span>
        <span className="text-sm text-slate-800 font-extrabold font-mono">
          ${priceNum.toFixed(2)}
        </span>
      </div>

      {/* Error Notice */}
      {error && (
        <div className="flex gap-2.5 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          <p className="text-[11px] text-red-700 leading-normal font-semibold">{error}</p>
        </div>
      )}

      {/* Actions */}
      <div className="pt-2 no-print flex gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="w-1/3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 px-4 rounded-xl shadow-sm transition-all duration-200 cursor-pointer text-sm"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={!stripe || !elements || loading}
          className="group flex-1 bg-gradient-to-r from-amber-300 to-yellow-300 hover:from-amber-400 hover:to-yellow-400 active:from-amber-500 active:to-yellow-500 text-slate-900 border border-amber-300/80 font-extrabold py-2.5 px-4 rounded-xl shadow-sm transition-all duration-200 cursor-pointer text-sm flex items-center justify-center gap-2 disabled:from-slate-100 disabled:to-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-slate-900" />
              <span>Processing...</span>
            </>
          ) : (
            <>
              <Lock className="w-3.5 h-3.5 text-slate-900" />
              <span>
                Pay ${priceNum.toFixed(2)}
              </span>
            </>
          )}
        </button>
      </div>

      <div className="flex items-center justify-center gap-1.5 text-[9px] text-slate-400 font-semibold uppercase tracking-wider">
        <Lock className="w-3.5 h-3.5 text-amber-500" strokeWidth="2.5" />
        <span>Secured SSL Checkout</span>
      </div>
    </form>
  );
}
