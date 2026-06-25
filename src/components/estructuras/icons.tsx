import type { SVGProps } from "react";

/**
 * Inline SVG icon set (Lucide-style, stroke 2) for the Estructuras feature.
 *
 * The repo has no icon dependency and was using emoji as structural icons —
 * an accessibility anti-pattern (font-dependent, inconsistent, not themeable).
 * These are vector, currentColor-driven, and consistent (24×24 viewBox,
 * round caps/joins). Mark decorative ones with aria-hidden at the call site.
 */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 20, children, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function IconBuilding(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="4" y="2" width="16" height="20" rx="1" />
      <path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01" />
    </Svg>
  );
}
export function IconRoad(p: IconProps) {
  // traffic cone = blocked road
  return (
    <Svg {...p}>
      <path d="M9.3 6.5h5.4M7.7 13h8.6M4 20h16" />
      <path d="M12 2 5 20h14L12 2z" />
    </Svg>
  );
}
export function IconZapOff(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M12.41 6.75 13 2l-2.43 2.92M18.57 12.91 21 10h-5.34M8 8l-5 6h9l-1 8 5-6" />
      <path d="m2 2 20 20" />
    </Svg>
  );
}
export function IconHelpingHand(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M11 12h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 14" />
      <path d="m7 18 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9M2 13l6 6" />
    </Svg>
  );
}
export function IconActivity(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </Svg>
  );
}
export function IconAlert(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v4M12 16h.01" />
    </Svg>
  );
}
export function IconThumbsUp(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88z" />
    </Svg>
  );
}
export function IconThumbsDown(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M17 14V2M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88z" />
    </Svg>
  );
}
export function IconFlag(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7" />
    </Svg>
  );
}
export function IconPin(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" />
      <circle cx="12" cy="10" r="3" />
    </Svg>
  );
}
export function IconNavigation(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M3 11l19-9-9 19-2-8-8-2z" />
    </Svg>
  );
}
export function IconLocate(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M2 12h3M19 12h3M12 2v3M12 19v3" />
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
    </Svg>
  );
}
export function IconSearch(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </Svg>
  );
}
export function IconCheck(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M20 6 9 17l-5-5" />
    </Svg>
  );
}
export function IconX(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M18 6 6 18M6 6l12 12" />
    </Svg>
  );
}
export function IconArrowRight(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M5 12h14M12 5l7 7-7 7" />
    </Svg>
  );
}
export function IconArrowLeft(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </Svg>
  );
}
export function IconCamera(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </Svg>
  );
}

/** Category slug → icon component. */
export const CATEGORY_ICON: Record<string, (p: IconProps) => React.ReactElement> = {
  estructural: IconBuilding,
  via: IconRoad,
  servicios: IconZapOff,
  necesidad: IconHelpingHand,
  replica: IconActivity,
  otro: IconAlert,
};

/** Raw SVG path markup for a category, used inside the Leaflet divIcon HTML. */
export const CATEGORY_GLYPH_PATH: Record<string, string> = {
  estructural:
    '<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 22v-4h6v4"/>',
  via: '<path d="M9.3 6.5h5.4M7.7 13h8.6M4 20h16"/><path d="M12 2 5 20h14L12 2z"/>',
  servicios:
    '<path d="M12.41 6.75 13 2l-2.43 2.92M18.57 12.91 21 10h-5.34M8 8l-5 6h9l-1 8 5-6"/>',
  necesidad:
    '<path d="M11 12h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 14"/><path d="m7 18 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9M2 13l6 6"/>',
  replica: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  otro: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
};
