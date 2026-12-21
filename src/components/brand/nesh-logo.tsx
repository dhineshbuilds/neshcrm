export function NeshIcon({
  size = 32,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-[#4500A0] to-[#7C3AED] ${className}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        width={size}
        height={size}
        fill="none"
        className="h-full w-full"
      >
        <path
          d="M19 44.5V19.5C19 18.6716 19.6716 18 20.5 18H23.2C23.86 18 24.48 18.32 24.86 18.86L39 39.2V19.5C39 18.6716 39.6716 18 40.5 18H43.5C44.3284 18 45 18.6716 45 19.5V44.5C45 45.3284 44.3284 46 43.5 46H40.8C40.14 46 39.52 45.68 39.14 45.14L25 24.8V44.5C25 45.3284 24.3284 46 23.5 46H20.5C19.6716 46 19 45.3284 19 44.5Z"
          fill="white"
        />
        <circle cx="47.5" cy="16.5" r="4.5" fill="#C4B5FD" />
      </svg>
    </span>
  );
}

export function NeshLogo({ size = 28 }: { size?: number }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <NeshIcon size={size} className="shrink-0 shadow-xs rounded-lg" />
      <span className="text-base font-bold tracking-tight text-gray-900">
        Nesh<span className="text-[#4500A0]">CRM</span>
      </span>
    </div>
  );
}
