# Sora Studio neighbour leaflet: A5 (148 x 210 mm), double-sided, 3 mm bleed. Run: python3 build.py && node render.cjs
# One front, four backs: the backs differ only in the QR code (tracked link per venue) and a tiny venue code.
# Every fact here comes from the website pages in the repo (index, nails, hair, facial, lashes, contact).
import os, segno
HERE = os.path.dirname(os.path.abspath(__file__))
B, W, H = 3, 148, 210
PW, PH = W + 2*B, H + 2*B
INK, BODY, MUTED, GOLD, BROWN, CREAM = '#4a3b33', '#6b5a4f', '#8a7a6e', '#b89b6e', '#35241b', '#f3ede3'
BG = 'linear-gradient(165deg,#f3ede3 0%,#ece3d5 60%,#e4d9c8 100%)'
LINE = 'rgba(96,77,65,.25)'
MARK = open(os.path.join(HERE, 'mark-path.txt')).read()
G = os.path.join(HERE, '..', '..', '..', 'assets', 'gallery')

VENUES = [  # (file code, label printed tiny on the back, utm_source)
    ('marketing-suite', 'MS', 'marketing-suite'),
    ('concierge', 'CO', 'concierge'),
    ('gym', 'GY', 'gym'),
    ('estate-agents', 'EA', 'estate-agents'),
]
def url(src): return f'https://sorasora.co.uk/?utm_source={src}&utm_medium=leaflet&utm_campaign=opening#newsletter'

def mark(w, grad=True):
    h = w * 400 / 362
    return (f'<svg viewBox="0 0 362 400" style="width:{w}mm;height:{h:.2f}mm;display:block;margin:0 auto">'
            '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f6a33"/>'
            '<stop offset=".35" stop-color="#d9b676"/><stop offset=".55" stop-color="#b38a4a"/><stop offset="1" stop-color="#e3c78c"/>'
            f'</linearGradient></defs><path fill="url(#g)" fill-rule="evenodd" d="{MARK}"/></svg>')

def box(x, y, w, h, inner='', style=''):
    hh = f'height:{h}mm;' if h else ''
    return f'<div style="position:absolute;left:{x+B}mm;top:{y+B}mm;width:{w}mm;{hh}{style}">{inner}</div>'

HEAD = f'''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Jost:wght@400;500&family=Inter:wght@300;400&display=swap" rel="stylesheet">
<style>
@page{{size:{PW}mm {PH}mm;margin:0}}
html,body{{margin:0;padding:0}}
.page{{position:relative;width:{PW}mm;height:{PH}mm;overflow:hidden;page-break-after:always;background:{BG};color:{INK};-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.serif{{font-family:'Cormorant Garamond',Georgia,serif}}
.caps{{font-family:'Jost',Arial,sans-serif;text-transform:uppercase}}
.sans{{font-family:'Inter',Arial,sans-serif}}
p{{margin:0}}
.row{{display:flex;justify-content:space-between;align-items:baseline;border-bottom:.25mm solid {LINE};padding:2.6mm 0 2.4mm}}
.row h3{{margin:0;font-family:'Cormorant Garamond',serif;font-weight:500;font-size:17pt;line-height:1}}
.row p{{font-family:Inter,sans-serif;font-weight:300;font-size:7.6pt;color:{BODY};margin-top:1.2mm}}
.row .pr{{font-family:Jost,sans-serif;font-size:7.6pt;letter-spacing:.08em;color:{INK};white-space:nowrap;text-align:right}}
.pkg{{flex:1;text-align:center;padding:0 1.5mm}}
.pkg h4{{margin:0;font-family:Jost,sans-serif;font-weight:500;font-size:7pt;letter-spacing:.22em;text-transform:uppercase}}
.pkg .p{{font-family:'Cormorant Garamond',serif;font-size:19pt;line-height:1.1;margin:1mm 0 .6mm}}
.pkg p{{font-family:Inter,sans-serif;font-weight:300;font-size:6.4pt;color:{BODY};line-height:1.35}}
.hrs td{{font-family:Inter,sans-serif;font-weight:300;font-size:7.4pt;color:#e9dcc8;padding:.55mm 0}}
.hrs td:first-child{{padding-right:4mm;font-family:Jost,sans-serif;font-weight:400;letter-spacing:.12em;text-transform:uppercase;font-size:6.6pt;color:#cdb58a}}
</style></head><body>'''

def front():
    # full-bleed store photo (nail-lounge-front-4k.jpg: owner's file, AI-upscaled 4K with Higgsfield, 28 Dec 2026), deep brown gradient rising from the bottom
    A = os.path.join(HERE, '..', '..', '..', 'assets')
    C = '#f3ede3'; C2 = '#e3d3bb'
    o = (f'<div class="page" style="background:url(\'{HERE}/nail-lounge-front-4k.jpg\') 56% 100%/auto 100% no-repeat">'
         '<div style="position:absolute;inset:0;background:linear-gradient(to top,#24170f 0%,#2a1b13 22%,rgba(42,27,19,.9) 33%,rgba(42,27,19,.5) 45%,rgba(42,27,19,0) 58%)"></div>')
    o += box(0, 120, W, 0, mark(8))
    o += box(0, 131.5, W, 0, f'<p class="caps" style="text-align:center;font-size:7.5pt;letter-spacing:.5em;padding-left:.5em;color:{C2}">Sora Studio</p>')
    o += box(0, 138, W, 0, f'<p class="serif" style="text-align:center;font-size:28pt;line-height:1.02;color:{C}">A calm new studio,<br><i>just around the corner</i></p>')
    o += box(0, 162, W, 0, f'<p class="caps" style="text-align:center;font-size:7.2pt;letter-spacing:.34em;padding-left:.34em;color:{C2}">Nails &nbsp;·&nbsp; Hair &nbsp;·&nbsp; Facials &nbsp;·&nbsp; Lashes</p>')
    o += box(40, 170, W-80, 0, '<div style="border-top:.25mm solid rgba(205,181,138,.55)"></div>')
    o += box(0, 175, W, 0, f'<p class="serif" style="text-align:center;font-size:21pt;font-style:italic;line-height:1;color:{C}">Opening Friday 26 February</p>')
    o += box(0, 186, W, 0, f'<p class="caps" style="text-align:center;font-size:7pt;letter-spacing:.3em;padding-left:.3em;color:{C2}">6 Pegler Square · Kidbrooke Village · SE3 9GR</p>')
    o += box(0, 197, W, 0, '<p class="caps" style="text-align:center;font-size:7pt;letter-spacing:.3em;padding-left:.3em;color:#cdb58a">sorasora.co.uk &nbsp;·&nbsp; @sorasoraldn</p>')
    return o + '</div>'

SERVICES = [
    ('Nails', 'Manicures, pedicures, gel, BIAB, acrylic, extensions and nail art.', 'Manicures &amp; pedicures<br>from £17'),
    ('Hair <span style="font-family:Jost,sans-serif;font-size:6.6pt;letter-spacing:.24em;color:#b89b6e;vertical-align:middle;margin-left:2mm">LADIES &amp; GENTS</span>', 'Unisex cuts, blow-dries, colour and treatments for healthy, easy hair.', 'Gents’ cuts from £35<br>Ladies’ cuts from £60<br>Blow-dries from £35'),
    ('Facials', 'Restoring facials tailored to your skin, from deep cleanse to glow.', 'from £40'),
    ('Lashes', 'Lash lifts, tints and extensions, from soft and natural to full volume.', 'from £18'),
]
PACKAGES = [
    ('SORA Reset', '£70', 'Gel Manicure +<br>Express Glow Facial'),
    ('SORA Glow', '£110', 'Gel Manicure +<br>Sora Signature Facial'),
    ('Complete SORA', '£142', 'Gel Hands &amp; Feet + Express Glow<br>Facial + Natural Lash Extensions'),
]

def back(code, src):
    o = '<div class="page">'
    o += box(14, 13, W-28, 0, f'<p class="caps" style="font-size:6.8pt;letter-spacing:.34em;color:{GOLD}">Our menu</p>'
             '<p class="serif" style="font-size:22pt;line-height:1.05;margin-top:1.5mm">Beautifully finished, <i>unhurried</i></p>')
    rows = ''.join(f'<div class="row"><div style="padding-right:5mm"><h3>{n}</h3><p>{d}</p></div><div class="pr">{p}</div></div>' for n, d, p in SERVICES)
    o += box(14, 31, W-28, 0, f'<div style="border-top:.25mm solid {LINE}">{rows}</div>')
    pk = ''.join(f'<div class="pkg"><h4>{n}</h4><div class="p">{p}</div><p>{d}</p></div>' for n, p, d in PACKAGES)
    o += box(14, 103, W-28, 0, f'<p class="caps" style="text-align:center;font-size:6.6pt;letter-spacing:.34em;padding-left:.34em;color:{GOLD};margin-bottom:2.6mm">Signature packages</p>'
             f'<div style="display:flex;background:rgba(255,255,255,.45);border-radius:3mm;padding:3.4mm 1mm 3.2mm">{pk}</div>')
    o += box(14, 140, W-28, 0, f'<p class="serif" style="text-align:center;font-size:12.5pt;font-style:italic;color:{BODY}">Complimentary coffee, tea, drinks &amp; snacks with every visit.</p>')
    # brown band, bleeds off the bottom and sides
    o += f'<div style="position:absolute;left:0;right:0;top:{153+B}mm;bottom:0;background:linear-gradient(160deg,#3a281e,#2a1b13)"></div>'
    hrs = ''.join(f'<tr><td>{d}</td><td>{t}</td></tr>' for d, t in [('Tue – Sat', '10:00 to 19:00'), ('Sunday', '11:00 to 19:00'), ('Monday', 'Closed')])
    o += box(14, 162, 70, 0, '<p class="caps" style="font-size:6.6pt;letter-spacing:.3em;color:#cdb58a;margin-bottom:1.6mm">Opening hours</p>'
             f'<table class="hrs" style="border-collapse:collapse">{hrs}</table>'
             '<p class="sans" style="font-weight:300;font-size:7.4pt;color:#e9dcc8;line-height:1.5;margin-top:3.2mm">6 Pegler Square, Kidbrooke<br>London SE3 9GR</p>'
             '<p class="caps" style="font-size:6.6pt;letter-spacing:.2em;color:#cdb58a;margin-top:2.4mm">@sorasoraldn · info@sorasora.co.uk</p>')
    qr = segno.make(url(src), error='m').svg_inline(dark=BROWN, light=None, border=0, scale=1, omitsize=True)
    o += box(W-14-36, 160, 36, 0,
             f'<div style="background:{CREAM};border-radius:2.5mm;padding:3mm;width:30mm;height:30mm">{qr.replace("<svg ", "<svg style=&quot;width:30mm;height:30mm;display:block&quot; ".replace("&quot;", chr(34)))}</div>'
             '<p class="caps" style="text-align:center;font-size:6.2pt;letter-spacing:.16em;color:#e9dcc8;line-height:1.5;margin-top:2mm">Scan to join the list<br>for first access</p>')
    o += box(W-14-10, 203, 10, 0, f'<p class="caps" style="text-align:right;font-size:4.5pt;letter-spacing:.1em;color:rgba(233,220,200,.35)">{code}</p>')
    return o + '</div>'

def write(name, body):
    open(os.path.join(HERE, name), 'w').write(HEAD + body + '</body></html>')

for f, code, src in VENUES:
    write(f'print-{f}.html', front() + back(code, src))
# crop-mark proof sheet is not needed: the printer works from the bleed PDFs
print('built', len(VENUES), 'versions')
