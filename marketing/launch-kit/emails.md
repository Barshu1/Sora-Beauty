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

**Top of the email:** the real SORA Privé card (v3, as on membership.html: deep brown, large gold Sora mark),
rendered from the website's own CSS as `assets/email/prive-card.png` and loaded from sorasora.co.uk. If the
card design changes on the website, re-render this image.

### Copy (monthly version; the upfront changes are in brackets)

> Hello [first name],
>
> Thank you for becoming a SORA Privé member. It means a great deal to us, and we can't wait to look after you.
>
> **Your membership**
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
> Your welcome pack will be ready for you at your next visit. And so we can celebrate with you, just reply to this email with your birthday month.
>
> **[Book your next treatment]** → https://sorasora.co.uk/contact
> Membership terms → https://sorasora.co.uk/terms#membership
>
> Your membership renews each month until you cancel. There's no minimum commitment: cancel before your next payment and it won't renew. Our usual booking and cancellation policy applies to member appointments.
> *(Upfront: Privé Upfront covers a 12-month period. If you have any questions about renewing, just talk to us. Our usual booking and cancellation policy applies to member appointments.)*
>
> See you soon. The coffee's on us, as always.
> The Sora team

### How it's sent: by staff, in the studio, when a guest signs up

Members only sign up in the studio, not on the website. So staff send this email themselves straight after
the sign-up. In Brevo the simplest way for a "send it now to this one person" email is to have **adding the
member to a list do the sending**: one form for staff, and the email goes within a minute.

**Owner: one-off setup (about 10 minutes)**
1. **Templates → New template → Paste your code.** Paste in the whole of `prive-monthly.html`. Name it
   "SORA Privé welcome: monthly", then set the subject, preview text and sender above. Do the same for
   `prive-upfront.html` as "SORA Privé welcome: upfront".
2. **Contacts → Lists:** create two lists, "SORA Privé monthly" and "Privé Upfront".
3. **Automations → Create → Custom workflow.** The trigger is "Contact added to list: SORA Privé monthly",
   and the action is "Send an email: SORA Privé welcome: monthly", sent straight away. Make a second
   workflow for the upfront list.
4. Give each staff member their own Brevo login (Settings → Users). Use a role that can add contacts
   but can't send campaigns.
5. Send a test to yourself first (Templates → … → Send a test) and open it on your phone. In the test,
   the name line may show `{{ contact.FIRSTNAME … }}`; real sends fill it in.

**Staff: at the desk, after the guest has signed up and paid**
1. Ask: "What's the best email for your membership details?" Read it back to them.
2. In Brevo (on the studio tablet or phone): **Contacts → Add a contact.** Fill in the email and **FIRSTNAME**.
   Under lists, tick **only one**: "SORA Privé monthly" or "Privé Upfront", whichever they bought.
3. Save. The welcome email goes out within a minute. Tell them: "You'll have an email from us with
   everything about your membership. Check your junk folder if it's not there."
4. Hand over the welcome pack now, or note that it's waiting for their next visit.
5. Wrong list ticked? Remove them from it, add them to the right one, and send the guest a quick sorry.

Don't add members to the newsletter list ("Sora website") unless they say yes to the newsletter. Joining
Privé on its own isn't consent to marketing emails.

**If Brevo isn't to hand:** send it from the info@sorasora.co.uk inbox instead. Copy the text from "Copy"
above, write their name in, and delete whichever version (monthly or upfront) doesn't apply.

### [CONFIRM] before turning it on
- [x] Members sign up in the studio; staff send the email straight after (owner confirmed, 22 Dec 2026).
- [x] Welcome pack is given at their next visit (owner confirmed, 22 Dec 2026).
- [x] Birthday line stays: members reply with their birthday month (owner confirmed, 22 Dec 2026). Staff note the month in Brevo (add a BIRTHDAY_MONTH contact attribute) so the gift isn't missed.
- [ ] Do you want their member number in the email? If yes, add a Brevo contact attribute (e.g. MEMBER_NUMBER) and I'll add it to the card.
