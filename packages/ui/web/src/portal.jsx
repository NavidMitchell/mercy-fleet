import { useState, useMemo, useEffect, Fragment } from "react";
import { loadPortal, staffId } from "./data";
import { failureMessage, failureReason, fleetOps, isChaos } from "./fleetOps";

/* ============================================================
   BOB'S AUTO — Mercy Regional EMS Fleet Portal
   Brand matched to bobsauto.us (navy #053353 / red #F1393C)
   ============================================================ */

export const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Wix+Madefor+Display:wght@500;700;800&family=Wix+Madefor+Text:wght@400;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
:root{
  --navy:#053353; --navy-dark:#03203a; --navy-mid:#0a4a78;
  --red:#F1393C; --red-dark:#d92e31; --gold:#F1D03C;
  --paper:#faf8f4; --white:#fff; --line:#e6e2da; --muted:#5c6b7a; --ink:#2b3947;
  --ok:#2e8b57; --warn:#e8a01e; --radius:8px;
  --display:"Wix Madefor Display","Segoe UI",Arial,sans-serif;
  --body:"Wix Madefor Text","Segoe UI",Arial,sans-serif;
  --mono:"IBM Plex Mono",monospace;
}
*{box-sizing:border-box;margin:0;padding:0}
.ba-app{font-family:var(--body);color:var(--ink);background:var(--paper);min-height:100vh;line-height:1.55;font-size:14.5px}
.ba-app h1,.ba-app h2,.ba-app h3,.ba-app h4{font-family:var(--display);color:var(--navy)}
.ba-app button{font-family:var(--display);cursor:pointer}
.mono{font-family:var(--mono)}
.eyebrow{font-family:var(--display);color:var(--red);font-weight:700;text-transform:uppercase;letter-spacing:.18em;font-size:.72rem}
.btn{display:inline-flex;align-items:center;gap:7px;border:none;border-radius:6px;padding:10px 18px;font-weight:700;font-size:.9rem;transition:background .15s,transform .08s}
.btn:active{transform:translateY(1px)}
.btn-red{background:var(--red);color:#fff}.btn-red:hover{background:var(--red-dark)}
.btn-navy{background:var(--navy);color:#fff}.btn-navy:hover{background:var(--navy-mid)}
.btn-ghost{background:#fff;color:var(--navy);border:1.5px solid var(--line)}.btn-ghost:hover{border-color:var(--navy)}
.btn-sm{padding:7px 13px;font-size:.8rem;border-radius:6px}
.card{background:#fff;border:1px solid var(--line);border-radius:var(--radius)}
.pill{display:inline-flex;align-items:center;gap:6px;font-weight:600;font-size:.76rem;padding:3px 10px;border-radius:999px}
.dot{width:7px;height:7px;border-radius:50%;flex:none}
.p-ok{background:#e8f4ec;color:#1e6b41}.p-ok .dot{background:#2e8b57}
.p-due{background:#fdf3e0;color:#9a6206}.p-due .dot{background:var(--warn)}
.p-over{background:#fdeaea;color:#b01e21}.p-over .dot{background:var(--red)}
.p-oos{background:#e8edf2;color:#33424f}.p-oos .dot{background:#33424f}
.p-contact{background:#eef0fb;color:#3d4a9e}.p-contact .dot{background:#5563c9}
.lbl{font-size:.68rem;text-transform:uppercase;letter-spacing:.1em;color:var(--muted);font-weight:700;font-family:var(--display)}
.input,.select{width:100%;padding:10px 12px;border:1.5px solid var(--line);border-radius:6px;font-family:var(--body);font-size:.92rem;background:#fff;color:var(--ink)}
.input:focus,.select:focus{outline:2px solid var(--navy);outline-offset:0;border-color:var(--navy)}
.tbl{width:100%;border-collapse:collapse;font-size:.86rem}
.tbl th{text-align:left;font-family:var(--display);font-size:.68rem;text-transform:uppercase;letter-spacing:.1em;color:var(--muted);padding:9px 12px;border-bottom:2px solid var(--line)}
.tbl td{padding:10px 12px;border-bottom:1px solid #f0ede6;vertical-align:middle}
.tbl tr:last-child td{border-bottom:none}
/* layout */
.shell{display:flex;min-height:100vh}
.side{width:228px;flex:none;background:var(--navy);color:#fff;display:flex;flex-direction:column;position:sticky;top:0;height:100vh}
.side .brandbox{padding:20px 18px 16px;border-bottom:1px solid rgba(255,255,255,.12)}
.side .bname{font-family:var(--display);font-weight:800;font-size:1.25rem;letter-spacing:.01em;color:#fff}
.side .bname span{color:var(--red)}
.side .btag{font-size:.62rem;color:#b9c6d4;text-transform:uppercase;letter-spacing:.14em;margin-top:3px}
.navlist{padding:12px 10px;display:flex;flex-direction:column;gap:2px;flex:1;overflow-y:auto}
.navit{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:7px;color:#cfdbe6;font-family:var(--display);font-weight:700;font-size:.88rem;background:none;border:none;text-align:left;border-left:3px solid transparent}
.navit:hover{background:rgba(255,255,255,.07);color:#fff}
.navit.on{background:rgba(241,57,60,.16);color:#fff;border-left-color:var(--red)}
.navit .ic{width:19px;text-align:center;flex:none}
.side .userbox{padding:14px 16px;border-top:1px solid rgba(255,255,255,.12);font-size:.8rem}
.topbar{background:#fff;border-bottom:1px solid var(--line);padding:14px 26px;display:flex;align-items:center;justify-content:space-between;gap:14px;position:sticky;top:0;z-index:20}
.main{flex:1;min-width:0;display:flex;flex-direction:column}
.content{padding:24px 26px 60px;max-width:1240px;width:100%;margin:0 auto}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}
.kpi{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:14px 16px;position:relative;overflow:hidden}
.kpi .num{font-family:var(--display);font-weight:800;font-size:1.9rem;color:var(--navy);line-height:1.1}
.kpi.alert .num{color:var(--red)}
.kpi .sub{font-size:.74rem;color:var(--muted)}
.kpi::after{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--navy)}
.kpi.alert::after{background:var(--red)}
.kpi.warn::after{background:var(--warn)}
.kpi.ok::after{background:var(--ok)}
/* fleet rows — matched to fleet.png reference layout */
.frow{display:grid;grid-template-columns:96px minmax(170px,1.4fr) 86px 64px 100px 110px minmax(230px,1.3fr);gap:12px;align-items:center;padding:12px 16px;border-bottom:1px solid #f0ede6;background:#fff}
.frow:hover{background:#fbfaf7}
.fhead{display:grid;grid-template-columns:96px minmax(170px,1.4fr) 86px 64px 100px 110px minmax(230px,1.3fr);gap:12px;padding:10px 16px;border-bottom:2px solid var(--line)}
.fhead .lbl{font-size:.66rem}
.vthumb{width:92px;height:52px;display:flex;align-items:center;justify-content:center}
.plate{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--line);border-radius:5px;padding:1px 8px;font-family:var(--mono);font-size:.72rem;font-weight:600;color:var(--navy);background:var(--paper)}
.statusact{display:flex;align-items:center;justify-content:space-between;gap:10px}
.stext{font-size:.78rem;font-weight:600}
.ssub{font-size:.7rem;color:var(--muted);font-weight:400}
/* timeline */
.tline{position:relative;padding-left:30px}
.tline::before{content:"";position:absolute;left:9px;top:6px;bottom:6px;width:2px;background:var(--line)}
.tev{position:relative;padding:0 0 22px 8px}
.tev::before{content:"";position:absolute;left:-27px;top:5px;width:12px;height:12px;border-radius:50%;background:#fff;border:3px solid var(--navy)}
.tev.next::before{border-color:var(--red);background:#fde8e8}
.tev .tdate{font-family:var(--mono);font-size:.74rem;color:var(--muted);font-weight:600}
.tev .twhat{font-family:var(--display);font-weight:700;color:var(--navy);font-size:.98rem;margin:1px 0 3px}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.chip{font-size:.7rem;background:var(--paper);border:1px solid var(--line);border-radius:999px;padding:2px 9px;color:#4a5868}
.chip.done{background:#e8f4ec;border-color:#cfe6d8;color:#1e6b41}
/* calendar */
.calwrap{overflow-x:auto}
.calgrid{display:grid;grid-template-columns:64px repeat(7,minmax(128px,1fr));gap:7px;min-width:980px}
.calhd{font-family:var(--display);font-weight:700;font-size:.72rem;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);text-align:center;padding:4px 0}
.wklbl{display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--navy);color:#fff;border-radius:7px;font-family:var(--display)}
.wklbl .w{font-size:.58rem;text-transform:uppercase;letter-spacing:.14em;opacity:.7}
.wklbl .n{font-weight:800;font-size:1.3rem}
.ccell{background:#fff;border:1px solid var(--line);border-radius:7px;padding:9px 10px;min-height:108px;position:relative}
.ccell.off{background:transparent;border-style:dashed;opacity:.6}
.ccell.shopday{background:#f6f4ef}
.ccell .cdy{font-family:var(--mono);font-size:.62rem;color:var(--muted);font-weight:600;letter-spacing:.06em}
.lchip{display:inline-block;font-family:var(--display);font-weight:700;font-size:.66rem;color:#fff;border-radius:4px;padding:1px 7px;margin:4px 0 3px;text-transform:uppercase;letter-spacing:.05em}
.ccell .cloc{font-weight:700;font-size:.8rem;color:var(--navy);font-family:var(--display);line-height:1.25}
.ccell .cwin{font-family:var(--mono);font-size:.66rem;color:var(--red-dark);font-weight:600;margin-top:1px}
.ccell .cdet{font-size:.7rem;color:var(--muted);margin-top:2px;line-height:1.35}
/* vehicle profile header */
.vp-head{display:grid;grid-template-columns:minmax(320px,1fr) minmax(300px,470px);gap:30px;padding:26px 30px;margin-bottom:16px;align-items:center}
.vp-title{font-size:clamp(1.5rem,2.6vw,2.1rem);margin:2px 0 6px;line-height:1.1}
.vp-meta{display:flex;gap:9px;flex-wrap:wrap;align-items:center;font-size:.84rem;color:var(--muted);margin-bottom:16px;font-weight:600}
.vp-meta span+span::before{content:"•";margin-right:9px;color:#c5cdd6}
.vp-rows{border-top:1px solid var(--line)}
.vp-row{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:10px 0;border-bottom:1px solid #f0ede6;font-size:.87rem}
.vp-row>span:first-child{color:var(--muted)}
.vp-row b{color:var(--navy);font-weight:700;text-align:right}
.vp-img{display:flex;align-items:center;justify-content:center}
.vp-img img{width:100%;border-radius:10px;object-fit:cover;box-shadow:0 18px 40px -24px rgba(5,51,83,.45)}
.vp-img .svgbig{background:linear-gradient(150deg,#f3f6f9,#e9eef3);border:1px solid var(--line);border-radius:10px;width:100%;display:flex;align-items:center;justify-content:center;padding:26px 14px}
.vp-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}
@media(max-width:1000px){.vp-head{grid-template-columns:1fr;padding:20px}.vp-img{order:-1}}
/* login */
.login{min-height:100vh;display:grid;grid-template-columns:1.05fr 1fr;font-family:var(--body)}
.login-l{background:linear-gradient(150deg,var(--navy) 0%,var(--navy-mid) 100%);color:#fff;padding:54px 56px;display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden}
.login-l::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(135deg,transparent 0 22px,rgba(241,57,60,.06) 22px 25px);pointer-events:none}
.login-r{background:var(--paper);display:flex;align-items:center;justify-content:center;padding:40px 26px}
.lcard{width:100%;max-width:420px}
.modal-bg{position:fixed;inset:0;background:rgba(5,51,83,.45);display:flex;align-items:center;justify-content:center;z-index:90;padding:20px}
.modal{background:#fff;border-radius:10px;max-width:520px;width:100%;max-height:88vh;overflow-y:auto;box-shadow:0 24px 60px -20px rgba(0,0,0,.4)}
.modal .mh{padding:18px 22px 14px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center}
.modal .mb{padding:18px 22px 22px}
.toasts{position:fixed;bottom:20px;right:20px;z-index:99;display:flex;flex-direction:column;gap:8px}
.toast{background:var(--navy);color:#fff;border-left:4px solid var(--red);border-radius:7px;padding:11px 16px;font-size:.86rem;box-shadow:0 10px 30px -10px rgba(0,0,0,.4);max-width:340px;font-weight:600}
.toast.err{background:#5c1416;border-left-color:var(--gold)}
.btn:disabled{opacity:.55;cursor:not-allowed}
.range{width:100%;accent-color:var(--red);margin:8px 0 2px}
.chaos-on{background:#fdeaea;color:#b01e21;border:0;cursor:pointer;font-family:inherit}
.probe-dots{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}
.probe-dot{width:26px;height:26px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-family:var(--mono);font-size:.62rem;font-weight:700;color:#fff}
.secgrid{display:grid;grid-template-columns:340px 1fr;gap:18px;align-items:start}
@media(max-width:1000px){.secgrid{grid-template-columns:1fr}.login{grid-template-columns:1fr}.login-l{display:none}}
@media(max-width:860px){.frow,.fhead{grid-template-columns:80px 1fr 110px}.fcol-hide{display:none}.side{width:64px}.side .btag,.side .bname,.side .navtext,.side .userbox .utxt{display:none}.navit{justify-content:center;padding:12px 0}.content{padding:18px 14px 60px}}
`;

/* ---------------- DATA ---------------- */

/* Everything the screens show comes from Kinotic when the portal opens (see data.ts): the
   stations, the service contract, parts specs, bulletins, the route cycle, the disposal log and
   the fleet. setReferenceData is called once the data has loaded, before any screen renders. */
let REF = null;
let LOCATIONS = [], RFP = null, PARTS = {}, TSBS = [], SCHEDULE = [], DEQ_LOG = [];
function setReferenceData(ref) {
  REF = ref; LOCATIONS = ref.locations; RFP = ref.rfp; PARTS = ref.parts; TSBS = ref.tsbs; SCHEDULE = ref.schedule; DEQ_LOG = ref.deqLog;
}
const locOf = (id) => LOCATIONS.find((l) => l.id === id) || { id, name: id || "Unassigned", color: "#8c8576", cadence: "", miles: 0 };
const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 100);
/** Visits per cycle (hub stations twice) and the miles driven to make them. */
function cycleLoad(vehicles) {
  const services = vehicles.length + vehicles.filter((v) => locOf(v.loc).hub).length;
  const miles = LOCATIONS.reduce((sum, l) => sum + l.miles * (l.hub ? 2 : 1), 0);
  return { services, miles };
}
/** What the mobile unit is doing today, from the route cycle. */
function todaysRun() {
  const d = SCHEDULE.flat().find((x) => x.day === REF.cycleDay);
  if (!d || d.kind === "off") return { cls: "p-oos", text: "Mobile unit: off today" };
  if (d.kind === "run") return { cls: "p-ok", text: `Mobile unit: on route — ${locOf(d.locId).name}` };
  if (d.kind === "flex") return { cls: "p-due", text: `Mobile unit: ${d.loc}` };
  return { cls: "p-contact", text: `Mobile unit: at the shop — ${d.loc}` };
}

/* ---------------- FORMAT ---------------- */

export const fmt = (d) => (d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—");
const fmtS = (d) => (d ? d.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "2-digit" }) : "—");
const money = (n) => "$" + n.toFixed(2);

/* vehicle silhouettes */
function VThumb({ body, color = "#053353", w = 92, h = 46 }) {
  const red = "#F1393C";
  return (
    <div className="vthumb" style={w !== 92 ? { width: w, height: "auto" } : null}>
      <svg viewBox="0 0 120 56" width={w} height={h} aria-hidden="true">
        {body === "box" && (<g>
          <rect x="34" y="8" width="74" height="32" rx="3" fill={color} />
          <path d="M10 40 L10 26 Q10 20 16 20 L34 20 L34 40 Z" fill={color} />
          <rect x="14" y="23" width="14" height="9" rx="1.5" fill="#cfdbe6" />
          <rect x="34" y="20" width="74" height="6" fill={red} />
          <rect x="44" y="12" width="26" height="6" rx="1" fill="#fff" opacity=".9" />
          <circle cx="28" cy="42" r="7" fill="#22262e" /><circle cx="28" cy="42" r="3" fill="#9aa6b1" />
          <circle cx="90" cy="42" r="7" fill="#22262e" /><circle cx="90" cy="42" r="3" fill="#9aa6b1" />
        </g>)}
        {body === "van" && (<g>
          <path d="M8 40 L8 22 Q8 14 18 13 L66 11 Q100 11 110 24 L112 40 Z" fill={color} />
          <rect x="14" y="17" width="16" height="10" rx="2" fill="#cfdbe6" />
          <rect x="34" y="16" width="18" height="11" rx="2" fill="#cfdbe6" />
          <rect x="8" y="29" width="104" height="5" fill={red} />
          <circle cx="30" cy="41" r="7" fill="#22262e" /><circle cx="30" cy="41" r="3" fill="#9aa6b1" />
          <circle cx="92" cy="41" r="7" fill="#22262e" /><circle cx="92" cy="41" r="3" fill="#9aa6b1" />
        </g>)}
        {body === "suv" && (<g>
          <path d="M12 40 L14 26 Q15 20 22 19 L36 12 Q40 9 48 9 L82 9 Q92 9 98 17 L104 22 Q110 24 110 30 L110 40 Z" fill={color} />
          <rect x="40" y="13" width="20" height="9" rx="2" fill="#cfdbe6" />
          <rect x="64" y="13" width="18" height="9" rx="2" fill="#cfdbe6" />
          <circle cx="32" cy="41" r="7" fill="#22262e" /><circle cx="32" cy="41" r="3" fill="#9aa6b1" />
          <circle cx="90" cy="41" r="7" fill="#22262e" /><circle cx="90" cy="41" r="3" fill="#9aa6b1" />
        </g>)}
        {body === "pickup" && (<g>
          <path d="M64 24 L64 12 Q64 9 60 9 L40 9 Q34 9 31 14 L25 24 Z" fill={color} />
          <path d="M12 40 L12 28 Q12 24 18 24 L106 24 L106 40 Z" fill={color} />
          <rect x="36" y="12" width="16" height="9" rx="2" fill="#cfdbe6" />
          <rect x="12" y="28" width="94" height="4" fill={red} />
          <circle cx="32" cy="41" r="7" fill="#22262e" /><circle cx="32" cy="41" r="3" fill="#9aa6b1" />
          <circle cx="88" cy="41" r="7" fill="#22262e" /><circle cx="88" cy="41" r="3" fill="#9aa6b1" />
        </g>)}
      </svg>
    </div>
  );
}

const STATUS_META = {
  ok: { cls: "p-ok", label: "Up to date", action: "Book service", btn: "btn-navy" },
  due: { cls: "p-due", label: "Service due soon", action: "Book now", btn: "btn-red" },
  overdue: { cls: "p-over", label: "Service overdue", action: "Book now", btn: "btn-red" },
  oos: { cls: "p-oos", label: "Out of service", action: "View details", btn: "btn-ghost" },
  contact: { cls: "p-contact", label: "Driver contact issue", action: "Update contact", btn: "btn-ghost" },
};

const AMB_PHOTO = "data:image/jpeg;base64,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";


/* ---------------- SHARED UI ---------------- */

function StatusPill({ status, days }) {
  const m = STATUS_META[status];
  return (
    <span className={`pill ${m.cls}`}><span className="dot" />{m.label}{status === "overdue" && days != null ? ` · ${days}d` : ""}</span>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="mh"><h3 style={{ fontSize: "1.05rem" }}>{title}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button></div>
        <div className="mb">{children}</div>
      </div>
    </div>
  );
}

function Section({ title, right, children, pad = true }) {
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div style={{ padding: "13px 18px", borderBottom: "1px solid var(--line)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <h3 style={{ fontSize: ".95rem" }}>{title}</h3>{right}
      </div>
      <div style={pad ? { padding: "15px 18px" } : {}}>{children}</div>
    </div>
  );
}

const SpecRow = ({ k, v, monoV }) => (
  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderBottom: "1px dashed #efece4", fontSize: ".85rem" }}>
    <span style={{ color: "var(--muted)" }}>{k}</span>
    <span className={monoV ? "mono" : ""} style={{ fontWeight: 600, textAlign: "right", color: "var(--navy)" }}>{v}</span>
  </div>
);

/* ---------------- LOGIN ---------------- */

/** The branded two-panel layout of the sign-in, sign-up and loading screens. */
export function AuthShell({ children }) {
  return (
    <div className="login">
      <style>{CSS}</style>
      <div className="login-l">
        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: "1.5rem" }}>BOB'S <span style={{ color: "var(--red)" }}>AUTO</span></div>
          <div style={{ fontSize: ".68rem", letterSpacing: ".16em", textTransform: "uppercase", color: "#b9c6d4", marginTop: 4 }}>Mobile Fleet Division · Cleveland, OK · Est. 1976</div>
        </div>
        <div style={{ position: "relative", zIndex: 1 }}>
          <div className="eyebrow" style={{ color: "var(--gold)" }}>Fleet service portal</div>
          <h1 style={{ color: "#fff", fontSize: "clamp(1.9rem,3.4vw,2.9rem)", lineHeight: 1.12, margin: "10px 0 14px" }}>
            Mercy Regional EMS<br />Fleet Maintenance
          </h1>
          <p style={{ color: "#c9d6e2", maxWidth: 420, fontSize: ".95rem" }}>
            Mobile service at your stations during low-demand hours.
            Live status, service timelines, invoices, and the monthly route calendar — in one place.
          </p>
        </div>
        <div style={{ position: "relative", zIndex: 1, fontSize: ".74rem", color: "#9fb2c2" }}>
          409 S C Ave, Cleveland OK 74020 · 918.358.3778 · jimmy@bobsauto.us
        </div>
      </div>
      <div className="login-r">
        <div className="lcard">{children}</div>
      </div>
    </div>
  );
}


/* ---------------- DASHBOARD ---------------- */

function Dashboard({ vehicles, setView, openVehicle, isCustomer }) {
  const overdue = vehicles.filter((v) => v.status === "overdue");
  const due = vehicles.filter((v) => v.status === "due");
  const oos = vehicles.filter((v) => v.status === "oos");
  const okPct = pct(vehicles.length - overdue.length - oos.length, vehicles.length);
  const ambulances = vehicles.filter((v) => v.cls.includes("Ambulance")).length;
  const load = cycleLoad(vehicles);
  const thisWeek = SCHEDULE[REF.currentWeek] || [];
  return (
    <div>
      <div className="eyebrow">{RFP.customer} · {fmt(REF.today)}</div>
      <h1 style={{ fontSize: "1.7rem", margin: "4px 0 16px" }}>Fleet Dashboard</h1>

      {oos.length > 0 && (
        <div className="card" style={{ borderLeft: "4px solid var(--red)", padding: "13px 18px", marginBottom: 16, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", background: "#fff7f7" }}>
          <div>
            <b style={{ color: "var(--red-dark)", fontFamily: "var(--display)" }}>⚠ {oos.length} unit{oos.length > 1 ? "s" : ""} out of service</b>
            <div style={{ fontSize: ".82rem", color: "var(--muted)" }}>
              {oos.map((v) => v.unit).join(", ")} — Fleet Manager notified per RFP ({RFP.fleetMgr.name}, {RFP.fleetMgr.phone})
            </div>
          </div>
          <button className="btn btn-red btn-sm" onClick={() => openVehicle(oos[0])}>Review</button>
        </div>
      )}

      <div className="kpis" style={{ marginBottom: 18 }}>
        <div className="kpi"><div className="num">{vehicles.length}</div><div className="lbl">Fleet units</div><div className="sub">{ambulances} ambulances + {vehicles.length - ambulances} support</div></div>
        <div className="kpi ok"><div className="num">{okPct}%</div><div className="lbl">Fleet ready</div><div className="sub">in service & current</div></div>
        <div className="kpi warn"><div className="num">{due.length}</div><div className="lbl">Due soon</div><div className="sub">within 8 days or requested</div></div>
        <div className="kpi alert"><div className="num">{overdue.length}</div><div className="lbl">Overdue</div><div className="sub">past {RFP.intervals.service}-day cycle</div></div>
        <div className="kpi"><div className="num">{load.services}</div><div className="lbl">Services / cycle</div><div className="sub">~{load.miles} mi of driving</div></div>
      </div>

      <div className="secgrid">
        <div>
          <Section title="Stations">
            {LOCATIONS.map((l) => {
              const vs = vehicles.filter((v) => v.loc === l.id);
              const bad = vs.filter((v) => v.status === "overdue" || v.status === "oos").length;
              const ready = pct(vs.length - bad, vs.length);
              return (
                <div key={l.id} style={{ marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".82rem", marginBottom: 3 }}>
                    <span style={{ fontWeight: 700, color: "var(--navy)", fontFamily: "var(--display)" }}>
                      <span style={{ display: "inline-block", width: 9, height: 9, borderRadius: 2, background: l.color, marginRight: 7 }} />{l.name}
                    </span>
                    <span className="mono" style={{ fontSize: ".72rem", color: "var(--muted)" }}>{vs.length} units · {ready}%</span>
                  </div>
                  <div style={{ height: 7, background: "#efece4", borderRadius: 99 }}>
                    <div style={{ width: ready + "%", height: "100%", borderRadius: 99, background: ready === 100 ? "var(--ok)" : ready >= 85 ? l.color : "var(--red)" }} />
                  </div>
                </div>
              );
            })}
            <button className="btn btn-ghost btn-sm" style={{ width: "100%", justifyContent: "center", marginTop: 4 }} onClick={() => setView("locations")}>All stations →</button>
          </Section>
          {!isCustomer && (
            <Section title="DEQ Disposal Log" right={<span className="pill p-ok"><span className="dot" />Compliant</span>}>
              {DEQ_LOG.map((d, i) => (
                <div key={i} style={{ padding: "7px 0", borderBottom: i < DEQ_LOG.length - 1 ? "1px dashed #efece4" : "none", fontSize: ".8rem" }}>
                  <b style={{ fontFamily: "var(--display)", color: "var(--navy)" }}>{fmt(d.date)}</b> — {d.oil} oil · {d.filters} filters
                  <div style={{ color: "var(--muted)", fontSize: ".72rem" }}>{d.hauler}</div>
                </div>
              ))}
            </Section>
          )}
        </div>
        <div>
          <Section title="Needs attention" right={<button className="btn btn-ghost btn-sm" onClick={() => setView("fleet")}>Full fleet →</button>} pad={false}>
            <table className="tbl">
              <thead><tr><th>Unit</th><th>Station</th><th>Last service</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {[...oos, ...overdue, ...due].slice(0, 9).map((v) => (
                  <tr key={v.id}>
                    <td><b style={{ fontFamily: "var(--display)", color: "var(--navy)" }}>{v.unit}</b><div style={{ fontSize: ".72rem", color: "var(--muted)" }}>{v.chassis}</div></td>
                    <td><span style={{ display: "inline-block", width: 8, height: 8, borderRadius: 2, background: locOf(v.loc).color, marginRight: 6 }} />{locOf(v.loc).name}</td>
                    <td className="mono" style={{ fontSize: ".78rem" }}>{fmtS(v.lastService)}</td>
                    <td><StatusPill status={v.status} days={v.overdueDays} /></td>
                    <td style={{ textAlign: "right" }}><button className="btn btn-navy btn-sm" onClick={() => openVehicle(v)}>Open</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>
          <Section title={`This week — route plan (week ${REF.currentWeek + 1})`} right={<button className="btn btn-ghost btn-sm" onClick={() => setView("calendar")}>Calendar →</button>}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 10 }}>
              {thisWeek.filter((d) => d.kind !== "off").map((d) => (
                <div key={d.day} className="card" style={{ padding: "10px 12px", borderTop: `3px solid ${d.locId ? locOf(d.locId).color : "#b0a890"}`, outline: d.day === REF.cycleDay ? "2px solid var(--navy)" : "none" }}>
                  <div className="cdy mono" style={{ fontSize: ".62rem", color: "var(--muted)" }}>DAY {d.day}{d.day === REF.cycleDay ? " · TODAY" : ""}</div>
                  <div style={{ fontFamily: "var(--display)", fontWeight: 700, fontSize: ".84rem", color: "var(--navy)" }}>{d.loc}</div>
                  {d.win && <div className="mono" style={{ fontSize: ".66rem", color: "var(--red-dark)", fontWeight: 600 }}>{d.win}</div>}
                </div>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

/* ---------------- FLEET LIST (fleet.png layout) ---------------- */

function Fleet({ vehicles, openVehicle, toast, station = "all" }) {
  const [q, setQ] = useState("");
  const [st, setSt] = useState("all");
  const [lc, setLc] = useState(station);
  const list = useMemo(() => vehicles.filter((v) =>
    (st === "all" || v.status === st) && (lc === "all" || v.loc === lc) &&
    (!q || (v.unit + v.chassis + v.vin + v.driver + v.cls).toLowerCase().includes(q.toLowerCase()))
  ), [vehicles, q, st, lc]);
  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "end", gap: 12, marginBottom: 14 }}>
        <div>
          <div className="eyebrow">{RFP.customer}</div>
          <h1 style={{ fontSize: "1.7rem", margin: "4px 0 0" }}>Fleet — {list.length} of {vehicles.length} units</h1>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input className="input" style={{ width: 220 }} placeholder="Search unit, VIN, chassis, driver" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="select" style={{ width: 160 }} value={lc} onChange={(e) => setLc(e.target.value)}>
            <option value="all">All stations</option>
            {LOCATIONS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <select className="select" style={{ width: 160 }} value={st} onChange={(e) => setSt(e.target.value)}>
            <option value="all">Status: all</option>
            <option value="overdue">Service overdue</option>
            <option value="due">Due soon</option>
            <option value="oos">Out of service</option>
            <option value="contact">Contact issue</option>
            <option value="ok">Up to date</option>
          </select>
        </div>
      </div>
      <div className="card" style={{ overflow: "hidden" }}>
        <div className="fhead">
          <span className="lbl">Asset</span><span className="lbl"></span>
          <span className="lbl fcol-hide" style={{ textAlign: "left" }}>Year</span>
          <span className="lbl fcol-hide">Usage</span>
          <span className="lbl fcol-hide">Last service</span>
          <span className="lbl fcol-hide">Next due</span>
          <span className="lbl">Status and actions</span>
        </div>
        {list.map((v) => {
          const m = STATUS_META[v.status];
          return (
            <div className="frow" key={v.id}>
              <VThumb body={v.body} />
              <div>
                <div style={{ fontFamily: "var(--display)", fontWeight: 700, color: "var(--navy)", fontSize: ".95rem" }}>{v.unit} · {v.chassis}</div>
                <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 3, flexWrap: "wrap" }}>
                  <span className="plate">🚑 {v.vin.slice(-6)}</span>
                  <span style={{ fontSize: ".72rem", color: "var(--muted)" }}>{v.cls} · <span style={{ color: locOf(v.loc).color, fontWeight: 700 }}>{locOf(v.loc).name}</span></span>
                </div>
                <button className="btn btn-ghost btn-sm" style={{ marginTop: 6 }} onClick={() => openVehicle(v)}>Details</button>
              </div>
              <div className="fcol-hide mono" style={{ fontSize: ".82rem" }}>{v.year}</div>
              <div className="fcol-hide mono" style={{ fontSize: ".82rem" }}>{(v.miles / 1000).toFixed(1)}k mi</div>
              <div className="fcol-hide mono" style={{ fontSize: ".82rem" }}>{fmtS(v.lastService)}</div>
              <div className="fcol-hide mono" style={{ fontSize: ".82rem", color: v.status === "overdue" ? "var(--red-dark)" : "inherit", fontWeight: v.status === "overdue" ? 700 : 400 }}>{fmtS(v.nextService)}</div>
              <div className="statusact">
                <div>
                  <StatusPill status={v.status} days={v.overdueDays} />
                  <div className="ssub" style={{ marginTop: 3 }}>
                    {v.status === "overdue" ? (v.neverServiced ? "never serviced" : `${v.overdueDays} days past cycle`) : v.status === "due" ? (v.openRequests.length ? "service requested" : `due ${fmtS(v.nextService)}`) : v.status === "oos" ? "Fleet Manager notified" : v.status === "contact" ? `driver ${v.slack} unreachable` : `decal: next ${fmtS(v.nextService)}`}
                  </div>
                </div>
                <button className={`btn btn-sm ${m.btn}`} onClick={() => openVehicle(v)}>{m.action}</button>
              </div>
            </div>
          );
        })}
        {list.length === 0 && <div style={{ padding: 30, textAlign: "center", color: "var(--muted)" }}>No units match. Clear the search or filters to see the full fleet.</div>}
      </div>
    </div>
  );
}

/* ---------------- VEHICLE DETAIL ---------------- */

const REQUEST_REASONS = [
  "Standard monthly service (early)",
  "Air filter — quarterly sweep",
  "Concern: noise / leak / warning light",
  "Tire issue",
];

function VehicleDetail({ v, back, toast, requestService, addNote, isCustomer, logService, setOutOfService, updateContact }) {
  const [tab, setTab] = useState("timeline");
  const [showReq, setShowReq] = useState(false);
  const [reqReason, setReqReason] = useState(REQUEST_REASONS[0]);
  const [showOOS, setShowOOS] = useState(false);
  const [oosReason, setOosReason] = useState("");
  const [showLog, setShowLog] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [contact, setContact] = useState({ driver: v.driver, slack: v.slack });
  const [noteTxt, setNoteTxt] = useState("");
  // Which action is saving. A dialog stays open until its change saves, so a failure keeps what was typed.
  const [busy, setBusy] = useState(null);
  const run = async (what, work, onSaved) => {
    if (busy) return;
    setBusy(what);
    const ok = await work();
    setBusy(null);
    if (ok) onSaved?.();
  };
  const submitNote = () => {
    const text = noteTxt.trim();
    if (text) run("note", () => addNote(v.id, text), () => setNoteTxt(""));
  };
  const parts = PARTS[v.parts] || { oilFilter: "—", airFilter: "—", cabinFilter: null, oilQts: 0 };
  const myTsbs = TSBS.filter((t) => t.applies.some((a) => v.chassis.startsWith(a) || a === v.chassis));

  return (
    <div>
      <button className="btn btn-ghost btn-sm" onClick={back} style={{ marginBottom: 14 }}>← Back to Fleet</button>
      {/* profile header */}
      <div className="card vp-head">
        <div>
          <div className="eyebrow">{v.cls}</div>
          <h1 className="vp-title">{v.unit} · {v.chassis}</h1>
          <div className="vp-meta">
            <span>{v.year}</span>
            <span>{v.engine}</span>
            <span>{v.body === "box" ? "Modular box" : v.body === "van" ? "Van" : v.body === "suv" ? "SUV" : "Pickup"}</span>
            <span style={{ color: locOf(v.loc).color }}>{locOf(v.loc).name}</span>
          </div>
          {v.outOfService && v.outOfServiceReason && (
            <div className="card" style={{ background: "#fff7f7", borderColor: "#f3c9ca", padding: "9px 12px", marginBottom: 12, fontSize: ".84rem" }}><b>Out of service:</b> {v.outOfServiceReason}</div>
          )}
          <div className="vp-rows">
            <div className="vp-row"><span>Last service date</span><b className="mono">{fmtS(v.lastService)}</b></div>
            <div className="vp-row"><span>Next service due</span><b className="mono" style={v.status === "overdue" ? { color: "var(--red-dark)" } : null}>{fmtS(v.nextService)}{v.status === "overdue" && !v.neverServiced ? ` · ${v.overdueDays}d overdue` : ""}</b></div>
            <div className="vp-row"><span>VIN</span><b className="mono" style={{ fontSize: ".78rem" }}>{v.vin}</b></div>
            <div className="vp-row"><span>Last usage reading</span><b className="mono">{v.miles.toLocaleString()} mi</b></div>
            <div className="vp-row"><span>Driver</span><b>{v.driver} <span className="mono" style={{ color: "var(--muted)", fontWeight: 500, fontSize: ".76rem" }}>{v.slack}</span></b></div>
            <div className="vp-row"><span>Status</span><StatusPill status={v.status} days={v.overdueDays} /></div>
          </div>
          <div className="vp-actions">
            {!isCustomer && <button className="btn btn-navy" onClick={() => setShowLog(true)}>Log service</button>}
            <button className="btn btn-red" onClick={() => setShowReq(true)}>Request service</button>
            {!isCustomer && <button className="btn btn-ghost" onClick={() => toast(`Decal printed: ${v.unit} — next service ${fmtS(v.nextService)} @ ${(v.miles + 5000).toLocaleString()} mi`)}>Print decal</button>}
            {v.driverContactIssue && <button className="btn btn-ghost" onClick={() => setShowContact(true)}>Update driver contact</button>}
            {v.outOfService
              ? <button className="btn btn-ghost" disabled={busy === "rts"} onClick={() => run("rts", () => setOutOfService(v.id, false, ""))} style={{ color: "var(--ok)" }}>{busy === "rts" ? "Saving…" : "Return to service"}</button>
              : <button className="btn btn-ghost" onClick={() => setShowOOS(true)} style={{ color: "var(--red-dark)", borderColor: "#f3c9ca" }}>Report out of service</button>}
          </div>
        </div>
        <div className="vp-img">
          {v.body === "box"
            ? <img src={AMB_PHOTO} alt={`${v.unit} — Mercy Regional EMS ambulance`} />
            : <div className="svgbig"><VThumb body={v.body} w={340} h={170} /></div>}
        </div>
      </div>

      <div className="secgrid">
        {/* LEFT column — specs */}
        <div>
          <Section title="Vehicle specs">
            <SpecRow k="Chassis" v={v.chassis} />
            <SpecRow k="Engine" v={v.engine} />
            <SpecRow k="Year" v={v.year} monoV />
            <SpecRow k="Mileage" v={v.miles.toLocaleString() + " mi"} monoV />
            <SpecRow k="VIN" v={v.vin} monoV />
            <SpecRow k="Class" v={v.cls} />
            <SpecRow k="Home station" v={locOf(v.loc).name} />
          </Section>
          <Section title={`Parts specs — per ${RFP.customer} contract`}>
            <SpecRow k="Oil filter" v={parts.oilFilter} monoV />
            <SpecRow k="Engine air filter" v={parts.airFilter} monoV />
            <SpecRow k="Cabin air filter" v={parts.cabinFilter || "N/A (E-Series)"} monoV />
            <SpecRow k="Oil capacity" v={parts.oilQts.toFixed(1) + " qt"} monoV />
            <p style={{ fontSize: ".72rem", color: "var(--muted)", marginTop: 8 }}>Ford/Motorcraft parts only, per contract. {RFP.marker}.</p>
          </Section>
          <Section title="Oil spec">
            <SpecRow k="Grade" v={RFP.oil.grade} />
            <SpecRow k="Brand" v={RFP.oil.brand} />
            <SpecRow k="Ford spec" v={RFP.oil.spec} monoV />
            <SpecRow k="Fill" v="To factory level" />
          </Section>
          <Section title="Service times">
            <SpecRow k="Oil & filter" v="Every visit (monthly)" />
            <SpecRow k="Engine air filter" v={`Every ${RFP.intervals.air} days · next ${fmtS(v.airFilterDue)}`} />
            {v.cabinFilterDue && <SpecRow k="Cabin filter" v={`Every ${RFP.intervals.cabin} days · next ${fmtS(v.cabinFilterDue)}`} />}
            <SpecRow k="Station window" v={locOf(v.loc).cadence} />
            <SpecRow k="Next service due" v={fmtS(v.nextService)} monoV />
          </Section>
          <Section title="Driver — Slack connected">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div>
                <b style={{ fontFamily: "var(--display)", color: "var(--navy)" }}>{v.driver}</b>
                <div className="mono" style={{ fontSize: ".76rem", color: "var(--muted)" }}>{v.slack} · #mercy-fleet</div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowContact(true)}>Edit</button>
                <button className="btn btn-navy btn-sm" onClick={() => toast(`Opening Slack DM with ${v.slack}…`)}>💬 Message</button>
              </div>
            </div>
            <p style={{ fontSize: ".72rem", color: "var(--muted)", marginTop: 8 }}>Service reminders and "unit unavailable" replies post automatically to #mercy-fleet.</p>
          </Section>
        </div>

        {/* RIGHT column — timeline + tabs */}
        <div>
          <div style={{ display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" }}>
            {[["timeline", "Service timeline"], ["invoices", `Invoices (${v.invoices.length})`], ["inspections", "Inspection reports"], ["tsbs", `TSBs (${myTsbs.length})`], ["notes", `Notes (${v.notes.length + v.hist.filter(h => h.note).length})`]].map(([k, lab]) => (
              <button key={k} className={`btn btn-sm ${tab === k ? "btn-navy" : "btn-ghost"}`} onClick={() => setTab(k)}>{lab}</button>
            ))}
          </div>

          {tab === "timeline" && (
            <Section title="Service history — timeline">
              <div className="tline">
                <div className="tev next">
                  <div className="tdate">SCHEDULED · {fmt(v.nextService)}</div>
                  <div className="twhat">Next mobile service — {locOf(v.loc).name}</div>
                  <div style={{ fontSize: ".8rem", color: "var(--muted)" }}>{locOf(v.loc).cadence}. Decal will be updated on the windshield.</div>
                  <div className="chips">{RFP.services.slice(0, 4).map((s) => <span className="chip" key={s}>{s}</span>)}{RFP.services.length > 4 && <span className="chip">+{RFP.services.length - 4} more</span>}</div>
                </div>
                {v.openRequests.map((q) => (
                  <div className="tev next" key={q.id}>
                    <div className="tdate">REQUESTED · {fmt(q.date)} · by {q.requestedBy}</div>
                    <div className="twhat">{q.reason}</div>
                    <div style={{ fontSize: ".8rem", color: "var(--muted)" }}>Open — completed by the next logged visit.</div>
                  </div>
                ))}
                {v.hist.length === 0 && <p style={{ color: "var(--muted)", fontSize: ".85rem" }}>No visits logged yet.</p>}
                {v.hist.map((h, i) => (
                  <div className="tev" key={h.id || i}>
                    <div className="tdate">{fmt(h.date)} · {h.miles.toLocaleString()} mi · tech {h.tech}</div>
                    <div className="twhat">Mobile service completed</div>
                    <div className="chips">{h.items.map((it) => <span className="chip done" key={it}>✓ {it}</span>)}</div>
                    <div style={{ fontSize: ".74rem", color: "var(--muted)", marginTop: 5 }}>Decal: next due {fmtS(h.decal)} · invoice batched to {locOf(v.loc).name}</div>
                    {h.note && <div style={{ fontSize: ".8rem", marginTop: 6, background: "#fdf3e0", border: "1px solid #f3e2bd", borderRadius: 6, padding: "7px 10px", color: "#7a5505" }}><b>Tech note:</b> {h.note}</div>}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {tab === "invoices" && (
            <Section title={`Invoices — ${v.unit}`} pad={false}>
              <table className="tbl">
                <thead><tr><th>Invoice</th><th>Date</th><th>Description</th><th>Batch</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>{v.invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="mono" style={{ fontWeight: 600 }}>{inv.id}</td>
                    <td className="mono">{fmtS(inv.date)}</td>
                    <td>{inv.desc}</td>
                    <td style={{ fontSize: ".78rem", color: "var(--muted)" }}>{inv.batch}</td>
                    <td className="mono" style={{ fontWeight: 700, color: "var(--navy)" }}>{money(inv.amount)}</td>
                    <td><span className={`pill ${inv.status === "Paid" ? "p-ok" : "p-due"}`}><span className="dot" />{inv.status}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            </Section>
          )}

          {tab === "inspections" && (
            <Section title="Inspection reports">
              {v.inspections.map((ins, i) => (
                <div key={i} className="card" style={{ padding: "12px 14px", marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                    <b style={{ fontFamily: "var(--display)", color: "var(--navy)" }}>{ins.type}</b>
                    <span className={`pill ${ins.result === "Pass" ? "p-ok" : "p-due"}`}><span className="dot" />{ins.result}</span>
                  </div>
                  <div className="mono" style={{ fontSize: ".74rem", color: "var(--muted)", margin: "3px 0 6px" }}>{fmt(ins.date)}</div>
                  <div style={{ fontSize: ".82rem" }}>Brakes: {ins.brakes} · Tires: {ins.tires}</div>
                </div>
              ))}
            </Section>
          )}

          {tab === "tsbs" && (
            <Section title={`Technical service bulletins — ${v.chassis}`}>
              {myTsbs.length === 0 && <p style={{ color: "var(--muted)" }}>No open bulletins for this chassis.</p>}
              {myTsbs.map((t) => (
                <div key={t.id} className="card" style={{ padding: "12px 14px", marginBottom: 10, borderLeft: "3px solid var(--warn)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <b style={{ fontFamily: "var(--display)", color: "var(--navy)" }}>{t.id} — {t.title}</b>
                    <span className="mono" style={{ fontSize: ".72rem", color: "var(--muted)" }}>{t.date}</span>
                  </div>
                  <div style={{ fontSize: ".82rem", marginTop: 4 }}><b>Action:</b> {t.action}</div>
                </div>
              ))}
              <p style={{ fontSize: ".7rem", color: "var(--muted)" }}>Sample bulletin data — connects to OEM feed in production.</p>
            </Section>
          )}

          {tab === "notes" && (
            <Section title="Service notes">
              <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                <input className="input" placeholder={`Add a note for ${v.unit}…`} value={noteTxt} disabled={busy === "note"} onChange={(e) => setNoteTxt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") submitNote(); }} />
                <button className="btn btn-navy" disabled={busy === "note" || !noteTxt.trim()} onClick={submitNote}>{busy === "note" ? "Adding…" : "Add"}</button>
              </div>
              {v.notes.map((n, i) => (
                <div key={i} style={{ padding: "9px 0", borderBottom: "1px dashed #efece4", fontSize: ".86rem" }}>
                  <div className="mono" style={{ fontSize: ".7rem", color: "var(--muted)" }}>{fmt(n.when)} · {n.who}</div>{n.text}
                </div>
              ))}
              {v.hist.filter((h) => h.note).map((h, i) => (
                <div key={"h" + i} style={{ padding: "9px 0", borderBottom: "1px dashed #efece4", fontSize: ".86rem" }}>
                  <div className="mono" style={{ fontSize: ".7rem", color: "var(--muted)" }}>{fmt(h.date)} · tech {h.tech}</div>{h.note}
                </div>
              ))}
              {v.notes.length === 0 && v.hist.filter((h) => h.note).length === 0 && <p style={{ color: "var(--muted)", fontSize: ".85rem" }}>No notes yet. Add the first one above.</p>}
            </Section>
          )}
        </div>
      </div>

      {showReq && (
        <Modal title={`Request service — ${v.unit}`} onClose={() => setShowReq(false)}>
          <p style={{ fontSize: ".86rem", marginBottom: 12 }}>This adds {v.unit} to the next make-up window and pings the route plan. The driver ({v.slack}) gets a Slack heads-up.</p>
          <label className="lbl">What's needed?</label>
          <select className="select" style={{ margin: "5px 0 12px" }} value={reqReason} onChange={(e) => setReqReason(e.target.value)}>
            {REQUEST_REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
          <button className="btn btn-red" style={{ width: "100%", justifyContent: "center" }} disabled={busy === "req"} onClick={() => run("req", () => requestService(v.id, reqReason), () => setShowReq(false))}>{busy === "req" ? "Submitting…" : "Submit request"}</button>
        </Modal>
      )}
      {showOOS && (
        <Modal title={`Report ${v.unit} out of service`} onClose={() => setShowOOS(false)}>
          <div className="card" style={{ background: "#fff7f7", borderColor: "#f3c9ca", padding: "12px 14px", marginBottom: 14, fontSize: ".85rem" }}>
            Per the {RFP.customer} contract, units found damaged or unable to respond require <b>immediate notification</b> of the Fleet Manager:<br />
            <b style={{ fontFamily: "var(--display)" }}>{RFP.fleetMgr.name} · {RFP.fleetMgr.phone}</b>
          </div>
          <label className="lbl">What's wrong?</label>
          <input className="input" style={{ margin: "5px 0 14px" }} placeholder="e.g. Coolant leak — unit can't respond" value={oosReason} onChange={(e) => setOosReason(e.target.value)} />
          <button className="btn btn-red" style={{ width: "100%", justifyContent: "center", marginBottom: 8 }} disabled={!oosReason.trim() || busy === "oos"} onClick={() => run("oos", () => setOutOfService(v.id, true, oosReason.trim()), () => { setShowOOS(false); setOosReason(""); })}>{busy === "oos" ? "Saving…" : "Mark out of service"}</button>
          <a className="btn btn-ghost" style={{ width: "100%", justifyContent: "center", textDecoration: "none" }} href={`tel:${RFP.fleetMgr.phone.replace(/[^0-9+]/g, "")}`}>📞 Call {RFP.fleetMgr.name}</a>
        </Modal>
      )}
      {showLog && <LogServiceModal v={v} busy={busy === "log"} onClose={() => setShowLog(false)} onSave={(visit) => run("log", () => logService(v, visit), () => setShowLog(false))} />}
      {showContact && (
        <Modal title={`Driver contact — ${v.unit}`} onClose={() => setShowContact(false)}>
          <label className="lbl">Driver</label>
          <input className="input" style={{ margin: "5px 0 12px" }} value={contact.driver} onChange={(e) => setContact({ ...contact, driver: e.target.value })} />
          <label className="lbl">Slack handle</label>
          <input className="input" style={{ margin: "5px 0 16px" }} value={contact.slack} onChange={(e) => setContact({ ...contact, slack: e.target.value })} />
          <button className="btn btn-red" style={{ width: "100%", justifyContent: "center" }} disabled={!contact.driver.trim() || busy === "contact"} onClick={() => run("contact", () => updateContact(v.id, contact.driver.trim(), contact.slack.trim()), () => setShowContact(false))}>{busy === "contact" ? "Saving…" : "Save contact"}</button>
        </Modal>
      )}
    </div>
  );
}

/** Records a completed visit; the checklist starts from the contract's service list. */
function LogServiceModal({ v, busy, onClose, onSave }) {
  const airDue = v.airFilterDue && v.airFilterDue <= new Date(REF.today.getTime() + 14 * 86400000);
  const cabinDue = v.cabinFilterDue && v.cabinFilterDue <= new Date(REF.today.getTime() + 14 * 86400000);
  const base = RFP.services.filter((s) => !/air filter/i.test(s));
  const [checked, setChecked] = useState(() => Object.fromEntries(base.map((s) => [s, true])));
  const [air, setAir] = useState(!!airDue);
  const [cabin, setCabin] = useState(!!cabinDue);
  const [miles, setMiles] = useState(String(v.miles));
  const [note, setNote] = useState("");
  const milesNum = Number(miles);
  const valid = Number.isFinite(milesNum) && milesNum >= v.miles;
  return (
    <Modal title={`Log service — ${v.unit}`} onClose={onClose}>
      <label className="lbl">Odometer (mi)</label>
      <input className="input mono" style={{ margin: "5px 0 4px" }} inputMode="numeric" value={miles} onChange={(e) => setMiles(e.target.value.replace(/[^0-9]/g, ""))} />
      <div style={{ fontSize: ".72rem", color: valid ? "var(--muted)" : "var(--red-dark)", marginBottom: 12 }}>{valid ? `Last reading ${v.miles.toLocaleString()} mi` : `Enter at least ${v.miles.toLocaleString()} mi`}</div>
      <label className="lbl">Completed</label>
      <div style={{ display: "flex", flexDirection: "column", gap: 5, margin: "6px 0 12px", fontSize: ".85rem" }}>
        {base.map((s) => (
          <label key={s} style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={!!checked[s]} onChange={(e) => setChecked({ ...checked, [s]: e.target.checked })} />{s}</label>
        ))}
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={air} onChange={(e) => setAir(e.target.checked)} />Engine air filter {airDue ? <span className="pill p-due" style={{ fontSize: ".66rem" }}>due</span> : null}</label>
        {v.cabinFilterDue && <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={cabin} onChange={(e) => setCabin(e.target.checked)} />Cabin air filter {cabinDue ? <span className="pill p-due" style={{ fontSize: ".66rem" }}>due</span> : null}</label>}
      </div>
      <label className="lbl">Tech note (optional)</label>
      <input className="input" style={{ margin: "5px 0 16px" }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything the next visit should know" />
      <button className="btn btn-red" style={{ width: "100%", justifyContent: "center" }} disabled={!valid || busy} onClick={() => onSave({
        miles: milesNum,
        items: [...base.filter((s) => checked[s]), ...(air ? ["Engine air filter — date/mileage marked on housing (silver marker)"] : []), ...(cabin ? ["Cabin air filter"] : [])],
        airFilterChanged: air, cabinFilterChanged: cabin, techNote: note.trim(),
      })}>{busy ? "Saving…" : "Save visit & invoice"}</button>
    </Modal>
  );
}

/* ---------------- LOCATIONS ---------------- */

function Locations({ vehicles, setView, setLocFilter }) {
  return (
    <div>
      <div className="eyebrow">{LOCATIONS.length} stations · {RFP.customer}</div>
      <h1 style={{ fontSize: "1.7rem", margin: "4px 0 16px" }}>Stations</h1>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 14 }}>
        {LOCATIONS.map((l) => {
          const vs = vehicles.filter((v) => v.loc === l.id);
          const issues = vs.filter((v) => v.status === "overdue" || v.status === "oos");
          return (
            <div key={l.id} className="card" style={{ padding: "16px 18px", borderTop: `4px solid ${l.color}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                <div>
                  <h3 style={{ fontSize: "1.08rem" }}>{l.name}{l.hub && <span style={{ fontSize: ".62rem", color: "#fff", background: l.color, borderRadius: 4, padding: "1px 7px", marginLeft: 8, verticalAlign: "middle", letterSpacing: ".06em" }}>HUB</span>}</h3>
                  <div style={{ fontSize: ".76rem", color: "var(--muted)" }}>{l.address}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: "1.5rem", color: "var(--navy)", lineHeight: 1 }}>{vs.length}</div>
                  <div className="lbl">units</div>
                </div>
              </div>
              <div style={{ margin: "10px 0", fontSize: ".82rem" }}>
                <SpecRow k="Service window" v={l.cadence} />
                <SpecRow k="Round trip" v={l.miles ? l.miles + " mi" : "Base — 0 mi"} monoV />
                <SpecRow k="Attention" v={issues.length ? issues.map((x) => x.unit).join(", ") : "None"} />
              </div>
              <button className="btn btn-navy btn-sm" style={{ width: "100%", justifyContent: "center" }} onClick={() => { setLocFilter(l.id); setView("fleet"); }}>View {l.name} fleet →</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- CALENDAR ---------------- */

function CalendarView({ vehicles }) {
  const load = cycleLoad(vehicles);
  const kindColor = (d) => d.locId ? locOf(d.locId).color : d.kind === "shop" ? "#8c8576" : "#b0a890";
  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "end", gap: 10, marginBottom: 14 }}>
        <div>
          <div className="eyebrow">{SCHEDULE.length}-week rolling cycle · today is day {REF.cycleDay} of {REF.cycleDays}</div>
          <h1 style={{ fontSize: "1.7rem", margin: "4px 0 0" }}>Monthly Service Calendar</h1>
        </div>
        <div style={{ display: "flex", gap: 14, fontFamily: "var(--mono)", fontSize: ".72rem", color: "var(--muted)", flexWrap: "wrap" }}>
          <span><b style={{ color: "var(--navy)" }}>{load.services}</b> unit-services / cycle</span>
          <span><b style={{ color: "var(--navy)" }}>~{load.miles}</b> mi</span>
        </div>
      </div>
      <div className="calwrap">
        <div className="calgrid">
          <div></div>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="calhd">{d}</div>)}
          {SCHEDULE.map((week, wi) => (
            <Fragment key={wi}>
              <div className="wklbl"><span className="w">Week</span><span className="n">{wi + 1}</span></div>
              {week.map((d) => d.kind === "off" ? (
                <div className="ccell off" key={d.day} style={d.day === REF.cycleDay ? { outline: "2px solid var(--navy)" } : null}><div className="cdy">DAY {d.day}</div><div className="cloc" style={{ color: "var(--muted)" }}>Off</div></div>
              ) : (
                <div className={`ccell ${d.kind === "shop" ? "shopday" : ""}`} key={d.day} style={d.day === REF.cycleDay ? { outline: "2px solid var(--navy)" } : null}>
                  <div className="cdy">DAY {d.day}{d.day === REF.cycleDay ? " · TODAY" : ""}</div>
                  <span className="lchip" style={{ background: kindColor(d) }}>{d.chip}</span>
                  <div className="cloc">{d.loc}</div>
                  {d.win && <div className="cwin">{d.win}</div>}
                  {d.det && <div className="cdet">{d.det}</div>}
                </div>
              ))}
            </Fragment>
          ))}
        </div>
      </div>
      <div className="secgrid" style={{ marginTop: 18, gridTemplateColumns: "1fr 1fr" }}>
        <Section title="Stations & round-trip distance">
          {LOCATIONS.map((l) => (
            <div key={l.id} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", fontSize: ".84rem", borderBottom: "1px dashed #efece4" }}>
              <span><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: l.color, marginRight: 8 }} />{l.name}{l.hub ? " (hub, 2×)" : ""}</span>
              <span className="mono" style={{ color: "var(--muted)" }}>{l.miles ? l.miles + " mi" : "base"}</span>
            </div>
          ))}
          {RFP.perUnitTimeNote && <p style={{ fontSize: ".74rem", color: "var(--muted)", marginTop: 10 }}><b>Per-unit time:</b> {RFP.perUnitTimeNote}</p>}
        </Section>
        <Section title="How this schedule runs">
          <ul style={{ paddingLeft: 18, fontSize: ".84rem", display: "flex", flexDirection: "column", gap: 7 }}>
            {RFP.scheduleNotes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </Section>
      </div>
    </div>
  );
}

/* ---------------- INVOICES ---------------- */

function Invoices({ vehicles, toast }) {
  const rows = useMemo(() => {
    const byBatch = {};
    vehicles.forEach((v) => v.invoices.forEach((inv) => {
      byBatch[inv.batch] = byBatch[inv.batch] || { batch: inv.batch, count: 0, total: 0, open: 0 };
      byBatch[inv.batch].count++; byBatch[inv.batch].total += inv.amount;
      if (inv.status !== "Paid") byBatch[inv.batch].open += inv.amount;
    }));
    return Object.values(byBatch);
  }, [vehicles]);
  const allInv = useMemo(() => vehicles.flatMap((v) => v.invoices.map((i) => ({ ...i, unit: v.unit }))).sort((a, b) => b.date - a.date), [vehicles]);
  const recent = allInv.slice(0, 25);
  const submitted = allInv.filter((i) => i.status !== "Paid");
  const mailto = `mailto:${RFP.fleetMgr.email}?subject=${encodeURIComponent(`${RFP.provider.name} invoices — cycle ending ${fmt(REF.today)}`)}&body=${encodeURIComponent(
    `${submitted.length} invoices, ${money(submitted.reduce((t, i) => t + i.amount, 0))} total:\n\n` + submitted.map((i) => `${i.id}  ${i.unit}  ${fmtS(i.date)}  ${money(i.amount)}`).join("\n"))}`;
  return (
    <div>
      <div className="eyebrow">Batched by station, per {RFP.customer} billing terms</div>
      <h1 style={{ fontSize: "1.7rem", margin: "4px 0 16px" }}>Invoices</h1>
      <div className="kpis" style={{ marginBottom: 18 }}>
        {rows.map((r) => (
          <div className="kpi" key={r.batch}>
            <div className="num" style={{ fontSize: "1.3rem" }}>{money(r.total)}</div>
            <div className="lbl">{r.batch}</div>
            <div className="sub">{r.count} invoices · {r.open ? money(r.open) + " open" : "settled"}</div>
          </div>
        ))}
      </div>
      <Section title="Recent invoices" right={<a className="btn btn-red btn-sm" style={{ textDecoration: "none" }} href={mailto}>Email {submitted.length} open invoices to {RFP.fleetMgr.name.split(" ")[0]}</a>} pad={false}>
        <table className="tbl">
          <thead><tr><th>Invoice</th><th>Unit</th><th>Date</th><th>Description</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>{recent.map((i) => (
            <tr key={i.rowId}>
              <td className="mono" style={{ fontWeight: 600 }}>{i.id}</td>
              <td><b style={{ fontFamily: "var(--display)", color: "var(--navy)" }}>{i.unit}</b></td>
              <td className="mono">{fmtS(i.date)}</td><td>{i.desc}</td>
              <td className="mono" style={{ fontWeight: 700 }}>{money(i.amount)}</td>
              <td><span className={`pill ${i.status === "Paid" ? "p-ok" : "p-due"}`}><span className="dot" />{i.status}</span></td>
            </tr>
          ))}</tbody>
        </table>
      </Section>
    </div>
  );
}

/* ---------------- USERS ---------------- */

function Users({ users, saveUser, toast }) {
  const [show, setShow] = useState(false);
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: "", email: "", role: "Technician", org: "Bob's Auto" });
  const open = (u) => { setEdit(u); setF(u ? { name: u.name, email: u.email, role: u.role, org: u.org } : { name: "", email: "", role: "Technician", org: "Bob's Auto" }); setShow(true); };
  const save = async () => {
    const name = f.name.trim(), email = f.email.trim();
    if (!name || !email) { toast("Enter a name and an email"); return; }
    setBusy(true);
    const ok = await saveUser({ ...f, name, email, active: edit ? edit.active : true }, edit?.id ?? null,
      edit ? `Updated ${name}` : `${name} added — they can sign up with ${email}`);
    setBusy(false);
    if (ok) setShow(false);
  };
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
        <div>
          <div className="eyebrow">Roles: Admin · Technician · Customer (Mercy)</div>
          <h1 style={{ fontSize: "1.7rem", margin: "4px 0 0" }}>Users & Access</h1>
        </div>
        <button className="btn btn-red" onClick={() => open(null)}>+ Add user</button>
      </div>
      <Section title={`${users.length} accounts`} pad={false}>
        <table className="tbl">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Organization</th><th>Status</th><th></th></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id} style={{ opacity: u.active ? 1 : 0.55 }}>
              <td><b style={{ fontFamily: "var(--display)", color: "var(--navy)" }}>{u.name}</b></td>
              <td className="mono" style={{ fontSize: ".78rem" }}>{u.email}</td>
              <td><span className={`pill ${u.role === "Admin" ? "p-over" : u.role === "Technician" ? "p-contact" : "p-ok"}`}><span className="dot" />{u.role}</span></td>
              <td>{u.org}</td>
              <td>{u.active ? "Active" : "Deactivated"}</td>
              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                <button className="btn btn-ghost btn-sm" onClick={() => open(u)}>Edit</button>{" "}
                <button className="btn btn-ghost btn-sm" style={{ color: u.active ? "var(--red-dark)" : "var(--ok)" }} onClick={() => saveUser({ name: u.name, email: u.email, role: u.role, org: u.org, active: !u.active }, u.id, `${u.name} ${u.active ? "deactivated" : "reactivated"}`)}>{u.active ? "Deactivate" : "Reactivate"}</button>
              </td>
            </tr>
          ))}</tbody>
        </table>
      </Section>
      <Section title="What each role can see">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12, fontSize: ".82rem" }}>
          <div className="card" style={{ padding: "12px 14px", borderTop: "3px solid var(--red)" }}><b style={{ fontFamily: "var(--display)" }}>Admin</b><p>Everything — users, invoicing, DEQ log, schedule edits.</p></div>
          <div className="card" style={{ padding: "12px 14px", borderTop: "3px solid #5563c9" }}><b style={{ fontFamily: "var(--display)" }}>Technician</b><p>Fleet, vehicle details, timelines, notes, calendar. No user admin.</p></div>
          <div className="card" style={{ padding: "12px 14px", borderTop: "3px solid var(--ok)" }}><b style={{ fontFamily: "var(--display)" }}>Customer (Mercy)</b><p>Their fleet's live status, timelines, invoices, calendar + request service. The portal that keeps the contract sticky.</p></div>
        </div>
      </Section>
      {show && (
        <Modal title={edit ? `Edit ${edit.name}` : "Add user"} onClose={() => setShow(false)}>
          <label className="lbl">Full name</label>
          <input className="input" style={{ margin: "5px 0 12px" }} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <label className="lbl">Email</label>
          <input className="input" style={{ margin: "5px 0 12px" }} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            <div><label className="lbl">Role</label>
              <select className="select" style={{ marginTop: 5 }} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value, org: e.target.value === "Customer (Mercy)" ? "Mercy Regional EMS" : "Bob's Auto" })}>
                <option>Admin</option><option>Technician</option><option>Customer (Mercy)</option>
              </select></div>
            <div><label className="lbl">Organization</label>
              <input className="input" style={{ marginTop: 5 }} value={f.org} onChange={(e) => setF({ ...f, org: e.target.value })} /></div>
          </div>
          <button className="btn btn-red" style={{ width: "100%", justifyContent: "center" }} disabled={busy} onClick={save}>{busy ? "Saving…" : edit ? "Save changes" : "Add user"}</button>
        </Modal>
      )}
    </div>
  );
}

/* ---------------- CHAOS MODE ---------------- */

const chaosFields = (c) => ({ enabled: c.enabled, failurePercent: c.failurePercent, slowPercent: c.slowPercent, maxDelayMs: c.maxDelayMs });
const secs = (ms) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`);
const PROBE_COUNT = 20;
// A probe that took longer than this was slowed by chaos mode; an undisturbed one answers well under it
const SLOW_MS = 400;

function ChaosSlider({ label, hint, value, min, max, step, show, onChange }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <label className="lbl">{label}</label><b className="mono" style={{ color: "var(--navy)" }}>{show(value)}</b>
      </div>
      <input className="range" type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <div style={{ fontSize: ".74rem", color: "var(--muted)" }}>{hint}</div>
    </div>
  );
}

function ChaosView({ chaos, reload, saveChaos }) {
  // Edits not yet saved; null shows what is saved
  const [edits, setEdits] = useState(null);
  const [busy, setBusy] = useState(false);
  const [probes, setProbes] = useState([]);
  const [probing, setProbing] = useState(false);
  useEffect(() => { reload(); }, []);

  if (!chaos) {
    return (
      <Section title="Chaos mode">
        <p style={{ marginBottom: 12 }}>We couldn't reach the fleet-ops service to read the chaos settings.</p>
        <button className="btn btn-navy" onClick={reload}>Try again</button>
      </Section>
    );
  }

  const saved = chaosFields(chaos);
  const form = edits ?? saved;
  const dirty = Object.keys(saved).some((k) => form[k] !== saved[k]);
  const edit = (k, val) => setEdits({ ...form, [k]: val });
  const save = async (next) => {
    setBusy(true);
    if (await saveChaos(next)) setEdits(null);
    setBusy(false);
  };

  const runProbes = async () => {
    setProbing(true);
    const results = Array.from({ length: PROBE_COUNT }, (_, i) => ({ i, state: "running" }));
    setProbes(results);
    await Promise.all(results.map(async (r) => {
      const started = performance.now();
      let next;
      try {
        await fleetOps.probe();
        const ms = performance.now() - started;
        next = { ...r, state: ms >= SLOW_MS ? "slow" : "ok", ms };
      } catch (e) {
        next = { ...r, state: isChaos(e) ? "chaos" : "error", ms: performance.now() - started, why: failureReason(e) };
      }
      setProbes((list) => list.map((x) => (x.i === r.i ? next : x)));
    }));
    setProbing(false);
  };

  const done = probes.filter((p) => p.state !== "running");
  const failed = done.filter((p) => p.state === "chaos" || p.state === "error");
  const slow = done.filter((p) => p.state === "slow");
  const reasons = [...new Set(failed.map((p) => p.why))];
  const DOT = { running: "#c9d3dc", ok: "var(--ok)", slow: "var(--warn)", chaos: "var(--red)", error: "#33424f" };

  return (
    <div>
      <div className="card" style={{ borderLeft: `4px solid ${chaos.enabled ? "var(--red)" : "var(--ok)"}`, padding: "16px 18px", marginBottom: 16, display: "flex", flexWrap: "wrap", gap: 14, alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div className="eyebrow">Chaos mode</div>
          <h2 style={{ fontSize: "1.3rem", margin: "4px 0" }}>{chaos.enabled ? "On — changes fail and slow down on purpose" : "Off — the portal runs normally"}</h2>
          <div style={{ fontSize: ".8rem", color: "var(--muted)" }}>
            {chaos.updatedBy ? `Last changed by ${chaos.updatedBy}${chaos.updatedAt ? ` · ${fmt(new Date(chaos.updatedAt))}` : ""}` : "Never turned on"}
          </div>
        </div>
        <button className={`btn ${chaos.enabled ? "btn-navy" : "btn-red"}`} disabled={busy} onClick={() => save({ ...form, enabled: !chaos.enabled })}>
          {busy ? "Saving…" : chaos.enabled ? "Turn chaos mode off" : dirty ? "Save and turn on" : "Turn chaos mode on"}
        </button>
      </div>

      <div className="secgrid">
        <Section title="Settings">
          <ChaosSlider label="Failures" value={form.failurePercent} min={0} max={100} step={5} show={(n) => `${n}%`} onChange={(n) => edit("failurePercent", n)}
            hint="Share of changes that fail: a timeout, a write conflict, storage unavailable, or a code bug." />
          <ChaosSlider label="Slow changes" value={form.slowPercent} min={0} max={100} step={5} show={(n) => `${n}%`} onChange={(n) => edit("slowPercent", n)}
            hint="Share of changes held up before they run." />
          <ChaosSlider label="Longest delay" value={form.maxDelayMs} min={0} max={10000} step={250} show={secs} onChange={(n) => edit("maxDelayMs", n)}
            hint="A slow change waits up to this long. Timeouts wait this long, at least half a second, then fail." />
          {dirty && (
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn btn-red btn-sm" disabled={busy} onClick={() => save(form)}>{busy ? "Saving…" : "Save settings"}</button>
              <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setEdits(null)}>Discard</button>
            </div>
          )}
          <p style={{ fontSize: ".76rem", color: "var(--muted)", marginTop: 12 }}>
            Applies to every change the portal saves: visits, notes, service requests, vehicle status and users. Signing in and loading the fleet aren't affected. A change takes effect within a few seconds.
          </p>
        </Section>

        <Section title="Try it" right={<button className="btn btn-navy btn-sm" disabled={probing} onClick={runProbes}>{probing ? "Running…" : `Run ${PROBE_COUNT} test operations`}</button>}>
          <p style={{ fontSize: ".85rem" }}>Sends test operations through the same chaos checks a real change goes through, without saving anything. Each one shows up in the traces.</p>
          {probes.length === 0 ? (
            <p style={{ fontSize: ".8rem", color: "var(--muted)", marginTop: 10 }}>{chaos.enabled ? "Run a batch to see the current settings at work." : "Chaos mode is off, so every test operation should succeed quickly."}</p>
          ) : (
            <>
              <div className="probe-dots">
                {probes.map((p) => (
                  <div key={p.i} className="probe-dot" style={{ background: DOT[p.state] }} title={p.state === "running" ? "Running" : `${p.state === "chaos" ? "Failed by chaos mode" : p.state === "error" ? "Failed" : p.state === "slow" ? "Slow" : "OK"} · ${secs(p.ms)}${p.why ? ` · ${p.why}` : ""}`}>
                    {p.state === "running" ? "…" : p.state === "chaos" || p.state === "error" ? "✕" : p.ms >= 1000 ? `${(p.ms / 1000).toFixed(1)}` : "✓"}
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: ".8rem", marginBottom: 8 }}>
                <span><b style={{ color: "var(--ok)" }}>{done.length - failed.length}</b> succeeded</span>
                <span><b style={{ color: "var(--red-dark)" }}>{failed.length}</b> failed</span>
                <span><b style={{ color: "#9a6206" }}>{slow.length}</b> slow</span>
                {done.length > 0 && <span>slowest <b className="mono">{secs(Math.max(...done.map((p) => p.ms)))}</b></span>}
              </div>
              {reasons.length > 0 && (
                <div style={{ fontSize: ".78rem", color: "var(--muted)" }}>
                  <div className="lbl" style={{ marginBottom: 4 }}>Why they failed</div>
                  {reasons.map((r) => <div key={r} className="mono" style={{ padding: "3px 0" }}>{r}</div>)}
                </div>
              )}
            </>
          )}
        </Section>
      </div>
    </div>
  );
}

/* ---------------- APP SHELL ---------------- */

const NAV = [
  { id: "dash", label: "Dashboard", ic: "▦" },
  { id: "fleet", label: "Fleet", ic: "🚑" },
  { id: "locations", label: "Stations", ic: "📍" },
  { id: "calendar", label: "Calendar", ic: "🗓" },
  { id: "invoices", label: "Invoices", ic: "🧾" },
  { id: "users", label: "Users", ic: "👤", admin: true },
  { id: "chaos", label: "Chaos mode", ic: "⚡", admin: true },
];

const ROLES = ["Admin", "Technician", "Customer (Mercy)"];

/** The signed-in portal. `account` is who signed in: { email, name }. */
export function Portal({ account, onSignOut }) {
  const [users, setUsersState] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [ready, setReady] = useState(false);
  const [state, setState] = useState("loading"); // loading | ready | empty | error
  const [viewAs, setViewAs] = useState(null);
  const [view, setView] = useState("dash");
  const [sel, setSel] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [locFilter, setLocFilter] = useState("all");
  const [chaos, setChaos] = useState(null);

  /** Shows a message; `err` marks a failure, which stays up longer. */
  const toast = (msg, kind) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "err" ? 6000 : 3600);
  };

  /** Reads the chaos settings; they change from any admin's portal, so they are read again every half minute. */
  const loadChaos = async () => {
    try { setChaos(await fleetOps.getChaos()); }
    catch (e) { console.error("Could not read the chaos settings", e); }
  };
  useEffect(() => {
    loadChaos();
    const timer = setInterval(loadChaos, 30_000);
    return () => clearInterval(timer);
  }, []);

  /** Loads everything; `quiet` keeps the current screen up while it reloads after a change. */
  const load = async (quiet = false) => {
    if (!quiet) setState("loading");
    try {
      const { ref, fleet, users: staff } = await loadPortal();
      let list = staff;
      // The first time someone signs in, add them to the Users list
      if (!list.some((u) => u.id === staffId(account.email))) {
        const added = await fleetOps.ensureStaff({ name: account.name, email: account.email, role: "Admin", org: "Bob’s Auto", active: true });
        list = [...list, added];
      }
      setUsersState(list);
      if (!ref) { setState("empty"); return; }
      setReferenceData(ref);
      setVehicles(fleet);
      setReady(true);
      setState("ready");
    } catch (e) {
      console.error("Could not load the fleet", e);
      if (!quiet) setState("error");
      else toast("Couldn't refresh the fleet. Reload the page to see the latest.");
    }
  };
  useEffect(() => { load(); }, []);

  const mine = users.find((u) => u.id === staffId(account.email));
  const me = { name: mine?.name || account.name, email: account.email, role: viewAs || mine?.role || "Admin", org: mine?.org || "Bob’s Auto" };
  const isCustomer = me.role === "Customer (Mercy)";

  /**
   * Saves a change through fleet-ops, then reloads so every screen shows what was saved.
   * Resolves to whether it saved, so a dialog can stay open when it didn't.
   */
  const change = async (work, done, failed) => {
    try {
      await work();
    } catch (e) {
      console.error(failed, e);
      toast(failureMessage(e, failed), "err");
      return false;
    }
    await load(true);
    if (done) toast(done);
    return true;
  };

  /** Saves one staff member; `previousId` is their row before an email change, or null for someone new. */
  const saveUser = async (user, previousId, done) => {
    try {
      const saved = await fleetOps.saveStaff(user, previousId);
      setUsersState((list) => [...list.filter((u) => u.id !== previousId && u.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)));
      toast(done);
      return true;
    } catch (e) {
      console.error("Could not save the user", e);
      toast(failureMessage(e, "That change didn't save."), "err");
      return false;
    }
  };

  const saveChaos = async (next) => {
    try {
      const saved = await fleetOps.setChaos(next, me.name);
      setChaos(saved);
      toast(saved.enabled ? `Chaos mode on — ${saved.failurePercent}% of changes fail, ${saved.slowPercent}% run slow` : "Chaos mode off — changes save normally");
      return true;
    } catch (e) {
      console.error("Could not save the chaos settings", e);
      toast("The chaos settings didn't save. Try again.", "err");
      return false;
    }
  };

  const unitOf = (id) => vehicles.find((x) => x.id === id);
  const openVehicle = (v) => { setSel(v.id); setView("vehicle"); };
  const requestService = (id, reason) => change(() => fleetOps.requestService(id, reason, me.name),
    `Service request logged for ${unitOf(id).unit} — added to the make-up window`, "The service request didn't save.");
  const addNote = (id, text) => change(() => fleetOps.addNote(id, text, me.name), "Note added", "The note didn't save.");
  const logService = (v, visit) => change(() => fleetOps.logService({ ...visit, vehicleId: v.id, technician: me.name, openRequestIds: v.openRequests.map((q) => q.id) }),
    `Visit logged for ${v.unit} and invoiced`, "The visit didn't save.");
  const setOutOfService = (id, out, reason) => change(() => fleetOps.updateVehicle(id, { outOfService: out, outOfServiceReason: reason }),
    out ? `${unitOf(id).unit} marked out of service — call ${RFP.fleetMgr.name} now` : `${unitOf(id).unit} is back in service`, "That status change didn't save.");
  const updateContact = (id, driver, slack) => change(() => fleetOps.updateVehicle(id, { driver, slack, driverContactIssue: false }),
    `Driver contact updated for ${unitOf(id).unit}`, "The contact didn't save.");

  if (state !== "ready" || !ready) {
    const msg = {
      loading: { eyebrow: "Loading", title: "Loading the fleet…" },
      error: { eyebrow: "Something went wrong", title: "Fleet unavailable", body: "We couldn't load the fleet. Check your connection and try again.", retry: true },
      empty: { eyebrow: "Almost there", title: "No fleet yet", body: "The fleet data hasn't been loaded. Try again in a few minutes.", retry: true },
    }[state];
    return (
      <AuthShell>
        <div className="eyebrow">{msg.eyebrow}</div>
        <h2 style={{ fontSize: "1.5rem", margin: "6px 0 18px" }}>{msg.title}</h2>
        {msg.body && (
          <div className="card" style={{ padding: 20 }}>
            <p style={{ marginBottom: 14 }}>{msg.body}</p>
            <button className="btn btn-red" style={{ width: "100%", justifyContent: "center" }} onClick={() => load()}>Try again</button>
            <button className="btn btn-ghost" style={{ width: "100%", justifyContent: "center", marginTop: 8 }} onClick={onSignOut}>Sign out</button>
          </div>
        )}
      </AuthShell>
    );
  }

  if (mine && !mine.active) {
    return (
      <AuthShell>
        <div className="eyebrow">Access turned off</div>
        <h2 style={{ fontSize: "1.5rem", margin: "6px 0 18px" }}>Your account is deactivated</h2>
        <div className="card" style={{ padding: 20 }}>
          <p style={{ marginBottom: 14 }}>Ask your administrator to reactivate {account.email}.</p>
          <button className="btn btn-ghost" style={{ width: "100%", justifyContent: "center" }} onClick={onSignOut}>Sign out</button>
        </div>
      </AuthShell>
    );
  }

  const selV = vehicles.find((v) => v.id === sel);
  const nav = NAV.filter((n) => !n.admin || me.role === "Admin");
  // A view the role can't open, such as Users after switching "view as", falls back to the dashboard
  const viewName = view === "vehicle" || nav.some((n) => n.id === view) ? view : "dash";
  const isAdmin = me.role === "Admin";
  const run = todaysRun();

  return (
    <div className="ba-app">
      <style>{CSS}</style>
      <div className="shell">
        <aside className="side">
          <div className="brandbox">
            <div className="bname">BOB'S <span>AUTO</span></div>
            <div className="btag">{RFP.customer} Fleet Portal</div>
          </div>
          <nav className="navlist">
            {nav.map((n) => (
              <button key={n.id} className={`navit ${viewName === n.id || (n.id === "fleet" && viewName === "vehicle") ? "on" : ""}`} onClick={() => { setView(n.id); setLocFilter("all"); if (n.id !== "fleet") setSel(null); }}>
                <span className="ic">{n.ic}</span><span className="navtext">{n.label}</span>
              </button>
            ))}
          </nav>
          <div className="userbox">
            <div className="utxt">
              <b style={{ fontFamily: "var(--display)" }}>{me.name}</b>
              <div style={{ fontSize: ".68rem", color: "#9fb2c2" }}>{me.role} · {me.org}</div>
              <label style={{ display: "block", fontSize: ".6rem", textTransform: "uppercase", letterSpacing: ".12em", color: "#9fb2c2", marginTop: 10 }}>Demo — view as
                <select className="select" style={{ marginTop: 4, padding: "5px 8px", fontSize: ".78rem" }} value={me.role} onChange={(e) => setViewAs(e.target.value)}>
                  {ROLES.map((r) => <option key={r}>{r}</option>)}
                </select>
              </label>
            </div>
            <button className="btn btn-ghost btn-sm" style={{ marginTop: 8, width: "100%", justifyContent: "center", background: "transparent", color: "#cfdbe6", borderColor: "rgba(255,255,255,.25)" }} onClick={onSignOut}>Sign out</button>
          </div>
        </aside>
        <div className="main">
          <div className="topbar">
            <div style={{ fontSize: ".82rem", color: "var(--muted)" }}>
              <b style={{ color: "var(--navy)", fontFamily: "var(--display)" }}>{RFP.customer}</b> · {vehicles.length} units · {LOCATIONS.length} stations · cycle day {REF.cycleDay} of {REF.cycleDays}
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {chaos?.enabled && (isAdmin
                ? <button className="pill chaos-on" title="Open the chaos settings" onClick={() => setView("chaos")}>⚡ Chaos mode on</button>
                : <span className="pill chaos-on" style={{ cursor: "default" }} title="Some changes fail or run slowly on purpose">⚡ Chaos mode on</span>)}
              <span className={`pill ${run.cls}`}><span className="dot" />{run.text}</span>
              {/* The Kinotic assistant, acting as the signed-in user; its drawer opens on the right */}
              <kinotic-use></kinotic-use>
              <a href={`tel:${RFP.provider.phone.replace(/[^0-9+]/g, "")}`} className="btn btn-red btn-sm" style={{ textDecoration: "none" }}>📞 {RFP.provider.phone}</a>
            </div>
          </div>
          <div className="content">
            {viewName === "dash" && <Dashboard vehicles={vehicles} setView={setView} openVehicle={openVehicle} isCustomer={isCustomer} />}
            {viewName === "fleet" && <Fleet key={locFilter} vehicles={vehicles} openVehicle={openVehicle} toast={toast} station={locFilter} />}
            {viewName === "vehicle" && selV && <VehicleDetail key={selV.id} v={selV} back={() => setView("fleet")} toast={toast} requestService={requestService} addNote={addNote} isCustomer={isCustomer} logService={logService} setOutOfService={setOutOfService} updateContact={updateContact} />}
            {viewName === "locations" && <Locations vehicles={vehicles} setView={setView} setLocFilter={setLocFilter} />}
            {viewName === "calendar" && <CalendarView vehicles={vehicles} />}
            {viewName === "invoices" && <Invoices vehicles={vehicles} toast={toast} />}
            {viewName === "users" && <Users users={users} saveUser={saveUser} toast={toast} />}
            {viewName === "chaos" && <ChaosView chaos={chaos} reload={loadChaos} saveChaos={saveChaos} />}
          </div>
          <div style={{ marginTop: "auto", padding: "14px 26px", borderTop: "1px solid var(--line)", fontSize: ".72rem", color: "var(--muted)", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
            <span>{RFP.provider.name} · Mobile Fleet Division · {RFP.provider.address}</span>
            <span>Contract contact: {RFP.fleetMgr.name} · {RFP.fleetMgr.phone}</span>
          </div>
        </div>
      </div>
      <div className="toasts">{toasts.map((t) => <div className={`toast ${t.kind === "err" ? "err" : ""}`} key={t.id} role={t.kind === "err" ? "alert" : "status"}>{t.msg}</div>)}</div>
    </div>
  );
}
