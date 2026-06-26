# Plataforma de Ayuda a Víctimas — Terremoto Venezuela
## Functional Requirements (v0.5)

---

## 1. System Overview

A mobile-first, browser-based web platform with three main surfaces:

| Surface | Audience | Purpose |
|---|---|---|
| **Public Landing Page** | Anyone | Stats, maps, and aggregate data — no PII |
| **Victim Registration Form** | Victims or volunteers on their behalf | Capture needs, health, location |
| **Coordinator Dashboard** | Registered aid coordinators | Triage, assign, track, export |

---

## 2. Public Landing Page

Visible to anyone, no login required.

- Counters: total reports, people affected, sheltered vs. on the street, critical medical cases — refreshed on page load (not live; user can reload to update)
- Interactive map showing affected areas (aggregated by sector/parish — no exact addresses exposed)
- Charts: housing damage distribution, medical need categories, food supply days remaining
- Call-to-action: "Report a victim" button → leads to the registration form
- Shareable link + QR code to spread the form easily
- Language: Spanish (primary). Consider adding indigenous languages (Wayuunaiki, Pemón) in later versions.

---

## 3. Victim Registration Form

### 3.1 General Rules

- Works with graceful degradation: stores draft locally if offline, lets user submit when connection is restored
- Auto-saves draft to device so a partial form is not lost mid-entry
- Accessible on mobile (large tap targets, minimal typing where possible — prefer selects, sliders, toggles)
- Does not require account creation from the victim
- Deduplication check on Cédula de Identidad (cedula) to prevent duplicate records; if a record exists, offer to update it
- Volunteer mode: a volunteer can flag the submission as "entered on behalf of victim" and add their own contact info

### 3.2 Reporter Block (who is filling this form)

| Field | Type | Notes |
|---|---|---|
| Submitter type | Toggle | "Soy la víctima" / "Soy un voluntario" |
| Volunteer name | Text | Only shown if volunteer mode |
| Volunteer phone | Phone | Only shown if volunteer mode |
| Volunteer organization | Text (optional) | NGO, community group, etc. |

### 3.3 Primary Victim (the household head or the person being reported)

| Field | Type | Notes |
|---|---|---|
| Cédula de Identidad | Text | Used as unique identifier; validate format (V-/E- prefix + digits) |
| First name | Text | |
| Last name | Text | |
| Phone number | Phone | |
| Secondary contact | Phone (optional) | A family member or neighbor's number |
| Date of birth | Date | To infer elder status (65+) automatically |
| Sex | Select | Masculino / Femenino / Prefiero no decir |
| Is injured? | Toggle | |
| Injury severity | Select | Leve / Moderada / Grave — only if injured |
| Has received medical care? | Toggle | Only if injured |
| Has a chronic condition? | Toggle | |
| → Chronic condition detail | See Section 5 | Only if toggled on |

### 3.4 Location

| Field | Type | Notes |
|---|---|---|
| State (Estado) | Select | Venezuela state list |
| Municipality (Municipio) | Select | Filtered by state |
| Parish (Parroquia) | Select | Filtered by municipality |
| Sector / Urbanización / Barrio | Text | Free text |
| Street address | Text | Optional; aids volunteers finding the person |
| GPS coordinates | Auto / Manual | Request device GPS on tap; fallback to manual pin on map |
| Location accuracy | Read-only | Show GPS accuracy in meters; warn if >100 m |

### 3.5 Current Situation

| Field | Type | Notes |
|---|---|---|
| Where are you right now? | Select | En casa / En refugio / En la calle / En casa de familiar / Otro |
| Shelter name / address | Text | Only if "En refugio" |
| Housing condition | Select | Destruida / Daño grave / Daño moderado / Daño leve / Sin daño |
| Estimated damage % | Slider | 0–100%; only shown if damage reported; helps triage rebuilding priority |
| Days of food available | Select | 0 (ninguno) / 1 / 2–3 / 4–7 / Más de una semana |
| Has appropriate clothing? | Toggle | Sí / No |
| Has potable water access? | Toggle | Sí / No |
| Has electricity? | Toggle | Sí / No |
| Additional needs | Multiselect | Agua / Comida / Ropa / Medicamentos / Combustible / Documentos / Herramientas / Otro |
| Free notes | Textarea (optional) | Any situation not captured above |

---

## 4. People in the Group

The primary victim already has an injury and medical card in section 3.3. This section adds the same cards for every additional group member.

### 4.1 Group Summary (quick counts, shown before individual entry)

| Field | Type | Notes |
|---|---|---|
| Number of children (0–17) | Number | |
| Number of adults (18–64) | Number | Excluding primary victim |
| Number of elders (65+) | Number | |
| Number of people with disabilities | Number | |

### 4.2 Individual Person Card (repeat for each group member)

For each person added, capture:

| Field | Type | Notes |
|---|---|---|
| Name | Text | |
| Cédula / ID | Text (optional) | Not always available post-disaster |
| Date of birth | Date | Auto-classifies as child/adult/elder |
| Relationship to primary | Select | Hijo/a / Padre/Madre / Abuelo/a / Cónyuge / Otro |
| Is injured? | Toggle | |
| Injury severity | Select | Leve / Moderada / Grave | Only if injured |
| Has received medical care? | Toggle | Only if injured |
| Has a chronic condition? | Toggle | |
| → Chronic condition detail | See Section 5 | Only if toggled on |

---

## 5. Medical / Health Sub-form (per person)

Triggered per person (including primary victim) when "chronic condition" is toggled.

| Field | Type | Notes |
|---|---|---|
| Condition(s) | Multiselect + free text | Diabetes / Hipertensión / Asma / Diálisis renal / Cáncer / VIH / Enfermedad cardíaca / Epilepsia / Discapacidad motriz / Discapacidad visual / Discapacidad auditiva / Trastorno psiquiátrico / Otro (especificar) |
| Requires daily medication? | Toggle | |
| Medication name(s) | Text (optional) | Free text; as specific as the person knows |
| Days of medication remaining | Select | 0 (ninguno) / 1 / 2–3 / 4–7 / Más de una semana |
| Requires medical equipment? | Toggle | Oxígeno / Silla de ruedas / Cama ortopédica / Máquina de diálisis / Otro |
| Equipment status | Select | Disponible / Dañado / Perdido | Only if equipment required |
| Is currently receiving treatment? | Toggle | Diálisis, quimioterapia, etc. |
| Treatment location (pre-earthquake) | Text | Hospital/clinic name; helps coordinators contact relevant facilities |

---

## 6. Form Submission & Confirmation

- Show a summary screen before final submit
- On success: display a **case reference number** (human-readable, e.g., `VEN-2024-00143`) the user can save — prompt them to screenshot or write it down
- Allow the user to **update their record later** using their cedula + case number
- On offline: store locally, show "Tu reporte está guardado. Se enviará cuando tengas conexión."

---

## 7. Coordinator Dashboard

Access controlled — coordinators request access and must be approved by a super-admin before gaining entry. In v1, all approved coordinators see all cases regardless of region; regional filtering can be added later.

### 7.1 Case List / Triage View

- Table/card list of all submissions with auto-computed **priority score** (see 7.4)
- Filter by: state, municipality, urgency, needs type, medical flag, days since submission, status
- Sort by: priority score, date submitted, medical criticality
- Search by: cedula, name, case number
- Quick-action buttons: assign coordinator, change status, add note

### 7.2 Map View

- Pins plotted from GPS coordinates; color-coded by priority (red = critical, orange = urgent, green = attended)
- Cluster pins at zoom-out level
- Click a pin → opens case summary side panel
- Toggle layers: show only medical cases / shelter clusters / unattended

### 7.3 Case Detail

- Full form data, read-only, with edit capability for coordinators
- Status history log (submitted → viewed → assigned → aid delivered → closed)
- Internal notes field (visible only to coordinators)
- Mark as: Pendiente / Asignado / En camino / Atendido / Cerrado / Duplicado

### 7.4 Auto-Priority Score (computed on submission)

Score 0–100 based on weighted factors:

| Factor | Weight |
|---|---|
| Injury severity (grave = max) | High |
| Days of medication remaining (0 = max urgency) | High |
| Days of food remaining (0 = max urgency) | Medium |
| Chronic condition present | Medium |
| Dialysis / cancer / cardiac / psychiatric | High (boost) |
| Housing destroyed | Medium |
| Children or elders in group | Medium |
| No potable water | Medium |

### 7.5 Data Export

- Export current filtered view to CSV or Excel
- Anonymized export option (strips PII, keeps location + medical data) for public sharing with NGOs
- Export to GeoJSON for use in external GIS tools

### 7.6 Admin Controls (super-admin only)

- Create / revoke coordinator accounts
- Merge duplicate records (match by cedula, name, phone)
- System stats: submissions/hour, response rate, coverage by region

---

## 8. Non-Functional Requirements

### 8.1 Accessibility & UX
- Mobile-first; tested on low-end Android devices (Chrome)
- Minimal data usage — lazy-load non-critical assets
- Form must be completable in < 5 minutes for a basic submission
- Large buttons, high contrast, simple Spanish language (no technical jargon)
- Progress indicator on multi-step form
- **WCAG AA compliance**: semantic HTML, sufficient color contrast (4.5:1), keyboard navigability, screen reader compatible labels and ARIA attributes

### 8.2 Connectivity
- Graceful degradation: IndexedDB/localStorage draft, manual sync trigger
- Indicate online/offline status clearly in the UI
- Retry queue for failed submissions

### 8.3 Privacy & Security
- Public landing page shows zero PII
- Victim data access restricted to authenticated coordinators
- Cedula and phone numbers never exposed in URLs or logs
- HTTPS required; forms protected against CSRF
- Data retention policy TBD (suggest: anonymize after 6 months, purge after 1 year)

### 8.4 Performance
- Form must load in < 3 seconds on a 3G connection
- Public landing page: < 2 seconds (static/SSG preferred)

### 8.5 Scalability
- Expect burst traffic after media coverage — architecture must handle sudden spikes
- Prioritize write path (form submissions) over read path during peak load

---

## 9. Out of Scope (v1)

- Volunteer dispatch routing / logistics optimization
- Direct integration with government databases
- Payment / donation processing
- Multilingual support (v2)
- Native mobile apps (iOS/Android) — PWA is sufficient for v1
- Confirmation messages (WhatsApp Business API or SMS) — deferred; no strategy defined yet. When revisited, evaluate WhatsApp Business API (Meta) vs. SMS via Twilio/vonage as alternatives.
- **Damage photo uploads** — photo evidence of housing damage is deferred to v2. Housing condition and estimated damage % are already captured in the form; photos will be added later (up to 3 compressed images uploaded to the selected storage backend).

---

## 10. Operator & Deployment Context

- **Operator:** Independent project (no NGO affiliation at launch). Goal is to reach MVP quickly, release via social media, and attract NGO/government partnerships afterward.
- **Coordinator access:** Admin-approved only. The super-admin (project owner) reviews and approves each coordinator request manually.
- **Hosting:** Free tier initially — target Vercel (frontend) + a selected database/auth backend. Must be re-evaluatable if traffic spikes require paid tiers.
- **Data export formats:** CSV and GeoJSON are sufficient for v1. No partner-specific schemas required yet.
- **NGO/government integration:** Out of scope for v1; design data model with clean export in mind so it can be added later without schema changes.

## Open Questions

All functional requirements are now resolved. Remaining decisions are technical and will be addressed in the Tech Stack document:

- [ ] Database schema design for the per-person medical sub-form (normalized vs. JSONB column)
- [ ] Map tile provider for the public map (Mapbox free tier, OpenStreetMap/Leaflet, Google Maps)
