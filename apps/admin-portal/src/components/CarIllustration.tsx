/** Hình minh họa xe đơn giản (SVG) dùng cho trang đăng nhập và khung giữ chỗ khi chưa có ảnh. */
export function CarIllustration({ color = '#2563eb', className }: { color?: string; className?: string }) {
  return (
    <svg viewBox="0 0 320 200" className={className} role="img" aria-label="Minh họa xe" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="car-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e2e8f0" />
          <stop offset="1" stopColor="#f8fafc" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#car-bg)" />
      <ellipse cx="160" cy="152" rx="112" ry="10" fill="#0f172a" opacity=".12" />
      <path d="M52 132c0-9 5-16 14-18l22-6 22-26c4-5 10-8 17-8h60c8 0 15 3 20 9l22 25 26 6c10 2 15 9 15 18v6c0 4-3 7-7 7H59c-4 0-7-3-7-7z" fill={color} />
      <path d="M100 106l17-20c3-4 7-5 12-5h58c5 0 9 2 12 5l17 20z" fill="#dbeafe" opacity=".9" />
      <path d="M160 81v25" stroke={color} strokeWidth="3" />
      <circle cx="94" cy="142" r="19" fill="#0f172a" /><circle cx="94" cy="142" r="9" fill="#94a3b8" />
      <circle cx="226" cy="142" r="19" fill="#0f172a" /><circle cx="226" cy="142" r="9" fill="#94a3b8" />
      <rect x="248" y="120" width="16" height="7" rx="3" fill="#fde68a" />
    </svg>
  );
}