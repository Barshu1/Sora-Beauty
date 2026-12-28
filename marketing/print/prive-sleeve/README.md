# SORA Privé card sleeve: print files

**Status: DRAFT for the owner's approval. Nothing has been sent to a printer.**

| File | What it is |
|---|---|
| `sora-prive-sleeve-PRINT.pdf` | The print file. Page 1 = outside, page 2 = inside, page 3 = dieline (cut / fold / slits). 186 × 166 mm pages = 180 × 160 mm flat + 3 mm bleed. |
| `sora-prive-sleeve-PROOF.pdf` | The same artwork with the dieline drawn on top, for checking only. Don't print this one. |
| `preview-closed.png` | How it looks folded: front and back. |
| `preview-outside.png`, `preview-inside.png` | Flat views with the dieline. |
| `sora-mark-vector.svg` | The Sora mark as a sharp vector (traced from `assets/logo-mark.png`), for foil or any print size. |
| `build.py`, `render.cjs` | Source: edit `build.py`, run `python3 build.py && node render.cjs`. |

## Size and construction (confirm with the printer)
- Flat 180 × 160 mm, closed 160 × 90 mm.
- **Assumed:** back panel 160 × 90 on top; front flap 160 × 70 folds up along the 90 mm line; two 10 mm
  side flaps on the front flap fold in and glue to the back panel. Closed, the flap covers the back panel
  from 20 mm down, so the top 20 mm of the inside ("To ____  SORA PRIVÉ") shows above the flap.
- The card (85.6 × 54 mm, standard card size) sits on the inside of the back panel, held by four corner slits.
- **Ask the printer for their dieline for this size and send it over.** If their folds or flaps are different,
  the artwork is quick to move. If the side flaps are **glued**, the inside of the flap ("Your credit / Your
  benefits") can only be read by sliding the card out, so tell me, and I can move that text to the back.

## Notes for the printer
- Colours are designed in RGB. Ask for a CMYK conversion and a printed proof before the full run.
  The whole sleeve is deep brown (≈ C0 M30 Y45 K85), inside and out, with cream text (≈ C5 M12 Y28 K0)
  and gold details. Dark full-ink sheets can mark or crack at the folds: ask for **creasing** before folding.
- The gold mark on the front is printed as a gold gradient. For a premium finish, ask for **gold hot-foil**
  instead, using `sora-mark-vector.svg` as the foil shape (same position as on page 1).
- Suggested stock: 350–400 gsm uncoated or soft-touch board, matt finish.
- Keep glue areas (the two 10 mm side flaps and where they land) free of ink and varnish.
- Smallest text is 6 pt, in cream on brown: ask the printer to check it stays crisp.
- The "To ______" line is on brown, so staff need a **gold or white pen** to write names.

## Wording (from membership.html and the terms, 28 Dec 2026)
- Front: SORA STUDIO · Privé. Inside top: "To ______" and SORA PRIVÉ. Under the card: "A moment to yourself, at SORA."
- Inside flap: how the credit works, the five Privé benefits, sorasora.co.uk/terms, info@sorasora.co.uk.
- Back: the Sora mark, そら · the sky, 6 Pegler Square, Kidbrooke Village, London SE3 9GR,
  sorasora.co.uk · @sorasoraldn · info@sorasora.co.uk.
