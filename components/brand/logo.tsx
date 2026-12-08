import Link from "next/link"
import { cn } from "@/lib/utils"

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      role="img"
      aria-label="Merivo"
      className={cn("size-9 shrink-0", className)}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="merivo-mark" x1="5" y1="5" x2="35" y2="35" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7785FF" />
          <stop offset="1" stopColor="#4F46D8" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="#101426" />
      <path
        d="M8 29V11h5.1L20 19.3 26.9 11H32v18h-5V18.4l-7 8.1-7-8.1V29H8Z"
        fill="url(#merivo-mark)"
      />
      <path d="M20 27.2 27 19v10h-5.2L20 27.2Z" fill="#F7F8FF" />
    </svg>
  )
}

export function Logo({
  href = "/",
  className,
  textClassName,
}: {
  href?: string
  className?: string
  textClassName?: string
}) {
  return (
    <Link
      href={href}
      aria-label="Merivo home"
      className={cn("group flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}
    >
      <LogoMark className="transition-transform duration-200 group-hover:scale-[1.04]" />
      <span className={cn("font-heading text-[1.2rem] font-bold tracking-[-0.045em]", textClassName)}>
        Merivo
      </span>
    </Link>
  )
}
