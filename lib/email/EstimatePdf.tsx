import "server-only";
import path from "node:path";
import {
  Circle,
  Defs,
  Document,
  Ellipse,
  Font,
  Page,
  RadialGradient,
  Stop,
  StyleSheet,
  Svg,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { COMPANY, T, usd } from "@/app/cotizador/catalog";
import type { ComputedLine } from "@/lib/pricing";
import type { Estimate } from "./estimate";

// PDF generado en el servidor (para adjuntarlo al correo). Sigue el diseño de
// app/cotizador/QuotePrint.tsx, siempre en inglés.

Font.register({
  family: "GreatVibes",
  src: path.join(process.cwd(), "lib/email/fonts/GreatVibes-Regular.ttf"),
});
Font.registerHyphenationCallback((word) => [word]); // no partir palabras

const C = {
  brand: "#d063ab",
  brand50: "#fbeaf5",
  brand300: "#e7a6d1",
  brand700: "#a83d86",
  text: "#27272a",
  muted: "#71717a",
  faint: "#a1a1aa",
  line: "#f4f4f5",
  border: "#e4e4e7",
  logo: "#c94f9e",
  logoBg: "#fbecef",
  logoBorder: "#c9c2c4",
  bubble: "#7fa7d9",
  bubble100: "#cfe3fb",
  bubble300: "#8db8ec",
};

const t = (k: keyof typeof T) => T[k].en;

const s = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 10, color: C.text, paddingBottom: 40 },
  band: { height: 6, backgroundColor: C.brand },
  body: { paddingHorizontal: 40 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingTop: 16, paddingBottom: 12 },
  small: { fontSize: 8.5, color: C.muted },
  title: { fontSize: 26, fontFamily: "Helvetica-Bold", color: C.brand, letterSpacing: 1.5, textAlign: "right" },
  metaRow: { flexDirection: "row", justifyContent: "flex-end", marginTop: 2 },
  metaLabel: { width: 70, textAlign: "right", paddingRight: 8, color: C.muted },
  metaValue: { minWidth: 100 },
  infoBox: { flexDirection: "row", backgroundColor: C.brand50, borderRadius: 6, padding: 12, gap: 16 },
  infoCol: { flex: 1 },
  label: { fontSize: 7.5, fontFamily: "Helvetica-Bold", color: C.brand700, letterSpacing: 1, textTransform: "uppercase", marginBottom: 3 },
  strong: { fontFamily: "Helvetica-Bold", fontSize: 11, marginBottom: 1 },
  table: { marginTop: 16 },
  thead: { flexDirection: "row", backgroundColor: C.brand, color: "white", fontFamily: "Helvetica-Bold" },
  th: { paddingVertical: 6 },
  groupTitle: { fontSize: 8, fontFamily: "Helvetica-Bold", color: C.brand700, letterSpacing: 1, textTransform: "uppercase", paddingTop: 9, paddingBottom: 3, paddingHorizontal: 9 },
  row: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: C.line },
  td: { paddingVertical: 4.5 },
  cDesc: { flex: 1, paddingHorizontal: 9 },
  cQty: { width: 42, textAlign: "center" },
  cRate: { width: 72, textAlign: "right", paddingHorizontal: 6 },
  cAmt: { width: 76, textAlign: "right", paddingHorizontal: 9 },
  totals: { marginTop: 12, marginLeft: "auto", width: 220 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4.5, paddingHorizontal: 9, borderBottomWidth: 1, borderBottomColor: C.line },
  grand: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: C.brand, color: "white", paddingVertical: 7, paddingHorizontal: 9 },
  notes: { marginTop: 16, borderWidth: 1, borderColor: C.brand300, borderRadius: 6, padding: 10 },
  footer: { marginTop: 20, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 9, fontSize: 8, color: C.muted },
  thanks: { marginTop: 10, textAlign: "center", fontSize: 11, fontFamily: "Helvetica-Bold", color: C.brand700 },
  pageNo: { position: "absolute", bottom: 18, left: 0, right: 0, textAlign: "center", fontSize: 7.5, color: C.faint },
});

function Logo() {
  const bubbles: [number, number, number][] = [
    [62, 30, 9], [80, 18, 6], [96, 34, 7], [112, 24, 5], [128, 40, 8],
    [74, 48, 5], [146, 30, 6], [160, 46, 5], [176, 38, 7], [192, 52, 4],
  ];
  return (
    <View style={{ width: 150, height: 91 }}>
      <Svg viewBox="0 0 280 170" style={{ width: 150, height: 91, position: "absolute" }}>
        <Defs>
          <RadialGradient id="bubble" cx="35%" cy="35%" r="65%">
            <Stop offset="0%" stopColor="#ffffff" />
            <Stop offset="60%" stopColor={C.bubble100} />
            <Stop offset="100%" stopColor={C.bubble300} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={140} cy={88} rx={134} ry={78} fill={C.logoBg} stroke={C.logoBorder} strokeWidth={3} />
        {bubbles.map(([x, y, r], i) => (
          <Circle key={i} cx={x} cy={y + 8} r={r} fill="url(#bubble)" stroke={C.bubble} strokeWidth={0.8} />
        ))}
      </Svg>
      {/* Texto como capas absolutas (escala 150/280 ≈ 0.536 respecto al viewBox) */}
      <Text style={{ position: "absolute", top: 34, left: 0, right: 0, textAlign: "center", fontFamily: "GreatVibes", fontSize: 29, color: C.logo }}>
        Vega maids
      </Text>
      <View style={{ position: "absolute", top: 63, left: 57, width: 95, alignItems: "center", color: C.logo, fontSize: 3.6 }}>
        <Text style={{ fontFamily: "Helvetica-Bold" }}>CLEAN HOME HEALTHY ENVIRONMENT</Text>
        <Text style={{ fontFamily: "Helvetica-Bold", marginTop: 1 }}>RESIDENTIAL &amp; COMMERCIAL CLEANING</Text>
        <Text style={{ marginTop: 1 }}>{COMPANY.phone}</Text>
      </View>
    </View>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.totalRow}>
      <Text>{label}</Text>
      <Text>{value}</Text>
    </View>
  );
}

export function EstimatePdf({ e }: { e: Estimate }) {
  const groups = e.lines.reduce<Record<string, ComputedLine[]>>((acc, l) => {
    (acc[l.group] ??= []).push(l);
    return acc;
  }, {});
  const sqft = Number(e.client.sqft);

  return (
    <Document title={`Estimate ${e.number}`} author={COMPANY.name} subject="Cleaning estimate" creator={COMPANY.name}>
      <Page size="LETTER" style={s.page}>
        <View style={s.band} fixed />
        <View style={s.body}>
          <View style={s.header}>
            <View>
              <Logo />
              <Text style={[s.small, { marginTop: 3 }]}>
                {COMPANY.city} · {COMPANY.phone}
              </Text>
            </View>
            <View>
              <Text style={s.title}>{t("quote")}</Text>
              <View style={s.metaRow}>
                <Text style={s.metaLabel}>{t("quoteNo")}</Text>
                <Text style={[s.metaValue, { fontFamily: "Helvetica-Bold" }]}>{e.number}</Text>
              </View>
              <View style={s.metaRow}>
                <Text style={s.metaLabel}>{t("date")}</Text>
                <Text style={s.metaValue}>{e.issued}</Text>
              </View>
              <View style={s.metaRow}>
                <Text style={s.metaLabel}>{t("validUntil")}</Text>
                <Text style={s.metaValue}>{e.validUntil}</Text>
              </View>
            </View>
          </View>

          <View style={s.infoBox} wrap={false}>
            <View style={s.infoCol}>
              <Text style={s.label}>{t("preparedFor")}</Text>
              <Text style={s.strong}>{e.client.name || "—"}</Text>
              {e.client.address ? <Text>{e.client.address}</Text> : null}
              {e.client.phone ? <Text>{e.client.phone}</Text> : null}
              {e.client.email ? <Text>{e.client.email}</Text> : null}
            </View>
            <View style={s.infoCol}>
              <Text style={s.label}>{t("serviceType")}</Text>
              <Text style={s.strong}>{e.serviceName}</Text>
              <Text>
                {t("frequency")}: {e.frequencyName}
              </Text>
              {e.serviceDate ? (
                <Text>
                  {t("serviceDate")}: {e.serviceDate}
                </Text>
              ) : null}
              {sqft > 0 ? <Text>{sqft.toLocaleString("en-US")} sq ft</Text> : null}
            </View>
          </View>

          <View style={s.table}>
            <View style={s.thead} fixed>
              <Text style={[s.th, s.cDesc]}>{t("description")}</Text>
              <Text style={[s.th, s.cQty]}>{t("qty")}</Text>
              <Text style={[s.th, s.cRate]}>{t("unitPrice")}</Text>
              <Text style={[s.th, s.cAmt]}>{t("amount")}</Text>
            </View>
            {Object.entries(groups).map(([group, items]) => (
              <View key={group}>
                <Text style={s.groupTitle} minPresenceAhead={30}>
                  {group}
                </Text>
                {items.map((l) => (
                  <View key={l.key} style={s.row} wrap={false}>
                    <Text style={[s.td, s.cDesc]}>
                      {l.name}
                      {l.unit ? <Text style={{ color: C.faint }}> ({l.unit})</Text> : null}
                    </Text>
                    <Text style={[s.td, s.cQty]}>{l.qty}</Text>
                    <Text style={[s.td, s.cRate]}>{usd(l.price)}</Text>
                    <Text style={[s.td, s.cAmt]}>{usd(l.amount)}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>

          <View style={s.totals} wrap={false}>
            <TotalRow label={t("subtotal")} value={usd(e.totals.subtotal)} />
            {e.totals.freqDiscount > 0 && (
              <TotalRow label={`${t("freqDiscount")} (${e.freqPct}%)`} value={`-${usd(e.totals.freqDiscount)}`} />
            )}
            {e.totals.extraDisc > 0 && (
              <TotalRow label={`${t("extraDiscount")} (${e.extraPct}%)`} value={`-${usd(e.totals.extraDisc)}`} />
            )}
            {e.totals.minimumAdj > 0 && <TotalRow label={t("minimum")} value={`+${usd(e.totals.minimumAdj)}`} />}
            {e.totals.tax > 0 && <TotalRow label={`${t("tax")} (${e.taxRate}%)`} value={usd(e.totals.tax)} />}
            <View style={s.grand}>
              <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 11 }}>TOTAL (USD)</Text>
              <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 14 }}>{usd(e.totals.total)}</Text>
            </View>
          </View>

          {e.notes.trim() ? (
            <View style={s.notes} wrap={false}>
              <Text style={s.label}>{t("notes")}</Text>
              <Text>{e.notes}</Text>
            </View>
          ) : null}

          <View style={s.footer} wrap={false}>
            <Text>{t("terms")}</Text>
            <Text style={{ marginTop: 3 }}>
              {t("serviceArea")}: {COMPANY.area}.
            </Text>
            <Text style={s.thanks}>{t("thanks")}</Text>
          </View>
        </View>
        <Text
          style={s.pageNo}
          fixed
          render={({ pageNumber, totalPages }) => (totalPages > 1 ? `${e.number} · Page ${pageNumber} of ${totalPages}` : "")}
        />
      </Page>
    </Document>
  );
}

export function renderEstimatePdf(e: Estimate): Promise<Buffer> {
  return renderToBuffer(<EstimatePdf e={e} />);
}
