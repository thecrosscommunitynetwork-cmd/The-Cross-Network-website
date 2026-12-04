# Wigan Side Quest: recommended prices

Researched December 2026. All prices include Stripe's fees; the "you keep" column is after them.

## What Stripe charges (UK)

- **Standard UK cards:** 1.5% + 20p per payment. Premium and business cards: 2.8% + 20p.
- **Subscriptions (Stripe Billing):** 0.7% of each recurring payment on top of the card fee.
- **Bacs Direct Debit:** 1%, with a 20p minimum and a £4 cap.
- **Disputes (chargebacks):** £20 each.
- **Fees:** no monthly or setup fee.
- Source: [stripe.com/gb/pricing](https://stripe.com/gb/pricing).

**What this means:** the fixed 20p hurts small payments. On a £2 payment Stripe takes 11.5%; on a yearly £24.99 it takes 3%. So price around yearly memberships and bundles, not lots of tiny payments.

## What similar things cost

| Comparable | Price |
|---|---|
| English Heritage, adult | £84 a year or £7 a month; young adult £44 a year |
| Historic Scotland | from £5.33 a month |
| OS Maps Premium | £35.99 a year or £7.49 a month |
| AllTrails+ | about $35.99 a year |
| Geocaching Premium | $39.99 a year or $6.99 a month |
| UK local history societies | usually £15 to £45 a year |
| Small UK photo competitions | many are free; paid ones are around £5 for 1 photo or £15 for 10 |
| Local business directories | £9.99 to £29.99 a month (Local Life); £20 a month or £150 a year (LocalTrading) |

Wigan Side Quest is local and new, so it should sit well under the national heritage bodies, closer to a history society. Members also get the competitions and rewards, which makes it easy to say yes.

## Recommended prices

### Membership

| Plan | Price | Stripe takes | You keep | Why |
|---|---|---|---|---|
| Free | £0 | – | – | Business directory, What's on and basic map places. This is the hook. |
| **Founding member** (first 100 only, before launch) | **£19.99 a year, price locked while they stay** | 64p | £19.35 | Creates urgency, gives your first fans a reason to pay now, and makes a great social post ("37 of 100 left"). |
| Member, yearly | **£24.99 a year** | 75p | £24.24 | Under a third of English Heritage. Works out at about £2.08 a month. |
| Member, monthly | **£2.99 a month** | 27p | £2.72 | Lower barrier, but 9% goes in fees. Show the yearly option first and label it "Save 30%". |
| Household (up to 4 people) | **£39.99 a year** | £1.08 | £38.91 | Families exploring together. Add this once single memberships are working. |

### Photo competitions (per competition week)

| Place | Price | You keep | Notes |
|---|---|---|---|
| Free places | £0 (about 20 per week) | – | Keeps it open to everyone and fills the gallery |
| Standard place | **£4** | £3.74 | Covers all the week's tasks, up to 3 photos per task |
| Members | **included free** | – | A big reason to become a member |

- **Prizes to start with:** points and merchandise. For cash or voucher prizes, ask a local business to sponsor a week ("This week's prize: £50 to spend at …"). It costs you nothing, and the sponsor gets seen.
- **Legal:** a paid-entry competition is legal in Great Britain without a licence only while skill decides the winner (Gambling Act 2005; [Gambling Commission guidance](https://www.gamblingcommission.gov.uk/public-and-players/guide/page/free-draws-and-prize-competitions)).
  - Always judge on creativity and quality, publish the judging criteria and keep the free places.
  - Never pick a winner at random from paid entries.
  - Keep paid places to over-18s, or have a parent pay.

### Business listings

| Plan | Price | You keep | What they get |
|---|---|---|---|
| **Founding business** (first 25) | **£75 a year** (or £7.50 a month) | £73.15 a year | Logo on the map, description and website link; price locked |
| Standard | **£99 a year** or £10 a month | £96.62 a year | The same, at the normal price |
| Featured | **£25 a month** | £24.25 | Pinned at the top of their category, plus a "sponsor a competition week" slot each quarter |

The app already says "from £10 a month", so Standard matches it.

### Donations

- Offer **£5** (pre-selected), **£10**, **£20**, and "your own amount".
- Avoid suggesting £3: 8% of it goes in fees, against 3.5% at £10.
- Show what the money does: "£10 prints QR posters for 5 more sites."

## Before you take payments

1. Set up Stripe in the CIC's name, with its bank account and company number.
2. Create the Products and Prices above, and give each a `kind` in its metadata (membership, competition, business or donation). The finance ledger reads this.
3. Turn on the Stripe Customer Portal so members can cancel or change cards themselves.
4. Update the in-app prices on the Membership page (the admin form) to match.
5. Ask your accountant whether VAT applies. It only applies once taxable turnover passes the VAT threshold.
