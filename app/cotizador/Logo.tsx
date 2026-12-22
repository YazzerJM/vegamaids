import { COMPANY } from "./catalog";

// Logo aproximado de Vega Maids (óvalo con burbujas y letra cursiva).
// Si tienes el logo original, guárdalo como public/logo.png y cambia este
// componente por: <img src="/logo.png" alt="Vega Maids" className={className} />
export default function Logo({ className = "" }: { className?: string }) {
  const bubbles: [number, number, number][] = [
    [62, 30, 9], [80, 18, 6], [96, 34, 7], [112, 24, 5], [128, 40, 8],
    [74, 48, 5], [146, 30, 6], [160, 46, 5], [176, 38, 7], [192, 52, 4],
  ];
  return (
    <svg viewBox="0 0 280 170" className={className} role="img" aria-label="Vega Maids">
      <defs>
        <radialGradient id="vm-bubble" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#cfe3fb" />
          <stop offset="100%" stopColor="#8db8ec" />
        </radialGradient>
      </defs>
      <ellipse cx="140" cy="88" rx="134" ry="78" fill="#fbecef" stroke="#c9c2c4" strokeWidth="3" />
      {bubbles.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y + 8} r={r} fill="url(#vm-bubble)" stroke="#7fa7d9" strokeWidth="0.8" />
      ))}
      <text
        x="140"
        y="108"
        textAnchor="middle"
        fill="#c94f9e"
        style={{ fontFamily: "var(--font-script), cursive", fontSize: 54 }}
      >
        Vega maids
      </text>
      <text x="196" y="128" textAnchor="middle" fill="#c94f9e" style={{ fontSize: 7.5, fontWeight: 700 }}>
        CLEAN HOME HEALTHY ENVIRONMENT
      </text>
      <text x="196" y="138" textAnchor="middle" fill="#c94f9e" style={{ fontSize: 7.5, fontWeight: 700 }}>
        RESIDENTIAL &amp; COMMERCIAL CLEANING
      </text>
      <text x="196" y="148" textAnchor="middle" fill="#c94f9e" style={{ fontSize: 7.5 }}>
        {COMPANY.phone}
      </text>
    </svg>
  );
}
