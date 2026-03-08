// AnimatedBots.tsx

export function HeaderBot() {
  return (
    <div className="animate-float drop-shadow-2xl">
      <svg width="60" height="60" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Antenna */}
        <path d="M50 20 L50 8" stroke="url(#gradient1)" strokeWidth="4" strokeLinecap="round"/>
        <circle cx="50" cy="6" r="5" fill="url(#gradient2)">
          <animate attributeName="r" values="5;6;5" dur="2s" repeatCount="indefinite"/>
        </circle>
        {/* Head Body with gradient */}
        <rect x="18" y="25" width="64" height="54" rx="18" fill="url(#gradient3)" stroke="url(#gradient1)" strokeWidth="4"/>
        {/* Inner glow */}
        <rect x="24" y="31" width="52" height="42" rx="14" fill="rgba(99, 102, 241, 0.1)" />
        {/* Screen/Face */}
        <rect x="28" y="36" width="44" height="30" rx="10" fill="rgba(15, 23, 42, 0.8)" />
        {/* Blinking Eyes */}
        <g className="animate-blink">
          <ellipse cx="40" cy="48" rx="5" ry="6" fill="#38bdf8">
            <animate attributeName="opacity" values="1;0.6;1" dur="3s" repeatCount="indefinite"/>
          </ellipse>
          <ellipse cx="60" cy="48" rx="5" ry="6" fill="#38bdf8">
            <animate attributeName="opacity" values="1;0.6;1" dur="3s" repeatCount="indefinite"/>
          </ellipse>
        </g>
        {/* Eye shine */}
        <ellipse cx="38" cy="46" rx="2" ry="2" fill="white" opacity="0.8"/>
        <ellipse cx="58" cy="46" rx="2" ry="2" fill="white" opacity="0.8"/>
        {/* Smile */}
        <path d="M 38 58 Q 50 63 62 58" stroke="#60a5fa" strokeWidth="3" fill="none" strokeLinecap="round"/>
        {/* Cheeks */}
        <circle cx="30" cy="55" r="4" fill="#f87171" opacity="0.5">
          <animate attributeName="opacity" values="0.5;0.7;0.5" dur="2s" repeatCount="indefinite"/>
        </circle>
        <circle cx="70" cy="55" r="4" fill="#f87171" opacity="0.5">
          <animate attributeName="opacity" values="0.5;0.7;0.5" dur="2s" repeatCount="indefinite"/>
        </circle>
        {/* Gradients */}
        <defs>
          <linearGradient id="gradient1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366f1"/>
            <stop offset="100%" stopColor="#8b5cf6"/>
          </linearGradient>
          <linearGradient id="gradient2" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60a5fa"/>
            <stop offset="100%" stopColor="#38bdf8"/>
          </linearGradient>
          <linearGradient id="gradient3" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1e293b"/>
            <stop offset="100%" stopColor="#0f172a"/>
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export function FloatingBot() {
  return (
    <div className="fixed bottom-8 right-8 z-50 animate-float-subtle pointer-events-none hidden sm:block">
      <div className="relative">
        {/* Glow effect */}
        <div className="absolute inset-0 bg-indigo-500/20 rounded-full blur-xl"></div>
        {/* Bot SVG */}
        <svg width="80" height="80" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="relative drop-shadow-2xl">
          {/* Wave hand */}
          <g className="animate-wave" style={{ animationDelay: '3s' }}>
            <ellipse cx="85" cy="35" rx="8" ry="10" fill="url(#gradient3-float)" stroke="url(#gradient1-float)" strokeWidth="2"/>
          </g>
          {/* Body */}
          <rect x="25" y="35" width="50" height="45" rx="14" fill="url(#gradient3-float)" stroke="url(#gradient1-float)" strokeWidth="3"/>
          <rect x="30" y="40" width="40" height="32" rx="10" fill="rgba(15, 23, 42, 0.9)" />
          {/* Eyes */}
          <g className="animate-blink">
            <ellipse cx="42" cy="52" rx="4" ry="5" fill="#38bdf8"/>
            <ellipse cx="58" cy="52" rx="4" ry="5" fill="#38bdf8"/>
          </g>
          <ellipse cx="40" cy="50" rx="1.5" ry="1.5" fill="white" opacity="0.9"/>
          <ellipse cx="56" cy="50" rx="1.5" ry="1.5" fill="white" opacity="0.9"/>
          {/* Smile */}
          <path d="M 40 62 Q 50 67 60 62" stroke="#60a5fa" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
          {/* Antenna */}
          <line x1="50" y1="35" x2="50" y2="25" stroke="url(#gradient1-float)" strokeWidth="3" strokeLinecap="round"/>
          <circle cx="50" cy="23" r="4" fill="#60a5fa">
            <animate attributeName="r" values="4;5;4" dur="2s" repeatCount="indefinite"/>
          </circle>
          <defs>
            <linearGradient id="gradient1-float" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366f1"/>
              <stop offset="100%" stopColor="#8b5cf6"/>
            </linearGradient>
            <linearGradient id="gradient3-float" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1e293b"/>
              <stop offset="100%" stopColor="#0f172a"/>
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  );
}