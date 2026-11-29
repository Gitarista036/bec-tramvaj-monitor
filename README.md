# Tramvaj O — Beč

PWA monitor polazaka linije O prema Bruno-Marek-Allee. Podaci se preuzimaju sa Wiener Linien OGD Realtime API.

## Objavljivanje na Vercel-u

1. U Vercel-u izaberi **Add New → Project**.
2. Uvezi GitHub repozitorijum `Gitarista036/bec-tramvaj-monitor`.
3. Ostavi Framework Preset na **Other**, Root Directory `./`, Build Command prazno, Output Directory `./`.
4. Klikni **Deploy**.

API proxy se nalazi u `api/monitor.js`. Ne koristi API ključ. Aplikacija osvežava polaske svakih 20 sekundi.

## Instalacija na Androidu

Otvori Vercel HTTPS adresu u Chrome-u ili Brave-u, meni pregledača → **Install app** ili **Add to Home screen**.

Izvor podataka: Wiener Linien Open Data (CC BY).