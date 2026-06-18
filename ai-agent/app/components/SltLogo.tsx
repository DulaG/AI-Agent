import React from "react";

interface Props {
  className?: string;
  size?: number;
  showText?: boolean;
}

export function SltLogo({ className = "", size = 40, showText = false }: Props) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Icon Part */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 512 512"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-lg"
      >
        <defs>
          <linearGradient id="slt-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#005B9F" />
            <stop offset="100%" stopColor="#00AD53" />
          </linearGradient>
        </defs>
        
        {/* Main Bubble */}
        <path
          d="M256 48C141.1 48 48 131.1 48 233.7c0 45.4 18.2 86.8 48 119.3v86.1c0 8.4 9.1 13.5 16.2 9.1l74.1-46.3c21.8 7.3 45.2 11.3 69.7 11.3 114.9 0 208-83.1 208-185.7S370.9 48 256 48z"
          fill="url(#slt-gradient)"
        />

        {/* Bot Face Circle */}
        <circle cx="280" cy="233" r="100" fill="white" />

        {/* Visor */}
        <rect x="230" y="200" width="100" height="45" rx="22.5" fill="#005B9F" />
        
        {/* Eyes (Happy) */}
        <path d="M255 222c0-5 4-9 9-9s9 4 9 9" stroke="white" strokeWidth="3" strokeLinecap="round" />
        <path d="M305 222c0-5 4-9 9-9s9 4 9 9" stroke="white" strokeWidth="3" strokeLinecap="round" />

        {/* Smile */}
        <path d="M265 260c0 8.3 6.7 15 15 15s15-6.7 15-15" stroke="#005B9F" strokeWidth="4" strokeLinecap="round" />

        {/* Headset Mic */}
        <path d="M210 233v20c0 30 25 55 55 55" stroke="white" strokeWidth="8" strokeLinecap="round" fill="none" />
        <circle cx="270" cy="308" r="12" fill="white" />

        {/* Circuit Lines (Left) */}
        <path d="M140 180h-40M140 230h-60M140 280h-40" stroke="white" strokeWidth="12" strokeLinecap="round" opacity="0.8" />
        <circle cx="85" cy="180" r="8" fill="white" />
        <circle cx="65" cy="230" r="8" fill="white" />
        <circle cx="85" cy="280" r="8" fill="white" />

        {/* Signal Waves (Top Right) */}
        <path d="M380 120c15-15 35-15 50 0M400 100c25-25 60-25 85 0" stroke="white" strokeWidth="12" strokeLinecap="round" opacity="0.9" />
      </svg>

      {/* Text Part (Optional) */}
      {showText && (
        <div className="flex flex-col">
          <span className="text-xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-[#74A5D7] to-[#00AD53]">
            SLT-Mobitel Agent
          </span>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none">
            Smart Telecom Assistant
          </span>
        </div>
      )}
    </div>
  );
}
