import type { ReactNode, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function Svg({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#1c5fd4" />
      <path fill="#fff" d="M8 7.5h9.2L23 13.2V24a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 8 24V7.5z" />
      <path fill="#c9daf8" d="M17.2 7.5V13H23z" />
      <path stroke="#1c5fd4" strokeWidth="1.4" strokeLinecap="round" d="M11.5 16.5h7M11.5 19.5h7M11.5 22.5h4.5" />
    </svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

export function UploadIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 16V5" />
      <path d="m8 8 4-4 4 4" />
      <path d="M5 16.5V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2.5" />
    </Svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="6" />
      <path d="m16 16 4 4" />
    </Svg>
  );
}

export function BoldIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 5h6.5a3.5 3.5 0 0 1 0 7H7z" />
      <path d="M7 12h7.2a3.6 3.6 0 0 1 0 7.2H7z" />
    </Svg>
  );
}

export function ItalicIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M15 5H9" />
      <path d="M12 5 9 19" />
      <path d="M15 19H8" />
    </Svg>
  );
}

export function UnderlineIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 5v6.5a5 5 0 0 0 10 0V5" />
      <path d="M6 19h12" />
    </Svg>
  );
}

export function ListIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9 7h11M9 12h11M9 17h11" />
      <path d="M5 7h.01M5 12h.01M5 17h.01" />
    </Svg>
  );
}

export function NumberedIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M10 7h10M10 12h10M10 17h10" />
      <path d="M5 8V5.5L4 6.5M4.2 12.2c.3-.8 1.5-.8 1.7.2.2.8-.8 1-1.2 1.6H6M4 16.5h2l-1.8 2H6" />
    </Svg>
  );
}

export function UndoIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8 8H4v4" />
      <path d="M4 12a8 8 0 1 0 2.2-5.6L4 8" />
    </Svg>
  );
}

export function RedoIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M16 8h4v4" />
      <path d="M20 12a8 8 0 1 1-2.2-5.6L20 8" />
    </Svg>
  );
}

export function ShareIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="7" cy="12" r="2.2" />
      <circle cx="16.5" cy="7" r="2.2" />
      <circle cx="16.5" cy="17" r="2.2" />
      <path d="m9 11 5.5-3M9 13l5.5 3" />
    </Svg>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 5v10" />
      <path d="m8 11 4 4 4-4" />
      <path d="M5 19h14" />
    </Svg>
  );
}

export function MoreIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="6" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m5 12 5 5L19 7" />
    </Svg>
  );
}

export function DocIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 3.5h7l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-10.5A1.5 1.5 0 0 1 5.5 20V5A1.5 1.5 0 0 1 7 3.5z" />
      <path d="M14 3.5V9h5" />
      <path d="M8.5 13h7M8.5 16.5h5" />
    </Svg>
  );
}
