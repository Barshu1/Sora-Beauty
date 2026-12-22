# Builds the Sora emails as Brevo-ready HTML (run: python3 build.py)
SITE = 'https://sorasora.co.uk'
INK, BODY, BRAND, CREAM, PAPER, LINE, GOLD = '#4a3b33', '#6b5a4f', '#604d41', '#f5f2ea', '#fbf9f5', '#e2d9cc', '#b89b6e'
SERIF = "'Cormorant Garamond',Georgia,'Times New Roman',serif"
SANS = "'Helvetica Neue',Helvetica,Arial,sans-serif"

def p(t, extra=''):
    return f'<p style="margin:0 0 18px;font-family:{SANS};font-size:15px;line-height:1.7;color:{BODY};{extra}">{t}</p>'
def h(t, size=30):
    return f'<h1 style="margin:0 0 22px;font-family:{SERIF};font-weight:400;font-size:{size}px;line-height:1.2;color:{INK};">{t}</h1>'
def h2(t):
    return f'<p style="margin:26px 0 10px;font-family:{SANS};font-size:11px;letter-spacing:3px;text-transform:uppercase;color:{INK};">{t}</p>'
def offer():
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 22px;border-top:1px solid {LINE};border-bottom:1px solid {LINE};"><tr><td style="padding:18px 0;">'
            + p(f'<strong style="color:{INK};">A welcome from us:</strong> follow <a href="https://www.instagram.com/sorasoraldn/" style="color:{INK};">@sorasoraldn</a> on Instagram and show it at your first appointment for 10% off.', 'margin:0 0 6px;')
            + p('New clients only. One per person. Not combined with other offers.', f'margin:0;font-size:12px;color:#8a7a6e;')
            + '</td></tr></table>')
def button(label, url):
    return (f'<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 14px;"><tr><td style="background:{BRAND};">'
            f'<a href="{url}" style="display:inline-block;padding:15px 34px;font-family:{SANS};font-size:12px;letter-spacing:3px;text-transform:uppercase;color:{CREAM};text-decoration:none;">{label}</a></td></tr></table>')
def photo(src, alt):
    return f'<tr><td><img src="{src}" alt="{alt}" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></td></tr>'

def page(title, preheader, img, inner, footer_note, unsubscribe):
    return f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title></head>
<body style="margin:0;padding:0;background:{CREAM};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">{preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{CREAM};"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:{PAPER};">
<tr><td align="center" style="padding:34px 20px 26px;">
  <a href="{SITE}/" style="text-decoration:none;"><img src="{SITE}/assets/logo-mark.png" alt="Sora Studio" width="52" style="display:block;width:52px;height:auto;border:0;margin:0 auto 10px;"></a>
  <p style="margin:0;font-family:{SANS};font-size:13px;letter-spacing:6px;color:{INK};">SORA</p>
  <p style="margin:2px 0 0;font-family:{SANS};font-size:9px;letter-spacing:4px;color:#8a7a6e;">STUDIO</p>
</td></tr>
{photo(*img) if isinstance(img, tuple) else img}
<tr><td style="padding:38px 44px 30px;">
{inner}
</td></tr>
<tr><td style="padding:26px 44px 34px;border-top:1px solid {LINE};background:{CREAM};">
  <p style="margin:0 0 8px;font-family:{SANS};font-size:12px;line-height:1.7;color:#8a7a6e;">Sora Studio · 6 Pegler Square, Kidbrooke, London SE3 9GR<br>
  <a href="mailto:info@sorasora.co.uk" style="color:#8a7a6e;">info@sorasora.co.uk</a> · <a href="https://www.instagram.com/sorasoraldn/" style="color:#8a7a6e;">Instagram</a> · <a href="{SITE}/" style="color:#8a7a6e;">sorasora.co.uk</a></p>
  <p style="margin:0;font-family:{SANS};font-size:11px;line-height:1.7;color:#9c8d81;">{footer_note} {unsubscribe}</p>
</td></tr>
</table></td></tr></table></body></html>
'''

welcome = page(
  'Welcome to the Sora circle', 'A little light in your inbox, and a coffee waiting for you.',
  (f'{SITE}/assets/gallery/nails-5.jpg', 'Soft pink nails with sculpted flowers, finished at Sora'),
  h('Welcome to the Sora circle')
  + p('Hello,')
  + p('Thank you for joining the Sora circle.')
  + p('Sora (そら) means “sky” in Japanese. We chose it for the feeling we want every visit to have: space, light and a little calm in your day.')
  + p('We’re a small studio in Kidbrooke Village for nails, hair, facials and lashes. Manicures start from £17, and every visit comes with coffee, tea, a cold drink or a small snack, on us.')
  + p(f'<strong style="color:{INK};">We open on Friday 26 February</strong> at 6 Pegler Square, Kidbrooke. You’ll be among the first to hear when opening-week appointments are ready.')
  + offer()
  + p('Until then, come and say hello on Instagram. We’d love to know what you’re hoping to book.')
  + button('Follow us on Instagram', 'https://www.instagram.com/sorasoraldn/')
  + p(f'Speak soon,<br><span style="font-family:{SERIF};font-size:20px;color:{INK};">Sora Studio</span>', 'margin-top:18px;'),
  'You’re receiving this because you joined the Sora circle at sorasora.co.uk.',
  'Don’t want our emails? <a href="mailto:info@sorasora.co.uk?subject=Unsubscribe" style="color:#9c8d81;">Reply to unsubscribe</a>.')

opening = page(
  'We open on Friday 26 February', 'Sora Studio opens in Kidbrooke Village. You’re hearing it first.',
  (f'{SITE}/assets/gallery/nails-3.jpg', 'Blue almond nails hand-painted with waves and koi, finished at Sora'),
  h('We open on Friday 26 February', 32)
  + p('Hello,')
  + p('The doors are almost open.')
  + p(f'<strong style="color:{INK};">Sora Studio opens on Friday 26 February</strong> at 6 Pegler Square, Kidbrooke Village. You signed up to hear first, so you’re hearing it first.')
  + h2('What we do')
  + p(f'<strong style="color:{INK};">Nails.</strong> Manicures, pedicures, gel, BIAB, extensions and hand-painted nail art. From £17.<br>'
      f'<strong style="color:{INK};">Hair.</strong> Wash and blow-dry from £35, ladies’ cut and blow-dry from £60, colour, balayage and treatments.<br>'
      f'<strong style="color:{INK};">Facials.</strong> Restoring facials tailored to your skin. From £40.<br>'
      f'<strong style="color:{INK};">Lashes.</strong> Lash lifts, tints and extensions. From £18.')
  + p('Every visit comes with coffee, tea, a cold drink or a small snack. Just ask.')
  + offer()
  + h2('Opening hours')
  + p('Tuesday to Saturday, 10:00 to 19:00<br>Sunday, 11:00 to 19:00<br>Monday, closed')
  + button('Book your appointment', f'{SITE}/contact')
  + p(f'<a href="https://www.google.com/maps/search/?api=1&amp;query=6+Pegler+Square,+Kidbrooke,+London+SE3+9GR" style="color:{INK};font-size:13px;letter-spacing:1px;">Get directions →</a>')
  + p(f'We can’t wait to welcome you.<br><span style="font-family:{SERIF};font-size:20px;color:{INK};">Sora Studio</span>', 'margin-top:18px;'),
  'You’re receiving this because you joined the Sora circle at sorasora.co.uk.',
  '<a href="{{ unsubscribe }}" style="color:#9c8d81;">Unsubscribe</a>.')

open('welcome.html', 'w').write(welcome)
open('opening.html', 'w').write(opening)
# ---- SORA Privé: welcome email sent when someone joins a paid membership ----
# Two versions (monthly and upfront) so nothing depends on Brevo logic.
# Sent by the staff app (api/members.js) through Brevo, which fills in {{ params.FIRSTNAME }} and
# {{ params.MEMBER_NUMBER }}. Anyone without a first name gets "Hello there".
def card():
    # The SORA Privé card (v3 look from membership.html: deep brown, cream type, gold そら), built from
    # text and colour only, no image. Shows the member's own number. Outlook squares the corners; that's fine.
    CREAMT, GOLDT = '#ecdcbe', '#d4ae68'
    JP = "'Hiragino Mincho ProN','Yu Mincho','YuMincho','Noto Serif JP','Songti SC',serif"
    return (f'<tr><td align="center" style="padding:30px 20px 0;">'
            f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#2f1e16" '
            f'style="width:100%;max-width:440px;background-color:#2f1e16;background-image:linear-gradient(160deg,#35241b 0%,#2f1e16 50%,#291a13 100%);'
            f'border-radius:18px;box-shadow:0 22px 40px -18px rgba(40,26,18,.55);">'
            f'<tr><td style="padding:26px 30px 0;" valign="top">'
            f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
            f'<td valign="top" style="font-family:{SANS};font-size:11px;letter-spacing:5px;color:{CREAMT};padding-top:8px;">SORA STUDIO</td>'
            f'<td align="right" valign="top" style="font-family:{JP};font-size:46px;line-height:1;color:{GOLDT};letter-spacing:-2px;">そら</td>'
            '</tr></table></td></tr>'
            f'<tr><td style="padding:34px 30px 0;font-family:{SERIF};font-style:italic;font-size:36px;line-height:1;color:{CREAMT};">Privé</td></tr>'
            f'<tr><td style="padding:30px 30px 26px;">'
            f'<p style="margin:0 0 4px;font-family:{SANS};font-size:9px;letter-spacing:4px;color:#b9a68a;">MEMBER NO.</p>'
            f'<p style="margin:0;font-family:{SERIF};font-size:22px;letter-spacing:6px;color:{CREAMT};">{{{{ params.MEMBER_NUMBER }}}}</p>'
            '</td></tr></table></td></tr>')
def perk(t):
    return (f'<tr><td valign="top" style="padding:0 12px 10px 0;font-family:{SANS};font-size:13px;color:{GOLD};">✦</td>'
            f'<td style="padding:0 0 10px;font-family:{SANS};font-size:15px;line-height:1.6;color:{BODY};">{t}</td></tr>')
def perks(items):
    return '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 8px;">' + ''.join(perk(i) for i in items) + '</table>'
def summary(rows):
    cells = ''.join(f'<tr><td style="padding:9px 0;border-bottom:1px solid {LINE};font-family:{SANS};font-size:13px;color:#8a7a6e;">{k}</td>'
                    f'<td align="right" style="padding:9px 0;border-bottom:1px solid {LINE};font-family:{SANS};font-size:14px;color:{INK};">{v}</td></tr>' for k, v in rows)
    return f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;border-top:1px solid {LINE};">{cells}</table>'

def prive(plan_rows, credit_text, cancel_text):
    return page(
      'Welcome to SORA Privé', 'Your membership is ready. Here is how your credit and member prices work.',
      card(),
      h('Welcome to SORA Privé')
      + p('Hello {{ params.FIRSTNAME | default : "there" }},')
      + p('Thank you for becoming a SORA Privé member. It means a great deal to us, and we can’t wait to look after you.')
      + h2('Your membership')
      + summary(plan_rows)
      + h2('How your credit works')
      + p(credit_text)
      + p('When you book, your Privé member price is applied first, then your credit is used towards it. If your credit doesn’t cover the full cost, you simply pay the difference. Credit can be used on nail, hair, facial and lash treatments.')
      + h2('Your Privé benefits')
      + perks(['Member prices across nails, hair, facials and lashes',
               '2% of every purchase back as reward credit, added automatically',
               'Members-only offers',
               'Priority access to treatment slots and new launches',
               'A welcome pack, and a birthday gift every year'])
      + p('Your welcome pack will be ready for you at your next visit, and your birthday gift will be waiting for you in your birthday month.', 'margin-top:10px;')
      + button('Book your next treatment', f'{SITE}/contact')
      + p(f'<a href="{SITE}/terms#membership" style="color:{INK};font-size:13px;letter-spacing:1px;">Membership terms →</a>')
      + p(cancel_text, 'font-size:13px;color:#8a7a6e;')
      + p(f'See you soon. The coffee’s on us, as always.<br><span style="font-family:{SERIF};font-size:20px;color:{INK};">The Sora team</span>', 'margin-top:18px;'),
      'You’re receiving this because you joined SORA Privé at Sora Studio.',
      'Questions about your membership? Just reply, or email <a href="mailto:info@sorasora.co.uk" style="color:#9c8d81;">info@sorasora.co.uk</a>.')

prive_monthly = prive(
  [('Plan', 'SORA Privé, monthly'), ('Membership fee', '£30 a month'), ('Treatment credit', '£30 each month')],
  'After each successful monthly payment, £30 of treatment credit is added to your account. One credit is worth £1. Any credit you don’t use rolls over for one more billing month, up to a balance of £60.',
  'Your membership renews each month until you cancel. There’s no minimum commitment: cancel before your next payment and it won’t renew. Our usual booking and cancellation policy applies to member appointments.')

prive_upfront = prive(
  [('Plan', 'Privé Upfront, annual'), ('Paid', '£360 for the year'), ('Treatment credit', '£400')],
  'Your £400 of treatment credit is in your account now: that’s £40 more than you paid. One credit is worth £1, and your credit is valid for 12 months from the day it was issued.',
  'Privé Upfront covers a 12-month period. If you have any questions about renewing, just talk to us. Our usual booking and cancellation policy applies to member appointments.')

open('prive-monthly.html', 'w').write(prive_monthly)
open('prive-upfront.html', 'w').write(prive_upfront)
print('built')
