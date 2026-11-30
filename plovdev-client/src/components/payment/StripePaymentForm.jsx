import React, { useState } from "react";
import { 
  useStripe,
  useElements,
  CardElement
} from "@stripe/react-stripe-js";
import axiosClient from "../../api/axiosClient";

export default function StripePaymentForm({ price, clientSecret, onSuccess }) {
  const stripe = useStripe();
  const elements = useElements();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: elements.getElement(CardElement),
        },
      });

      if (result.error) {
        setError(result.error.message);
        setLoading(false);
      } else if (result.paymentIntent && result.paymentIntent.status === "succeeded") {
        setLoading(false);
        const paymentIntentId = result.paymentIntent.id;
        try {
          await axiosClient.get(`/payments/check-status/${paymentIntentId}`);
        } catch (err) {
          console.error("Backend checkout check failed:", err);
        }
        onSuccess(paymentIntentId);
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

  // Modern styling options for CardElement to match dark theme aesthetics
  const cardElementOptions = {
    style: {
      base: {
        color: "#ffffff",
        fontFamily: "Inter, system-ui, -apple-system, sans-serif",
        fontSize: "15px",
        "::placeholder": {
          color: "#94a3b8",
        },
      },
      invalid: {
        color: "#ef4444",
        iconColor: "#ef4444",
      },
    },
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      <div className="bg-[#111827] border border-slate-800 rounded-xl p-4">
        <CardElement options={cardElementOptions} />
      </div>

      <div className="flex justify-between items-center text-xs font-bold text-slate-400 uppercase tracking-wider bg-slate-950/40 border border-slate-800 rounded-xl p-3.5 mt-2">
        <span>Amount to Pay</span>
        <span className="text-sm text-white font-extrabold font-mono">
          ${price.toFixed(2)}
        </span>
      </div>

      {error && (
        <div className="text-red-500 text-sm font-medium">
          {error}
        </div>
      )}

      <button
        disabled={!stripe || !elements || loading}
        className="
          w-full
          h-12
          rounded-xl
          bg-white
          text-black
          font-semibold
          transition
          hover:opacity-90
          disabled:opacity-50
          cursor-pointer
        "
      >
        {loading
          ? "Processing..."
          : `Pay $${price.toFixed(2)}`}
      </button>

      <div className="text-center text-xs text-slate-500">
        Secured by Stripe • SSL Encrypted
      </div>
    </form>
  );
}
