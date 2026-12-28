# SORA Privé card sleeve: print artwork. Run: python3 build.py  (then render.cjs makes the PDFs and previews)
# Flat sheet 180 x 160 mm, closed 160 x 90 mm. 3 mm bleed on every side. All sizes in mm.
#
# Assumed construction (confirm against the printer's dieline before printing):
#   back panel 160 x 90 (top), front flap 160 x 70 folds up over it along y = 90,
#   two 10 mm side flaps on the front flap fold in (not glued), so the sleeve opens like a folder (owner, 28 Dec 2026).
#   Closed: the flap covers the back panel from 20 mm down; the top 20 mm of the inside stays visible.
#   The card (85.6 x 54 mm) is held on the inside of the back panel by four corner slits.
import os
HERE = os.path.dirname(os.path.abspath(__file__))
B = 3                      # bleed
W, H = 180, 160            # flat size
PW, PH = W + 2*B, H + 2*B  # page size
FOLD = 90                  # fold between back panel and flap
VIS = 20                   # top of the inside left showing when closed (160 - 90 - 70)
CARD_W, CARD_H = 85.6, 54
CX, CY = 10 + (160 - CARD_W)/2, 28   # card top-left (inside view)

BROWN, BROWN2, BROWN3 = '#35241b', '#2f1e16', '#291a13'
CREAM, PAPER, INK, BODY, MUTED, GOLD = '#f5f2ea', '#fbf9f5', '#4a3b33', '#6b5a4f', '#8a7a6e', '#b89b6e'
CREAMT = '#ecdcbe'
# Whole sleeve is deep brown: text colours re-pointed to light tones that read on brown
BG = f'linear-gradient(160deg,{BROWN} 0%,{BROWN2} 50%,{BROWN3} 100%)'
INK, BODY, MUTED = CREAMT, '#d9c7a8', '#b9a68a'
LINE = 'rgba(236,220,190,.22)'
MARK = open(os.path.join(HERE, 'mark-path.txt')).read()   # vector Sora mark, viewBox 0 0 362 400

def mark(w_mm, fill, extra_style='', grad=False):
    h = w_mm * 400 / 362
    defs = ''
    if grad:
        gid = 'gold%d' % (abs(hash((w_mm, extra_style))) % 100000)
        fill = f'url(#{gid})'
        defs = (f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="1" y2="1">'
                '<stop offset="0" stop-color="#7a5a2c"/><stop offset=".18" stop-color="#c9a35f"/><stop offset=".32" stop-color="#f7e3b0"/>'
                '<stop offset=".46" stop-color="#d4ae68"/><stop offset=".6" stop-color="#8f6a33"/><stop offset=".74" stop-color="#e9cf93"/>'
                '<stop offset=".88" stop-color="#b38a4a"/><stop offset="1" stop-color="#f3dca4"/></linearGradient></defs>')
    return (f'<svg viewBox="0 0 362 400" style="width:{w_mm}mm;height:{h:.2f}mm;{extra_style}">{defs}'
            f'<path fill="{fill}" fill-rule="evenodd" d="{MARK}"/></svg>')

def box(x, y, w, h, inner='', style=''):
    return f'<div style="position:absolute;left:{x+B}mm;top:{y+B}mm;width:{w}mm;height:{h}mm;{style}">{inner}</div>'

HEAD = f'''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Jost:wght@400;500&family=Inter:wght@300;400&display=swap" rel="stylesheet">
<style>
@page{{size:{PW}mm {PH}mm;margin:0}}
html,body{{margin:0;padding:0}}
.page{{position:relative;width:{PW}mm;height:{PH}mm;overflow:hidden;page-break-after:always;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.serif{{font-family:'Cormorant Garamond',Georgia,serif}}
.caps{{font-family:'Jost','Helvetica Neue',Arial,sans-serif;text-transform:uppercase}}
.sans{{font-family:'Inter','Helvetica Neue',Arial,sans-serif}}
p{{margin:0}}
</style></head><body>'''

# ---------------- OUTSIDE (printed side A, seen from the outside) ----------------
def outside():
    o = f'<div class="page" style="background:{BG}">'
    # front of the closed sleeve = outside of the flap. Drawn upright, then turned 180° (it folds up).
    front = (f'<div style="position:absolute;inset:0;background:linear-gradient(160deg,{BROWN} 0%,{BROWN2} 50%,{BROWN3} 100%);overflow:hidden">'
             + mark(74.8, '', 'position:absolute;right:-32mm;top:-6.3mm', grad=True)
             + f'<div style="position:absolute;left:14mm;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center">'
               f'<p class="caps" style="font-size:7.5pt;letter-spacing:.42em;color:{CREAMT}">Sora Studio</p>'
               f'<p class="serif" style="font-style:italic;font-size:26pt;line-height:1.1;color:{CREAMT};margin-top:2.5mm">Privé</p></div></div>')
    # flap area incl. bleed below and side flaps, so the brown runs to every edge it touches
    o += box(-B, FOLD, W + 2*B, H - FOLD + B, f'<div style="position:absolute;left:{B+10}mm;top:0;width:160mm;height:70mm;transform:rotate(180deg)">{front}</div>',
             f'background:{BROWN2}')
    # back of the closed sleeve = outside of the back panel (upright)
    back = (f'<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">'
            + mark(11, '', grad=True)
            + f'<p class="caps" style="margin-top:3.2mm;font-size:7pt;letter-spacing:.5em;padding-left:.5em;color:{INK}">Sora Studio</p>'
              f'<p class="serif" style="margin-top:1.2mm;font-size:9pt;color:{MUTED}">そら · the sky</p>'
              f'<div style="width:12mm;height:.25mm;background:{GOLD};margin:5mm 0 4.2mm"></div>'
              f'<p class="sans" style="font-size:6.8pt;line-height:1.7;color:{BODY}">6 Pegler Square, Kidbrooke Village, London SE3 9GR</p>'
              f'<p class="sans" style="font-size:6.8pt;line-height:1.7;color:{BODY}">sorasora.co.uk · @sorasoraldn · info@sorasora.co.uk</p></div>')
    o += box(10, 0, 160, FOLD, back)
    return o + '</div>'

# ---------------- INSIDE (printed side B) ----------------
def inside():
    i = f'<div class="page" style="background:{BG}">'
    # top strip: still visible when the sleeve is closed
    i += box(10, 0, 160, VIS,
             f'<div style="position:absolute;left:14mm;right:14mm;top:7.5mm;display:flex;align-items:flex-end;justify-content:space-between">'
             f'<div style="display:flex;align-items:flex-end;gap:2.5mm"><span class="serif" style="font-style:italic;font-size:15pt;line-height:1;color:{INK}">To</span>'
             f'<span style="display:inline-block;width:58mm;border-bottom:.25mm solid {GOLD};margin-bottom:1mm"></span></div>'
             f'<p class="caps" style="font-size:6.5pt;letter-spacing:.42em;color:{MUTED};margin-bottom:.8mm">Sora Privé</p></div>')
    # line under the card
    i += box(10, CY + CARD_H + 2.2, 160, 6, f'<p class="serif" style="text-align:center;font-style:italic;font-size:10pt;color:{BODY}">A moment to yourself, at SORA.</p>')
    # inside of the flap (upright when the sleeve is open)
    col = 'font-size:6.8pt;line-height:1.6;color:' + BODY
    h4 = f'class="caps" style="font-size:6.3pt;letter-spacing:.32em;color:{INK};margin-bottom:2mm"'
    perks = ''.join(f'<p class="sans" style="{col};padding-left:3.2mm;text-indent:-3.2mm"><span style="color:{GOLD}">✦</span>&nbsp; {t}</p>' for t in
                    ['Member prices across nails, hair, facials and lashes', '2% of every purchase back as reward credit',
                     'Members-only offers', 'Priority access to treatment slots and new launches', 'A welcome pack, and a birthday gift every year'])
    i += box(10, FOLD, 160, 70,
             f'<div style="position:absolute;left:14mm;right:14mm;top:8mm;display:grid;grid-template-columns:1fr 1.15fr;gap:9mm">'
             f'<div><p {h4}>Your credit</p>'
             f'<p class="sans" style="{col}">Your membership comes back to you as treatment credit. One credit is worth £1.</p>'
             f'<p class="sans" style="{col};margin-top:1.6mm">When you book, your Privé price is applied first, then your credit. Any balance can be paid separately.</p></div>'
             f'<div><p {h4}>Your benefits</p>{perks}</div></div>'
             f'<div style="position:absolute;left:14mm;right:14mm;bottom:8mm;border-top:.25mm solid {LINE};padding-top:2.6mm;display:flex;justify-content:space-between">'
             f'<p class="sans" style="font-size:6pt;color:{MUTED}">Membership terms: sorasora.co.uk/terms</p>'
             f'<p class="sans" style="font-size:6pt;color:{MUTED}">info@sorasora.co.uk</p></div>')
    return i + '</div>'

# ---------------- DIELINE (cut, fold, slits) ----------------
CUT, FOLDC = '#ec008c', '#00a0e9'
def slits():
    s, L, e = [], 7.5, 1.6     # each slit crosses a card corner diagonally
    x0, y0, x1, y1 = CX, CY, CX + CARD_W, CY + CARD_H
    for (cx, cy, dx, dy) in [(x0, y0, 1, 1), (x1, y0, -1, 1), (x0, y1, 1, -1), (x1, y1, -1, -1)]:
        ax, ay = cx + dx*L, cy - dy*e
        bx, by = cx - dx*e, cy + dy*L
        s.append((ax, ay, bx, by))
    return s
def outline_path():
    r = 3
    return (f'M{10+r},0 H{170-r} Q170,0 170,{r} V{FOLD} '            # back panel top + right
            f'L180,{FOLD+4} V{H-4} L170,{H} '                         # right side flap (tapered)
            f'H10 L0,{H-4} V{FOLD+4} L10,{FOLD} V{r} Q10,0 {10+r},0 Z')  # left side flap + back panel left
def dieline_svg(show_card=True, mirror=False):
    t = f'translate({B},{B})' + (f' translate({W},0) scale(-1,1)' if mirror else '')
    lines = ''.join(f'<line x1="{a:.2f}" y1="{b:.2f}" x2="{c:.2f}" y2="{d:.2f}" stroke="{CUT}" stroke-width=".3"/>' for a, b, c, d in slits())
    card = (f'<rect x="{CX}" y="{CY}" width="{CARD_W}" height="{CARD_H}" rx="3.2" fill="none" stroke="#999" stroke-width=".2" stroke-dasharray="1 1"/>'
            f'<text x="{CX+CARD_W/2}" y="{CY+CARD_H/2}" font-size="2.6" fill="#999" text-anchor="middle" font-family="Arial">card 85.6 × 54 (not printed)</text>') if show_card else ''
    return (f'<svg viewBox="0 0 {PW} {PH}" style="position:absolute;inset:0;width:{PW}mm;height:{PH}mm"><g transform="{t}">'
            f'<path d="{outline_path()}" fill="none" stroke="{CUT}" stroke-width=".3"/>'
            f'<line x1="10" y1="{FOLD}" x2="170" y2="{FOLD}" stroke="{FOLDC}" stroke-width=".3" stroke-dasharray="2 1.2"/>'
            f'<line x1="10" y1="{FOLD}" x2="10" y2="{H}" stroke="{FOLDC}" stroke-width=".3" stroke-dasharray="2 1.2"/>'
            f'<line x1="170" y1="{FOLD}" x2="170" y2="{H}" stroke="{FOLDC}" stroke-width=".3" stroke-dasharray="2 1.2"/>'
            + lines + (card if not mirror else '') + '</g></svg>')
def dieline_page():
    lab = 'font-family:Arial;font-size:2.6px;fill:#333'
    notes = (f'<svg viewBox="0 0 {PW} {PH}" style="position:absolute;inset:0;width:{PW}mm;height:{PH}mm"><g transform="translate({B},{B})" style="{lab}">'
             f'<text x="90" y="{FOLD/2-30}" text-anchor="middle">BACK PANEL 160 × 90 (inside view)</text>'
             f'<text x="90" y="{FOLD+40}" text-anchor="middle">FRONT FLAP 160 × 70</text>'
             f'<text x="5" y="{FOLD+36}" text-anchor="middle" transform="rotate(-90 5 {FOLD+36})">fold-in flap 10 (no glue)</text>'
             f'<text x="175" y="{FOLD+36}" text-anchor="middle" transform="rotate(90 175 {FOLD+36})">fold-in flap 10 (no glue)</text>'
             f'<text x="90" y="{FOLD-1.2}" text-anchor="middle" style="fill:{FOLDC}">fold</text>'
             f'<text x="90" y="{H+2.6}" text-anchor="middle">flat 180 × 160 mm · closed 160 × 90 mm · magenta = cut · blue dashed = fold · 3 mm bleed</text>'
             '</g></svg>')
    return f'<div class="page" style="background:#fff">' + dieline_svg(True) + notes + '</div>'

def doc(pages): return HEAD + ''.join(pages) + '</body></html>'
def overlay(page_html, mirror):  # page with dieline on top, for checking only
    return page_html[:-6] + dieline_svg(not mirror, mirror) + '</div>'

open(os.path.join(HERE, 'print.html'), 'w').write(doc([outside(), inside(), dieline_page()]))
open(os.path.join(HERE, 'proof.html'), 'w').write(doc([overlay(outside(), True), overlay(inside(), False)]))
print('built')
