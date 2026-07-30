/**
 * Inline SVG icons. No icon-library dependency: this app needs eight glyphs,
 * and shipping a package for that is not a trade worth making.
 * All icons inherit `currentColor` and are 1.5px stroke on a 24px grid.
 */
type IconProps = { className?: string };

function base(className?: string) {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: className ?? "h-4 w-4",
    "aria-hidden": true,
  };
}

export const IconIntake = ({ className }: IconProps) => (
  <svg {...base(className)}>
    <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h9L20 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z" />
    <path d="M14 4v6h6M8 14h6M8 17h4" />
  </svg>
);

export const IconPortfolio = ({ className }: IconProps) => (
  <svg {...base(className)}>
    <path d="M4 19V5M4 19h16" />
    <circle cx="9" cy="14" r="1.6" />
    <circle cx="14" cy="9" r="1.6" />
    <circle cx="18.5" cy="12.5" r="1.6" />
  </svg>
);

export const IconEvaluation = ({ className }: IconProps) => (
  <svg {...base(className)}>
    <path d="M9 3h6M10 3v5.2L5.6 17A2 2 0 0 0 7.4 20h9.2a2 2 0 0 0 1.8-3L14 8.2V3" />
    <path d="M7.5 14.5h9" />
  </svg>
);

export const IconAbout = ({ className }: IconProps) => (
  <svg {...base(className)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11v5.5M12 7.8v.6" />
  </svg>
);

export const IconInfo = ({ className }: IconProps) => (
  <svg {...base(className ?? "h-3.5 w-3.5")}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 7.6v.7" />
  </svg>
);

export const IconChevron = ({ className }: IconProps) => (
  <svg {...base(className)}>
    <path d="m9 5 7 7-7 7" />
  </svg>
);

export const IconAlert = ({ className }: IconProps) => (
  <svg {...base(className)}>
    <path d="M10.7 4.1 2.9 17.4A1.5 1.5 0 0 0 4.2 19.7h15.6a1.5 1.5 0 0 0 1.3-2.3L13.3 4.1a1.5 1.5 0 0 0-2.6 0Z" />
    <path d="M12 9.5v4M12 16.6v.6" />
  </svg>
);

export const IconCheck = ({ className }: IconProps) => (
  <svg {...base(className)}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

export const IconCross = ({ className }: IconProps) => (
  <svg {...base(className)}>
    <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
  </svg>
);

export const IconShield = ({ className }: IconProps) => (
  <svg {...base(className)}>
    <path d="M12 3.2 5 6v6c0 4 2.9 7.3 7 8.8 4.1-1.5 7-4.8 7-8.8V6z" />
    <path d="m9.2 12.2 2 2 3.6-3.8" />
  </svg>
);

export const IconSpark = ({ className }: IconProps) => (
  <svg {...base(className)}>
    <path d="M12 3.5 13.7 9 19 10.7 13.7 12.5 12 18l-1.7-5.5L5 10.7 10.3 9z" />
  </svg>
);
