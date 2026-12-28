# Sora Studio neighbour leaflet

A5, double-sided. Meant to be left at neighbouring businesses in Kidbrooke Village.
Prepared only: nothing has been printed, ordered or handed out, and no one has been contacted.

## Files

| File | What it is |
|---|---|
| `sora-leaflet-marketing-suite-PRINT.pdf` | Print file for the Marketing Suite |
| `sora-leaflet-concierge-PRINT.pdf` | Print file for the concierge |
| `sora-leaflet-gym-PRINT.pdf` | Print file for the gym |
| `sora-leaflet-estate-agents-PRINT.pdf` | Print file for estate agents |
| `preview-front.png`, `preview-back.png` | Previews trimmed to A5, for checking on screen |
| `build.py`, `render.cjs` | Rebuild: `python3 build.py && node render.cjs` (needs `pip install segno`) |

The four versions have the same front. On the back, only two things change:
- **The QR code.** Each one links to the sign-up form on the website (`#newsletter`) with its own tag, for example `?utm_source=gym&utm_medium=leaflet&utm_campaign=opening`.
- **A tiny venue code** in the bottom-right corner (MS, CO, GY or EA), so the stacks don't get mixed up.

All four QR codes have been test-decoded from the print PDFs.

## Printer notes

- **Trim size:** A5, 148 × 210 mm.
- **PDF page size:** 154 × 216 mm. That's 3 mm bleed on every side, with no crop marks.
- **Pages:** page 1 is the front, page 2 is the back. Print head to head.
- **Fonts:** embedded.
- **Colour:** the PDFs are RGB. Ask the printer to convert to CMYK and send a proof. The deep brown band and the gold text are the colours to check.
- **Paper:** 350gsm silk or uncoated is suggested, for a calm, premium feel. A soft-touch matt laminate is optional. [CONFIRM]
- **Quantity:** [CONFIRM]. A suggested start is 50 for each venue (200 in total), split as 4 versions of 50. Ask the printer to treat these as four 50-copy versions, not one run of 200.

## Content check

Everything printed is taken from the website pages in this repo:
- the services and "from" prices: home page and menu pages
- the signature packages: home page
- opening hours and address: contact page
- "Opening Friday 26 February": site banner
- complimentary drinks: site banner

There is no discount on the leaflet, because the 10% welcome offer was removed.

[CONFIRM] The launch calendar sheet still assumes a grand opening on Sat 13 Feb 2027. The website says Friday 26 February. The leaflet follows the website.

[CONFIRM] **Front photo:** `nail-lounge-front.jpg`, supplied by the owner on 28 Dec 2026. It's the nail lounge with the arched shelves, shown full page with a brown gradient rising from the bottom.
- **Resolution.** The owner's file (1600 × 1164 px, kept as `nail-lounge-front.jpg`) was upscaled to 4096 × 2988 px with Higgsfield's AI upscaler, at the owner's request on 28 Dec 2026. It cost 2 credits. The leaflet uses `nail-lounge-front-4k.jpg`, which works out to about 350 dpi on A5. The upscaled detail was checked and is clean. If a larger original turns up, it can replace this file.
- **It is a 3D render.** The street outside the window isn't Kidbrooke. That's fine as a picture of the studio's design, but check the finished studio matches it before printing.

[CONFIRM] To see which venue works best, the website needs analytics that record `utm_source`, for example Vercel Web Analytics. Without that, count the sign-ups in the weeks after each drop.

## Dropping them off (owner or staff, in person)

Ask before leaving anything. A short line that works:

> "Hi, I'm [name] from Sora Studio, the new nail, hair and facial studio opening at 6 Pegler Square on Friday 26 February. Would you be happy for us to leave a few leaflets on your counter for residents or members?"

- **Marketing Suite / concierge:** offer a small stack and ask if they'd keep one in a welcome pack for new residents.
- **Gym:** ask for the front desk or a noticeboard. The lunch-break Express Glow Facial (30 min) and blow-dries are a good fit to mention.
- **Estate agents:** these are good for people new to the area. Ask if they'd hand one over with keys, or keep a few on their desk.
- Leave a stand or holder with the stack if they allow it. Note the date and how many you left, so the numbers can be compared later.
- Don't leave leaflets where you haven't been given permission, and don't post them through letterboxes in residents' buildings without checking the building rules.
