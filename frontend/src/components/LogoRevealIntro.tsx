import React, { useEffect, useRef, useState } from 'react';

interface LogoRevealIntroProps {
  onFinish: () => void;
}

export const LogoRevealIntro: React.FC<LogoRevealIntroProps> = ({ onFinish }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoError, setVideoError] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);

  const completeIntro = () => {
    setIsFadingOut(true);
    setTimeout(() => {
      sessionStorage.setItem('whatif_intro_completed', 'true');
      onFinish();
    }, 600);
  };

  useEffect(() => {
    // Check reduced-motion setting
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      completeIntro();
      return;
    }

    // Fallback timer in case video fails or finishes
    const timer = setTimeout(() => {
      completeIntro();
    }, 4200);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-forest-deep transition-opacity duration-700 ease-in-out ${
        isFadingOut ? 'opacity-0 pointer-events-none scale-105' : 'opacity-100'
      }`}
    >
      {/* Background radial ambient glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-forest/60 via-forest-deep/95 to-forest-deep pointer-events-none" />

      {/* Skip button */}
      <button
        onClick={completeIntro}
        className="absolute top-6 right-6 z-20 px-4 py-1.5 rounded-full border border-sand/30 text-xs font-medium text-sand/80 hover:text-sand hover:border-sand/60 transition-colors backdrop-blur-sm"
      >
        Skip Intro
      </button>

      {/* Main Centered Content */}
      <div className="relative z-10 flex flex-col items-center justify-center px-4">
        {/* If user provides /logo-reveal.mp4, attempt to play */}
        {!videoError && (
          <video
            ref={videoRef}
            src="/logo-reveal.mp4"
            autoPlay
            muted
            playsInline
            onEnded={completeIntro}
            onError={() => setVideoError(true)}
            className="max-w-[420px] max-h-[340px] w-full object-contain rounded-2xl shadow-2xl"
          />
        )}

        {/* Fallback Static/Animated Brand Reveal when video is missing or loading */}
        {videoError && (
          <div className="flex flex-col items-center text-center animate-fade-in">
            {/* Animated Brand Emblem */}
            <div className="relative w-28 h-28 mb-6 flex items-center justify-center">
              {/* Outer pulsing ring */}
              <div className="absolute inset-0 rounded-full border-2 border-accent-green/40 animate-ping opacity-25" />
              <div className="absolute inset-2 rounded-full border border-sand/40 animate-spin [animation-duration:8s]" />
              
              {/* Inner Hexagon / Compass icon */}
              <div className="w-18 h-18 rounded-2xl bg-forest border border-sand/30 shadow-2xl flex items-center justify-center transform rotate-45 transition-transform hover:rotate-90">
                <span className="transform -rotate-45 font-extrabold text-2xl tracking-tighter text-sand">
                  WI
                </span>
              </div>
            </div>

            {/* Brand Title */}
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-sand font-sans">
              WHAT<span className="text-accent-green">IF</span>
            </h1>
            <p className="mt-2 text-xs md:text-sm font-medium tracking-widest text-sand/70 uppercase">
              360° Business Simulator
            </p>

            <div className="mt-6 flex items-center space-x-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-sand/40 animate-pulse" />
              <span className="w-1.5 h-1.5 rounded-full bg-sand/60 animate-pulse [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-accent-green animate-pulse [animation-delay:300ms]" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
