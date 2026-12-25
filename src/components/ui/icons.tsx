export {
  AlertCircle as IconAlertCircle,
  ArrowLeft as IconArrowLeft,
  ArrowRight as IconArrowRight,
  BookOpen as IconPackages,
  Check as IconCheck,
  CheckCircle2 as IconCheckCircle,
  CircleDashed as IconCircleDashed,
  CircleDot as IconCircleDot,
  Clock as IconHistory,
  CloudOff as IconCloudOff,
  Download as IconDownload,
  Flag as IconFlag,
  LayoutGrid as IconGrid,
  LogOut as IconLogout,
  Pencil as IconEdit,
  Plus as IconPlus,
  RefreshCw as IconRefresh,
  Trash2 as IconTrash,
  Upload as IconUpload,
  User as IconUser,
  X as IconX,
} from "lucide-react";

interface IconProps {
  className?: string;
}

export function LogoMark({ className = "h-8 w-8" }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      className={className}
      aria-hidden="true"
    >
      <rect width="512" height="512" rx="112" fill="#1D4ED8" />
      <rect x="124" y="92" width="264" height="328" rx="28" fill="#FFFFFF" />
      <g fill="none" stroke="#1D4ED8" strokeWidth="14">
        <circle cx="180" cy="172" r="25" />
        <circle cx="180" cy="340" r="25" />
      </g>
      <rect x="222" y="234" width="132" height="44" rx="8" fill="#FFD84D" />
      <circle cx="180" cy="256" r="32" fill="#1D4ED8" />
      <g stroke="#1D4ED8" strokeWidth="22" strokeLinecap="round">
        <path d="M238 172h98M238 256h98M238 340h62" />
      </g>
    </svg>
  );
}

export function IconGoogle({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 01-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0012 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.3a7.18 7.18 0 010-4.6V6.6H1.28a12 12 0 000 10.8l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 001.28 6.6l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
      />
    </svg>
  );
}
