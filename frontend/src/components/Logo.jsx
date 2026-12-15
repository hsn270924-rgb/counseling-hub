export const Logo = ({ size = 32, showWordmark = false, dark = false }) => {
  const textClass = dark ? "text-white" : "text-slate-800";

  return (
    <span className="inline-flex items-center gap-2">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill="#007bff" />
        <path
          d="M16 28c0-7.18 6.72-13 15-13s15 5.82 15 13-6.72 13-15 13c-1.62 0-3.17-.18-4.62-.52L18 46l2.4-6.4C17.28 37.1 16 32.78 16 28Z"
          fill="#ffffff"
        />
        <path
          d="M29.2 27.2c0-1.66 1.2-3 2.8-3 1.6 0 2.8 1.34 2.8 3 0 .9-.36 1.7-.96 2.24L31 32.6l-2.84-3.16c-.6-.54-.96-1.34-.96-2.24Z"
          fill="#007bff"
        />
        <circle cx="44" cy="42" r="10" fill="#20c997" />
        <path
          d="M44 37.8c2.4 2.16 4.6 3.7 4.6 5.6 0 1.28-1.04 2.32-2.32 2.32-.72 0-1.4-.32-1.84-.84-.44.52-1.12.84-1.84.84-1.28 0-2.32-1.04-2.32-2.32 0-1.9 2.2-3.44 4.6-5.6Z"
          fill="#ffffff"
        />
      </svg>
      {showWordmark && (
        <span className={`leading-tight ${textClass}`}>
          <span className="block text-sm font-semibold tracking-wide">Counseling Hub</span>
          {dark && <span className="block text-[10px] text-white/60 uppercase tracking-wider">Admin</span>}
        </span>
      )}
    </span>
  );
};

export default Logo;
