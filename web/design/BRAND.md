# The glass theme: one identity for every screen

**The idea in one line:** every order is a tea glass. It starts empty when the customer scans, fills while the kitchen works, and when it is full, the phone rings.

One object carries the whole product. The customer reads it without words (empty, half, full). The staff see the same glass shrunk into a list. The owner sees it on a printed card. Marketing shows it filling. No other metaphor (no bell icons, no pagers, no pizza-timer clocks) is allowed to compete with it.

---

## 1. Brand basics

### Name ideas

| Name | Why it works | Say it |
|---|---|---|
| **Demli** | "Well steeped." What a good glass of tea is. Two syllables, same stress in Turkish and English. Warm and a little cheeky. | DEM-lee |
| **Doldu** | "It's full." The exact moment your product exists for. Short, fun to say, works as a verb ("it doldu'd"). | DOL-doo |
| **Demlendi** | "It has steeped", i.e. it's ready. Longer, but it is the ready moment in one word. | dem-LEN-dee |

My pick: **Demli**. It is the easiest for non-Turkish speakers and it carries the tea warmth without being a literal word for "pager".

**Domains: not verified.** My DNS lookups timed out, so I can't promise anything. In the lookups that did answer, the `.com` for demli and doldu already pointed at registrar/parking name servers (probably taken or for sale), while the `.com.tr` side looked unregistered. Treat all of that as a hint, not a result. Check each name in a registrar and with the Turkish trademark office (TÜRKPATENT) before you print anything. Fallbacks that are usually available: `getdemli.com`, `demli.app`, `demli.com.tr`, `demliapp.com`.

If you keep **QReader** as the company name, use the glass identity as the product brand: "QReader Demli".

### Tagline

- TR: **Bardak dolunca haber veririz.**
- EN: **When the glass is full, your phone rings.**

Short form on the printed card: **Dolunca çalar. / It rings when full.**

### Logo concept

- **Mark:** the tulip-waisted tea glass (ince belli bardak) in a single heavy line, flat base, with a saucer line under it. The glass is filled to about 60% with tea colour. Two small arcs sit beside the rim like a ringing signal. At 16px (favicon) it collapses to a filled glass silhouette with one arc.
- **Wordmark:** lowercase `demli` in Fraunces (soft, slightly wonky), tight tracking. The dot-free letters keep it calm. Wordmark and mark are always used together on marketing; the mark alone is used in the app and on stickers.
- **Colour use:** the mark is always one ink colour plus tea fill. Never gradient, never glow.

---

## 2. Design system

### Colour

Names come from the tea-house. Every colour has a job; nothing is decoration.

| Token | Hex | Job |
|---|---|---|
| `--buhar` (steam) | `#FBF5EA` | Page background. Warm off-white, never pure white. |
| `--krema` (cream) | `#FFFDF8` | Cards, inputs, sheets. |
| `--murekkep` (ink) | `#231712` | Text and the glass outline. Warm near-black. |
| `--cay` (tea) | `#B5421C` | Primary: buttons, the liquid, the ready state. |
| `--cay-koyu` (deep tea) | `#7E2A10` | Pressed state, text on light tea tints, dark surfaces. |
| `--cay-acik` (light tea) | `#F0B27F` | Liquid highlight, soft fills, selection. |
| `--cam` (glass) | `#D9E6E3` | The empty glass, quiet surfaces, dividers on cream. |
| `--cam-koyu` (deep glass) | `#7FA5A0` | Secondary icons, placeholder, disabled. |
| `--yesil` (served) | `#2F7D5C` | Done / delivered only. |
| `--kehribar` (amber) | `#E8A33A` | "Preparing" status only. |

Rules: tea is the only strong colour on any screen. Amber and green appear only inside status badges. Contrast: ink on steam is 15:1, cream on tea is 5.6:1 (use for large text and buttons at 18px bold or larger).

### Typography

- **Display:** Fraunces (variable, SOFT 100, opsz auto). Used for the wordmark, order numbers, big status words. It makes numbers feel like tea-house signage.
- **UI and body:** Figtree (friendly, geometric, has Turkish letters). On the customer app, fall back to `system-ui` so a cheap Android phone never waits for a font.
- Always `font-variant-numeric: tabular-nums` for order numbers and prices.

Scale (px, 1.25 ratio, rounded): `12 · 14 · 16 · 18 · 22 · 28 · 36 · 48 · 64 · 88 · 120`

| Use | Size / weight |
|---|---|
| Order number (customer, ready) | 120 Fraunces 600 |
| Order number (customer, waiting) | 88 Fraunces 600 |
| Status word ("Hazır!") | 64 Fraunces 600 |
| Page title | 36 Fraunces 600 |
| Section title | 22 Figtree 700 |
| Body | 16–18 Figtree 500 |
| Caption, labels | 12–14 Figtree 600, +2% tracking |

Turkish rule: never use CSS `text-transform: uppercase` on Turkish text (it turns "i" into "I"). Write labels in sentence case.

### Spacing and layout

4px base unit. Steps: `4 · 8 · 12 · 16 · 24 · 32 · 48 · 64`. Screen gutters 20px on phone, 32px on tablet. Minimum tap target 48px on customer screens, **64px on staff tablets**. One main action per screen.

### Corner radius

Soft, like glass: `8` chips, `14` inputs, `20` cards, `28` sheets and big surfaces, `999` pills and the ready button. Never square corners, never mixed radii inside one component.

### Shadows

Warm, not grey. Tinted with deep tea so they never look dirty on cream.

- `rest`: `0 1px 2px rgba(74,28,10,.08), 0 2px 8px rgba(74,28,10,.06)`
- `raised`: `0 6px 20px rgba(74,28,10,.12)`
- `float`: `0 18px 48px rgba(74,28,10,.22)` (modals, the floating glass on marketing)

No inner shadows, no glow, no neon.

### Icons

24px grid, 2px rounded stroke, round caps, round joins, ink colour. Active or "done" state fills with tea. The glass shape appears in every icon family (the "orders" icon is a glass, the "ready" icon is a full glass, the "settings" icon is a glass with a small gear). Everything else is plain: bell, check, QR, printer, upload, clock. Drawn consistently, never emoji.

### Components

**Buttons**
- Primary: tea fill, cream text, 56px high (64 on staff tablet), 999 radius on the customer app, 16 radius in the dashboard. Press: deep tea, scale .98, 120ms.
- Secondary: cream fill, 2px ink border, ink text.
- Quiet: no fill, tea text, underline on focus.
- Destructive: deep tea fill with a leading icon. Always confirm.
- Disabled: glass fill, deep glass text. Never just lower the opacity.

**Inputs:** 56px high, cream fill, 2px `--cam` border, 14 radius. Focus: tea border plus a 4px light-tea ring. Label above, always visible (no placeholder-only labels). Error: deep tea border plus a one-line message with an icon.

**Cards:** cream, 20 radius, 1px warm border (`rgba(35,23,18,.1)`), `rest` shadow. One idea per card. Never nest a card inside a card.

**Status badges** (always icon + word, never colour alone)
| Status | TR | Look |
|---|---|---|
| Received | Alındı | Glass fill, ink text, empty-glass icon |
| Preparing | Hazırlanıyor | Amber tint, deep tea text, half-glass icon |
| Ready | Hazır | Solid tea, cream text, full-glass icon, soft pulse |
| Served | Teslim edildi | Green tint, green text, check icon |

### Motion

**Easing:** one curve for everything, called *pour*: `cubic-bezier(.3,.7,.2,1)`. Quick start, long soft landing, like liquid settling. Durations: `120` press, `240` small changes, `480` panel changes, `900` the glass.

**How the glass fills.** The glass is an SVG with the liquid clipped to the glass shape. Level is a single number (0 to 1) and maps to the status: received 0.14, preparing 0.58, ready 1.0. The liquid group moves up with the pour curve over 900ms. A wave on the surface slides sideways forever (2.4s loop, 200 units), a second lighter wave runs slower behind it so the surface never looks flat. Only `transform` and `opacity` animate, so it runs smoothly on a cheap Android phone.

**How the "ready" moment animates** (total about 1.6s, then it calms into a loop):
1. **0 to 600ms:** the glass fills to the brim with a small overshoot (the surface rises 6 units past the rim, then settles back).
2. **200 to 900ms:** the screen floods with tea colour, a circle growing out from behind the glass until the whole screen is tea.
3. **500ms:** the glass outline and text swap to cream. The word "Hazır!" and the order number pop in (scale .9 to 1, 240ms).
4. **From 700ms:** three steam curls rise above the glass, staggered. They loop slowly.
5. **At 0ms, not visual:** vibrate pattern `250, 120, 250, 120, 400` and a three-note chime. A silent phone still shows the full-screen flood.
6. **Idle loop:** one soft ripple ring leaves the glass every 3 seconds. Nothing else moves, so the battery lasts.

**Reduced motion:** no flood, no steam, no wave. Colours change instantly. Vibration and sound still fire. The word "Hazır!" and the full glass still make the state unmissable.

**Never animate:** layout (width, height, top, left), blur, or shadows. Only transform and opacity.

---

## 3. How the theme applies to each page

**Marketing landing page.** Cream background, one big glass drawing that fills as you scroll through the three steps (scan, wait, rings). Hero: the tagline and the glass at 60% with a phone beside it showing the real customer screen. How it works: three steps, each with the glass at a different level. Pricing: four plain cards, the middle plan is deep tea with cream text, nothing else is coloured. FAQ: ruled rows. Contact: one form, tea button. Footer is deep tea.

**Customer waiting page (after QR scan).** One screen, no scrolling. Top: café logo and name. Middle: the order number (88px) above the glass (about 45% of the screen height). Below: the status word, one calm sentence, and a three-dot stepper (Alındı, Hazırlanıyor, Hazır). Bottom: one button, "Zili aç" (turn the ring on). System font, inline SVG, no images, works on a cheap Android phone.

**Customer ready state.** The whole screen becomes tea. The glass is full with steam. "Hazır!" at 64px and the order number at 120px in cream. One sentence: where to collect. One big button: "Geliyorum" (I'm coming), which tells the staff. Vibrates and chimes.

**Staff dashboard (tablet).** Cream background, a list of active orders as wide rows (72px high): small glass icon showing the order's level, big order number, items, time waiting, and one huge tea button "Hazır" on the right (64px high, at least 140px wide). Tapping it fills that row's glass, slides the row to the "Hazır" group, and the customer's phone rings. Undo toast for 5 seconds. Status badges use the table above.

**Café owner onboarding and settings.** A calm step list (Logo, Name, Menu, Print) with the glass filling by 25% per completed step so progress is the brand object itself. Logo upload shows a live preview on a phone mockup of the customer page. "Print QR cards" opens the printable card preview (below) with a single tea button.

**Printed QR table/counter card.** A5 or table-tent. Cream stock, ink print, one tea spot colour. The glass drawing at the top, the café's logo in the corner, a large QR code with a quiet zone, and the line **"Okut, otur. Bardak dolunca telefonun çalar."** Underneath, small: the wordmark. Works in one-colour black too (the glass becomes an outline).

---

## 4. Rules: what NOT to do

1. **No second metaphor.** No bell icons as a hero, no clock timers, no stopwatch, no pizza tracker. The glass is the only progress symbol.
2. **No second strong colour.** Tea is the only saturated colour on a screen. Amber and green live inside badges only.
3. **No gradients, glow, glass-morphism, blur, neon or drop shadows in cool grey.** Flat colour and warm shadows only.
4. **No emoji as icons.** Use the icon set. No stock photos of coffee beans.
5. **No pure white or pure black.** Steam and cream, ink and deep tea.
6. **No uppercase transforms on Turkish text.** No all-caps headlines.
7. **No text smaller than 14px on a customer screen**, no tap target smaller than 48px (64px on staff tablets).
8. **No colour-only meaning.** Every status has an icon and a word.
9. **No fancy motion on the customer waiting screen** except the glass and the wave. Anything else drains a cheap phone and distracts from the one thing that matters.
10. **No nested cards, no mixed radii, no more than one primary button per screen.**
11. **No new fonts.** Fraunces for display, Figtree (or system-ui) for everything else.
12. **No vague marketing copy.** Say what happens: "the phone rings". Never "revolutionize".
