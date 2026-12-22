# Sora Studio: emails for Brevo

**Status: DRAFT, waiting for approval. Nothing here is sent.**
Opening date: **Friday 26 February 2027**. The finished HTML for Brevo is in `marketing/emails/` (edit `build.py`, then run it).

Sender for both: **Sora Studio <info@sorasora.co.uk>**. List: **Sora website**.
Brevo adds the unsubscribe link and the studio address in the footer automatically; keep them.

Design: Brevo's drag-and-drop editor, one column, cream background (#F5F2EA), dark brown text
(#4A3B33), the Sora logo at the top, one photo, one button in brown (#604D41) with cream text.
Real photos of the studio or real nail work only (playbook rule 3).

---

## 1. Welcome email (automatic, sent once when someone signs up)

Set up in Brevo: **Automations → Create an automation → Welcome message**, trigger "Contact added
to list: Sora website", send straight away.

**Subject:** Welcome to the Sora circle ☁️
**Preview text:** A little light in your inbox, and a coffee waiting for you.

**Photo:** a calm photo of the studio, or a soft pink nail set from the gallery.

> Hello,
>
> Thank you for joining the Sora circle.
>
> Sora (そら) means "sky" in Japanese. We chose it for the feeling we want every visit to have:
> space, light and a little calm in your day.
>
> We're a small studio in Kidbrooke Village for nails, hair and facials. Manicures start from £17,
> and every visit comes with coffee, tea, a cold drink or a small snack, on us.
>
> We're opening soon at 6 Pegler Square, Kidbrooke, London SE3 9GR. You'll be among the first to hear
> the date, and to get first pick of appointments in our opening week.
>
> **A welcome from us:** follow @sorasoraldn on Instagram and show it at your first appointment
> for 10% off. (New clients only, one per person, not combined with other offers.)
>
> Until then, come and say hello on Instagram. We'd love to know what you're hoping to book.
>
> Speak soon,
> Sora Studio

**Button:** Follow us on Instagram → https://www.instagram.com/sorasoraldn/

---

## 2. Opening announcement (sent once, the week before opening)

Send in Brevo: **Campaigns → Create campaign → Email**, recipients "Sora website".
Best time: a Tuesday or Wednesday morning, around 9:30.
Brevo's free plan sends 300 emails a day; if the list is bigger, Brevo spreads it over the next days.

**Subject:** We open on Friday 26 February ☁️
**Preview text:** Sora Studio opens in Kidbrooke Village. You're hearing it first.

**Photo:** the finished studio in morning light (from the opening shoot, see shot-list.md).

> Hello,
>
> The doors are almost open.
>
> **Sora Studio opens on Friday 26 February** at 6 Pegler Square, Kidbrooke Village.
>
> You signed up to hear first, so you're hearing it first.
>
> **What we do**
> Nails: manicures, pedicures, gel, BIAB, extensions and hand-painted nail art. From £17.
> Hair: wash and blow-dry from £30, cut and blow-dry from £45, colour and treatments.
> Facials: restoring facials tailored to your skin. From £40.
>
> Every visit comes with coffee, tea, a cold drink or a small snack. Just ask.
>
> **Your welcome offer:** follow @sorasoraldn on Instagram and show it at your first appointment
> for 10% off. (New clients only, one per person, not combined with other offers.)
>
> **Opening hours**
> Tuesday to Saturday, 10:00 to 19:00
> Sunday, 11:00 to 19:00
> Monday, closed
>
> We can't wait to welcome you.
>
> Sora Studio

**Button:** Book your appointment → https://sorasora.co.uk/contact
(When online booking is live, change the button to the booking link.)

**Second link under the button:** Get directions →
https://www.google.com/maps/search/?api=1&query=6+Pegler+Square,+Kidbrooke,+London+SE3+9GR

---

## Before sending (checklist)

- [ ] `[DATE]` replaced everywhere, and matches the website and Instagram.
- [ ] [CONFIRM] lines answered or deleted.
- [ ] Prices still match the website.
- [ ] Send a test to yourself in Brevo ("Send a test") and open it on your phone.
- [ ] The button links work.

---

## 3. SORA Privé welcome (automatic, sent once when someone joins a paid membership)

**Status: DRAFT, waiting for approval.** Every fact comes from membership.html and section 10 of terms.html
(22 Dec 2026). There are two versions, so Brevo doesn't need any if/else logic:

| File | For |
|---|---|
| `marketing/emails/prive-monthly.html` | SORA Privé, £30 a month |
| `marketing/emails/prive-upfront.html` | Privé Upfront, £360 a year (£400 credit) |

Sender: **Sora Studio <info@sorasora.co.uk>**. This is a service email about the membership they've
bought, not marketing, so it doesn't need an unsubscribe link. It must only go to people who actually
joined.

**Subject:** Welcome to SORA Privé ✦
**Preview text:** Your membership is ready. Here is how your credit and member prices work.

**Top of the email:** the SORA Privé card, matching the front of the website card: deep brown, "SORA STUDIO"
and "Privé" on the left, the gold Sora mark running off the right edge. Only the gold mark is a picture
(`assets/email/prive-mark.png`, cut from the website card); the rest is text and colour, so the card still
shows if pictures are blocked. If the website card changes, re-cut the mark.

### Copy (monthly version; the upfront changes are in brackets)

> Hello [first name],
>
> Thank you for becoming a SORA Privé member. It means a great deal to us, and we can't wait to look after you.
>
> **Your membership**
> Member no.: 0001 *(from the staff app)*
> Plan: SORA Privé, monthly *(Privé Upfront, annual)*
> Membership fee: £30 a month *(Paid: £360 for the year)*
> Treatment credit: £30 each month *(£400)*
>
> **How your credit works**
> After each successful monthly payment, £30 of treatment credit is added to your account. One credit is worth £1. Any credit you don't use rolls over for one more billing month, up to a balance of £60.
> *(Upfront: Your £400 of treatment credit is in your account now: that's £40 more than you paid. One credit is worth £1, and your credit is valid for 12 months from the day it was issued.)*
>
> When you book, your Privé member price is applied first, then your credit is used towards it. If your credit doesn't cover the full cost, you simply pay the difference. Credit can be used on nail, hair, facial and lash treatments.
>
> **Your Privé benefits**
> ✦ Member prices across nails, hair, facials and lashes
> ✦ 2% of every purchase back as reward credit, added automatically
> ✦ Members-only offers
> ✦ Priority access to treatment slots and new launches
> ✦ A welcome pack, and a birthday gift every year
>
> Your welcome pack will be ready for you at your next visit, and your birthday gift will be waiting for you in your birthday month.
>
> **[Book your next treatment]** → https://sorasora.co.uk/contact
> Membership terms → https://sorasora.co.uk/terms#membership
>
> Your membership renews each month until you cancel. There's no minimum commitment: cancel before your next payment and it won't renew. Our usual booking and cancellation policy applies to member appointments.
> *(Upfront: Privé Upfront covers a 12-month period. If you have any questions about renewing, just talk to us. Our usual booking and cancellation policy applies to member appointments.)*
>
> See you soon. The coffee's on us, as always.
> The Sora team

### How it's sent: from the staff app, when a guest signs up in the studio

Members only sign up in the studio. Staff open **Members → + New member** in the staff app and enter the
guest's **full name, date of birth, email, phone** and **plan**. When they tap **Save & send welcome email**,
the member is saved, given a member number (0001, 0002 …) and sent the right welcome email (monthly or
upfront) through Brevo. The email greets them by first name and shows their member number.

- If an email can't be sent, the member is still saved. The list shows **Not sent**, and staff tap **Send** once it's fixed.
- A typo in the email address: tap **Edit**, correct it, then **Resend**.
- Staff can see each member's name, email and plan. Only the owner sees date of birth and phone.
- The owner can **Delete** a member (for example a test entry or a duplicate). That removes their details for good, but doesn't unsend the email or cancel their payment.
- Joining Privé doesn't add anyone to the newsletter.

**Owner: one-off setup in Brevo and Vercel (about 10 minutes)**
1. **Brevo → Templates → New template → Paste your code.** Paste in the whole of `prive-monthly.html`.
   Name it "SORA Privé welcome: monthly", then set the subject, preview text and sender (info@sorasora.co.uk).
   Do the same for `prive-upfront.html` as "SORA Privé welcome: upfront". Note each template's **ID number**.
2. **Vercel → the project → Settings → Environment Variables:** add
   `BREVO_PRIVE_MONTHLY_TEMPLATE_ID` and `BREVO_PRIVE_UPFRONT_TEMPLATE_ID` with those two numbers.
   `BREVO_API_KEY` is already used for the website sign-up, so it stays as it is. Then redeploy.
3. Test it: add yourself as a member in the staff app and check the email on your phone.
   In a Brevo "Send a test", the name and member number may show as `{{ params.… }}`; real sends fill them in.

The templates use `{{ params.FIRSTNAME }}` and `{{ params.MEMBER_NUMBER }}`. The staff app sends both.

### [CONFIRM] before turning it on
- [x] Members sign up in the studio; staff send the email from the staff app (owner, 22 Dec 2026).
- [x] Welcome pack is given at their next visit (owner confirmed, 22 Dec 2026).
- [x] Birthday: date of birth is now taken in the studio, so the email no longer asks them to reply with it.
- [x] Member number is shown in the email (from the staff app).
