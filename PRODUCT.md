# PRODUCT.md — Viewfolio Locked Validation Specification (v1.3)

**Product Name:** Viewfolio (Provisional)  
**Tagline:** *From shortlist to viewing.*  
**Primary Commercial Promise:** Know which properties your buyers want to visit before they land.  
**Target Customer:** Independent estate agencies (2–20 agents) and international buyer's agents handling overseas property enquiries via WhatsApp (UK overseas desks, Spain, Marrakech).  
**Commercial Offer:** Founding Agency Pilot — £99 once (UK) / €119 once (Spain) for 30 days, up to 5 buyer collections, no automatic renewal. Post-pilot subscription hypothesis: £99/month (up to 5 named agents, 100 new collections/month).

---

## 1. Visual Design Direction
- **Buyer Workspace:** Editorial, photography-led, warm, spacious, mobile-first (320px–430px primary), agency-branded.
- **Agent / Admin Workspace:** Functional, compact, information-led, product-branded.
- **Default Colour Palette:**
  - Deep Forest (Primary Actions): `#163D34`
  - Soft Ivory (Page Background): `#F8F8F5`
  - Charcoal (Primary Text): `#202522`
  - Slate Grey (Secondary Text): `#68716D`
  - White (Cards / Surfaces): `#FFFFFF`
  - Soft Sage (Selected States): `#E8F0EB`
  - Light Stone (Borders): `#E5E7E4`
  - Muted Terracotta (Warnings): `#B85C47`
- **Typography:** `DM Sans` for buyer-facing headings; `Inter` (semibold for prices, regular for body/UI).
- **Avoid:** Gradients, glassmorphism, decorative gold, heavy shadows, dense spec tables on cards, generic AI illustrations.

---

## 2. Locked P0 Validation Features (7-Day Build Scope)

| ID | Feature | Acceptance Requirement |
| :--- | :--- | :--- |
| F01 | Private administration | Only authenticated administrators can manage agencies and demos. |
| F02 | Create agency | Configure agency name, logo, brand accent colour, page background colour, heading font (from an approved list), agent name, agent photo, notification email, default language, timezone. |
| F03 | Create collection | Create a personalised buyer workspace with buyer reference/first name, language, and intro note. |
| F04 | Duplicate demonstration | Clone an existing collection (agency + properties) WITHOUT copying buyer feedback or viewing requests. |
| F05 | Manual property entry | Add property title, price, currency, approximate location, beds, baths, floor area, 3 key features, description, optional agent note, internal source note (private), and authorised photos. |
| F06 | Private links | Generate cryptographically random, hashed, revocable collection links (`/c/[token]`). |
| F07 | Property collection | Display up to 15 properties in a clean mobile-first feed. |
| F08 | Property details | Full-screen property view with photo gallery, specs, approximate location, and agent note. Internal notes strictly hidden. |
| F09 | Favourites | Save and remove preferred properties; persists across page refreshes. |
| F10 | Property rejection | Reject properties with optional one-tap reasons (*Too expensive, Wrong location, Too small, Interior style, Missing features, Other, Skip*) + Undo. |
| F11 | Preference submission | Auto-save draft preferences and provide an explicit "Send my preferences" action. |
| F12 | Video viewing | Allow buyer to request a remote video viewing for selected properties + preferred availability. |
| F13 | Physical viewing | Allow buyer to request an in-person viewing for selected properties. |
| F14 | Availability | Capture optional arrival/departure dates, morning/afternoon slots (in destination local time), or "Dates undecided", plus optional note. |
| F15 | Agent summary | Protected view displaying submitted shortlist, rejection reasons, and availability. |
| F16 | Email notification | Notify configured agent email on explicit preference/viewing submission (after DB persistence). |
| F17 | Persistent collections | Preserve historical buyer preferences if collection properties are updated or marked unavailable. |
| F18 | Link management | Support expiry (14-day demo / 90-day commercial default), extension, and instant revocation. |
| F19 | WhatsApp sharing | Generate a ready-to-copy WhatsApp message + private collection link. |
| F20 | Mobile experience | Verified across 320px–430px mobile viewports and 1280px–1920px desktop, zero horizontal overflow. |
| F21 | Language support | Consistent English (`en`), Spanish (`es`), and French (`fr`) UI translations. |
| F22 | Pricing | Display approved Founding Agency Pilot (£99 / €119) and commercial pricing transparently. |
| F23 | Pilot interest | Asynchronous pilot request form (no sales call booking widget). |

### Pilot Readiness Step (after Day 7, before the first pilot starts)

| ID | Feature | Acceptance Requirement |
| :--- | :--- | :--- |
| F24 | Agency login | One founder-created login per pilot agency. It can create and manage only that agency's own properties, collections, private links and buyer summaries, using the existing F03–F06, F15, F18 and F19 screens. The founder can disable it immediately. |

F24 excludes public sign-up, team accounts, custom roles, billing, a separate dashboard, and changes to agency or theme settings (F02), which remain founder-only. It is not part of the 7-day build. No pilot's 30 days start until F24 passes independent review.

---

## 3. Critical Demo Flow: Two-Sided Payoff (Public Demo `/demo`)
Immediately after a prospect submits a fictional viewing request in `/demo`, display the **fictional agent-side payoff** on the confirmation screen (clearly labelled as a fictional preview; real operational summaries remain authenticated):
- Shows buyer reference (`James Wilson · Marrakech viewing trip · 12–15 March 2027`), selected properties, availability slots, and rejection reasons.
- Direct CTA to `/pricing` / `/pilot` ("Request your founding pilot — £99 / €119").

---

## 4. P1 Clearly Labelled Previews (Non-Operational)
- Automated property URL importing preview.
- Commercial agency dashboard preview.
- Confirmed viewing itinerary preview.
- Reusable property library preview.

## 5. Strictly Excluded from Validation
- Live CRM integrations, automated website scraping, customer-facing AI, automatic listing translation, side-by-side comparison tables, collaborative buyer accounts, PDF generation, calendar sync, route optimisation, automated WhatsApp API messaging, Stripe billing portal, partner dashboards, custom domains, native apps, n8n workflows.

---

## 6. Default Seed Demo (Day 1)
- **Agency:** Solara Homes (Marrakech, Morocco; Agent: Alex; Brand Colour: `#163D34`).
- **Buyer:** James (British buyer, €250,000 budget, 2+ bed holiday apartment, travelling 12–15 March 2027).
- **Inventory:** 6 realistic fictional Marrakech properties (Guéliz, Hivernage, Agdal, Palmeraie, Targa, Route de l'Ourika).

---

## 7. Change Record
- **v1.1 (25 December 2026):** Owner moved the seed demo from Alicante to Marrakech. Only sections 3 and 6 changed. The six Marrakech areas were proposed by the independent reviewer. Feature scope and exclusions are unchanged.
- **v1.2 (25 December 2026):** Owner added page background colour and heading font to F02, so buyer collections match each agency's brand more closely. Layout stays the same for every agency. Reading themes from agency websites, custom CSS and uploaded fonts are not included.
- **v1.3 (25 December 2026):** Owner added F24, a basic agency login, as a separate step after Day 7 so pilot agencies can build their second collection alone. F01–F23 and the exclusions are unchanged.
