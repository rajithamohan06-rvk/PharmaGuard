import { type FormEvent, useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Cloud,
  Copy,
  FileCheck2,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PackageCheck,
  Plus,
  QrCode,
  Radio,
  Search,
  Shield,
  ShieldCheck,
  Snowflake,
  Truck,
  X,
  Zap,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { User } from "@supabase/supabase-js";
import AuthScreen from "./components/AuthScreen";
import { fetchBaselWeather, searchDrugLabel, type DrugLabel, type LocalWeather } from "./lib/api";
import { hasPartialSupabaseConfig, supabase } from "./lib/supabase";

const passportSchema = z.object({
  batchId: z.string().trim().min(5, "Enter a batch ID with at least 5 characters."),
});

type PassportForm = z.infer<typeof passportSchema>;
type NavItem = "Overview" | "Shipments" | "Passports" | "Alerts";
type DashboardProps = {
  userEmail: string | null;
  onSignOut?: () => Promise<string | null>;
};

const initialReadings = [
  { time: "08:00", temperature: 4.7 },
  { time: "09:00", temperature: 4.5 },
  { time: "10:00", temperature: 4.8 },
  { time: "11:00", temperature: 4.4 },
  { time: "12:00", temperature: 4.6 },
  { time: "13:00", temperature: 4.3 },
  { time: "14:00", temperature: 4.5 },
  { time: "15:00", temperature: 4.4 },
  { time: "16:00", temperature: 4.6 },
  { time: "17:00", temperature: 4.2 },
  { time: "18:00", temperature: 4.4 },
  { time: "19:00", temperature: 4.3 },
];

const shipments = [
  { id: "PG-2849-AX", product: "Comirnaty", type: "mRNA vaccine · 30 μg", from: "Pfizer, Puurs", to: "University Hospital Basel", status: "In transit", progress: 68, eta: "Today, 18:40", tone: "blue" },
  { id: "PG-2848-BK", product: "Humira", type: "Adalimumab · 40 mg", from: "AbbVie, Ludwigshafen", to: "Kantonsspital Aarau", status: "Verified", progress: 100, eta: "Delivered 14:22", tone: "green" },
  { id: "PG-2847-CQ", product: "Insulin glargine", type: "Biologic · 100 units/ml", from: "Sanofi, Frankfurt", to: "Pharmacy am Marktplatz", status: "In transit", progress: 34, eta: "Tomorrow, 08:15", tone: "blue" },
];

const navItems: Array<{ label: NavItem; icon: typeof LayoutDashboard }> = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Shipments", icon: Truck },
  { label: "Passports", icon: FileCheck2 },
  { label: "Alerts", icon: Bell },
];

function Dashboard({ userEmail, onSignOut }: DashboardProps) {
  const [activeNav, setActiveNav] = useState<NavItem>("Overview");
  const [isVerifyOpen, setIsVerifyOpen] = useState(false);
  const [isDrugOpen, setIsDrugOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [verification, setVerification] = useState<{ batchId: string; valid: boolean } | null>(null);
  const [toast, setToast] = useState("");
  const [weather, setWeather] = useState<LocalWeather | null>(null);
  const [weatherError, setWeatherError] = useState("");
  const [drug, setDrug] = useState<DrugLabel | null>(null);
  const [drugError, setDrugError] = useState("");
  const [drugLoading, setDrugLoading] = useState(false);
  const [readings, setReadings] = useState(initialReadings);
  const [excursionActive, setExcursionActive] = useState(false);
  const [clock, setClock] = useState(new Date());
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PassportForm>({ resolver: zodResolver(passportSchema) });

  useEffect(() => {
    let active = true;
    fetchBaselWeather()
      .then((result) => {
        if (active) {
          setWeather(result);
          setWeatherError("");
        }
      })
      .catch((error: unknown) => {
        if (active) setWeatherError(error instanceof Error ? error.message : "Could not load local weather.");
      });
    const timer = window.setInterval(() => setClock(new Date()), 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      setClock(now);
      setReadings((current) => [
        ...current.slice(1),
        {
          time: now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
          temperature: excursionActive ? 8.1 : Number((4.1 + Math.random() * 0.8).toFixed(1)),
        },
      ]);
    }, 20_000);
    return () => window.clearInterval(timer);
  }, [excursionActive]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const displayReadings = useMemo(() => readings.map((reading, index) => (
    index === readings.length - 1 && excursionActive ? { ...reading, temperature: 8.1 } : reading
  )), [excursionActive, readings]);

  function showToast(message: string) {
    setToast(message);
  }

  function submitPassport({ batchId }: PassportForm) {
    const normalized = batchId.toUpperCase();
    setVerification({ batchId: normalized, valid: normalized === "PG-2849-AX" || normalized === "PG-2848-BK" });
  }

  function closeVerification() {
    setIsVerifyOpen(false);
    setVerification(null);
    reset();
  }

  async function submitDrugSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const term = String(formData.get("drug") ?? "").trim();
    if (!term) {
      setDrugError("Enter a medicine name to search.");
      return;
    }
    setDrugLoading(true);
    setDrugError("");
    setDrug(null);
    try {
      const result = await searchDrugLabel(term);
      if (result) setDrug(result);
      else setDrugError("No matching drug label was found in the FDA database.");
    } catch (error) {
      setDrugError(error instanceof Error ? error.message : "The FDA lookup failed. Please try again.");
    } finally {
      setDrugLoading(false);
    }
  }

  function toggleExcursion() {
    const next = !excursionActive;
    setExcursionActive(next);
    setReadings((current) => current.map((item, index) => (
      index === current.length - 1 ? { ...item, temperature: next ? 8.1 : 4.3 } : item
    )));
    if (next) setActiveNav("Alerts");
    showToast(next ? "Temperature excursion simulated — batch flagged for review." : "Simulated excursion resolved.");
  }

  async function copyPassportId() {
    try {
      await navigator.clipboard.writeText("PG-2849-AX");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast("Clipboard access is unavailable in this browser.");
    }
  }

  const title = activeNav === "Overview" ? "Good afternoon, Alex" : activeNav;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${isMobileMenuOpen ? "sidebar-open" : ""}`}>
        <a className="brand" href="#" aria-label="PharmaGuard home">
          <span className="brand-mark"><ShieldCheck size={21} strokeWidth={2.2} /></span>
          <span className="brand-name">pharma<span>guard</span></span>
        </a>
        <div className="workspace-switcher">
          <span className="workspace-avatar">B</span>
          <span className="workspace-copy"><strong>Basel Health Network</strong><small>Workspace</small></span>
          <ChevronDown size={15} />
        </div>
        <p className="nav-caption">WORKSPACE</p>
        <nav className="main-nav" aria-label="Main navigation">
          {navItems.map(({ label, icon: Icon }) => (
            <button
              className={`nav-link ${activeNav === label ? "active" : ""}`}
              key={label}
              onClick={() => { setActiveNav(label); setIsMobileMenuOpen(false); }}
            >
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {label === "Alerts" && <span className="nav-count">{excursionActive ? "3" : "2"}</span>}
            </button>
          ))}
        </nav>
        <p className="nav-caption nav-caption-tools">TOOLS</p>
        <button className="nav-link" onClick={() => { setIsDrugOpen(true); setDrug(null); setDrugError(""); }}>
          <FlaskConical size={18} strokeWidth={1.8} /><span>FDA drug lookup</span><span className="external-dot" />
        </button>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon"><CircleHelp size={17} /></span>
            <strong>Need a hand?</strong>
            <p>Explore the quick product tour.</p>
            <button onClick={() => { setTourStep(0); setIsTourOpen(true); }}>Open product tour <ArrowRight size={13} /></button>
          </div>
          <div className="profile-row">
            <span className="profile-avatar">{userEmail ? userEmail.slice(0, 2).toUpperCase() : "AS"}</span>
            <span className="profile-copy"><strong>{userEmail ? userEmail.split("@")[0] : "Alexandra Smith"}</strong><small>{userEmail ? "Workspace member" : "Supply chain manager"}</small></span>
            <button className="icon-button profile-menu" aria-label={onSignOut ? "Sign out" : "Profile menu"} onClick={() => {
              if (onSignOut) {
                void onSignOut().then((error) => { if (error) showToast(`Could not sign out: ${error}`); });
              } else showToast("Signed in with the local demo profile.");
            }}>{onSignOut ? <LogOut size={15} /> : <ChevronDown size={15} />}</button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button className="icon-button mobile-menu-button" aria-label="Open menu" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}><Menu size={20} /></button>
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>{activeNav}</strong></div>
          <div className="topbar-actions">
            <span className="demo-pill"><span /> DEMO ENVIRONMENT</span>
            <button className="icon-button top-search" aria-label="Search" onClick={() => setIsVerifyOpen(true)}><Search size={18} /></button>
            <button className="icon-button notification-button" aria-label="View alerts" onClick={() => setActiveNav("Alerts")}><Bell size={18} /><i /></button>
            <span className="topbar-divider" />
            <span className="topbar-date">{clock.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span className="live-dot" /> LIVE COLD-CHAIN MONITORING</div>
              <h1>{title}<span className="wave"> {activeNav === "Overview" ? "✦" : ""}</span></h1>
              <p className="page-subtitle">{activeNav === "Overview" ? "Here's what's happening across your medicine network today." : `${activeNav} across your medicine network.`}</p>
            </div>
            <div className="welcome-actions">
              <button className="button button-secondary" onClick={() => { setIsDrugOpen(true); setDrug(null); setDrugError(""); }}><FlaskConical size={16} /> Check a medicine</button>
              <button className="button button-primary" onClick={() => { setIsVerifyOpen(true); setVerification(null); }}><QrCode size={16} /> Verify a passport</button>
            </div>
          </section>

          <section className="stats-grid" aria-label="Network summary">
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">ACTIVE SHIPMENTS</span><span className="stat-icon stat-icon-blue"><Truck size={17} /></span></div>
              <div className="stat-value">24 <span className="stat-change positive"><ArrowUpRight size={13} /> 12%</span></div>
              <div className="stat-foot"><span>vs. last 7 days</span><span className="tiny-bars"><i /><i /><i /><i /><i /><i /><i /></span></div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">INTEGRITY VERIFIED</span><span className="stat-icon stat-icon-green"><ShieldCheck size={17} /></span></div>
              <div className="stat-value">99.8<span className="value-unit">%</span> <span className="stat-change positive"><ArrowUpRight size={13} /> 0.3%</span></div>
              <div className="stat-foot"><span>across all active batches</span><span className="stat-foot-check"><Check size={12} /> Excellent</span></div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">TEMP. EXCURSIONS</span><span className="stat-icon stat-icon-amber"><Activity size={17} /></span></div>
              <div className="stat-value">{excursionActive ? "03" : "02"} <span className="stat-change negative"><ArrowDownRight size={13} /> 1</span></div>
              <div className="stat-foot"><span>in the last 24 hours</span><span className="stat-foot-warning"><span /> Needs review</span></div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">PASSPORTS ISSUED</span><span className="stat-icon stat-icon-violet"><FileCheck2 size={17} /></span></div>
              <div className="stat-value">1,284 <span className="stat-change positive"><ArrowUpRight size={13} /> 8.6%</span></div>
              <div className="stat-foot"><span>this month</span><span className="stat-foot-subtle">+102 this week</span></div>
            </article>
          </section>

          <section className="dashboard-grid">
            <article className="panel temperature-panel">
              <div className="panel-heading">
                <div>
                  <div className="panel-title-row"><h2>Cold-chain integrity</h2><span className="status-live"><span /> LIVE</span></div>
                  <p className="panel-description">Temperature history · Shipment PG-2849-AX</p>
                </div>
                <button className="select-button" onClick={() => setIsVerifyOpen(true)}>Last 12 hours <ChevronDown size={14} /></button>
              </div>
              <div className="chart-legend"><span><i className="legend-line" /> Temperature</span><span><i className="legend-range" /> Safe range (2°–8°C)</span></div>
              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={displayReadings} margin={{ top: 8, right: 4, bottom: 0, left: -20 }}>
                    <defs>
                      <linearGradient id="temperatureFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={excursionActive ? "#df835d" : "#289c7d"} stopOpacity={0.19} />
                        <stop offset="100%" stopColor={excursionActive ? "#df835d" : "#289c7d"} stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#edf1ef" vertical={false} />
                    <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: "#98a39e", fontSize: 11 }} dy={10} />
                    <YAxis domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} axisLine={false} tickLine={false} tick={{ fill: "#98a39e", fontSize: 11 }} />
                    <Tooltip contentStyle={{ border: "1px solid #e8eeea", borderRadius: 10, fontSize: 12, boxShadow: "0 6px 24px #1a33250f" }} formatter={(value) => [`${value}°C`, "Temperature"]} />
                    <ReferenceArea y1={2} y2={8} fill="#eaf5ee" fillOpacity={0.55} stroke="none" />
                    <Area type="monotone" dataKey="temperature" stroke={excursionActive ? "#d97c57" : "#279a7b"} strokeWidth={2.5} fill="url(#temperatureFill)" activeDot={{ r: 5, strokeWidth: 3, stroke: "#fff" }} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
                {excursionActive && <div className="chart-alert"><Zap size={13} /> Excursion detected at 19:00</div>}
              </div>
              <div className="chart-footnote"><span><span className="footnote-dot" />Within validated range <strong>{excursionActive ? "11h 42m" : "12h 00m"}</strong></span><span>Sensor <strong>TH-8821</strong> · Updated just now</span></div>
            </article>

            <article className="panel passport-panel">
              <div className="panel-heading passport-heading">
                <div><div className="panel-title-row"><h2>Medicine passport</h2><span className="verified-chip"><CheckCircle2 size={13} /> VERIFIED</span></div><p className="panel-description">A tamper-evident journey record</p></div>
                <button className="more-button" aria-label="Passport options" onClick={copyPassportId}><Copy size={16} /></button>
              </div>
              <div className="medicine-card">
                <div className="medicine-art"><Snowflake size={29} strokeWidth={1.5} /><span>mRNA</span></div>
                <div className="medicine-details"><span className="medicine-tag">VACCINE · mRNA</span><strong>Comirnaty</strong><span>Pfizer-BioNTech · 30 μg</span></div>
              </div>
              <div className="passport-id-row"><span>PASSPORT ID</span><button onClick={copyPassportId}>PG-2849-AX {copied ? <Check size={13} /> : <Copy size={12} />}</button></div>
              <div className="passport-divider" />
              <div className="journey-title"><span>JOURNEY OF TRUST</span><button onClick={() => setActiveNav("Passports")}>Full history <ArrowRight size={13} /></button></div>
              <div className="journey">
                <div className="journey-item"><span className="journey-marker complete"><Check size={11} /></span><div><strong>Manufactured & sealed</strong><small>Pfizer · Puurs, Belgium <span>· 16 Jun, 08:42</span></small></div></div>
                <div className="journey-item"><span className="journey-marker complete"><Check size={11} /></span><div><strong>Quality control passed</strong><small>Batch <span>EU/1/20/1528</span> <span>· 16 Jun, 10:15</span></small></div></div>
                <div className="journey-item"><span className="journey-marker current"><Truck size={11} /></span><div><strong>In transit to Basel</strong><small>GPS verified <span>· Today, 13:06</span></small></div></div>
                <div className="journey-item pending"><span className="journey-marker"><MapPin size={11} /></span><div><strong>Hospital receipt</strong><small>University Hospital Basel · ETA 18:40</small></div></div>
              </div>
              <button className="passport-action" onClick={() => { setIsVerifyOpen(true); setVerification(null); }}><QrCode size={15} /> Open full passport <ArrowRight size={15} /></button>
            </article>
          </section>

          <section className="bottom-grid">
            <article className="panel shipments-panel">
              <div className="panel-heading">
                <div><div className="panel-title-row"><h2>{activeNav === "Alerts" ? "Attention required" : activeNav === "Passports" ? "Recent passports" : "Active shipments"}</h2><span className="count-chip">{activeNav === "Alerts" ? (excursionActive ? 3 : 2) : "24"}</span></div><p className="panel-description">{activeNav === "Alerts" ? "Review flagged events before delivery." : "Track medicine in motion across your network."}</p></div>
                <button className="text-button" onClick={() => setActiveNav(activeNav === "Shipments" ? "Overview" : "Shipments")}>View all <ArrowRight size={14} /></button>
              </div>
              {activeNav === "Alerts" && (
                <div className="alert-banner"><span><Zap size={16} /></span><div><strong>{excursionActive ? "Cold-chain excursion detected" : "2 events need your attention"}</strong><small>{excursionActive ? "PG-2849-AX · Sensor TH-8821 reported 8.1°C" : "Review temperature deviations and pending receipt confirmations."}</small></div><button onClick={toggleExcursion}>{excursionActive ? "Resolve demo" : "Review"}</button></div>
              )}
              <div className="shipment-table-wrap">
                <table className="shipment-table">
                  <thead><tr><th>MEDICINE / ID</th><th>ROUTE</th><th>STATUS</th><th>ETA / DELIVERY</th><th /></tr></thead>
                  <tbody>
                    {shipments.map((shipment, index) => (
                      <tr key={shipment.id} className={index === 0 && excursionActive ? "row-alert" : ""}>
                        <td><div className="table-product"><span className={`product-icon ${shipment.tone}`}><PackageCheck size={17} /></span><span><strong>{shipment.product}</strong><small>{shipment.id}</small></span></div></td>
                        <td><div className="route-text">{shipment.from}<ChevronRight size={12} />{shipment.to}</div></td>
                        <td><span className={`shipment-status ${index === 0 && excursionActive ? "status-alert" : shipment.status === "Verified" ? "status-verified" : "status-transit"}`}><i />{index === 0 && excursionActive ? "Review needed" : shipment.status}</span></td>
                        <td className="eta-cell">{shipment.eta}</td>
                        <td><button className="row-action" aria-label={`View ${shipment.id}`} onClick={() => { setIsVerifyOpen(true); setVerification(null); }}><ChevronRight size={16} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>

            <aside className="right-rail">
              <article className="panel sensor-panel">
                <div className="rail-heading"><div><h2>Sensor network</h2><p>Connected devices</p></div><span className="sensor-online"><i /> ONLINE</span></div>
                <div className="sensor-reading"><span className="sensor-icon"><Snowflake size={18} /></span><div className="sensor-info"><strong>TH-8821 <span>· PG-2849-AX</span></strong><small>Reefer unit · Basel route</small></div><span className={`sensor-temp ${excursionActive ? "temp-alert" : ""}`}>{excursionActive ? "8.1" : "4.3"}<small>°C</small></span></div>
                <div className="sensor-meta"><span><Radio size={13} /> Signal strong</span><span><Clock3 size={13} /> 14 sec ago</span></div>
                <button className="sensor-link" onClick={toggleExcursion}>{excursionActive ? "Resolve simulated alert" : "Simulate temperature excursion"} <ArrowRight size={13} /></button>
              </article>
              <article className="panel conditions-panel">
                <div className="rail-heading"><div><h2>At the destination</h2><p>Basel, Switzerland · Live context</p></div><span className="weather-icon"><Cloud size={18} /></span></div>
                {weather ? (
                  <div className="weather-content"><div className="weather-temp">{Math.round(weather.temperature)}°<span>C</span></div><div className="weather-copy"><strong>{weather.condition}</strong><small>Feels like {Math.round(weather.apparentTemperature)}°C</small></div></div>
                ) : weatherError ? (
                  <div className="weather-message"><span>{weatherError}</span><button onClick={() => { setWeatherError(""); fetchBaselWeather().then(setWeather).catch((error: unknown) => setWeatherError(error instanceof Error ? error.message : "Weather lookup failed.")); }}>Retry</button></div>
                ) : <div className="weather-loading"><span className="loading-dot" /> Fetching live conditions…</div>}
                <div className="weather-note"><span className="weather-note-dot" />External ambient conditions are context only, not a sensor reading.</div>
              </article>
            </aside>
          </section>
          <footer className="page-footer"><span><Shield size={13} /> PharmaGuard integrity network</span><span>Demo data · Not for clinical decisions</span><button onClick={() => showToast("Demo data is illustrative and does not represent live pharmaceutical shipments.")}>About this demo</button></footer>
        </div>
      </main>

      <AnimatePresence>
        {isVerifyOpen && (
          <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeVerification(); }}>
            <motion.section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="verify-title" initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }} transition={{ duration: 0.18 }}>
              <button className="modal-close" aria-label="Close" onClick={closeVerification}><X size={18} /></button>
              {!verification ? (
                <>
                  <div className="modal-icon"><QrCode size={22} /></div>
                  <div className="modal-kicker">INTEGRITY PASSPORT</div>
                  <h2 id="verify-title">Verify a medicine</h2>
                  <p className="modal-description">Scan the seal or enter the passport ID to check authenticity, storage history, and custody events.</p>
                  <div className="scan-placeholder"><div className="scan-qr"><QrCode size={45} strokeWidth={1.2} /></div><div><strong>Camera scanning</strong><span>Not available in demo mode</span></div><span className="demo-mini">DEMO</span></div>
                  <form className="verify-form" onSubmit={handleSubmit(submitPassport)}>
                    <label htmlFor="batchId">Passport ID</label>
                    <div className={`input-with-icon ${errors.batchId ? "input-error" : ""}`}><Search size={16} /><input id="batchId" placeholder="e.g. PG-2849-AX" autoComplete="off" {...register("batchId")} /></div>
                    {errors.batchId && <span className="field-error">{errors.batchId.message}</span>}
                    <button className="button button-primary verify-submit" type="submit" disabled={isSubmitting}>Verify passport <ArrowRight size={15} /></button>
                    <button className="sample-link" type="button" onClick={() => { reset({ batchId: "PG-2849-AX" }); setVerification({ batchId: "PG-2849-AX", valid: true }); }}>Try the sample passport <ArrowRight size={13} /></button>
                  </form>
                  <div className="modal-security"><ShieldCheck size={14} /> Verification checks the demo's signed provenance record.</div>
                </>
              ) : (
                <div className="verification-result">
                  <div className={`result-icon ${verification.valid ? "result-valid" : "result-invalid"}`}>{verification.valid ? <CheckCircle2 size={27} /> : <X size={27} />}</div>
                  <div className="modal-kicker">{verification.valid ? "PASSPORT AUTHENTIC" : "PASSPORT NOT FOUND"}</div>
                  <h2 id="verify-title">{verification.valid ? "Integrity verified" : "We couldn't verify this ID"}</h2>
                  <p className="modal-description">{verification.valid ? "This medicine has a complete, tamper-evident provenance record and a compliant cold-chain history." : "Check the ID on the medicine seal and try again. This demo recognizes PG-2849-AX and PG-2848-BK."}</p>
                  <div className="result-summary"><div><span>Passport ID</span><strong>{verification.batchId}</strong></div><div><span>Cold-chain</span><strong className={verification.valid ? "result-good-text" : "result-bad-text"}>{verification.valid ? "Within safe range" : "Unverified"}</strong></div><div><span>Custody record</span><strong>{verification.valid ? "4 events · complete" : "No matching record"}</strong></div></div>
                  {verification.valid && <div className="result-trust"><ShieldCheck size={16} /><span><strong>Seal intact</strong><small>Provenance hash matches manufacturer record</small></span><Check size={16} /></div>}
                  <button className="button button-primary verify-submit" onClick={closeVerification}>Done <Check size={15} /></button>
                </div>
              )}
            </motion.section>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isDrugOpen && (
          <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsDrugOpen(false); }}>
            <motion.section className="modal-card drug-modal" role="dialog" aria-modal="true" aria-labelledby="drug-title" initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }} transition={{ duration: 0.18 }}>
              <button className="modal-close" aria-label="Close" onClick={() => setIsDrugOpen(false)}><X size={18} /></button>
              <div className="modal-icon drug-icon"><FlaskConical size={22} /></div>
              <div className="modal-kicker">EXTERNAL DATA · OPENFDA</div>
              <h2 id="drug-title">Check a medicine</h2>
              <p className="modal-description">Look up manufacturer and label details in the US FDA's public drug-label database. This supports product context; it does not authenticate a batch.</p>
              <form className="drug-form" onSubmit={submitDrugSearch}>
                <label htmlFor="drug-search">Brand name</label>
                <div className="drug-search-row"><input id="drug-search" name="drug" placeholder="Try: Humira" defaultValue="Humira" /><button className="button button-primary" type="submit" disabled={drugLoading}>{drugLoading ? <span className="button-spinner" /> : <Search size={15} />} Search</button></div>
              </form>
              {drugLoading && <div className="lookup-message"><span className="loading-dot" />Searching the FDA drug label database…</div>}
              {drugError && <div className="lookup-error" role="alert">{drugError}</div>}
              {drug && <div className="drug-result"><div className="drug-result-title"><CheckCircle2 size={17} /><strong>FDA label found</strong></div><div><span>Brand name</span><strong>{drug.brandName}</strong></div><div><span>Generic name</span><strong>{drug.genericName}</strong></div><div><span>Manufacturer</span><strong>{drug.manufacturer}</strong></div><div><span>Route</span><strong>{drug.route}</strong></div></div>}
              <div className="modal-security"><ShieldCheck size={14} /> Data provided by openFDA · Public API, no API key required.</div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isTourOpen && (
          <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsTourOpen(false); }}>
            <motion.section className="modal-card tour-modal" role="dialog" aria-modal="true" aria-labelledby="tour-title" initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }} transition={{ duration: 0.18 }}>
              <button className="modal-close" aria-label="Close tour" onClick={() => setIsTourOpen(false)}><X size={18} /></button>
              <div className="tour-progress">{[0, 1, 2].map((step) => <span className={step <= tourStep ? "tour-progress-active" : ""} key={step} />)}</div>
              <div className="modal-icon tour-icon">{tourStep === 0 ? <QrCode size={22} /> : tourStep === 1 ? <ShieldCheck size={22} /> : <Activity size={22} />}</div>
              <div className="modal-kicker">PHARMAGUARD IN 30 SECONDS · {tourStep + 1} OF 3</div>
              <h2 id="tour-title">{["Scan the medicine passport", "Follow every handoff", "Protect the cold chain"][tourStep]}</h2>
              <p className="modal-description">{[
                "Each sealed pack gets a unique passport. Verify the seal to see medicine identity, batch details, and a tamper-evident journey record.",
                "Manufacturer, quality checks, carrier, and receiving clinic append custody events so a broken or missing link is visible.",
                "Connected sensors record storage conditions. A temperature excursion flags the shipment for review before the medicine reaches patients.",
              ][tourStep]}</p>
              <div className="tour-callout"><ShieldCheck size={16} /><span><strong>{["Authenticity, not just a QR code", "A traceable chain of custody", "Storage proof, not a promise"][tourStep]}</strong><small>{["Identity + integrity in one scan.", "One clear history across the network.", "Contextualized by sensor and location data."][tourStep]}</small></span></div>
              <div className="tour-actions">
                {tourStep > 0 ? <button className="button button-secondary" onClick={() => setTourStep(tourStep - 1)}>Back</button> : <button className="tour-skip" onClick={() => setIsTourOpen(false)}>Skip tour</button>}
                <button className="button button-primary" onClick={() => {
                  if (tourStep === 2) setIsTourOpen(false);
                  else setTourStep(tourStep + 1);
                }}>{tourStep === 2 ? "Got it" : "Next"} <ArrowRight size={14} /></button>
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && <motion.div className="toast" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}><CheckCircle2 size={17} />{toast}</motion.div>}
      </AnimatePresence>
      <button className="floating-add" aria-label="Add shipment" onClick={() => showToast("Shipment creation is part of the production roadmap.")}><Plus size={19} /></button>
    </div>
  );
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [authError, setAuthError] = useState("");
  const [demoMode, setDemoMode] = useState(!supabase && !hasPartialSupabaseConfig);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setAuthError(error.message);
        setUser(data.session?.user ?? null);
        setAuthReady(true);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setAuthError(error instanceof Error ? error.message : "Could not restore your sign-in session.");
        setAuthReady(true);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthReady(true);
      setAuthError("");
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (!authReady) {
    return <main className="auth-loading"><span className="loading-dot" /> Restoring secure session…</main>;
  }

  if (hasPartialSupabaseConfig) {
    return (
      <main className="auth-config-error">
        <div className="auth-config-card">
          <ShieldCheck size={24} />
          <h1>Supabase setup is incomplete</h1>
          <p>Set both <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, or continue with the local demo workspace.</p>
          <button className="button button-primary" onClick={() => setDemoMode(true)}>Continue in demo mode <ArrowRight size={14} /></button>
        </div>
      </main>
    );
  }

  if (supabase && !user && !demoMode) {
    return <AuthScreen client={supabase} initialError={authError} onContinueDemo={() => setDemoMode(true)} />;
  }

  const onSignOut = supabase && user
    ? async () => {
        if (!supabase) return "Authentication is not configured.";
        const { error } = await supabase.auth.signOut();
        return error?.message ?? null;
      }
    : undefined;

  return <Dashboard userEmail={user?.email ?? null} onSignOut={onSignOut} />;
}

export default App;
