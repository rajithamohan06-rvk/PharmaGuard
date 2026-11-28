# PharmaGuard — Cold-chain Integrity Passport

A mobile-first hackathon demo for verifying medicine identity, reviewing custody events, and monitoring cold-chain conditions. The dashboard opens directly in demo mode when Supabase is not configured.

## Run locally

```bash
npm install
npm run dev
```

Create `.env` from `.env.example` to enable Supabase Auth. Configure the Google and GitHub providers and the local/deployed redirect URLs in the Supabase dashboard. Without both environment values, the app runs with its clearly labeled demo profile.

```text
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable-anon-key>
```

The Supabase anon key is intended for browser use; never put a service-role key in a `VITE_` variable. Before using real records, provision a database, add row-level security policies, and connect the UI to authorized server-side data access.

## Project structure

```text
src/
  components/
    AuthScreen.tsx    Supabase email/password and Google/GitHub sign-in
  lib/
    api.ts            openFDA drug-label and Open-Meteo weather clients
    supabase.ts        Optional Supabase client and configuration guard
  App.tsx              Dashboard, passport verification, alerts, and guided tour
  index.css            Responsive accessible UI and motion preferences
  main.tsx             React entry point
```

## Demo flow (about 30 seconds)

1. Start on **Overview**: point out the 99.8% integrity KPI and the 2–8°C validated band.
2. Select **Verify a passport → Try the sample passport**. Show `PG-2849-AX`, its seal status, and custody record.
3. Close the dialog and choose **Simulate temperature excursion** in Sensor network. The live chart, alert count, shipment status, and Alerts view update together.
4. Choose **Check a medicine**, search `Humira`, and show the manufacturer and route returned by openFDA.
5. Optionally open the product tour from the sidebar; use the mobile menu and narrow viewport to show the responsive layout.

## Before the hackathon demo

- [ ] Copy `.env.example` to `.env`; configure Supabase email auth, Google/GitHub OAuth providers, and redirect URLs if showing sign-in.
- [ ] Replace the sample passport IDs, shipment table, KPI counters, and simulated sensor stream with an approved fixture or real sensor feed.
- [ ] Test openFDA and Open-Meteo connectivity; their lookups have explicit loading/error states but require internet access.
- [ ] Run `npm run build`, verify the UI at desktop and mobile widths, and test the passport/alert/tour flows in the actual demo browser.
- [ ] Deploy with the two Supabase public environment values configured; test the deployed OAuth callbacks and API CORS/network access.
- [ ] Confirm product-specific storage limits, escalation rules, privacy controls, and labeling with the relevant clinical/compliance owners.

## Demo boundaries

Shipment, sensor, passport, and analytics figures are illustrative; sensor updates are simulated in-browser. Passport checks recognize only the sample IDs and do **not** validate a cryptographic signature or a distributed ledger. The weather endpoint adds ambient context only and is not a storage sensor. No clinical or operational decisions should rely on this demo. Production use needs an auditable provenance service, hardware-backed sensor ingestion, a persistent database with access controls, and real alerting/analytics.
