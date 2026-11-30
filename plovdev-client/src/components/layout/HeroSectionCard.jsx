import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { googleLoginService } from "../../services/Auth.service";
import { useAuth } from "../../hooks/useAuth";
import { Pause, Play } from "lucide-react";

const HeroSectionCard = ({
  Title1,
  Subtitle,
  img,
  bgPosition = "center 48%",
  minHeight = "min-h-[540px] md:min-h-[640px]",
  slides = [],
}) => {
  const { isAuthenticated } = useAuth();
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentSlideIdx, setCurrentSlideIdx] = useState(0);

  useEffect(() => {
    if (!isPlaying || !slides || slides.length === 0) return;
    const interval = setInterval(() => {
      setCurrentSlideIdx((prev) => (prev + 1) % slides.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [isPlaying, slides]);

  // Typewriter logic
  const [currentWordIdx, setCurrentWordIdx] = useState(0);
  const [currentText, setCurrentText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [typingSpeed, setTypingSpeed] = useState(150);

  useEffect(() => {
    const words = ["/potential", "/skills", "/career", "/future", "/success"];
    let timer;
    const handleType = () => {
      const fullWord = words[currentWordIdx];
      if (!isDeleting) {
        setCurrentText(fullWord.substring(0, currentText.length + 1));
        setTypingSpeed(100);
        if (currentText === fullWord) {
          setTypingSpeed(1800);
          setIsDeleting(true);
        }
      } else {
        setCurrentText(fullWord.substring(0, currentText.length - 1));
        setTypingSpeed(50);
        if (currentText === "") {
          setIsDeleting(false);
          setCurrentWordIdx((prev) => (prev + 1) % words.length);
          setTypingSpeed(250);
        }
      }
    };
    timer = setTimeout(handleType, typingSpeed);
    return () => clearTimeout(timer);
  }, [currentText, isDeleting, currentWordIdx, typingSpeed]);

  const accentColor = "#facc15";

  return (
    <>
      <style>{`
        @keyframes cursorBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        .animate-blink {
          animation: cursorBlink 0.8s step-end infinite;
        }
        @keyframes heroFadeIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .hero-content-fade {
          animation: heroFadeIn 0.6s ease-out forwards;
        }
        .hero-content-fade:nth-child(1) { animation-delay: 0.05s; opacity: 0; }
        .hero-content-fade:nth-child(2) { animation-delay: 0.15s; opacity: 0; }
        .hero-content-fade:nth-child(3) { animation-delay: 0.25s; opacity: 0; }
        .hero-content-fade:nth-child(4) { animation-delay: 0.35s; opacity: 0; }
      `}</style>

      <div className={`relative w-full ${minHeight} mt-0 md:mt-6 mb-16 rounded-3xl overflow-hidden select-none animate-entrance`}>

        {/* ── Slideshow background ── */}
        {slides && slides.length > 0 ? (
          slides.map((slide, idx) => (
            <div
              key={slide}
              className="absolute inset-0 transition-opacity duration-1000 ease-in-out pointer-events-none hero-slide-bg"
              style={{
                backgroundImage: `url(${slide})`,
                backgroundSize: "cover",
                backgroundPosition: bgPosition,
                opacity: idx === currentSlideIdx ? 1 : 0,
                zIndex: 0,
              }}
            />
          ))
        ) : (
          <div
            className="absolute inset-0 hero-slide-bg"
            style={{
              backgroundImage: `url(${img})`,
              backgroundSize: "cover",
              backgroundPosition: bgPosition,
              zIndex: 0,
            }}
          />
        )}

        {/* ── Dark overlay — left-heavy gradient for readability ── */}
        <div
          className="absolute inset-0 pointer-events-none hero-overlay-bg"
          style={{
            background: 'linear-gradient(to right, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.62) 38%, rgba(0,0,0,0.18) 70%, rgba(0,0,0,0.04) 100%)',
            zIndex: 1,
          }}
        />

        {/* ── Main content overlaid on image ── */}
        <div className="relative z-10 h-full flex flex-col justify-between p-8 md:p-12 lg:p-14">

          {/* TOP: Title block */}
          <div className="flex flex-col gap-1 max-w-lg">
            <p className="hero-content-fade text-[11px] font-bold tracking-[0.2em] uppercase text-white/50 mb-2">
              PlovDev Platform
            </p>

            <h1 className="hero-content-fade text-4xl md:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-tight font-outfit">
              {Title1 || "Develop your"}
            </h1>

            <div className="hero-content-fade flex items-center min-h-[48px] md:min-h-[56px] lg:min-h-[64px] mt-3 md:mt-4 mb-1 md:mb-2">
              <span
                className="text-4xl md:text-5xl lg:text-6xl font-mono font-bold tracking-wider"
                style={{ color: accentColor }}
              >
                {currentText}
                <span
                  className="animate-blink inline-block ml-1 w-1.5 h-[36px] md:h-[44px] lg:h-[52px] align-middle"
                  style={{ backgroundColor: accentColor }}
                />
              </span>
            </div>

            {/* Subtitle — sits directly below typewriter */}
            <p className="hero-content-fade text-sm md:text-base text-white/65 font-normal leading-relaxed mt-4 mb-6 md:mt-5 md:mb-8 max-w-sm">
              {Subtitle}
            </p>
          </div>

          {/* BOTTOM: Action buttons only */}
          <div className="flex flex-col gap-2.5 max-w-[260px]">
            {!isAuthenticated ? (
              <>
                <button
                  onClick={googleLoginService}
                  className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-slate-100 text-slate-800 font-extrabold py-3 px-4 rounded-xl text-sm border-none cursor-pointer shadow-lg transition duration-200"
                >
                  <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                    <path fill="#EA4335" d="M5.2662 9.7652C6.1995 6.9376 8.854 4.8878 12 4.8878C13.6901 4.8878 15.2188 5.5038 16.402 6.511L19.9234 2.9897C17.8285 1.0425 15.0562 0 12 0C7.3039 0 3.2553 2.694 1.2986 6.6152L5.2662 9.7652Z"/>
                    <path fill="#4285F4" d="M23.4901 12.275C23.4901 11.417 23.4183 10.596 23.275 9.7959H12V14.502H18.4421C18.1622 15.961 17.3177 17.201 16.0792 18.031L20.0074 21.077C22.3023 18.961 23.4901 15.912 23.4901 12.275Z"/>
                    <path fill="#FBBC05" d="M5.2662 14.235C4.9961 13.435 4.841 12.58 4.841 11.685C4.841 10.79 4.9961 9.9352 5.2662 9.1352V5.2661H1.2986C0.4705 6.9582 0 8.8824 0 10.935C0 12.988 0.4705 14.912 1.2986 16.604L5.2662 12.735Z"/>
                    <path fill="#34A853" d="M12 24C15.24 24 17.9621 22.929 19.9234 21.077L16.0074 18.031C14.9174 18.761 13.5622 19.112 12 19.112C8.854 19.112 6.1995 17.062 5.2662 14.235L1.2986 17.385C3.2553 21.306 7.3039 24 12 24Z"/>
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <Link
                  to="/signup"
                  className="w-full font-black py-3 px-4 rounded-xl text-sm text-center transition duration-200 no-underline shadow-md"
                  style={{ backgroundColor: accentColor, color: '#131313' }}
                >
                  Get Started Free
                </Link>

                <Link
                  to="/courses"
                  className="w-full border border-white/25 bg-white/8 hover:bg-white/15 text-white font-bold py-3 px-4 rounded-xl text-sm text-center transition duration-200 no-underline"
                  style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                >
                  Explore Courses
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/mylearning"
                  className="w-full font-black py-3 px-4 rounded-xl text-sm text-center transition duration-200 no-underline shadow-md"
                  style={{ backgroundColor: accentColor, color: '#131313' }}
                >
                  My Dashboard
                </Link>
                <Link
                  to="/courses"
                  className="w-full border border-white/25 hover:bg-white/15 text-white font-bold py-3 px-4 rounded-xl text-sm text-center transition duration-200 no-underline"
                  style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                >
                  Explore Courses
                </Link>
              </>
            )}
          </div>{/* end bottom buttons */}
        </div>

        {/* ── Slide pause/play control ── */}
        {slides && slides.length > 0 && (
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="absolute bottom-5 right-5 z-20 w-8 h-8 rounded-lg bg-white/20 backdrop-blur-md text-white border border-white/20 hover:bg-white/30 hover:scale-105 active:scale-95 transition-all flex items-center justify-center cursor-pointer outline-none"
            aria-label={isPlaying ? "Pause slideshow" : "Play slideshow"}
          >
            {isPlaying ? (
              <Pause className="w-3 h-3 fill-current" />
            ) : (
              <Play className="w-3 h-3 fill-current ml-0.5" />
            )}
          </button>
        )}

        {/* ── Slide indicator dots ── */}
        {slides && slides.length > 1 && (
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentSlideIdx(idx)}
                className="transition-all duration-300 rounded-full cursor-pointer border-none outline-none"
                style={{
                  width: idx === currentSlideIdx ? '20px' : '6px',
                  height: '6px',
                  backgroundColor: idx === currentSlideIdx ? accentColor : 'rgba(255,255,255,0.35)',
                }}
                aria-label={`Slide ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default HeroSectionCard;
