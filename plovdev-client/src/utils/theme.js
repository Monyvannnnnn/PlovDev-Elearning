export const getDarkThemeCSS = () => {
  return `
    /* ===================================================
       GRADIENT & GLOW KILL-SWITCH — must be first
       =================================================== */

    /* Strip background-image and gradient text from everything except actual images / overlays */
    *:not(.hero-slide-bg):not(.hero-overlay-bg):not([style*="url("]):not(html):not(body),
    *::before:not(.hero-slide-bg):not(.hero-overlay-bg):not([style*="url("]):not(html):not(body),
    *::after:not(.hero-slide-bg):not(.hero-overlay-bg):not([style*="url("]):not(html):not(body) {
      background-image: none !important;
      -webkit-background-clip: unset !important;
      background-clip: unset !important;
      -webkit-text-fill-color: unset !important;
    }

    body {
      background-image: radial-gradient(circle at 10% 20%, rgba(250, 204, 21, 0.04) 0%, transparent 40%),
                        radial-gradient(circle at 90% 80%, rgba(250, 204, 21, 0.03) 0%, transparent 45%) !important;
      background-attachment: fixed !important;
    }

    /* Kill Tailwind gradient utility classes, exempting background images/overlays */
    [class*="bg-gradient-"]:not(.hero-slide-bg):not(.hero-overlay-bg):not([style*="url("]),
    [class*="from-"][class*="to-"]:not(.hero-slide-bg):not(.hero-overlay-bg):not([style*="url("]),
    [style*="gradient"]:not(.hero-slide-bg):not(.hero-overlay-bg):not([style*="url("]),
    [style*="linear-gradient"]:not(.hero-slide-bg):not(.hero-overlay-bg):not([style*="url("]),
    [style*="radial-gradient"]:not(.hero-slide-bg):not(.hero-overlay-bg):not([style*="url("]),
    [style*="conic-gradient"]:not(.hero-slide-bg):not(.hero-overlay-bg):not([style*="url("]) {
      background-image: none !important;
      background: unset !important;
    }

    /* Hide blur/glow ambient orbs (the big blurry circles used as fake ambient light) */
    .blur-\\[100px\\],
    .blur-\\[90px\\],
    .blur-\\[80px\\],
    .blur-\\[120px\\],
    .blur-\\[60px\\] {
      display: none !important;
    }

    /* Neutralize translucent yellow / amber tinted backgrounds used as glow overlays */
    .bg-yellow-500\\/5,  .bg-yellow-500\\/10, .bg-yellow-500\\/15,
    .bg-yellow-400\\/10, .bg-yellow-400\\/5,
    .bg-amber-500\\/5,  .bg-amber-500\\/10, .bg-amber-500\\/15,
    .bg-blue-500\\/10,  .bg-blue-500\\/5 {
      background-color: transparent !important;
    }


    /* ===================================================
       PAGE BACKGROUND — Cursed Black #131313
       =================================================== */
    html, body, #root, main,
    .bg-gray-100, .bg-slate-900, .bg-slate-955, .bg-slate-950, .min-h-screen {
      background-color: #131313 !important;
    }

    /* Payment modal backdrop */
    .payment-modal-backdrop {
      background: rgba(0, 0, 0, 0.65) !important;
      backdrop-filter: blur(12px) !important;
      -webkit-backdrop-filter: blur(12px) !important;
    }
    .payment-modal-backdrop * {
      background-image: none !important;
    }

    /* Alternating section background - slightly lighter charcoal */
    .bg-gray-50\\/30 {
      background-color: #181817 !important;
    }


    /* ===================================================
       CARD / SURFACE — Nero #262625
       =================================================== */
     .bg-white, .bg-gray-50, .bg-amber-100, .bg-slate-100,
     .admin-welcome-banner, select option,
     nav.fixed, nav div.absolute.right-0, nav div.absolute.top-full,
     nav div.absolute.top-full .bg-slate-50,
     .bg-card, .bg-surface, .bg-gray-100\\/50, .bg-white\\/50,
     .bg-white\\/95, .bg-white\\/70, .bg-white\\/60, .bg-white\\/80,
     .bg-white\\/14, .bg-white\\/22, .total-card-container {
       background-color: #262625 !important;
     }
     /* Inner card surfaces — slightly lighter for visual separation */
     .bg-slate-50,
     .bg-slate-50\\/70,
     .bg-slate-50\\/50,
     .bg-slate-50\\/30,
     .bg-slate-50\\/20 {
       background-color: #2e2e2d !important;
     }
     /* Yellow-tinted backgrounds for selected items (lesson/quiz row) */
     .bg-yellow-50 {
       background-color: rgba(250, 204, 21, 0.08) !important;
     }
     .bg-yellow-100 {
       background-color: #262625 !important;
     }
     .bg-yellow-50\\/50 {
       background-color: rgba(250, 204, 21, 0.04) !important;
     }
     /* Status tinted backgrounds (notification icons, badges) */
     .bg-red-50, .bg-rose-50 {
       background-color: rgba(252, 165, 165, 0.1) !important;
     }
     /* Amber / yellow subtle containers */
     .bg-amber-50,
     .bg-amber-400\\/10 {
       background-color: rgba(250, 204, 21, 0.08) !important;
     }


    /* ===================================================
       BORDERS — Private Black #4b4a48
       =================================================== */
      .border, .border-b, .border-t, .border-l, .border-r,
      tr, td, th,
      .divide-y > * + *, .divide-x > * + *,
      [class*="border-"], [class*="divide-"] > * + *,
      .border-slate-200, .border-slate-100, .border-slate-200\\/80,
      .border-gray-200, .border-gray-100, hr,
      .border-white\\/35, .border-white\\/40, .border-white\\/45,
      .border-amber-300\\/80, .border-slate-100\\/85 {
        border-color: #4b4a48 !important;
      }
     /* Keep accent-colored borders yellow/green in dark mode */
     .border-yellow-200, .border-yellow-300, .border-yellow-400, .border-yellow-500, .border-yellow-600,
     .border-amber-200, .border-amber-300, .border-amber-400, .border-amber-500, .border-amber-600,
     [class*="border-yellow-"], [class*="border-amber-"] {
       border-color: #facc15 !important;
     }
     .border-green-200, .border-emerald-200 {
       border-color: #34d399 !important;
     }


    /* ===================================================
       PRIMARY ACCENT — Vibrant Yellow #facc15
       Only SOLID background buttons/elements (NOT tinted overlays)
       =================================================== */
    .bg-yellow-400, .bg-yellow-500, .bg-yellow-600, .bg-yellow-700,
    .bg-amber-400, .bg-amber-500, .bg-amber-600, .bg-amber-700,
    button.bg-yellow-400, button.bg-amber-400, button.bg-yellow-500, button.bg-amber-500,
    button.bg-yellow-600, button.bg-amber-600, button.bg-yellow-700, button.bg-amber-700,
    .bg-teal-500, .bg-teal-600, .bg-teal-700,
    .admin-setting-action-button {
      background-color: #facc15 !important;
      border-color: #facc15 !important;
      color: #131313 !important;
    }

    /* Fix gradient amber-to-yellow buttons (kill-switch strips their gradient) */
    button[class*="from-amber-"], button[class*="to-yellow-"], button[class*="from-yellow-"],
    button[class*="bg-gradient-"][class*="from-amber-"], button[class*="bg-gradient-"][class*="from-yellow-"] {
      background: #facc15 !important;
      border-color: #facc15 !important;
      color: #131313 !important;
    }
    button[class*="from-amber-"] *, button[class*="to-yellow-"] *, button[class*="from-yellow-"] *,
    button[class*="bg-gradient-"][class*="from-amber-"] *,
    button[class*="bg-gradient-"][class*="from-yellow-"] * {
      color: #131313 !important;
    }
    button[class*="from-amber-"]:hover, button[class*="to-yellow-"]:hover,
    button[class*="bg-gradient-"][class*="from-amber-"]:hover {
      opacity: 0.9 !important;
    }
    button[class*="from-amber-"] svg, button[class*="to-yellow-"] svg {
      color: #131313 !important;
    }

    /* Text inside solid accent buttons stays dark */
    .bg-yellow-400 *, .bg-yellow-500 *, .bg-amber-400 *, .bg-amber-500 *,
    button.bg-yellow-400 *, button.bg-amber-400 *,
    button.bg-yellow-500 *, button.bg-amber-500 * {
      color: #131313 !important;
    }

    .bg-yellow-400:hover, .bg-yellow-500:hover, .bg-amber-400:hover, .bg-amber-500:hover,
    button.bg-yellow-400:hover, button.bg-amber-400:hover,
    button.bg-yellow-500:hover, button.bg-amber-500:hover,
    .admin-setting-action-button:hover {
      background-color: #facc15 !important;
      color: #131313 !important;
      opacity: 0.9 !important;
      border-color: #facc15 !important;
    }

    /* ===================================================
       SUBTLE YELLOW ELEMENTS — outlined style in dark mode
       (badges, ghost buttons with bg-yellow-500/5 or /10)
       =================================================== */
    .homepage-badge,
    .browse-courses-btn {
      background-color: transparent !important;
      border-color: #facc15 !important;
      color: #facc15 !important;
    }
    .browse-courses-btn:hover {
      background-color: rgba(250, 204, 21, 0.08) !important;
    }
    .browse-courses-btn svg {
      color: #facc15 !important;
    }


    /* ===================================================
       ACTIVE STATES
       =================================================== */
    .admin-sidebar-list a.text-teal-500,
    nav:not(.global-navbar) a.text-teal-500,
    .group.active, nav:not(.global-navbar) a.active, .active,
    .bg-teal-500\\/10 {
      background-color: #131313 !important;
      color: #facc15 !important;
    }

    .bg-teal-500 {
      background-color: #facc15 !important;
    }
    .text-teal-500 span, .text-teal-500 svg {
      color: #facc15 !important;
    }


    /* ===================================================
       INPUTS
       =================================================== */
    input, textarea, select,
    input[class*="bg-"], textarea[class*="bg-"], select[class*="bg-"] {
      background-color: #131313 !important;
      border-color: #4b4a48 !important;
      color: #ffffff !important;
    }
    input:focus, textarea:focus, select:focus {
      border-color: #facc15 !important;
      outline: none !important;
    }


    /* ===================================================
       TYPOGRAPHY
       =================================================== */
    /* Primary — White */
    h1, h2, h3, h4, h5, h6, th, strong,
    .font-bold, .font-semibold, .font-extrabold, .font-black,
    .text-slate-900, .text-slate-800, .text-slate-950,
    .text-gray-900, .text-gray-800, .text-black, .text-white,
    h1 *, h2 *, h3 *, h4 *, h5 *, h6 *,
    .stat-number {
      color: #ffffff !important;
    }

    /* Secondary — Rainy Grey */
     p, label, td, li, dt, dd,
     .text-slate-700, .text-slate-650, .text-slate-655, .text-slate-600,
     .text-slate-500, .text-slate-505, .text-slate-705,
    .text-gray-700, .text-gray-600, .text-gray-500 {
      color: #a4a4a4 !important;
    }

    /* Muted — Steel Wool */
    small, .text-slate-400, .text-slate-450, .text-slate-455,
    .text-gray-400, .text-slate-300, .text-gray-300,
    input::placeholder, textarea::placeholder {
      color: #777674 !important;
    }

    /* Straw Yellow accent text */
    .text-yellow-400, .text-yellow-500, .text-yellow-600, .text-yellow-700,
    .text-yellow-750, .text-yellow-805,
    .text-amber-400, .text-amber-500, .text-amber-600 {
      color: #facc15 !important;
    }

    /* Yellow near-black text (e.g. text-yellow-955) → white in dark mode */
    .text-yellow-800, .text-yellow-900, .text-yellow-950, .text-yellow-955 {
      color: #ffffff !important;
    }


    /* ===================================================
       ICONS
       =================================================== */
     svg.lucide {
       color: #a4a4a4;
       stroke: currentColor !important;
       fill: none !important;
     }
     svg:not(.lucide) {
       color: #a4a4a4 !important;
       fill: currentColor !important;
     }
 
     /* Icons inside accent elements stay dark */
     .bg-yellow-400 svg, .bg-amber-400 svg, .bg-yellow-500 svg,
     button.bg-yellow-400 svg, button.bg-amber-400 svg {
       color: #131313 !important;
       fill: #131313 !important;
     }

     /* Lucide icons with explicit color classes */
     svg.lucide.text-white {
       color: #ffffff !important;
     }
      svg.text-amber-400,
      svg.text-amber-500,
      svg.text-amber-600,
      svg.text-yellow-400,
      svg.text-yellow-500,
      svg.text-yellow-600,
      svg:not(.lucide).text-amber-400,
      svg:not(.lucide).text-amber-500,
      svg:not(.lucide).text-amber-600,
      svg:not(.lucide).text-yellow-400,
      svg:not(.lucide).text-yellow-500,
      svg:not(.lucide).text-yellow-600,
      svg.lucide.text-amber-400,
      svg.lucide.text-amber-500,
      svg.lucide.text-amber-600,
      svg.lucide.text-yellow-400,
      svg.lucide.text-yellow-500,
      svg.lucide.text-yellow-600 {
        color: #facc15 !important;
      }
      svg.lucide.fill-amber-500,
      svg.lucide.fill-yellow-400,
      svg.lucide.fill-current {
        fill: currentColor !important;
      }

      /* Icons inside amber-500 / amber-50 badge containers override text color for contrast */
      .bg-amber-500 svg.lucide,
      .bg-amber-550 svg.lucide,
      .bg-amber-50 svg.lucide {
        color: #131313 !important;
      }

      /* Red SVGs (e.g. Favorite hearts) */
      svg.text-red-500,
      svg.text-red-600,
      svg.text-rose-500,
      svg.text-rose-600,
      svg:not(.lucide).text-red-500,
      svg:not(.lucide).text-red-600 {
        color: #ef4444 !important;
        fill: currentColor !important;
      }


    /* ===================================================
       NAVBAR
       =================================================== */
    nav .text-slate-900, nav span.text-slate-900, nav .text-slate-800 {
      color: #ffffff !important;
    }
    nav .text-slate-455, nav span.text-slate-455 {
      color: #777674 !important;
    }
    nav .text-yellow-400, nav span.text-yellow-400,
    nav .text-yellow-500, nav span.text-yellow-500 {
      color: #facc15 !important;
    }

    /* Navbar search form */
    nav form {
      background-color: #131313 !important;
      border-color: #4b4a48 !important;
    }
    nav form:focus-within { border-color: #facc15 !important; }
    nav form input { color: #ffffff !important; }
    nav form input::placeholder { color: #777674 !important; }
    nav form svg { color: #a4a4a4 !important; }
    nav form:focus-within svg { color: #facc15 !important; }

    /* Nav link hover/active */
    nav li a span span { color: #a4a4a4 !important; }
    nav li a:hover span span,
    nav li a.text-yellow-500 span span,
    nav li a span span.text-yellow-400 { color: #facc15 !important; }
    nav a:hover svg, nav a.active svg,
    nav li a:hover svg, nav li a.active svg { color: #facc15 !important; }

    /* Mobile drawer & Navbar dropdowns */
    nav div.absolute.top-full a span span,
    nav div.absolute.right-0 a, nav div.absolute.right-0 button,
    nav div.absolute.left-0 a, nav div.absolute.left-0 button {
      color: #a4a4a4 !important;
    }
    nav div.absolute.top-full a.bg-yellow-400\\/10 span span,
    nav div.absolute.right-0 a:hover, nav div.absolute.right-0 button:hover,
    nav div.absolute.right-0 a.bg-slate-50,
    nav div.absolute.left-0 a:hover, nav div.absolute.left-0 button:hover,
    nav div.absolute.left-0 a.bg-slate-50 {
      color: #facc15 !important;
      background-color: #131313 !important;
    }

    /* Profile card in mobile drawer */
    nav div.absolute.top-full .bg-slate-50 {
      background-color: #131313 !important;
      border-color: #4b4a48 !important;
    }
    nav div.absolute.top-full .bg-slate-50 p { color: #ffffff !important; }
    nav div.absolute.top-full .bg-slate-50 .text-yellow-600 { color: #facc15 !important; }


    /* ===================================================
       STATUS BADGES
       =================================================== */
     .text-green-500, .text-green-600, .text-green-700,
    .text-emerald-500, .text-emerald-600, .text-emerald-700 { color: #34d399 !important; }

    .text-red-500, .text-red-600, .text-red-700,
    .text-rose-500, .text-rose-600, .text-red-650 { color: #fca5a5 !important; }

    /* Bright Red highlights (e.g. discount price, alerts) */
    .discount-price-red,
    .text-red-accent {
      color: #ef4444 !important;
    }

    /* "Free" badge and similar green-tinted badges */
    .bg-green-50, .bg-emerald-50 {
      background-color: rgba(52, 211, 153, 0.1) !important;
    }
    .border-green-200, .border-emerald-200 {
      border-color: #34d399 !important;
    }

    span.admin-status-published {
      background-color: rgba(52, 211, 153, 0.1) !important;
      border: 1px solid #34d399 !important;
      color: #34d399 !important;
    }
    span.admin-status-pending {
      background-color: rgba(250, 204, 21, 0.1) !important;
      border: 1px solid #facc15 !important;
      color: #facc15 !important;
    }
    span.admin-status-rejected {
      background-color: rgba(252, 165, 165, 0.1) !important;
      border: 1px solid #fca5a5 !important;
      color: #fca5a5 !important;
    }
    span.admin-status-draft {
      background-color: #262625 !important;
      border: 1px solid #4b4a48 !important;
      color: #a4a4a4 !important;
    }


     /* ===================================================
        MUTED BUTTONS / CANCEL ACTIONS & BUBBLES
        =================================================== */
     .bg-gray-200, .bg-slate-200, .bg-gray-300, .bg-slate-300 {
       background-color: #2e2e2d !important;
       border: 1px solid #4b4a48 !important;
       color: #ffffff !important;
     }
     .bg-gray-200:hover, .bg-slate-200:hover,
     .bg-gray-300:hover, .bg-slate-300:hover {
       background-color: #3a3a39 !important;
     }

     /* Q&A dropdown item hovers */
     .hover\\:bg-slate-100\\/70:hover,
     .hover\\:bg-slate-100\\/80:hover {
       background-color: rgba(255, 255, 255, 0.06) !important;
     }
     .hover\\:bg-slate-200\\/60:hover {
       background-color: rgba(255, 255, 255, 0.08) !important;
     }
     /* Q&A thread item hover and edit banner close btn */
     .hover\\:bg-slate-50:hover {
       background-color: rgba(255, 255, 255, 0.04) !important;
     }

     /* Global table row and pagination hovers */
     .hover\\:bg-slate-55\\/50:hover,
     .hover\\:bg-slate-50\\/50:hover {
       background-color: rgba(255, 255, 255, 0.04) !important;
     }
     .hover\\:bg-slate-100\\/50:hover {
       background-color: rgba(255, 255, 255, 0.06) !important;
     }
     .hover\\:bg-slate-100:hover,
     .hover\\:bg-gray-100:hover,
     .hover\\:bg-slate-200:hover,
     .hover\\:bg-gray-200:hover {
       background-color: rgba(255, 255, 255, 0.05) !important;
     }

    /* Logout / Delete button hover */
    .hover\\:bg-red-50:hover, .hover\\:bg-red-100\\/60:hover {
      background-color: rgba(252, 165, 165, 0.1) !important;
      color: #fca5a5 !important;
    }


    /* ===================================================
       MARQUEE / TECH TICKER — fix white side fades
       =================================================== */
    /* Override the inline-style gradient on marquee fade overlays */
    .marquee-fade-left {
      background: linear-gradient(to right, #131313, transparent) !important;
    }
    .marquee-fade-right {
      background: linear-gradient(to left, #131313, transparent) !important;
    }
    /* ===================================================
       COURSE PAGE CATEGORY PILLS REDESIGN
       =================================================== */
    .category-pill-active {
      background-color: #facc15 !important;
      border-color: transparent !important;
      color: #131313 !important;
      box-shadow: 0 4px 14px rgba(250, 204, 21, 0.25) !important;
    }
    .category-pill-inactive {
      background-color: #262625 !important;
      border-color: #4b4a48 !important;
      color: #a4a4a4 !important;
      box-shadow: none !important;
    }
    .category-pill-inactive:hover {
      background-color: #1e1e1d !important;
      border-color: #facc15 !important;
      color: #ffffff !important;
    }


    /* ===================================================
       CUSTOM SCROLLBAR
       =================================================== */
    * {
      scrollbar-color: #4b4a48 #131313;
    }
    *::-webkit-scrollbar { width: 6px; height: 6px; }
    *::-webkit-scrollbar-track { background: #131313; }
    *::-webkit-scrollbar-thumb { background: #4b4a48; border-radius: 999px; }
    *::-webkit-scrollbar-thumb:hover { background: #facc15; }

    /* Custom dividers */
    .bg-white\\/40 {
      background-color: #4b4a48 !important;
    }

    /* Emerald badge backgrounds */
    .bg-emerald-50\\/40 {
      background-color: rgba(52, 211, 153, 0.1) !important;
    }

    /* Job board & course status orange badges */
    .bg-orange-50 {
      background-color: rgba(249, 115, 22, 0.12) !important;
      border-color: rgba(249, 115, 22, 0.3) !important;
      color: #ff8c3a !important;
    }
    .text-orange-700 {
      color: #ff8c3a !important;
    }

    /* Job board deadline container overrides */
    .bg-red-50\\/60 {
      background-color: rgba(239, 68, 68, 0.1) !important;
      border-color: rgba(239, 68, 68, 0.2) !important;
    }
    .bg-amber-50\\/60 {
      background-color: rgba(245, 158, 11, 0.1) !important;
      border-color: rgba(245, 158, 11, 0.2) !important;
    }

    /* Sidebar link styling overrides */
    nav.lg\\:sticky:not(.global-navbar) a, .lg\\:sticky:not(.global-navbar) a, nav.fixed:not(.global-navbar) a, .fixed:not(.global-navbar) a {
      color: #a4a4a4 !important;
      background-color: transparent !important;
    }
    nav.lg\\:sticky:not(.global-navbar) a.active, .lg\\:sticky:not(.global-navbar) a.active, nav.fixed:not(.global-navbar) a.active, .fixed:not(.global-navbar) a.active {
      color: #facc15 !important;
      background-color: rgba(250, 204, 21, 0.1) !important;
    }
    nav.lg\\:sticky:not(.global-navbar) a:hover, .lg\\:sticky:not(.global-navbar) a:hover, nav.fixed:not(.global-navbar) a:hover, .fixed:not(.global-navbar) a:hover {
      color: #ffffff !important;
      background-color: rgba(255, 255, 255, 0.05) !important;
    }
    /* Prevent font-semibold white color overrides on spans inside navs, exempting the logo */
    nav.lg\\:sticky:not(.global-navbar) a:not(.group\\/logo) span, .lg\\:sticky:not(.global-navbar) a:not(.group\\/logo) span,
    nav.fixed:not(.global-navbar) a:not(.group\\/logo) span, .fixed:not(.global-navbar) a:not(.group\\/logo) span {
      color: inherit !important;
    }

    /* Header/Footer/Sidebar logo color overrides in dark mode */
    .group\\/logo .text-yellow-400 {
      color: #facc15 !important;
    }
    .group\\/logo .text-slate-900,
    .group\\/logo .dark\\:text-white {
      color: #ffffff !important;
    }
    .group\\/logo .text-slate-455,
    .group\\/logo .text-slate-400,
    .group\\/logo .text-slate-500 {
      color: #777674 !important;
    }

    /* Support Chat Floating Button Overrides */
    #support-chat-button {
      background-color: #facc15 !important;
      color: #131313 !important;
      border-color: #facc15 !important;
      opacity: 1 !important;
      display: flex !important;
    }
    #support-chat-button svg {
      color: #131313 !important;
      stroke: #131313 !important;
      fill: none !important;
    }

    /* Force certificate card to always have a white background and original colors in dark mode */
    .certificate-card-area {
      background-color: #ffffff !important;
    }
    .certificate-card-area h1,
    .certificate-card-area h2,
    .certificate-card-area h3,
    .certificate-card-area p,
    .certificate-card-area span,
    .certificate-card-area div {
      text-shadow: none !important;
    }
    .certificate-card-area .text-slate-900,
    .certificate-card-area span.text-slate-900 {
      color: #0f172a !important;
    }
    .certificate-card-area .text-yellow-400,
    .certificate-card-area span.text-yellow-400 {
      color: #fbbf24 !important;
    }
    .certificate-card-area .text-slate-808 {
      color: #1e293b !important;
    }
    .certificate-card-area .text-slate-505 {
      color: #64748b !important;
    }
    .certificate-card-area .text-slate-550 {
      color: #475569 !important;
    }
    .certificate-card-area .text-slate-805 {
      color: #334155 !important;
    }
    .certificate-card-area .text-slate-650 {
      color: #475569 !important;
    }
    .certificate-card-area .text-slate-400 {
      color: #94a3b8 !important;
    }
    .certificate-card-area .text-slate-500 {
      color: #64748b !important;
    }
    .certificate-card-area .text-amber-400 {
      color: #fbbf24 !important;
    }
    .certificate-card-area .text-black,
    .certificate-card-area p.text-black {
      color: #000000 !important;
    }

    svg.dark-white-icon,
    svg.dark-white-icon *,
    .bg-amber-400 svg.dark-white-icon,
    .bg-amber-400 svg.dark-white-icon *,
    .bg-amber-550 svg.dark-white-icon,
    .bg-amber-50 svg.dark-white-icon,
    .bg-amber-50 svg.dark-white-icon * {
      color: #ffffff !important;
      stroke: #ffffff !important;
      fill: none !important;
    }
  `;
};

export const injectAdminDarkMode = (isDark) => {
  if (typeof document === 'undefined') return;
  let styleEl = document.getElementById("global-dark-mode");
  if (isDark) {
    document.documentElement.classList.add('dark');
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "global-dark-mode";
      document.head.appendChild(styleEl);
    }
    styleEl.innerHTML = getDarkThemeCSS();
  } else {
    document.documentElement.classList.remove('dark');
    if (styleEl) {
      styleEl.remove();
    }
  }
};
