# Cat Food Packaging Influence Prediction Dashboard

An interactive AI-powered dashboard for predicting how packaging design influences cat food purchase decisions. Built with Next.js 16, Python ML models (Random Forest, XGBoost, Logistic Regression), and Prisma/SQLite for data persistence.

![Version](https://img.shields.io/badge/version-5.0-emerald)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![Python](https://img.shields.io/badge/Python-3.10+-blue)
![License](https://img.shields.io/badge/license-MIT-green)

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running the Project](#running-the-project)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [ML Models](#ml-models)
- [Database Schema](#database-schema)
- [Screenshots](#screenshots)
- [Team](#team)

---

## Overview

This project analyzes survey data from 148 Thai cat owners to predict whether packaging design influences their cat food purchase decisions. It combines supervised learning (classification) and unsupervised learning (clustering) models to provide real-time predictions and business insights.

**Key Question:** _Does cat food packaging design influence purchase decisions?_

**Answer:** 66.9% of surveyed cat owners said yes — and our best model (Random Forest) can predict this with **81.4% accuracy** and **F1 score of 0.7907**.

---

## Features

### Dashboard Tabs

| Tab | Description |
|-----|-------------|
| **Home** | Overview metrics, system architecture diagram, team structure, quick stats |
| **Supervised Learning** | Model comparison, feature importance (141 features), confusion matrix, performance indicators |
| **Unsupervised Learning** | K-Means clustering, PCA scatter plot, DBSCAN outlier detection, persona profiles |
| **Business Insight** | Option rankings, variant recommendations, marketing playbook, segmentation insights |
| **Prediction** | Interactive 141-feature input, real-time multi-model prediction, history & presets |

### Key Capabilities

- **Real-time ML Prediction** — Input customer profiles and get instant predictions from 3 models
- **SQLite Database** — Prediction history and custom presets persisted via Prisma ORM
- **Side-by-Side Comparison** — Compare two customer profiles A/B style
- **SHAP-like Feature Contributions** — Visualize which features push the prediction
- **Dark Mode** — Full theme switching with system preference detection
- **Export** — CSV, JSON, and text report downloads for prediction results
- **Save/Load Presets** — Store and recall input configurations
- **Animated Visualizations** — Plotly charts with data labels, gradient gauges, Framer Motion transitions

---

## Tech Stack

### Frontend
| Technology | Purpose |
|-----------|---------|
| Next.js 16 (App Router) | React framework with Turbopack |
| React 19 | UI library |
| TypeScript 5 | Type-safe development |
| Tailwind CSS 4 | Utility-first styling |
| shadcn/ui + Radix UI | Component library |
| Plotly.js | Interactive charts |
| Framer Motion | Animations |

### Backend
| Technology | Purpose |
|-----------|---------|
| Next.js API Routes | REST API endpoints |
| Prisma ORM | Database ORM |
| SQLite | Persistent storage |
| Python 3.10+ | ML model inference |

### ML / Data Science
| Technology | Purpose |
|-----------|---------|
| scikit-learn | Random Forest, Logistic Regression, K-Means, PCA, DBSCAN |
| XGBoost | Gradient boosted classifier |
| joblib | Model serialization |
| numpy / pandas | Data processing |

---

## Prerequisites

- **Node.js** 18+ (or Bun runtime)
- **Python** 3.10+
- **pip** (Python package manager)
- **Bun** (recommended) or npm

---

## Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd packaging-influence-dashboard
```

### 2. Install Node.js dependencies

```bash
bun install
# or: npm install
```

### 3. Install Python dependencies

```bash
pip3 install -r requirements.txt
```

Or if you prefer, install from the ML service directory:

```bash
pip3 install -r mini-services/ml-service/requirements.txt
```

### 4. Set up the database

```bash
bun run db:push
# or: npx prisma db push
```

This creates the SQLite database at `db/custom.db` with `prediction_records` and `presets` tables.

### 5. Generate Prisma client

```bash
bun run db:generate
# or: npx prisma generate
```

---

## Running the Project

### Option A: Quick Start (Subprocess Mode)

This runs predictions via Python subprocess (slower, ~3s per prediction, but simplest setup):

```bash
bun run dev
```

The dashboard will be available at `http://localhost:3000`.

### Option B: Fast Mode (Persistent Python Server)

Start the Python ML server first for 130x faster predictions (~0.02s per prediction):

```bash
# Terminal 1: Start the ML server
cd mini-services/ml-service
python3 server.py

# Terminal 2: Start the Next.js app
bun run dev
```

The Python server runs on port 3030. The Next.js app automatically detects and uses it.

### Option C: Full Stack (All Services)

```bash
# Terminal 1: ML HTTP server (fast predictions)
cd mini-services/ml-service
python3 server.py

# Terminal 2: Bun ML service proxy (port 3031)
cd mini-services/ml-service
bun run dev

# Terminal 3: Next.js dashboard
bun run dev
```

### Verifying the Setup

1. Open `http://localhost:3000` in your browser
2. Navigate to the **Prediction** tab
3. Click **Max Influence Preset** to load a sample profile
4. Click **Run Prediction** — you should see a ~96% probability result
5. Check the **History** panel — your prediction should be saved to SQLite

### Quick Health Check

```bash
# Check the Next.js app
curl http://localhost:3000

# Check the Python ML server (if running)
curl http://localhost:3030

# Check the Bun ML proxy (if running)
curl http://localhost:3031/health
```

---

## Project Structure

```
├── prisma/
│   └── schema.prisma          # Database schema (PredictionRecord, Preset)
├── db/
│   └── custom.db              # SQLite database file
├── src/
│   ├── app/
│   │   ├── page.tsx           # Main dashboard (5 tabs, all UI)
│   │   ├── layout.tsx         # Root layout
│   │   └── api/
│   │       ├── route.ts       # Health check
│   │       ├── data/[name]/   # Viz data endpoints (home, supervised, etc.)
│   │       ├── predict/
│   │       │   ├── supervised/route.ts   # Supervised prediction API
│   │       │   └── unsupervised/route.ts # Unsupervised prediction API
│   │       ├── feature-importance/route.ts
│   │       ├── predictions/   # Prediction history CRUD
│   │       │   ├── route.ts   # GET (list), POST (save), DELETE (clear)
│   │       │   └── [id]/route.ts  # GET, DELETE single
│   │       └── presets/       # Presets CRUD
│   │           ├── route.ts   # GET (list), POST (save)
│   │           └── [id]/route.ts  # DELETE single
│   ├── components/ui/         # shadcn/ui components
│   ├── data/viz/              # Static visualization JSON data
│   └── lib/
│       └── db.ts              # Prisma client singleton
├── mini-services/
│   └── ml-service/
│       ├── predict.py         # ML prediction script (subprocess mode)
│       ├── server.py          # Persistent HTTP prediction server
│       ├── index.ts           # Bun proxy service (port 3031)
│       ├── requirements.txt   # Python dependencies
│       ├── package.json       # Bun service config
│       └── data/              # ML models & training data
│           ├── supervised/    # RF, XGBoost, LR models + scaler
│           ├── unsupervised/  # K-Means, PCA, DBSCAN models + scaler
│           └── viz/           # Visualization JSON data
├── .env                       # DATABASE_URL
├── requirements.txt           # Python dependencies (root copy)
├── package.json               # Node.js project config
└── README.md                  # This file
```

---

## API Endpoints

### Data Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/data/home` | Home tab metrics & charts data |
| GET | `/api/data/supervised` | Model comparison & feature importance |
| GET | `/api/data/unsupervised` | Cluster profiles & PCA data |
| GET | `/api/data/business` | Rankings & recommendations |

### Prediction Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/predict/supervised` | Run supervised prediction (141-feature vector) |
| POST | `/api/predict/unsupervised` | Run unsupervised clustering |
| GET | `/api/feature-importance` | Get RF feature importance (141 features) |

### Database Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/predictions` | List recent predictions (max 50) |
| POST | `/api/predictions` | Save a new prediction record |
| DELETE | `/api/predictions` | Clear all prediction history |
| GET | `/api/predictions/[id]` | Get a single prediction record |
| DELETE | `/api/predictions/[id]` | Delete a single prediction record |
| GET | `/api/presets` | List all presets |
| POST | `/api/presets` | Save a new preset |
| DELETE | `/api/presets/[id]` | Delete a preset |

### Example: Run a Prediction

```bash
curl -X POST http://localhost:3000/api/predict/supervised \
  -H "Content-Type: application/json" \
  -d '{
    "factor_natural_ingredients": 5,
    "factor_imported_ingredients": 4,
    "factor_tasty": 5,
    "factor_foreign_product": 3,
    "factor_brand_fame": 4,
    "pkg_premium": 5,
    "pkg_cat_image": 4,
    "pkg_food_image": 5,
    "pkg_ingredient_image": 5,
    "pkg_eco_friendly": 4,
    "pkg_origin_symbol": 3,
    "pkg_benefit_symbol": 4,
    "pkg_guarantee": 3,
    "age": 1,
    "...": "(141 features total)"
  }'
```

---

## ML Models

### Supervised Learning (Classification)

| Model | Accuracy | F1 Score | AUC-ROC |
|-------|----------|----------|---------|
| Random Forest | 81.4% | 0.7907 | 0.85 |
| XGBoost | 79.7% | 0.7742 | 0.83 |
| Logistic Regression | 77.0% | 0.7561 | 0.81 |

**Target Variable:** `packaging_influence` (0 = Not Influenced, 1 = Influenced)

**Feature Vector:** 141 features including:
- 5 factor importance ratings (Likert 1-5)
- 8 packaging feature ratings (Likert 1-5)
- 50 option ratings (10 options × 5 attributes, Likert 1-5)
- 1 age feature (ordinal 1-4)
- 51 one-hot encoded categoricals (gender, marital, meaning, breed, brand, img_pref)
- 10 top-3 binary selections
- 16 engineered features (averages, scores, sensitivity)

### Unsupervised Learning (Clustering)

| Method | Purpose |
|--------|---------|
| K-Means (k=2) | Customer segmentation into 2 clusters |
| PCA | Dimensionality reduction for visualization |
| DBSCAN | Anomaly/outlier detection |

**Clusters:**
- **Cluster 0 — Premium Seekers:** Values premium quality, brand reputation, and visual packaging appeal
- **Cluster 1 — Value Connoisseurs:** Prioritizes taste and practical value over brand prestige

### Top 5 Most Important Features

| Rank | Feature | Importance |
|------|---------|------------|
| 1 | `pkg_visual_score` | 0.0488 |
| 2 | `overall_pkg_sensitivity` | 0.0346 |
| 3 | `opt8_avg` | 0.0278 |
| 4 | `pkg_ingredient_image` | 0.0273 |
| 5 | `pkg_premium` | 0.0254 |

---

## Database Schema

### Prediction Records

| Field | Type | Description |
|-------|------|-------------|
| id | String (CUID) | Unique identifier |
| prediction | Int | 0 or 1 |
| predictionLabel | String | "Influenced" / "Not Influenced" |
| probabilityYes | Float | RF P(Influenced) |
| xgboostProbabilityYes | Float | XGBoost P(Influenced) |
| lrProbabilityYes | Float | LR P(Influenced) |
| clusterId | Int | K-Means cluster assignment |
| persona | String | Cluster persona name |
| featureVector | JSON | Full 141-feature vector |
| factorValues | JSON | Input factor ratings |
| pkgValues | JSON | Input packaging ratings |
| optValues | JSON | Input option ratings |
| top3Selected | JSON | Selected top-3 options |
| createdAt | DateTime | Record timestamp |

### Presets

| Field | Type | Description |
|-------|------|-------------|
| id | String (CUID) | Unique identifier |
| name | String | Preset name |
| description | String | Preset description |
| factorValues | JSON | Saved factor ratings |
| pkgValues | JSON | Saved packaging ratings |
| optValues | JSON | Saved option ratings |
| top3Selected | JSON | Saved top-3 selections |
| isBuiltin | Boolean | System preset (not deletable) |
| createdAt | DateTime | Creation timestamp |
| updatedAt | DateTime | Last update timestamp |

---

## Team

| Role | Responsibilities |
|------|-----------------|
| Business Analyst | Home tab, Business Insight tab, market research |
| Data Engineer | Data pipeline, Prediction tab, feature engineering |
| ML Engineer | Supervised & Unsupervised Learning tabs, model training |
| Backend Developer | API routes, database, Python integration |
| Frontend Developer | Dashboard UI, charts, animations, responsive design |

---

## License

MIT License — See [LICENSE](LICENSE) for details.
