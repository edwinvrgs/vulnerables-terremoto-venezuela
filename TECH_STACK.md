# Tech Stack — Plataforma Víctimas Terremoto Venezuela
## v0.1 — Decisions for MVP (< 4 h to deploy)

---

## Stack Summary

| Layer | Choice | Reason |
|---|---|---|
| Frontend framework | **Next.js 14 (App Router)** | TypeScript-first, deploys to Vercel in minutes, SSG for landing page, API routes for backend |
| Hosting | **Vercel** (free tier) | Zero-config deploys on git push, CDN, edge functions |
| Database + Auth + Storage | **Supabase** (free tier) | Postgres + Row-Level Security + Auth + file storage in one service, generous free limits |
| Styling | **Tailwind CSS** | No setup time; mobile-first by default |
| Forms | **React Hook Form + Zod** | Handles complex multi-step validation with minimal boilerplate |
| Maps | **Leaflet.js via react-leaflet + OpenStreetMap** | Free, no API key, no vendor account needed |
| Offline drafts | **localStorage** (Phase 1) → IndexedDB (Phase 2) | Fastest to implement; covers 90 % of offline use cases |
| Image compression | **browser-image-compression** (npm) | Client-side compression before Supabase Storage upload |

---

## Architecture

```
Browser (Next.js SPA/SSG)
  ├── /                    → Public landing page (SSG, fast, no auth)
  ├── /registro            → Victim registration form (client-side, offline-capable)
  ├── /dashboard           → Coordinator dashboard (protected by Supabase Auth)
  └── /api/*               → Next.js API Routes (thin wrappers over Supabase)

Supabase
  ├── PostgreSQL            → All data
  ├── Auth                  → Coordinator accounts (email + magic link)
  ├── Storage               → Damage photos (bucket: "fotos-danos")
  └── Row-Level Security    → Victims data visible only to authenticated coordinators
```

---

## Database Schema

### `casos` (one row per household/submission)

```sql
CREATE TABLE casos (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_caso     TEXT UNIQUE NOT NULL,        -- e.g. VEN-2026-00143
  cedula          TEXT,                         -- dedup key
  primer_nombre   TEXT NOT NULL,
  primer_apellido TEXT NOT NULL,
  telefono        TEXT,
  telefono2       TEXT,
  fecha_nacimiento DATE,
  edad            INT GENERATED ALWAYS AS (DATE_PART('year', AGE(fecha_nacimiento))::INT) STORED,
  sexo            TEXT,

  -- Location
  estado          TEXT,
  municipio       TEXT,
  parroquia       TEXT,
  sector          TEXT,
  direccion       TEXT,
  lat             NUMERIC(10, 7),
  lng             NUMERIC(10, 7),

  -- Current situation
  donde_esta      TEXT,
  nombre_refugio  TEXT,
  condicion_vivienda TEXT,
  pct_dano        INT,
  dias_comida     TEXT,
  tiene_ropa      BOOLEAN,
  tiene_agua      BOOLEAN,
  tiene_electricidad BOOLEAN,
  necesidades     TEXT[],
  notas           TEXT,

  -- Injury
  esta_herido     BOOLEAN DEFAULT FALSE,
  severidad_lesion TEXT,
  recibio_atencion BOOLEAN,

  -- Status / meta
  estado_caso     TEXT DEFAULT 'pendiente',   -- pendiente / asignado / en_camino / atendido / cerrado / duplicado
  prioridad       INT DEFAULT 0,              -- 0–100, computed on insert
  coordinador_id  UUID REFERENCES auth.users(id),
  notas_internas  TEXT,
  es_voluntario   BOOLEAN DEFAULT FALSE,
  nombre_voluntario TEXT,
  telefono_voluntario TEXT,
  org_voluntario  TEXT,

  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
```

### `personas_grupo` (group members, linked to caso)

```sql
CREATE TABLE personas_grupo (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caso_id         UUID REFERENCES casos(id) ON DELETE CASCADE,
  nombre          TEXT NOT NULL,
  cedula          TEXT,
  fecha_nacimiento DATE,
  edad            INT GENERATED ALWAYS AS (DATE_PART('year', AGE(fecha_nacimiento))::INT) STORED,
  relacion        TEXT,
  esta_herido     BOOLEAN DEFAULT FALSE,
  severidad_lesion TEXT,
  recibio_atencion BOOLEAN,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

### `condiciones_medicas` (one row per person with chronic condition)

```sql
-- Links to either a caso (primary victim) or a personas_grupo member
CREATE TABLE condiciones_medicas (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caso_id               UUID REFERENCES casos(id) ON DELETE CASCADE,
  persona_grupo_id      UUID REFERENCES personas_grupo(id) ON DELETE CASCADE,

  condiciones           TEXT[],                -- ['diabetes', 'hipertension', ...]
  requiere_medicacion   BOOLEAN DEFAULT FALSE,
  medicamentos          TEXT,
  dias_medicacion       TEXT,                  -- '0' / '1' / '2-3' / '4-7' / 'mas'
  requiere_equipo       BOOLEAN DEFAULT FALSE,
  tipo_equipo           TEXT[],
  estado_equipo         TEXT,
  recibe_tratamiento    BOOLEAN DEFAULT FALSE,
  lugar_tratamiento     TEXT,

  created_at            TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT one_owner CHECK (
    (caso_id IS NOT NULL)::INT + (persona_grupo_id IS NOT NULL)::INT = 1
  )
);
```

### `historial_estado` (audit log)

```sql
CREATE TABLE historial_estado (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caso_id     UUID REFERENCES casos(id) ON DELETE CASCADE,
  estado      TEXT NOT NULL,
  nota        TEXT,
  coordinador_id UUID REFERENCES auth.users(id),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

### `fotos_dano` (pointers to Supabase Storage)

```sql
CREATE TABLE fotos_dano (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caso_id     UUID REFERENCES casos(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

---

## Priority Score (Supabase DB Trigger)

Computed automatically on INSERT or UPDATE to `casos`. Stored in `casos.prioridad`.

```sql
CREATE OR REPLACE FUNCTION calcular_prioridad()
RETURNS TRIGGER AS $$
DECLARE
  score INT := 0;
  tiene_condicion_critica BOOLEAN;
BEGIN
  -- Injury severity
  IF NEW.severidad_lesion = 'grave'    THEN score := score + 25; END IF;
  IF NEW.severidad_lesion = 'moderada' THEN score := score + 12; END IF;

  -- Days of medication (checked via condiciones_medicas after insert — use 0 for now, updated by second trigger)
  -- Days of food
  IF NEW.dias_comida = '0'   THEN score := score + 15; END IF;
  IF NEW.dias_comida = '1'   THEN score := score + 10; END IF;
  IF NEW.dias_comida = '2-3' THEN score := score + 5;  END IF;

  -- Housing
  IF NEW.condicion_vivienda = 'destruida'    THEN score := score + 10; END IF;
  IF NEW.condicion_vivienda = 'dano_grave'   THEN score := score + 6;  END IF;

  -- Water
  IF NEW.tiene_agua = FALSE THEN score := score + 8; END IF;

  -- Cap at 100
  NEW.prioridad := LEAST(score, 100);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_prioridad
BEFORE INSERT OR UPDATE ON casos
FOR EACH ROW EXECUTE FUNCTION calcular_prioridad();
```

> **Note:** The critical-condition boost (dialysis, cancer, cardiac) is added by a separate trigger on `condiciones_medicas` that updates `casos.prioridad` after the medical sub-record is inserted.

---

## Row-Level Security (RLS)

```sql
-- Public: no reads on casos at all
ALTER TABLE casos ENABLE ROW LEVEL SECURITY;

-- Coordinators can read all
CREATE POLICY "coordinadores pueden leer"
  ON casos FOR SELECT
  USING (auth.role() = 'authenticated');

-- Anyone can insert (victims submit without auth)
CREATE POLICY "insercion publica"
  ON casos FOR INSERT
  WITH CHECK (true);

-- Only authenticated coordinators can update
CREATE POLICY "coordinadores pueden actualizar"
  ON casos FOR UPDATE
  USING (auth.role() = 'authenticated');
```

---

## Coordinator Auth Flow

1. Coordinator requests access → fills a simple form (name, org, email)
2. Request goes into a `solicitudes_coordinador` table with status `pendiente`
3. Super-admin (you) gets an email notification (Supabase webhook → simple email)
4. You approve via Supabase dashboard: invite the coordinator by email → they get a magic link
5. On login, Supabase Auth session → Next.js middleware protects `/dashboard/*`

No custom auth code needed for MVP.

---

## Offline Strategy (Phase 1 — MVP)

1. `useLocalStorage` hook saves form state on every change (key: `draft_caso`)
2. On submit, if `navigator.onLine === false`: show message, store in `pending_submissions[]`
3. On `window.addEventListener('online', ...)`: flush pending submissions
4. On successful server submit: clear draft

No service worker needed for Phase 1. Add in Phase 2 if needed.

---

## Case Number Generation

```typescript
// Generated entirely client-side — no Supabase round-trip, no race condition
import { v4 as uuidv4 } from 'uuid';

function generarNumeroCaso(): string {
  const year = new Date().getFullYear();
  const suffix = uuidv4().replace(/-/g, '').slice(0, 8).toUpperCase();
  return `VEN-${year}-${suffix}`;  // e.g. VEN-2026-A3F2B1C4
}
```

> The `uuid` package is included in Node.js 18+ via `crypto.randomUUID()` — no extra dependency needed if targeting Node 18: `crypto.randomUUID().replace(/-/g,'').slice(0,8).toUpperCase()`.

---

## Image Upload Flow

1. User selects up to 3 photos
2. `browser-image-compression` reduces each to ≤ 500 KB, max 1200px wide
3. Upload to Supabase Storage bucket `fotos-danos` with path `{caso_id}/{uuid}.jpg`
4. Insert path into `fotos_dano` table

---

## Key npm Packages

```json
{
  "next": "14",
  "typescript": "^5",
  "@supabase/supabase-js": "^2",
  "@supabase/ssr": "^0",
  "react-hook-form": "^7",
  "zod": "^3",
  "@hookform/resolvers": "^3",
  "react-leaflet": "^4",
  "leaflet": "^1",
  "tailwindcss": "^3",
  "browser-image-compression": "^2",
  "date-fns": "^3"
}
```

---

## Deployment Checklist

- [ ] Create Supabase project → copy `SUPABASE_URL` + `SUPABASE_ANON_KEY`
- [ ] Run schema SQL in Supabase SQL editor
- [ ] Enable RLS on all tables
- [ ] Create `fotos-danos` storage bucket (public: false)
- [ ] `npx create-next-app@latest` with TypeScript + Tailwind
- [ ] Push to GitHub → connect to Vercel → add env vars
- [ ] Set Supabase auth redirect URL to your Vercel domain
- [ ] Invite yourself as super-admin coordinator

---

## Open for Phase 2

- Service worker + full IndexedDB offline queue
- WhatsApp / SMS confirmation (Twilio or Meta Business API)
- Regional access control for coordinators
- GeoJSON export for NGO GIS tools
- Anonymized public data export
