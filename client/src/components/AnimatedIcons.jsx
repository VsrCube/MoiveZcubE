import React from "react";
import {
  AlertCircle as LAlertCircle,
  AlertTriangle as LAlertTriangle,
  Armchair as LArmchair,
  Building2 as LBuilding2,
  CalendarClock as LCalendarClock,
  CreditCard as LCreditCard,
  IndianRupee as LIndianRupee,
  Info as LInfo,
  Key as LKey,
  KeyRound as LKeyRound,
  Lock as LLock,
  MapPin as LMapPin,
  Menu as LMenu,
  MessageSquare as LMessageSquare,
  QrCode as LQrCode,
  Save as LSave,
  SlidersHorizontal as LSlidersHorizontal,
  Smartphone as LSmartphone,
  Star as LStar,
  TrendingUp as LTrendingUp,
  UserPlus as LUserPlus,
  Users as LUsers,
  Wallet as LWallet,
  X as LX,
  XCircle as LXCircle,
  Zap as LZap,
} from "lucide-react";

function svgProps({ size = 18, color = "currentColor", strokeWidth = 1.75, fill = "none", className = "", ...rest }) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill,
    stroke: color,
    strokeWidth,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    className: `ki-svg ${className}`.trim(),
    ...rest,
  };
}

function withKinetic(IconComp, variant = "ki-pop") {
  return function KineticIcon({ size = 18, strokeWidth = 1.75, className = "", ...props }) {
    return (
      <IconComp
        size={size}
        strokeWidth={strokeWidth}
        aria-hidden="true"
        className={`ki-svg ${variant} ${className}`.trim()}
        {...props}
      />
    );
  };
}

export function Home({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-home ${className}` })}>
      <path d="M4 10.5L12 4l8 6.5V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8.5z" />
      <path className="ki-draw" pathLength="24" d="M9.5 15.5c1.3 1.1 3.7 1.1 5 0" />
    </svg>
  );
}

export function Heart({ className = "", fill = "none", ...props }) {
  return (
    <svg {...svgProps({ ...props, fill, className: `ki-heart ${className}` })}>
      <path d="M12 20.4l-1.35-1.23C5.4 14.36 2.5 11.73 2.5 8.5A4.9 4.9 0 0 1 7.5 3.6c1.82 0 3.55.94 4.5 2.4a5.36 5.36 0 0 1 4.5-2.4 4.9 4.9 0 0 1 5 4.9c0 3.23-2.9 5.86-8.15 10.67L12 20.4z" />
    </svg>
  );
}

export function Bell({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-bell ${className}` })}>
      <path className="ki-bell-body" d="M6.2 9.5a5.8 5.8 0 0 1 11.6 0c0 4.6 1.7 6.2 2.4 7H3.8c.7-.8 2.4-2.4 2.4-7z" />
      <path className="ki-bell-clapper" d="M10.2 19.5a1.9 1.9 0 0 0 3.6 0" />
    </svg>
  );
}

export function Clock({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-clock ${className}` })}>
      <circle cx="12" cy="12" r="9" />
      <path className="ki-clock-hand" d="M12 7v5l3.2 2" />
    </svg>
  );
}

export function Compass({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-compass ${className}` })}>
      <circle cx="12" cy="12" r="9" />
      <polygon className="ki-compass-needle" points="15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3 15.8 8.2" />
    </svg>
  );
}

export function Plus({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-plus ${className}` })}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

export function Trash2({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-trash ${className}` })}>
      <g className="ki-trash-lid">
        <path d="M4 7h16" />
        <path d="M9.5 7V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V7" />
      </g>
      <path d="M6.5 7l1 12.2a1.8 1.8 0 0 0 1.8 1.8h5.4a1.8 1.8 0 0 0 1.8-1.8L17.5 7" />
      <line x1="10.2" y1="11" x2="10.2" y2="16.5" />
      <line x1="13.8" y1="11" x2="13.8" y2="16.5" />
    </svg>
  );
}

export function Download({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-download ${className}` })}>
      <path d="M4 16.5v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
      <g className="ki-download-arrow">
        <line x1="12" y1="4" x2="12" y2="15" />
        <polyline points="7.5 10.5 12 15 16.5 10.5" />
      </g>
    </svg>
  );
}

export function SendHorizontal({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-send ${className}` })}>
      <path d="M4 4l16 8-16 8 3.2-8L4 4z" />
      <line x1="7.2" y1="12" x2="14" y2="12" />
    </svg>
  );
}

export function RefreshCw({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-spin-cw ${className}` })}>
      <path d="M20 5v5h-5" />
      <path d="M4 19v-5h5" />
      <path d="M5.6 9A7.5 7.5 0 0 1 18.8 7.5L20 10" />
      <path d="M18.4 15a7.5 7.5 0 0 1-13.2 1.5L4 14" />
    </svg>
  );
}

export function RotateCcw({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-spin-ccw ${className}` })}>
      <path d="M4 5v5h5" />
      <path d="M4.5 10a7.8 7.8 0 1 1 2 7.8" />
    </svg>
  );
}

export function Search({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-search ${className}` })}>
      <circle cx="10.8" cy="10.8" r="6.8" />
      <line x1="15.8" y1="15.8" x2="20.5" y2="20.5" />
    </svg>
  );
}

export function Sparkles({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-sparkle ${className}` })}>
      <path className="ki-spark-main" d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
      <path className="ki-spark-mini" d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" />
    </svg>
  );
}

export function ShieldCheck({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-shield ${className}` })}>
      <path d="M12 3l7.5 3.2v5.3c0 4.8-3.2 8.4-7.5 9.8-4.3-1.4-7.5-5-7.5-9.8V6.2L12 3z" />
      <path className="ki-draw" pathLength="24" d="M9 12.2l2.1 2.1 4.2-4.4" />
    </svg>
  );
}

export function CheckCircle2({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-check-circle ${className}` })}>
      <circle cx="12" cy="12" r="9" />
      <path className="ki-draw" pathLength="24" d="M8.5 12.2l2.4 2.4 4.8-5" />
    </svg>
  );
}

export function Film({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-film ${className}` })}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
      <line x1="7.5" y1="4.5" x2="7.5" y2="19.5" />
      <line x1="16.5" y1="4.5" x2="16.5" y2="19.5" />
      <line x1="3.5" y1="9.5" x2="7.5" y2="9.5" />
      <line x1="3.5" y1="14.5" x2="7.5" y2="14.5" />
      <line x1="16.5" y1="9.5" x2="20.5" y2="9.5" />
      <line x1="16.5" y1="14.5" x2="20.5" y2="14.5" />
    </svg>
  );
}

export function Ticket({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-ticket ${className}` })}>
      <path d="M3.5 9a2.5 2.5 0 0 1 0 6v2.2a1.8 1.8 0 0 0 1.8 1.8h13.4a1.8 1.8 0 0 0 1.8-1.8V15a2.5 2.5 0 0 1 0-6V6.8A1.8 1.8 0 0 0 18.7 5H5.3a1.8 1.8 0 0 0-1.8 1.8V9z" />
      <line className="ki-draw" pathLength="16" x1="14" y1="7.5" x2="14" y2="16.5" strokeDasharray="2 3" />
    </svg>
  );
}

export function LogOut({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-nudge-right ${className}` })}>
      <path d="M9.5 4.5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h3.5" />
      <g className="ki-arrow-slide-right">
        <line x1="10" y1="12" x2="20" y2="12" />
        <polyline points="16 8 20 12 16 16" />
      </g>
    </svg>
  );
}

export function LogIn({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-nudge-right ${className}` })}>
      <path d="M14.5 4.5H18a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3.5" />
      <g className="ki-arrow-slide-right">
        <line x1="4" y1="12" x2="15" y2="12" />
        <polyline points="11 8 15 12 11 16" />
      </g>
    </svg>
  );
}

export function ArrowRight({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-arrow-r ${className}` })}>
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="13 6 19 12 13 18" />
    </svg>
  );
}

export function ArrowLeft({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-arrow-l ${className}` })}>
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="11 6 5 12 11 18" />
    </svg>
  );
}

export function ChevronLeft({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-arrow-l ${className}` })}>
      <polyline points="15 6 9 12 15 18" />
    </svg>
  );
}

export function ChevronRight({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-arrow-r ${className}` })}>
      <polyline points="9 6 15 12 9 18" />
    </svg>
  );
}

export function ChevronDown({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-chevron-down ${className}` })}>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export function User({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-pop ${className}` })}>
      <circle cx="12" cy="8.2" r="3.6" />
      <path d="M5 19.5a7 7 0 0 1 14 0" />
    </svg>
  );
}

export function Calendar({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-pop ${className}` })}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <line x1="8" y1="3" x2="8" y2="6.5" />
      <line x1="16" y1="3" x2="16" y2="6.5" />
      <line x1="3.5" y1="10" x2="20.5" y2="10" />
    </svg>
  );
}

export function Eye({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-pop ${className}` })}>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  );
}

export function EyeOff({ className = "", ...props }) {
  return (
    <svg {...svgProps({ ...props, className: `ki-pop ${className}` })}>
      <path d="M2.5 12s3.5-6 9.5-6c2.2 0 4.1.7 5.7 1.7M21.5 12s-3.5 6-9.5 6c-2.2 0-4.1-.7-5.7-1.7" />
      <line x1="4" y1="4" x2="20" y2="20" />
    </svg>
  );
}

export const AlertCircle = withKinetic(LAlertCircle, "ki-pop");
export const AlertTriangle = withKinetic(LAlertTriangle, "ki-pop");
export const Armchair = withKinetic(LArmchair, "ki-pop");
export const Building2 = withKinetic(LBuilding2, "ki-pop");
export const CalendarClock = withKinetic(LCalendarClock, "ki-pop");
export const CreditCard = withKinetic(LCreditCard, "ki-pop");
export const IndianRupee = withKinetic(LIndianRupee, "ki-pop");
export const Info = withKinetic(LInfo, "ki-pop");
export const Key = withKinetic(LKey, "ki-pop");
export const KeyRound = withKinetic(LKeyRound, "ki-pop");
export const Lock = withKinetic(LLock, "ki-pop");
export const MapPin = withKinetic(LMapPin, "ki-pop");
export const Menu = withKinetic(LMenu, "ki-pop");
export const MessageSquare = withKinetic(LMessageSquare, "ki-pop");
export const QrCode = withKinetic(LQrCode, "ki-pop");
export const Save = withKinetic(LSave, "ki-pop");
export const SlidersHorizontal = withKinetic(LSlidersHorizontal, "ki-pop");
export const Smartphone = withKinetic(LSmartphone, "ki-pop");
export const Star = withKinetic(LStar, "ki-sparkle");
export const TrendingUp = withKinetic(LTrendingUp, "ki-pop");
export const UserPlus = withKinetic(LUserPlus, "ki-pop");
export const Users = withKinetic(LUsers, "ki-pop");
export const Wallet = withKinetic(LWallet, "ki-pop");
export const X = withKinetic(LX, "ki-pop");
export const XCircle = withKinetic(LXCircle, "ki-pop");
export const Zap = withKinetic(LZap, "ki-sparkle");

