# Smart Community Health Surveillance and Early Warning System

A web-based epidemiological surveillance, rural drinking water safety monitoring, and rule-based early warning platform designed for public health ecosystems.

---

## 🎯 Aim & Purpose

In rural and peri-urban communities, outbreaks of waterborne diseases (such as acute diarrhea, cholera, typhoid, and hepatitis) often go undetected until hospitalizations surge. 

The **Smart Community Health Surveillance and Early Warning System** aims to:
1. **Enable Rapid Frontline Reporting**: Empower community health workers (ASHA workers) to report syndromic observations and field water test results in real time with zero Personally Identifiable Information (PII).
2. **Bridge Field-to-Officer Communication**: Instantly stream field reports to Block and District Health Officers for early outbreak detection and triage.
3. **Monitor Rural Water Assets**: Track water quality measurements (pH, turbidity, $\text{H}_2\text{S}$ bacteriological presence, fecal coliforms) linked directly to registered drinking water sources (JJM piped taps, public borewells, handpumps).
4. **Integrate Environmental Signals**: Incorporate live Open-Meteo weather parameters (precipitation, temperature, humidity, soil moisture) to assess weather-driven outbreak risks.
5. **Provide Geospatial Intelligence**: Visualize settlements, health facilities (PHCs/CHCs), water assets, and live alerts on an interactive GIS map.

---

## ⚙️ How the System Works

The platform operates across three integrated, role-based workflows built on top of an authoritative Karnataka geographic hierarchy (**State $\rightarrow$ District $\rightarrow$ Taluk/Block $\rightarrow$ Primary Health Centre $\rightarrow$ Census Village**):

```
       [ ASHA Worker ]                           [ Health Officer ]
              │                                           │
  (Submits Syndromic Report /                    (Reviews Live Feed /
   Logs Field Water FTK Test)                    Updates Case Status /
              │                                  Triages Outbreak Alerts)
              ▼                                           ▲
     ┌────────────────────────────────────────────────────────┐
     │           Django REST Backend + PostgreSQL             │
     │      (Rule-Based Alert Engine + Data Provenance)       │
     └────────────────────────────────────────────────────────┘
              ▲                                           ▲
              │                                           │
     [ Open-Meteo API ]                            [ System Admin ]
  (Live Rainfall & Weather)                      (User RBAC, Sensor Fleet &
                                                   Data Quality Audits)
```

1. **ASHA Field Portal (`/asha`)**:
   - **Syndromic Case Reporting**: Selects District $\rightarrow$ Taluk $\rightarrow$ Village, tags observed symptoms (acute diarrhea, rice-water stools, typhoid fever, jaundice, dysentery, severe vomiting), selects suspected drinking water source, and captures device GPS.
   - **Field Water Testing (FTK)**: Logs field water quality parameters (pH, turbidity, $\text{H}_2\text{S}$ vial strip test, coliform presence) for verified village water sources.
   - **My Submissions**: Tracks status of submitted field reports.

2. **Health Officer Command (`/officer`)**:
   - **Live Surveillance Stream**: 12-second live polling displaying incoming ASHA reports across districts and taluks.
   - **Case Review & Triage**: Inspects symptoms, dehydration severity, and suspected water sources; updates clinical status (`SUSPECTED`, `CONFIRMED`, `HOSPITALIZED`, `RECOVERED`).
   - **Live Weather Feed**: Live Open-Meteo precipitation, temperature, and humidity query for any selected village.
   - **Early Warning Alerts**: Automatic rule-based threshold exceedance and cluster alert resolution.

3. **Admin Console (`/admin`)**:
   - **User & Role Management**: Manages role-based access control (ASHA, Health Officer, Admin).
   - **IoT Probe Fleet**: Monitors simulated water probe telemetry nodes.
   - **Data Quality & Provenance**: Runs data completeness and provenance audits across sources.

4. **GIS Map (`/map`)**:
   - Geospatial visualization of Census villages, PHCs, water assets, alerts, and live weather conditions.

---

## 💻 Tech Stack

- **Backend**: Python 3.11+, Django 5.0, Django REST Framework, SimpleJWT (JWT Auth)
- **Database**: PostgreSQL
- **Frontend**: React 18, Vite, TypeScript, React Router
- **Visualization & UI**: Leaflet, React-Leaflet, Recharts, Lucide-React, Vanilla CSS
- **External Integration**: Open-Meteo Meteorological REST API

---

## 🚀 Local Setup & Installation

### Prerequisites
- **Python 3.11+** installed
- **Node.js 18+** (with `npm`) installed
- A free **Neon** (https://neon.tech) Postgres project — no local PostgreSQL install needed (see `docs/NEON_SETUP.md`)

---

### Step 1: Clone the Repository
```bash
git clone https://github.com/Navyaa06/Smart-Community-Health-Surveillance-and-Early-Warning-System.git
cd Smart-Community-Health-Surveillance-and-Early-Warning-System
```

---

### Step 2: Backend Setup (Django + Neon PostgreSQL)

1. Open a terminal and navigate to `backend/`:
   ```bash
   cd backend
   ```

2. Create and activate a Python virtual environment:
   ```bash
   # On Windows:
   python -m venv venv
   .\venv\Scripts\activate

   # On macOS / Linux:
   python3 -m venv venv
   source venv/bin/activate
   ```

3. Install required Python packages:
   ```bash
   pip install -r requirements.txt
   ```

4. Create your environment file (`backend/.env`, copy from `.env.example`) with your free Neon connection string (see `docs/NEON_SETUP.md` for step-by-step Neon setup):
   ```env
   SECRET_KEY=django-insecure-smart-health-key-change-in-production
   DEBUG=True
   ALLOWED_HOSTS=localhost,127.0.0.1

   DATABASE_URL=postgresql://<user>:<password>@<your-project>.neon.tech/<dbname>?sslmode=require
   ```

5. Run database migrations:
   ```bash
   python manage.py migrate
   ```

6. Ingest the Karnataka Geographic Reference Data & baseline water sources:
   ```bash
   python manage.py import_karnataka_geo_data
   ```

7. Train the Phase 2 outbreak-risk model (XGBoost + SHAP — see `docs/PHASE2_ML_IMPLEMENTATION.md`):
   ```bash
   python manage.py train_outbreak_risk_model
   ```

7. (Optional) Run the test suite:
   ```bash
   python manage.py test
   ```

8. Start the Django backend server:
   ```bash
   python manage.py runserver 8000
   ```
   *The backend API will run at `http://localhost:8000`*

---

### Step 3: Frontend Setup (React + Vite + TypeScript)

1. Open a **new terminal window** and navigate to `frontend/`:
   ```bash
   cd frontend
   ```

2. Install npm dependencies:
   ```bash
   npm install
   ```

3. Start the frontend development server:
   ```bash
   npm run dev
   ```
   *The frontend dashboard will run at `http://localhost:5173`*

---

## 🔑 Default Login Credentials

| Role | Username | Password | Purpose / Access Scope |
| :--- | :--- | :--- | :--- |
| **System Admin** | `admin` | `admin123` | System settings, user RBAC, IoT sensor fleet, data audits |
| **Health Officer** | `health_officer` | `officer123` | Surveillance stream, alert triage, clinical case review |
| **ASHA Worker** | `asha_worker` | `asha123` | Syndromic case reporting, field water testing (FTK) |

---

## 📁 Repository Structure

```
├── backend/
│   ├── accounts/             # User authentication and custom user model (RBAC)
│   ├── locations/            # State -> District -> Taluk -> PHC -> Village hierarchy
│   ├── surveillance/         # Syndromic case reporting, analytics & review endpoints
│   ├── water_quality/        # Water sources, FTK testing & IoT probe telemetry
│   ├── alerts/               # Rule-based early warning and outbreak alert engine
│   ├── weather/              # Open-Meteo live meteorological API integration
│   ├── data_quality/         # Data provenance and database completeness auditing
│   ├── smart_health_core/    # Django project settings and root URL configuration
│   └── manage.py
├── frontend/
│   ├── src/
│   │   ├── components/       # Layout, Navigation, and reusable UI components
│   │   ├── context/          # JWT Auth context provider
│   │   ├── pages/            # Role dashboards (ASHA, Health Officer, Admin, GIS Map)
│   │   ├── services/         # Axios REST API client modules
│   │   └── types/            # TypeScript data models and interfaces
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

---

## 📄 License
Academic and Open-Access Public Health Research.
