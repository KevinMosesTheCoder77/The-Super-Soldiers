const base = (size) => ({
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    strokeWidth: 1.9,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
});
export function LogoMark() {
    return (<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="14" r="12" fill="none" stroke="#2BB3A3" strokeWidth="2"/>
      <circle cx="14" cy="14" r="5" fill="#2BB3A3"/>
    </svg>);
}
export function UploadIcon({ size = 22, color = "#0E7C70" }) {
    return (<svg {...base(size)} stroke={color}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
    </svg>);
}
export function ChipIcon({ size = 22, color = "#0E7C70" }) {
    return (<svg {...base(size)} stroke={color}>
      <rect x="4" y="4" width="16" height="16" rx="2"/>
      <path d="M9 9h6v6H9zM9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/>
    </svg>);
}
export function ChartIcon({ size = 22, color = "#0E7C70" }) {
    return (<svg {...base(size)} stroke={color}>
      <path d="M3 3v18h18M7 15l4-4 3 3 5-6"/>
    </svg>);
}
export function ImageIcon({ size = 24, color = "#6F8789" }) {
    return (<svg {...base(size)} stroke={color}>
      <rect x="3" y="3" width="18" height="18" rx="3"/>
      <circle cx="9" cy="9" r="2"/>
      <path d="M21 15l-5-5L5 21"/>
    </svg>);
}
export function InfoIcon({ size = 20, color = "#5FD3C4" }) {
    return (<svg {...base(size)} stroke={color} style={{ flexShrink: 0, marginTop: 2 }}>
      <circle cx="12" cy="12" r="10"/>
      <path d="M12 8v4M12 16h.01"/>
    </svg>);
}
