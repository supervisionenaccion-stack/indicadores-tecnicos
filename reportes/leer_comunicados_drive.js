// Lee la carpeta de Drive de comunicados VTR (la misma del portal) y devuelve los archivos ordenados del mas nuevo al mas antiguo.
// Uso: node reportes/leer_comunicados_drive.js  -> escribe comunicados.json
const fs = require("fs");
const CARPETA = "1ZNMHbP1eVfat_v_Gu6rJp5jziIxNpydk";
const MES = { ene:1, feb:2, mar:3, abr:4, may:5, jun:6, jul:7, ago:8, sep:9, sept:9, oct:10, nov:11, dic:12 };
const dec = (t) => t.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
function parseFecha(s, hoy) {
  s = (s || "").trim().toLowerCase().replace(/\./g, "");
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);          // 29/4/25
  if (m) return new Date(+(m[3].length === 2 ? "20" + m[3] : m[3]), +m[2] - 1, +m[1]);
  m = s.match(/^(\d{1,2}) (\w+)$/);                                // 19 jun
  if (m && MES[m[2]]) { let d = new Date(hoy.getFullYear(), MES[m[2]] - 1, +m[1]); if (d > hoy) d.setFullYear(d.getFullYear() - 1); return d; }
  m = s.match(/^(\d{1,2}):(\d{2})/);                               // hora = hoy
  if (m) return new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return null;
}
(async () => {
  const res = await fetch(`https://drive.google.com/embeddedfolderview?id=${CARPETA}&hl=es`, { headers: { "Accept-Language": "es-CL,es;q=0.9" } });
  if (!res.ok) throw new Error("Drive HTTP " + res.status);
  const html = await res.text();
  const hoy = new Date(); const out = [];
  for (const b of html.split('<div class="flip-entry" ').slice(1)) {
    const id = b.match(/^id="entry-([\w-]+)"/)?.[1];
    const titulo = b.match(/class="flip-entry-title">([^<]*)</)?.[1];
    if (!id || titulo == null) continue;
    const f = dec(b.match(/class="flip-entry-last-modified"><div>([^<]*)</)?.[1] ?? "");
    const d = parseFecha(f, hoy);
    out.push({ id, titulo: dec(titulo), fecha: d ? d.toISOString().slice(0, 10) : "", visto: f });
  }
  if (!out.length) throw new Error("Carpeta sin archivos: no se escribe");
  out.sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
  console.log(out.map((x) => x.fecha + "  " + x.visto + "  " + x.titulo).join("\n"));
  if (process.argv[2] !== "--solo-ver") fs.writeFileSync("comunicados.json", JSON.stringify(out.map(({ id, titulo, fecha }) => ({ id, titulo, fecha })), null, 1) + "\n");
})().catch((e) => { console.error("ERROR:", e.message); process.exit(1); });
