export function LogoIcon({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="VisMatch"
    >
      <circle cx="24" cy="24" r="24" fill="#1A0D38" />
      <path
        d="M24 37.8C23.2 37.2 9 27.2 9 18.8C9 13.6 13.2 9.5 18.2 9.5C21.3 9.5 24 11.2 24 13.2C24 11.2 26.7 9.5 29.8 9.5C34.8 9.5 39 13.6 39 18.8C39 27.2 24.8 37.2 24 37.8Z"
        fill="url(#vmHeart)"
      />
      <circle cx="24" cy="20.5" r="3.6" fill="#0A0A14" />
      <path d="M21.9 23.5L22.8 30.5H25.2L26.1 23.5H21.9Z" fill="#0A0A14" />
      <defs>
        <linearGradient id="vmHeart" x1="9" y1="9.5" x2="39" y2="37.8" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F472B6" />
          <stop offset="0.45" stopColor="#D946EF" />
          <stop offset="1" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
    </svg>
  );
}
