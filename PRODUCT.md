# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Local women and men in Kidbrooke Village, Blackheath, Greenwich, Lee, Eltham and Charlton who want beautifully finished nails, easy hair and good skin without the rush of a high-street nail bar. Many are busy professionals and young families in the new Kidbrooke Village flats; a large Chinese- and Vietnamese-speaking community lives nearby. Most arrive on their phones (often from Instagram @sorasoraldn or Google) and want to see the menu and prices, then book.

Secondary: Sora staff, who use the separate staff app under `/staff` (login, visits, sales, reports via `/api`).

## Product Purpose
The public website for Sora Studio (company: Sora Beauty), a nails, hair and facials studio at 3 Pegler Square, Kidbrooke Village, London SE3 9GR (sorasora.co.uk). It presents the services and prices, the calm studio experience and the welcome offer, and gets visitors to book. Success means a visitor can find a service, see its price and book in a few taps, and that first-time visitors know about the 10% welcome offer.

## Positioning
Sora (そら) means "sky" in Japanese: space, light and calm. A quiet, unhurried studio where every visit comes with complimentary coffee, tea, drinks and snacks. Nails are the speciality.

## Operating Context
Static HTML pages (index, nails, hair, facial, about, contact, privacy, terms) sharing `assets/style.css`, `assets/site.js`, `assets/motion.js` and `assets/i18n.js`, deployed on Vercel with a service worker and web manifest. The business is pre-launch per `marketing/PLAYBOOK.md`; marketing runs on Instagram, TikTok and Google Business Profile.

## Capabilities and Constraints
- Languages: every page must keep working in English, Japanese and Chinese (`assets/i18n/ja.js`, `assets/i18n/zh.js`). A language and light/dark theme choice persist in localStorage.
- Booking system: **undecided.** `BOOKING_URL` in `assets/site.js` is empty, so every Book button falls back to the contact page. A Fresha link is stubbed but not confirmed. Do not invent a booking provider.
- Contact details: `contact.html` still shows placeholder phone `020 0000 0000` and email `hello@sorastudio.example`. Real details are not yet provided; do not invent them.
- Newsletter ("Join the Sora circle") is demo-only and saves nothing. No email provider is chosen.
- Welcome offer: 10% off the first visit for new clients who follow on Instagram and show it at the appointment (one per person, not combined with other offers). Currently it only appears in a one-time popup.
- Membership: "coming soon" (priority booking, member pricing, birthday treat, early access). No details or prices until the owner confirms them.
- Prices: only those on the nails, hair and facial pages. Opening date and hours are not yet confirmed.

## Brand Commitments
- Name: Sora Studio; そら · the sky. Logo marks in `assets/logo-mark*.png`.
- Voice: calm, warm, considered, quietly confident. Short sentences, British spelling, never pushy or discount-led; at most one or two emoji (✦ ☁️ 🤍).
- `marketing/PLAYBOOK.md` is owner-maintained and wins over agents' own ideas.

## Evidence on Hand
- Photography in `assets/` (hero, nails, pedicure, hair, hair wash, facial) and `assets/gallery/`.
- No testimonials, reviews, press or opening date yet. Never fabricate reviews, prices, offers or before/after results; never present AI or stock images as Sora's work.

## Product Principles
1. Booking is the job: every page should lead calmly to a working way to book.
2. Calm over urgency: the experience should feel like the studio, spacious and unhurried.
3. Truth only: real prices, real work, real contact details; open decisions stay visibly open, never faked.
4. Three languages, equal care: nothing ships that breaks Japanese or Chinese.
5. Phone first: most visitors arrive from Instagram on a phone.

## Accessibility & Inclusion
Multilingual audience (English, Japanese, Chinese); light and dark themes. No formal standard confirmed; aim for WCAG 2.2 AA as a sensible baseline.
