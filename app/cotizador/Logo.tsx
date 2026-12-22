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
          <stop offset="0%" className="[stop-color:var(--color-white)]" />
          <stop offset="60%" className="[stop-color:var(--color-bubble-100)]" />
          <stop offset="100%" className="[stop-color:var(--color-bubble-300)]" />
        </radialGradient>
      </defs>
      <ellipse cx="140" cy="88" rx="134" ry="78" className="fill-logo-bg stroke-logo-border stroke-3" />
      {bubbles.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y + 8} r={r} fill="url(#vm-bubble)" className="stroke-bubble stroke-[0.8]" />
      ))}
      <text
        x="140"
        y="108"
        textAnchor="middle"
        className="fill-logo font-script text-[54px]"
      >
        Vega maids
      </text>
      <text x="196" y="128" textAnchor="middle" className="fill-logo text-[7.5px] font-bold">
        CLEAN HOME HEALTHY ENVIRONMENT
      </text>
      <text x="196" y="138" textAnchor="middle" className="fill-logo text-[7.5px] font-bold">
        RESIDENTIAL &amp; COMMERCIAL CLEANING
      </text>
      <text x="196" y="148" textAnchor="middle" className="fill-logo text-[7.5px]">
        {COMPANY.phone}
      </text>
    </svg>
  );
}
