import React, { useState } from "react";
import { useLocation, matchPath } from "react-router-dom";
import { Send } from "lucide-react";

const VALID_PATHS = [
  "/",
  "/courses",
  "/courses/:id",
  "/course/:id/preview",
  "/course/:id/certificate",
  "/aboutus",
  "/jobboard",
  "/login",
  "/signup",
  "/forgotpassword",
  "/otp",
  "/resetpassword",
  "/oauth-callback",
  "/favorites",
  "/myprofile",
  "/mylearning",
  "/403",
  "/admin",
  "/admin/dashboard",
  "/admin/courses",
  "/admin/courses/:id/review",
  "/admin/users",
  "/admin/users/:id",
  "/admin/payments",
  "/admin/payouts",
  "/admin/jobs",
  "/admin/profile",
  "/admin/settings",
  "/admin/notifications",
  "/instructor",
  "/instructor/mycourse",
  "/instructor/student",
  "/instructor/createcourse",
  "/instructor/q&a",
  "/instructor/payment",
  "/instructor/payout",
  "/instructor/setting",
  "/instructor/terms",
  "/recruiter",
  "/recruiter/terms",
  "/recruiter/createjob",
  "/recruiter/jobs",
  "/recruiter/candidates",
  "/payment-success",
  "/checkout",
  "/payment"
];

export default function SupportChat() {
  const [hovered, setHovered] = useState(false);
  const location = useLocation();
  const telegramUrl = "https://t.me/plovdev_jobs_bot"; // Support bot/channel URL

  // Check if current path matches any of the registered routes
  const isValidRoute = VALID_PATHS.some((pathPattern) =>
    matchPath({ path: pathPattern, end: true }, location.pathname)
  );

  // Hide support chat widget inside the Stripe payment page (distraction-free) or on 404 pages
  if (location.pathname === "/payment" || !isValidRoute) {
    return null;
  }

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex items-center gap-2.5">
      {/* Tooltip - Flat & Clean */}
      <div
        className={`px-3 py-1.5 rounded-lg bg-gray-900 text-yellow-400 text-xs font-bold border border-gray-800 transition-all duration-200 transform ${
          hovered ? "opacity-100 translate-x-0 scale-100" : "opacity-0 translate-x-2 scale-95 pointer-events-none"
        }`}
      >
        Chat Support
      </div>

      {/* Floating Action Button - Smaller (h-11 w-11), Flat, Primary Yellow Theme */}
      <a
        id="support-chat-button"
        href={telegramUrl}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative flex h-11 w-11 items-center justify-center rounded-full bg-yellow-400 hover:bg-yellow-500 text-slate-955 border border-yellow-400/20 transition-colors duration-200 cursor-pointer no-underline group"
      >
        {/* Telegram paper plane icon */}
        <Send className="h-5 w-5" />
      </a>
    </div>
  );
}

