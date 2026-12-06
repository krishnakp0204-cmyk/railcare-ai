# RailCare AI

Emergency healthcare assistance for train passengers.
Information Systems Group Project – IIM Kozhikode, Section C, Group C4.

A passenger reports symptoms. The system checks the risk level, works out where the train is,
finds a hospital, clinic or pharmacy near the next station, and alerts the hospital and railway staff.
A control room dashboard lets them assign a doctor and confirm that help is waiting on the platform.
The passenger sees each step live.

---

## 1. Deploy on Vercel (free public link)

### Step A: Create the free database (Supabase, about 3 minutes)
1. Go to https://supabase.com, sign in with GitHub, and click **New project**. Choose region **Mumbai** and set any database password (write it down).
2. When the project is ready, click **Connect** at the top, then **Connection string**, then **Transaction pooler**.
3. Copy the string. It looks like
   `postgresql://postgres.xxxx:[YOUR-PASSWORD]@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`.
   Replace `[YOUR-PASSWORD]` with your password.
   You do not need to create any tables. The app creates them on its first request.

### Step B: Put the code on GitHub
1. Create a new repository on https://github.com (for example `railcare-ai`).
2. Click **uploading an existing file** and drag in everything inside this folder, including `api`, `public`, `src`, `package.json` and `vercel.json`. Do not upload `node_modules`. Then click **Commit**.

### Step C: Deploy
1. Go to https://vercel.com, sign in with GitHub, click **Add New, then Project**, and import `railcare-ai`.
2. Leave Framework Preset as **Other** and leave the build settings empty.
3. Open **Environment Variables** and add:
   - `DATABASE_URL` = the Supabase string from Step A (required)
   - `GEMINI_API_KEY` = your Gemini key (optional, free at https://aistudio.google.com/app/apikey)
   - `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`, `HOSPITAL_ALERT_PHONE`, `RAILWAY_ALERT_PHONE` (optional, for real SMS)
4. Click **Deploy**. You get a link like `https://railcare-ai.vercel.app`:
   - Passenger app: `https://railcare-ai.vercel.app`
   - Control room: `https://railcare-ai.vercel.app/control.html`
5. Open `https://railcare-ai.vercel.app/api/health`. It should show `"database":"postgres"`. If it shows `"memory"`, `DATABASE_URL` was not added. Add it, then go to **Deployments, then the three dots, then Redeploy**.

If you change environment variables later, you must **Redeploy** for them to take effect.

## 2. Run it on your laptop
1. Install Node.js 18 or newer from https://nodejs.org.
2. In this folder, run `npm install` and then `npm start`.
3. Open http://localhost:3000 and http://localhost:3000/control.html.

Without `DATABASE_URL`, the app keeps data in memory, which is fine for a quick try. To use your Supabase database locally, copy `.env.example` to `.env` and paste the same `DATABASE_URL`.

## 3. How the Vercel version works
- `api/index.js` runs the whole backend as one Vercel serverless function. `vercel.json` sends every `/api/...` request to it.
- `public/` is served as static files by Vercel's CDN.
- The data lives in Supabase Postgres, so it stays the same across every server instance.
- The phone and the control room check for updates every 3 seconds, so status changes appear within about 3 seconds.

## 4. Demo script (about 3 minutes)

1. Open the **control room** on the laptop or projector. Under "Demo: place train", choose **Guntakal Jn, 18 min before** and press **Set**.
2. On the **phone**, tap **Use demo passenger**. The home screen shows Karnataka Express, coach B2, seat 34, with the next station Guntakal in 18 minutes.
3. Tap **Report Symptoms** and type or speak: *"Burning urination, fever and abdominal pain since last night"*. Then tap **Analyze Symptoms**.
4. The result is **High Risk Emergency** at about 91% confidence: possible complicated urinary or kidney infection.
5. The control room beeps and the new case appears with the matched hospital near Guntakal.
6. In the control room, type **Dr. Sharma**, then press **Assign medical team** and then **Team ready on platform**. The passenger's **Alerts** screen updates live.
7. Open **Find Help** to show real hospitals, clinics and pharmacies near the upcoming stations on the map, and **Insights** to show the analytics.
8. Press **Mark attended** in the control room. The passenger can then rate the experience, and the satisfaction score appears in Insights.

---

## 5. How it is built

```
Passenger app (HTML/CSS/JS, mobile-first)     Control room (HTML/JS)
             │  REST API, polled every 3 s for live status    │
             └──────────────────┬────────────────────────────┘
        Node.js + Express backend (src/app.js → Vercel function api/index.js)
     ┌──────────────┬───────────┴──────────┬──────────────────┬───────────────┐
 Triage engine   Train position       Facility finder     Alert service    Database
 rules + Gemini  real 12627 timetable OpenStreetMap        Twilio SMS /     Supabase Postgres:
 (src/triage.js, (src/train.js,       Overpass API         dashboard        passengers, cases,
  src/ai.js)      route-data.js)      (src/facilities.js)  (src/alerts.js)  events, alerts (src/store.js)
```

| Part | Detail |
|---|---|
| Triage engine | 32 symptom rules (English with common Hindi words), 5 combination rules, and age/condition modifiers. **Red-flag symptoms always give High risk.** Gemini can only raise the risk level, never lower it. Run `npm test` for the 25-case check. |
| Train position | Uses the real timetable of 12627 Karnataka Express (35 stops, 2,395 km). There is no free official live-status API in India, so the live position is simulated from the timetable and the current time. A paid API (e.g. RapidAPI IRCTC) can be plugged into `src/train.js`. |
| Facilities | Real hospitals, clinics and pharmacies within 6 km of each station, from OpenStreetMap. Results are cached in the database for 7 days. The Railway Medical Unit (station master, on-call Railway Medical Officer) is always listed. |
| Alerts | On High risk, the case summary goes to the matched hospital and the station master by SMS (Twilio) and appears on the control room dashboard. |
| Database | Postgres (Supabase) with tables `passengers`, `cases`, `case_events`, `alerts`, `facilities_cache`, `feedback` and `settings`, created automatically. Every analytics number is calculated from these tables. |

### API endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/passengers | Register or update a passenger journey |
| GET | /api/train/12627/status | Live position, next stations and ETA |
| GET | /api/facilities/:stationCode | Healthcare near a station |
| POST | /api/cases | Report symptoms, which runs assessment, facility match and alerts |
| GET | /api/cases, /api/cases/:id | Case list or case detail with timeline |
| POST | /api/cases/:id/assign, ready, resolve, feedback | Control room actions |
| GET | /api/analytics | KPIs and charts |
| POST | /api/demo/position | Control room demo: place the train before a station |
| GET | /api/health | Shows which database and services are active |

## 6. Limitations (be upfront about these in the viva)
- RailCare AI gives guidance only, not a diagnosis. It is not a certified medical device.
- Live train position is simulated from the real timetable.
- Hospital bed and doctor availability is not public. In a full rollout it would come from hospital partnerships.
- The 25 test cases were written by the team, so the result checks that the rules behave as designed. It is not a clinical accuracy figure.
