# Pekeling — Product Requirements Document

**Product:** Pekeling
**Tagline:** *Know which street food is near you, right now.*
**Document version:** 1.2
**Status:** Draft for review
**Date:** 22 November 2026
**Platform:** Progressive Web App (mobile-first), no app store distribution
**Business model:** Free for both sides; monetization hooks reserved, not activated

---

## Document history

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 22 Nov 2026 | Initial outline, feature inventory |
| 0.2 | 22 Nov 2026 | Platform constraints, decision log, personas, metrics |
| 1.0 | 22 Nov 2026 | Final scope, map stack decision, acceptance criteria, risks, milestones |
| 1.1 | 22 Nov 2026 | Pilot district set to Kecamatan Cikarang Utara, Kabupaten Bekasi; brand name confirmed as Pekeling |
| 1.2 | 22 Nov 2026 | Added F9 Vendor Ratings and Reviews (proximity-verified); new business rules, data entities, risks, and metrics |

---

## 0. Decision summary

| ID | Decision | Rationale |
| --- | --- | --- |
| D1 | **PWA only.** No APK, no Play Store, no App Store | Product owner requirement: zero install friction |
| D2 | **Real-time is bounded.** Live position only while the app is open and the screen is on | Technical limit of the web platform (§6) |
| D3 | Customers see the **current position only**, never a route trail | Prevents stalking and misuse of vendor movement data |
| D4 | **Open status is the source of truth**; position is an attribute that carries a freshness grade | Vendors are mobile; "is it available" matters more than exact coordinates |
| D5 | Chat never exposes phone numbers | Prevents harassment and personal data leakage |
| D6 | Sales data is **entered manually** | Street vendors have no POS |
| D7 | Pilot in **Kecamatan Cikarang Utara, Kabupaten Bekasi, West Java**; self-declare onboarding with admin moderation | Avoids two-sided cold start; dense mix of town-centre, residential, and industrial shift demand |
| D8 | **Free** for customers and vendors | Validate demand before monetizing |
| D9 | Map: **MapLibre GL JS + OpenFreeMap** | Free, no API key, no quota, good visual quality |
| D10 | **No geocoding API.** Location is set by map pin + free-text landmark | Removes a recurring cost and improves real-world accuracy |
| D11 | Brand name is **Pekeling** — final, not a working title | Confirmed by the product owner |
| D12 | **Ratings and reviews are in scope**, verified by physical proximity rather than by purchase | No transaction data exists in the app; presence is the strongest signal available at zero cost |
| D13 | Ratings **never override the default map sort order** | Liveness and distance are the core value; rating is a secondary, opt-in signal |

**Explicitly rejected**

| Rejected option | Reason |
| --- | --- |
| Capacitor / native APK | Requires an install; product owner declined |
| TWA (Trusted Web Activity) | Adds distribution but **zero** new capability, including background GPS |
| Google Maps Platform | Requires billing; ToS forbids tile caching; cost scales linearly with free users |
| `tile.openstreetmap.org` in production | Usage policy prohibits real application traffic |
| Paid geocoding (Google Places, Mapbox) | Unnecessary if vendors describe their own landmark |

---

## 1. Background and problem statement

Street food vendors in Indonesia — *tukang siomay, batagor, bakso, es keliling, kue* — operate on coincidence. Customers know their route only from memory or personal WhatsApp messages. Two losses occur simultaneously:

- **Customers** cannot confirm whether their favourite vendor is nearby, so they wait in vain or miss the cart entirely.
- **Vendors** have no way to announce their position, and no record of which hours and locations actually sell.

**Core product question:** *"Is the food I want near me right now?"*

**Goals**

1. A vendor can declare "I am selling here" in **≤ 2 taps**.
2. A customer can find an active vendor nearby in **≤ 15 seconds**.
3. A vendor gets enough sales data to decide **when** and **where** to sell.

**Non-goals (V1)**

- Not a transaction marketplace: no checkout, payment, escrow, or delivery.
- Not a food delivery app.
- No photo attachments in reviews (deferred to Phase 2).
- **No promise of 24/7 live tracking.** This is a deliberate, documented constraint (§6).

---

## 2. Target users and personas

### P1 — Pak Asep, siomay vendor, 42

Android phone, 3 GB RAM, 2 GB data per month, moderate digital literacy, no patience for long forms. Works a 5–7 hour route on foot or by bicycle cart.

> "I want people to know I'm here without messaging everyone one by one. And I want to know which days actually sell."

**Needs:** one-tap status, minimal typing, low battery and data usage, clear Indonesian labels.

### P2 — Rina, customer, 29

Lives in a housing complex, works from home two days a week. Has two or three regular favourites.

> "If Mang Ujang's siomay comes by, tell me. I don't want to keep opening an app."

**Needs:** trustworthy proximity notification, quick confirmation of what is available, one-tap navigation.

### P3 — Admin / moderator

Reviews vendor registrations, handles reports of fake vendors and abusive chat, edits guidance content.

**Needs:** a queue, clear evidence, audit trail, and the ability to suspend an account.

---

## 3. Success metrics

**North Star metric:** **Connections per week** — a customer action toward an active vendor (open detail, start chat, tap directions, submit a review), unique per customer–vendor pair per day.

| Metric | Target (3 months after pilot) |
| --- | --- |
| Weekly Active Vendors (open ≥ 3 days) | 40% of registered vendors |
| Median position age at the moment a customer views it | ≤ 3 minutes |
| Sessions with a tracking gap > 10 minutes | < 25% |
| Median time to find a vendor | ≤ 15 seconds |
| Notification click-through rate | ≥ 8% |
| Customer D30 retention | ≥ 20% |
| Connections per active vendor per week | ≥ 5 |
| Sessions ending in `INACTIVE` (stale) | < 20% |
| Vendors with GPS accuracy worse than 200 m | < 10% |
| Active vendors with ≥ 3 published reviews | 30% of active vendors |
| Review submission rate (reviews ÷ verified interactions) | ≥ 5% |
| Median vendor rating | ≥ 4.0 |
| Vendors posting at least one reply | ≥ 40% |
| Reported reviews resolved within 48 h | ≥ 90% |

### Key analytics events

| Event | Properties |
| --- | --- |
| `vendor_session_started` | vendor_id, category, area_radius, position_source (gps/pin/fixed) |
| `vendor_position_ping` | vendor_id, accuracy, battery_level, interval_seconds |
| `vendor_session_ended` | vendor_id, duration, end_reason (manual/auto/inactive) |
| `vendor_marked_inactive` | vendor_id, last_ping_age_seconds |
| `map_viewed` | viewer_role, filter_count, radius_km |
| `vendor_detail_opened` | vendor_id, source (map/list/notification/chat) |
| `notification_sent` / `notification_opened` | type, vendor_id, position_age_seconds |
| `chat_started` | vendor_id, source |
| `sales_entry_created` | vendor_id, amount, quantity, is_offline |
| `daily_summary_viewed` | vendor_id |
| `review_prompt_shown` | vendor_id, surface (detail/map/chat) |
| `review_submitted` | vendor_id, rating, has_text, tag_count, is_update |
| `vendor_reply_posted` | vendor_id, review_id, latency_hours |
| `review_reported` | review_id, reason |
| `review_moderated` | review_id, action, admin_id |

---

## 4. Scope and delivery phases

| Phase | Content | Exit criteria |
| --- | --- | --- |
| **M1 — Closed beta** (Cikarang Utara, 30–50 vendors) | F7 Accounts, F2 Status + Selling Mode, F1 Map, F4 Info, F8 basic profile | 20 vendors active for 7 consecutive days |
| **M2 — Open beta** | F3 Notifications, F6 Dashboard, **F9 Ratings and Reviews**, F8 full settings | 100 customers with ≥ 3 sessions each; 30% of active vendors with ≥ 3 reviews |
| **M3 — Public release** | F5 Chat, moderation tooling, CSV export, accessibility polish | All acceptance criteria met |
| **Phase 2** | Multi-location vendors, ETA/routing, review photos, promotion slots, monetization | — |

### 4.1 Pilot geography

**Working assumption, to be validated at M0: Kecamatan Cikarang Utara, Kabupaten Bekasi, West Java.**

| Attribute | Detail |
| --- | --- |
| Province | West Java (Jawa Barat) |
| Regency | Kabupaten Bekasi |
| Pilot district | Kecamatan Cikarang Utara |
| Approx. area | ~40 km² |
| Character | Dense town centre around Pasar Cikarang, kampung residential, and adjacency to the Cikarang industrial corridor (Jababeka, MM2100, Lippo Cikarang) |
| Demand drivers | Industrial shift changes, school dismissal, evening residential foot traffic |
| Target vendors at closed beta | 30–50 approved and active |
| Target customers at open beta | 300–500 registered; ≥ 100 with 3+ sessions |
| Recruitment channels | Vendor communities and paguyuban, RT/RW, warung and mosque notice boards, direct field onboarding |

**Alternate:** Kecamatan Bekasi Selatan (Kota Bekasi) — denser middle-class housing and more schools, but a larger pool of existing competitors. Note that Kota Bekasi is a city comprising 12 kecamatan, so any pilot there must still name a single kecamatan.

**Why exactly one district:** whether a customer ever sees a marker depends on vendor density per km², not on total vendor count. Splitting 50 vendors across two districts produces two empty maps. The pilot is bounded by district boundary; vendor registration outside the boundary is queued for the next zone.

**Why Cikarang Utara first:** it combines three demand patterns in one manageable area — a traditional market town, dense kampung housing, and factory shift crowds — so the product is tested against more than one usage rhythm before scaling.

All nine feature groups are in scope for this PRD. Phasing reflects delivery order, not descoping.

---

## 5. User journeys

### Vendor — first session

```
Open web app → Register (phone + OTP) → Choose role: Vendor
→ Submit vendor profile (name, category, photo, operating area)
→ Status: pending (admin reviews, typically < 24 h)
→ Approved → Open app → "Start Selling"
→ Grant location permission (explained inline)
→ Confirm pin → choose area radius → pick today's menu (optional)
→ Selling Mode active → phone rests on the cart
→ End of day → "Close" → quick daily summary prompt (skippable)
```

### Customer — discovering a vendor

```
Open web app → Allow location (or pick kelurahan)
→ Map shows live vendors within radius
→ Filter by category → tap marker
→ Detail card: menu, distance, "last updated 40 s ago"
→ Either "Chat" or "Directions"
→ Optionally "Follow" → receives proximity notification next time
```

---

## 6. The real-time constraint

This is the most consequential section of the document. It shapes F1, F2, F3, and the NFRs.

### 6.1 Platform facts

| Fact | Consequence |
| --- | --- |
| Service Workers have no access to the Geolocation API | No position ping while the app is closed |
| Android Chrome freezes backgrounded tabs | `watchPosition` stops within seconds |
| iOS Safari stops geolocation when a PWA is backgrounded | Same, including installed PWAs |
| Web cannot control device screen brightness | Power saving is limited to rendering mostly black pixels |
| Screen Wake Lock API keeps the screen on but drains battery | Roughly 15–25%/hour with screen at normal brightness |

### 6.2 Position freshness model

Instead of pretending to be live, every position carries an **age** and an **uncertainty radius**, both shown to the user.

| State | Ping age | Map rendering | Notification behaviour |
| --- | --- | --- | --- |
| `LIVE` | < 2 min | Full-colour marker, badge `LIVE · 12s` | Eligible for proximity notification |
| `LAST KNOWN` | 2–15 min | Faded marker, growing uncertainty circle, "6 min ago" | Secondary notification only, max 1×/day per vendor, labelled with age |
| `INACTIVE` | > 15 min | Grey, sorted to the bottom | No notification |
| `CLOSED` | manual / 22:00 / 12 h cap | Removed from public map | No notification |

**Uncertainty formula**

```
radius_m = gps_accuracy_m + (80 × minutes_since_ping)
radius_m = min(radius_m, 3000)
```

80 m/min approximates a walking cart. The circle is drawn on the map so customers can judge confidence for themselves.

**Data honesty rule:** a position older than 2 minutes must never be labelled `LIVE` and must never trigger a notification worded as if it were current.

### 6.3 How the constraint is compensated

The limitation is offset by workflows that match how street vendors actually behave — most stop at one spot for 20–40 minutes, then move.

**A. Selling Mode (the vendor's primary screen while selling)**

- Full-screen, mostly black (OLED power saving), large type: clock, session duration, today's revenue, `LIVE` indicator.
- Screen Wake Lock API keeps the display on.
- Adaptive GPS sampling: 30 s while moving, 2 min while stationary.
- One large **"Close"** button.
- Designed for a phone resting on the cart, not in a pocket.

**B. "I'm Moving" flow**

Tracking matters most during transit. This button enables an intensive map + tracking mode (15 s interval); **"I've Arrived"** locks the new position. The phone is in hand during this moment, so foreground tracking is sufficient.

**C. Background detection**

- On `visibilitychange`, send the final position with `navigator.sendBeacon` before the tab is frozen.
- If the app is hidden for more than 30 seconds, the status drops to `LAST KNOWN` and the vendor receives a push: *"Pekeling stopped tracking — open it again."*

**D. Periodic check-in as a safety net**

- Push every 30 minutes: *"Still selling?"* — one tap refreshes position and status without opening the app.
- This keeps the status usable when the phone is pocketed.

**E. Add to Home Screen is recommended, not required**

- Faster launch, more reliable push (especially iOS 16.4+), less risk of the tab being closed.

### 6.4 Explicitly not promised

- Continuous live position while the phone is pocketed or the screen is off.
- "A vendor is passing your house right now" precision.
- 24-hour tracking.

These limits must appear in the vendor guide and the FAQ, in plain language.

---

## 7. Vendor state machine

```
                 ┌──────────┐   "Start Selling"   ┌────────┐
                 │ OFFLINE  │ ──────────────────▶ │  LIVE  │
                 └──────────┘                     └───┬────┘
                      ▲                               │ app hidden > 30 s
                      │                               │ or ping age > 2 min
                      │                               ▼
                      │                        ┌──────────────┐
                      │   check-in /           │  LAST KNOWN  │
                      │   app reopened ────────│              │
                      │                        └──────┬───────┘
                      │                               │ no ping > 15 min
                      │                               ▼
                      │                        ┌──────────────┐
                      │   Close / 22:00 /      │   INACTIVE   │
                      └─── session > 12 h ◀────└──────────────┘
                                    │
                                    ▼
                              ┌──────────┐
                              │  CLOSED  │ → daily summary prompt
                              └──────────┘
```

Additional rules:

- The transition to `LAST KNOWN` is **automatic and cannot be suppressed** — this is what keeps the data honest.
- `CLOSED` removes precise location entirely.
- Maximum session length is 12 hours.
- Battery below 10% triggers a warning and an automatic close.

---

## 8. Functional requirements

### F1 — Nearby Vendor Map

**User story:** As a customer, I want to see active vendors around me on a map, so I know what I can buy right now.

**Requirements**

- Full-screen map. One marker per vendor in `LIVE` or `LAST KNOWN` state, with a category icon.
- Uncertainty circle rendered for every marker, growing with ping age.
- **"Nearest" bottom sheet:** photo, name, category, distance, status, position age, rating badge, **Chat** and **Directions** actions.
- Sort order: `LIVE` first, then distance, then freshness. Rating is an **optional** sort, never the default.
- **Filters:** category, radius (500 m / 1 / 2 / 5 km), "live only", minimum rating.
- Customer location via GPS. If denied: pick a kelurahan from a static list, or drag a pin.
- Detail card: today's menu, estimated closing time, selling area, rating summary with review count, Follow button.
- Marker clustering at low zoom levels.
- Empty state: *"No vendors within 1 km yet"* plus a button to enable notifications.
- Offline: show the last cached vendor set with a visible timestamp.

**Acceptance criteria**

- AC1: Map and list are rendered from the same data source; counts always match.
- AC2: Distance is computed server-side with Haversine; no third-party distance API.
- AC3: A `LAST KNOWN` marker is never rendered or labelled as `LIVE`.
- AC4: The map remains usable offline using cached data, with a visible "last updated" timestamp.
- AC5: Uncertainty circles match the formula in §6.2 within ±10 m.
- AC6: A rating badge is never shown for a vendor with fewer than 3 published reviews; such vendors show a "New" badge instead.

---

### F2 — Selling Status and Selling Mode

**User story:** As a vendor, I want to turn on my status quickly and leave the phone on the cart, so customers know I'm here.

**Requirements**

- Primary **"Start Selling"** button on the vendor home screen.
- Single-screen flow: confirm pin (use current location / drag pin) → selling area (100 / 250 / 500 m) → today's menu (optional) → **Open**.
- Location permission is requested **at this moment**, not at onboarding, with an inline explanation of why.
- **Selling Mode** activates automatically: wake lock, mostly black UI, adaptive ping (30 s moving / 2 min stationary), signal and battery indicators.
- **"I'm Moving"** enables map mode with a 15 s ping interval; **"I've Arrived"** locks the new position.
- Push check-in *"Still selling?"* every 30 minutes.
- **Open/closed indicator** on the map card and public profile.
- **Anti-spoofing:** reject a pin more than 3 km from device GPS; re-request if accuracy is worse than 500 m; limit to one position change per 10 minutes.
- **Fixed-spot mode:** vendors who sell in the same place daily can open in one tap with a pre-filled position.
- On close: optional quick summary prompt (skippable).

**Acceptance criteria**

- AC1: Opening a session takes ≤ 3 taps after login.
- AC2: Status changes propagate to all clients within 5 seconds.
- AC3: `LIVE` is impossible without a valid coordinate pair.
- AC4: The wake lock is released when the app is hidden or the session closes.
- AC5: A clear, non-blocking warning appears when the app is backgrounded during a session.
- AC6: Mock locations (`isFromMockProvider` where exposed, or teleport detection) are rejected.

---

### F3 — Nearby Notifications

**User story:** As a customer, I want to be told when a favourite vendor or category is near me.

**Requirements**

- **Subscriptions:** per vendor (follow) and per category.
- **Primary trigger:** a `LIVE` vendor enters the customer's radius.
- **Secondary trigger (capped):** a `LAST KNOWN` vendor is inside the radius, with explicit copy — *"last seen 6 minutes ago"* — max 1×/day per vendor.
- **Radius setting:** 500 m (default) / 1 / 2 / 5 km.
- **Limits:** max 3 pushes per day, quiet hours 21:00–06:00, optional digest mode (*"3 vendors are open nearby"*).
- **Notification inbox:** in-app list, unread badge, grouped by day, tap to focus the vendor on the map.
- **Web Push via VAPID.** On iOS, push requires an installed PWA (16.4+) — show an Add to Home Screen guide. Fallback is always the in-app inbox.
- Dedupe: at most one notification per vendor per 4 hours per customer. No notifications for `INACTIVE` vendors.

**Acceptance criteria**

- AC1: Push delivered within 60 seconds of a qualifying ping.
- AC2: Every notification body includes the position age.
- AC3: Opting out stops pushes immediately.
- AC4: Quiet hours are respected for all non-chat notifications.
- AC5: Every push has a valid deep link that opens the vendor focused on the map.

---

### F4 — App Information

**Requirements**

- **Public landing page** (no login, SEO-friendly): product explanation, demo map, CTAs "Find food" and "I'm a vendor".
- **User guide:** two tracks (customer / vendor), step-by-step with illustrations, plain language, readable offline.
- **How to become a vendor:** requirements, steps, photo and location tips, an honest explanation of Selling Mode (screen must stay on), FAQ.
- Admin-editable content without redeploying the app.

**Acceptance criteria**

- AC1: Landing page LCP ≤ 2.5 s on a simulated 3G connection.
- AC2: All guide pages are accessible without login.
- AC3: Content can be edited by an admin without a code release.

---

### F5 — Vendor Chat

**User story:** As a customer, I want to ask "still available?" without saving a phone number.

**Requirements**

- 1:1 conversations between customer and vendor. Phone numbers are never exposed.
- **Conversation list:** avatar, name, last message preview, timestamp, unread badge, vendor status.
- **Sending:** text, quick templates (*"Still available?"*, *"Where should I wait?"*, *"Order 5 portions"*), share location.
- **Starting a chat:** customers can only initiate with `LIVE` or `LAST KNOWN` vendors. Vendors can reply at any time.
- Realtime over WebSocket with a 15 s polling fallback.
- **Moderation:** report, block, profanity filter, 90-day retention, admin audit log, rate limit 20 messages/minute.

**Acceptance criteria**

- AC1: Message delivery ≤ 2 s (p95) on a normal connection.
- AC2: Sent/delivered/read states are accurate.
- AC3: Blocking applies in both directions.
- AC4: No endpoint returns a phone number.

---

### F6 — Sales Dashboard

**Requirements**

- **Daily summary:** revenue, transaction count, portions sold, average per transaction, session duration, view count, inbound chats.
- **Quick entry:** `+1 portion` button and amount input. Offline queue with duplicate-safe sync.
- **Sales history:** per day, date-range filter, entry detail, CSV export.
- **Busy-hours chart:** hour × weekday heatmap built from sales data plus demand signals (views, chats); highlights the busiest hour with a plain-language insight (*"Saturdays 15:00–17:00 are busiest"*).
- **Private location trail** (owner only): where the vendor most often stops and sells. 72-hour retention.
- **Rating summary:** current rating, 30-day trend, tag breakdown, recent reviews, and a reply action. Ratings are read-only — a vendor cannot delete or hide a review.

**Metric definitions (binding)**

| Metric | Definition |
| --- | --- |
| Revenue | Sum of entry amounts for that day |
| Transactions | Number of entries |
| Portions sold | Sum of quantities |
| Average per transaction | Revenue ÷ transactions |
| Session duration | Sum of session durations |
| Views | Unique detail-page opens per user per day |
| Inbound chats | New conversations started by customers |
| Busiest hour | 1-hour bucket with highest revenue; tie-break transactions, then views |

**Acceptance criteria**

- AC1: Offline entries are neither lost nor duplicated after sync.
- AC2: Summary figures equal the aggregation of entries and can be reconciled.
- AC3: An empty heatmap shows an educational empty state explaining how to fill it.

---

### F7 — Accounts and Login

**Requirements**

- **Registration:** email or phone number + OTP; password (min 8 chars) or magic link; optional Google OAuth.
- **Role selection** during onboarding: Customer or Vendor. One primary role per account; a customer can upgrade to vendor without losing data.
- **Sign in / sign out:** 30-day session with refresh token rotation, password reset, sign out from all devices.
- Roles `customer`, `vendor`, `admin`. Authorisation enforced server-side via row-level security.
- **Vendor registration (self-declare):** name, category, food/cart photo, operating area, short description → `pending` → visible after admin approval.
- **Account deletion** (required by Indonesian PDP Law) with a 7-day grace period.

**Acceptance criteria**

- AC1: OTP expires in 5 minutes; max 5 attempts.
- AC2: A customer token cannot access vendor endpoints.
- AC3: Account deletion removes or anonymises personal data within 30 days.

---

### F8 — Profile Settings

**Requirements**

- **Edit profile:** name, photo, bio, category and menu (vendor), operating area, fixed spot.
- **Notification settings:** toggles per type (favourites, categories, chat, selling reminders), radius, quiet hours, digest mode.
- **Help and exit:** FAQ, support contact, Terms, Privacy Policy, account deletion, sign out.
- Indonesian language; i18n structure prepared for future locales.

**Acceptance criteria**

- AC1: Setting changes take effect within 5 seconds.
- AC2: Every toggle has a verifiable effect on notification delivery.
- AC3: Policy pages are reachable without login.

---

### F9 — Vendor Ratings and Reviews

**User story:** As a customer, I want to see how other customers rate a vendor, and leave my own rating after visiting, so I can judge quality before walking over.

**Why this is scoped carefully**

Street vendors have no transaction records inside the app, so a review cannot be verified by purchase. It is verified by **physical presence** instead: a customer may only review a vendor they actually encountered within that vendor's selling radius while the session was active. This is the strongest anti-fraud signal available to us and costs nothing extra to collect, because the app already knows when a customer was near an active vendor.

**Requirements — rating capture**

- **Required:** overall rating, 1–5 stars.
- **Optional:** quick tags, multi-select up to 3 — Taste, Portion, Value, Friendliness, Cleanliness.
- **Optional:** free text, max 500 characters. **No photo attachments in V1.**
- Display name: first name plus initial (*"Rina S."*) or **Anonymous**. Never a phone number, address, or profile link.
- One screen, ≤ 3 taps for a star-only review. Text entry must never be mandatory.
- **Prompt placement:** the vendor detail page shows a "Rate this vendor" action only to eligible customers. No push notification is sent solely to request a review in V1.

**Requirements — eligibility and integrity**

- A review is allowed only if a `vendor_interactions` record exists with `within_radius = true` for that customer–vendor pair within the **last 24 hours** (opened the detail card, started a chat, or tapped directions while the vendor was `LIVE` or `LAST KNOWN`).
- **One published review per customer per vendor per 30 days.** Submitting again updates the existing review instead of creating a new one.
- Vendors, their staff accounts, and accounts sharing a device fingerprint with the vendor cannot review that vendor.
- Customers may edit a review within **7 days**; afterwards it is locked.
- Customers may delete a review at any time; deleted reviews are excluded from aggregates immediately.
- **Auto-hold:** reviews containing a phone number, URL, or other personal data are not published and are routed to the moderation queue.
- Profanity filter applied on submission.

**Requirements — aggregation and display**

- Aggregate is **hidden until 3 published reviews exist**; the vendor shows a `New` badge instead.
- Displayed value is the raw mean to one decimal with the count: `4.6 (23)`.
- **Ranking uses a Bayesian weighted average**, so a vendor with a single 5-star review does not outrank a vendor with 80 reviews at 4.6:

```
bayesian_score = (C × m + Σ ratings) / (C + n)

C = 5        prior weight (number of "virtual" reviews)
m = 3.8      global mean across all vendors, refreshed daily
n =          published review count for this vendor
```

- Tag breakdown shown as counts (*"Taste 12 · Portion 9"*), never as separate star averages in V1.
- Default map order is unchanged (liveness → distance → freshness). Rating is available only as an optional sort and a minimum-rating filter.

**Requirements — vendor side**

- Vendors see rating summary, 30-day and 90-day trend, tag breakdown, and every published review in the dashboard.
- Vendors may post **one public reply per review**, editable, always labelled as the vendor.
- Vendors **cannot delete or hide reviews**. They may report a review with a reason.

**Requirements — moderation**

- Report reasons: spam, offensive, not a real customer, personal data, other.
- Admin actions: keep, hide, remove, warn account, suspend account. Every action written to `admin_audit_log`.
- **Review-bombing detection:** 3 or more reviews of ≤ 2 stars for the same vendor within 24 hours raise a moderation flag for human review. The aggregate still updates; the flag does not silently suppress reviews.
- Deleted reviews are soft-deleted for 90 days for audit, then purged.

**Acceptance criteria**

- AC1: A customer without an in-radius interaction in the last 24 hours cannot submit a review, and the UI explains the requirement in plain language.
- AC2: Submitting a second review within 30 days updates the existing one; the review count does not increase.
- AC3: No aggregate is visible below 3 published reviews.
- AC4: Sorting by rating uses `bayesian_score`, and the ordering matches a server-side recomputation.
- AC5: A vendor reply appears on the public detail page within 5 seconds and is visually labelled as the vendor.
- AC6: A review containing a phone number is never published automatically.
- AC7: Deleting a review removes it from the aggregate within 5 seconds.
- AC8: Every moderation action appears in `admin_audit_log`.
- AC9: A star-only review can be completed in ≤ 3 taps from the vendor detail page.

---

## 9. Business rules

| ID | Rule |
| --- | --- |
| BR1 | Precise location is public only in `LIVE` or `LAST KNOWN` state |
| BR2 | Ping age > 2 min → `LAST KNOWN`; > 15 min → `INACTIVE`; 22:00 or 12 h session cap → `CLOSED` |
| BR3 | Primary notifications only for `LIVE`; `LAST KNOWN` max 1×/day/vendor with an explicit age label |
| BR4 | Max 3 pushes per customer per day, excluding chat |
| BR5 | Selling pin must be within 3 km of device GPS; max 1 position change per 10 minutes |
| BR6 | Chat can only be initiated toward `LIVE` or `LAST KNOWN` vendors |
| BR7 | Location trail purged after 72 hours; messages after 90 days |
| BR8 | `pending` vendors never appear in map or search |
| BR9 | The `LIVE` label is forbidden for any position older than 2 minutes |
| BR10 | A vendor can run only one active session at a time |
| BR11 | A review requires a verified in-radius interaction within the last 24 hours |
| BR12 | One published review per customer per vendor per 30 days; resubmission updates the existing review |
| BR13 | Rating aggregate is hidden until 3 published reviews exist |
| BR14 | Customers may edit a review within 7 days; vendors may post one public reply per review |
| BR15 | Reviews containing phone numbers, URLs, or personal data are auto-held, never auto-published |
| BR16 | Vendors and their staff accounts cannot review their own business |
| BR17 | Review text is capped at 500 characters; photos are not accepted in V1 |
| BR18 | Rating sorting uses the Bayesian score; displayed ratings use the raw mean |

---

## 10. Non-functional requirements

### Performance

- Initial JS bundle ≤ 200 KB gzip (excluding map library, lazy-loaded).
- Map interactive ≤ 3 s on simulated 3G.
- API p95 ≤ 500 ms.
- Spatial queries use PostGIS with a GiST index.

### Battery and data (most critical)

- Target **≤ 12%/hour** in Selling Mode (screen on + high-accuracy GPS).
- Mostly black UI, minimal animation, map rendering suspended while Selling Mode is active.
- Ping payload ≤ 1 KB.
- Adaptive sampling: 30 s (moving) → 2 min (stationary) → 10 min (battery < 20%).
- Warning at 20% battery; automatic close at 10%.
- Onboarding recommends a power bank for sessions longer than 4 hours.

### GPS handling

- `watchPosition` with `enableHighAccuracy: true`.
- **Distance filter of 15 m** to suppress GPS drift when stationary.
- Always surface `coords.accuracy` as the uncertainty circle radius baseline.
- HTTPS is mandatory for geolocation.

### Offline behaviour

- Service worker caches the app shell, the last vendor dataset, and the sales entry queue.
- Clear offline indicator; queued writes flush automatically on reconnect.

### Accessibility and literacy

- WCAG 2.1 AA; touch targets ≥ 48 px; high contrast.
- Icons always paired with text labels.
- Optional large text mode.
- Avoid technical jargon; use everyday Indonesian.

### Security

- HTTPS everywhere.
- JWT with refresh token rotation; short-lived access tokens.
- Rate limiting per IP and per account.
- Server-side input validation; row-level security in the database.
- Admin audit log for all moderation actions.

### Privacy (Indonesian PDP Law)

- Separate, explicit consent for location and for notifications.
- Data minimisation; no sale of personal data.
- Retention per BR7.
- Precise location is never rendered when `CLOSED`.
- Clear, accessible data export and deletion paths.

### Review integrity

- Eligibility is computed server-side from `vendor_interactions`; the client never decides who may review.
- Aggregate rows are updated transactionally on review create, update, and delete.
- `bayesian_score` is cached in Redis and invalidated on every aggregate change.
- First moderation response for reported reviews: p95 ≤ 48 hours during open beta.
- Anomaly flags (review bombing, duplicate device fingerprints) are advisory only — never automatic suppression.

### Availability

- Target 99.5%.
- Graceful degradation: if push fails, the in-app inbox still works.

---

## 11. Technical architecture

### 11.1 Stack

| Layer | Choice | Cost |
| --- | --- | --- |
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind CSS, shadcn/ui | Free |
| Map rendering | **MapLibre GL JS** | Free (BSD) |
| Map tiles | **OpenFreeMap** (`https://tiles.openfreemap.org/styles/liberty`) | Free, no API key, no quota |
| GPS | Browser Geolocation API | Free |
| Geocoding | **None** — map pin + free-text landmark | Free |
| Directions | Deep link to Google Maps | Free |
| Database | PostgreSQL + PostGIS (Supabase or Neon free tier) | Free at pilot scale |
| Cache / rate limit / geo | Redis (Upstash free tier) | Free at pilot scale |
| Position streaming | Server-Sent Events (SSE) | Free |
| Chat transport | WebSocket | Free |
| Push | Web Push with VAPID | Free |
| Object storage | Cloudflare R2 (free tier, zero egress) | Free |
| Auth | Supabase Auth or NextAuth | Free |
| Jobs | pg-boss or QStash | Free at pilot scale |
| Hosting | Vercel Hobby or Fly.io | $0–5/month |

**Estimated infrastructure cost at pilot scale (50 vendors, 500 customers): $0–5 per month.**

### 11.2 Why this map stack

| Candidate | Verdict |
| --- | --- |
| **MapLibre + OpenFreeMap** | **Selected.** No API key, no quota, no billing, vector tiles look sharp, smooth marker animation, good caching. Integration is one npm package plus one style URL. |
| Leaflet + raster tiles | Viable fallback. Lighter (~42 KB) and no WebGL requirement, but needs a raster tile provider — all free raster options have either usage caps or ambiguous commercial terms. |
| Protomaps PMTiles on R2 | Best long-term option: no per-request cost, full offline support, self-hostable. Requires ~1 day of setup. Migration path if OpenFreeMap becomes unreliable. |
| Google Maps | Rejected: billing required, ToS forbids tile caching, cost scales with free users. |

**Risk and mitigation:** OpenFreeMap is community-run with no SLA. Mitigation: the style URL is a configuration value, so switching to Protomaps or MapTiler requires no code change. Map rendering is isolated behind a `MapAdapter` interface.

### 11.3 Why no geocoding API

Vendors do not search for addresses. They stand at the location, confirm the pin, and type a human landmark: *"in front of SDN 3 Sukamaju"*. This is **more useful to customers** than a formal address, **more accurate** than OpenStreetMap geocoding in Indonesia, and costs nothing.

Customers use GPS; if denied, they pick a kelurahan from a static list (Ministry of Home Affairs data) or drag a pin. Zero paid API calls, zero quota exhaustion risk.

### 11.4 Position pipeline

```
Selling Mode ──ping 30 s──▶ POST /api/sessions/:id/ping
                               ├─▶ update vendor_sessions (last_ping_at, battery, visibility)
                               ├─▶ insert location_pings (72 h retention)
                               ├─▶ SSE broadcast to geohash cells with subscribers
                               └─▶ radius evaluation ─▶ push (dedupe + cooldown)
```

- Current position is cached in Redis plus a hot Postgres row.
- Trail lives in a cold table, purged after 72 hours.
- Customers subscribe to their geohash cell and its neighbours, receiving only position deltas.
- Every ping is evaluated against subscribed customers within radius, enabling proximity notifications.

### 11.5 Map layer abstraction

```ts
// src/platform/map.ts
export interface MapAdapter {
  init(el: HTMLElement, center: LatLng, zoom: number): void;
  setMarkers(markers: VendorMarker[]): void;
  onMarkerClick(cb: (vendorId: string) => void): void;
  focusVendor(vendorId: string): void;
  destroy(): void;
}
```

Swapping MapLibre for Leaflet or Protomaps stays contained to one file.

### 11.6 Review aggregation

```
review created / updated / deleted
  → transaction: recompute vendor_rating_aggregates
      (review_count, rating_sum, raw_mean, bayesian_score, tag_counts)
  → invalidate Redis key vendor:rating:{vendor_id}
  → map, list, and detail read the aggregate from cache,
    falling back to Postgres on a miss
```

- Aggregate is a materialised row, never a `COUNT`/`AVG` over `reviews` on the read path.
- The global mean `m` used by the Bayesian score is recomputed once per day by a scheduled job.
- `vendor_interactions` stores only a boolean `within_radius` and a distance bucket — **never raw customer coordinates**.

---

## 12. Data model

| Entity | Key fields |
| --- | --- |
| `users` | id, role, email, phone, password_hash, created_at, deleted_at |
| `vendor_profiles` | user_id, display_name, category_id, photo_url, bio, operating_area, fixed_spot, status (pending/approved/suspended) |
| `categories` | id, slug, name, icon |
| `menu_items` | vendor_id, name, price, available_today |
| `vendor_sessions` | id, vendor_id, status, lat, lng, accuracy_m, area_radius_m, started_at, ended_at, last_ping_at, battery_level, visibility |
| `location_pings` | id, session_id, lat, lng, accuracy_m, recorded_at (72 h retention) |
| `follows` | customer_id, vendor_id, created_at |
| `notification_prefs` | user_id, radius_m, quiet_hours, digest_mode, toggles (jsonb) |
| `notifications` | id, user_id, type, vendor_id, payload, read_at, sent_at |
| `push_subscriptions` | user_id, endpoint, p256dh, auth |
| `conversations` | id, customer_id, vendor_id, last_message_at, status |
| `messages` | id, conversation_id, sender_id, body, type, created_at, read_at |
| `sales_entries` | id, vendor_id, session_id, amount, quantity, note, recorded_at, client_uuid |
| `vendor_interactions` | id, customer_id, vendor_id, session_id, type (view/chat/directions), within_radius, distance_bucket, occurred_at |
| `reviews` | id, vendor_id, customer_id, session_id, rating (1–5), tags (text[]), body, status (published/held/hidden/removed), created_at, updated_at, edited_at, deleted_at |
| `review_replies` | id, review_id, vendor_id, body, created_at, updated_at |
| `review_reports` | id, review_id, reporter_id, reason, note, status, resolved_by, resolved_at |
| `vendor_rating_aggregates` | vendor_id, review_count, rating_sum, raw_mean, bayesian_score, tag_counts (jsonb), updated_at |
| `reports` | id, reporter_id, target_type, target_id, reason, status |
| `admin_audit_log` | id, admin_id, action, target, metadata, created_at |

`client_uuid` on `sales_entries` provides idempotent offline sync.

---

## 13. Risks and mitigations

| ID | Risk | Impact | Mitigation |
| --- | --- | --- | --- |
| R1 | Tracking breaks when the phone is pocketed | **High** | Selling Mode + wake lock, "I'm Moving" flow, 30-minute check-in, automatic status downgrade |
| R2 | Battery drain causes vendors to stop using the app | **High** | ≤ 12%/hour target, black UI, adaptive sampling, power bank guidance, automatic close at 10% |
| R3 | Two-sided cold start | High | Single-district pilot, recruitment through neighbourhood associations (RT/RW) and vendor communities |
| R4 | Customers disappointed by non-live positions | High | Explicit age labels, uncertainty circles, honest copy, clear FAQ |
| R5 | Vendors forget to update status | Medium | One-tap flow, push reminders, light streaks, automatic close |
| R6 | Fake vendors or spoofed locations | Medium | GPS radius validation, rate limits, mandatory photo, reports and moderation |
| R7 | iOS push requires installation | Medium | Add to Home Screen guide, in-app inbox as fallback |
| R8 | Manual sales data is inaccurate | Medium | Two-tap entry, never gated behind other features, transparent "self-reported" label |
| R9 | Chat abuse | Medium | No phone numbers, templates, rate limits, block and report |
| R10 | OpenStreetMap data quality is lower than Google for detailed addresses | Medium | Free-text landmarks written by vendors replace geocoding; evaluate Google Places for search only if complaints rise |
| R11 | OpenFreeMap has no SLA | Medium | Style URL is configuration; `MapAdapter` isolates the renderer; Protomaps/R2 as drop-in fallback |
| R12 | Review bombing or competitor sabotage | **High** | Proximity-verified eligibility, one review per 30 days, device-fingerprint check, 3+ low ratings in 24 h triggers a moderation flag |
| R13 | Vendor harasses or retaliates against a reviewer | **High** | Anonymous option, no phone numbers anywhere, block and report, 48-hour moderation SLA, suspension for retaliation |
| R14 | Sparse reviews make ratings misleading | Medium | Aggregate hidden below 3 reviews, `New` badge, Bayesian ranking instead of raw mean |
| R15 | Incentivised or gamed reviews | Medium | Policy forbids rewards for ratings; anomaly detection; all moderation actions audited |

---

## 14. Milestones

| Milestone | Duration | Deliverables |
| --- | --- | --- |
| **M0 — Discovery and pilot prep** | 2 weeks | 10 vendor interviews in Cikarang Utara; vendor census; real battery test on 3 low-end phones under field conditions; pilot map extract; wireframes |
| **M1 — Closed beta** | 5 weeks | Accounts, Status + Selling Mode, Map, Info, basic profile |
| **M2 — Open beta** | 4–5 weeks | Notifications, Dashboard, Ratings and Reviews, full settings |
| **M3 — Public release** | 3–4 weeks | Chat, moderation, export, accessibility |
| **Phase 2** | — | Multi-location, ETA, review photos, promotion slots, monetization |

**Mandatory gate before M1:** field testing in Cikarang Utara must demonstrate that Selling Mode survives **4 hours on 3 low-end phone models** with battery consumption **≤ 12%/hour**. If it fails, the sampling design must be revised before further feature work.

**Mandatory gate before M3:** the median position age observed by customers must be ≤ 3 minutes over a 7-day window.

---

## 15. Mobile packaging readiness (deferred, zero cost now)

App store distribution is **out of scope for V1**. The architecture must not block it later.

**Required constraints**

1. All device APIs accessed through a platform adapter (`src/platform/`), never called directly from UI components.
2. Routing kept static-export compatible: no middleware, no ISR, no Server Actions on pages that may be wrapped, and `generateStaticParams` on dynamic routes.
3. API-first: all business logic in the backend; the UI is a pure API consumer.
4. Token-based auth (access + refresh) rather than session cookies only.

**If packaging is activated later**

| Path | Effort | Background GPS | Verdict |
| --- | --- | --- | --- |
| TWA (Bubblewrap/PWABuilder) | 1–2 days | ❌ | Rejected: adds distribution but no capability |
| **Capacitor** | 2–3 weeks | ✅ | **Recommended if real-time becomes essential** |
| Native rewrite | 2–3 months | ✅ | Only if deep native integration is needed |

---

## 16. Open questions

**Resolved**

| Question | Answer | Date |
| --- | --- | --- |
| Final brand name | **Pekeling** — confirmed as product, project, and brand name | 22 Nov 2026 |
| Pilot district | **Kecamatan Cikarang Utara, Kabupaten Bekasi, West Java** | 22 Nov 2026 |

**Still open**

| # | Question | Owner | Needed by |
| --- | --- | --- | --- |
| 1 | Vendor moderation: auto-approve with sampling, or 100% manual review at launch? | Ops | M1 |
| 2 | Geographic coverage at public launch: greater Bekasi, Jabodetabek, or nationwide? | Product | M2 |
| 3 | Photos in chat at V1, or text plus templates only? | Product | M3 |
| 4 | Support channel: WhatsApp Business, email, or in-app form? | Ops | M2 |
| 5 | Who is responsible for daily moderation (vendor approvals, chat reports, review reports) during open beta? | Ops | M2 |
| 6 | Review photos: confirm deferral to Phase 2, or pull forward if moderation capacity allows? | Product | M3 |

---

## Appendix A — Glossary

| Term | Meaning |
| --- | --- |
| Selling Mode | Full-screen, low-power vendor screen that keeps the session and position active |
| Position age | Time elapsed since the last successful position ping |
| Uncertainty circle | Visual radius representing how imprecise a position may be |
| Connection | A customer action toward an active vendor (detail view, chat, directions) |
| Session | One continuous period during which a vendor is marked as selling |
| Geohash cell | A spatial bucket used to route position updates only to nearby customers |
| Verified review | A review submitted by a customer who was physically inside the vendor's radius during an active session |
| Bayesian score | Weighted rating used for ranking, which discounts vendors with very few reviews |
| Review aggregate | The materialised rating summary (count, mean, score, tag counts) read by map and detail pages |
