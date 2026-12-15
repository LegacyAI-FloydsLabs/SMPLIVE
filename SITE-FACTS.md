# Simple Man Plumbing — fact registry

This is the human review guide to the site's facts and the evidence behind each one. The machine-readable registry is [`data/site-facts.json`](data/site-facts.json).

**Last reviewed: December 15, 2026.** Every registry status was re-checked against the live site and the site manager's directives on this date. Production redirects were re-checked on December 14, 2026 (see "Live verification" below).

## Publishing gate

New or strengthened factual claims need an approved entry in the registry: owner confirmation (**APPROVED—OWNER CONFIRMED**), a named authoritative source (**APPROVED—AUTHORITATIVE SOURCE**), or a directive from Douglas Talley, who runs the website (**APPROVED—SITE MANAGER**). Missing values remain **MISSING—DO NOT INVENT**. Claims the site no longer makes are marked **RETIRED—NO LONGER ON SITE** and must not be reintroduced without approval.

## Open items (outside this repository)

1. **Third-party listings still show old details.** BBB: an update was submitted 2026-12-15 and is pending BBB review (https website, `service@` for all email, two water-treatment categories, new description, both licenses, service area with Pendleton and Greenwood; Products & Services not yet included — see `authoritative_sources.bbb_profile` in the registry). Until BBB accepts it, BBB, Yelp, Yahoo Local and MapQuest still list `simplemanplumbing.net`; it 308-redirects to `.tech`, so visitors still arrive, but the listings should be updated. Nextdoor also shows a personal email, old hours and a street address. Only the account owner can change these.
2. **Legal name is not published and not needed.** BBB shows "Simple Man Plumbing LLC" (LLC, incorporated 2025-05-18); the Indiana plumbing-corporation record says "Simple Man Plumbing". Confirm with the Indiana Secretary of State before ever publishing a legal name.

## Email setup — November 14, 2026

- **Provider:** Purelymail. `service@simplemanplumbing.tech` is a real mailbox; a routing rule redirects all its mail to `simplemanplumbing@gmail.com` (Dave's regular Gmail). Routing rules redirect rather than copy, so no copy stays in Purelymail.
- **DNS (Vercel, added 2026-11-14 18:44 UTC, confirmed in Google Public DNS):** ownership TXT, MX `50 mailserver.purelymail.com.`, SPF `v=spf1 include:_spf.purelymail.com ~all`, DKIM CNAMEs `purelymail1/2/3._domainkey` → `key1/2/3.dkimroot.purelymail.com.`. Purelymail's DNS check accepted the domain. DMARC CNAME `_dmarc` → `dmarcroot.purelymail.com.` added 2026-11-16 18:51 UTC after 48 hours of SPF/DKIM; it resolves to `v=DMARC1; p=reject; ruf=mailto:dmarc@purelymail.com`, so mail claiming to be from the domain must be sent through Purelymail. AutoConfig/AutoDiscover were deliberately not added (Gmail is the client).
- **Delivery tests (owner-reported 2026-11-14):** a test email to `service@simplemanplumbing.tech` and a website contact-form submission both arrived in Dave's Gmail, as confirmed by Dave. Not independently verified from this repository.
- **`sales@simplemanplumbing.net`** was never a mailbox, only a forward to Dave's Gmail. `.net` has no MX record, so that forward no longer works; the site no longer publishes it. `.net` DNS is at Wix (`ns14/ns15.wixdns.net`); `www.simplemanplumbing.net` points to Webflow. The `simplemanplumbing.net` entry in the Vercel team is not authoritative, so records added there have no effect.

## Live verification — December 14, 2026

| Check | Result |
| --- | --- |
| `https://simplemanplumbing.tech/` | 200 |
| `https://www.simplemanplumbing.tech/` | 308 → apex |
| `https://simplemanplumbing.net/` | 308 → `https://simplemanplumbing.tech/` |
| `/index.html`, `/emergency`, `/emergency-plumber`, `/privacy`, `/terms` | 308 → their canonical pages |
| Google Business Profile | "Simple Man Plumbing", Plumber, 5.0 from 45 reviews, Open 24 hours, phone and website match (Google Maps, 2026-12-14) |

The November 13, 2026 DNS and email checks are kept in `data/site-facts.json` under `live_verification_2026_11_13`.

## Confirmed facts

| Fact | Value | Status | Evidence |
| --- | --- | --- | --- |
| Display name | Simple Man Plumbing | **APPROVED—AUTHORITATIVE SOURCE** | Indiana PLA corporation record CO52600043 and BBB profile, both checked 2026-09-16 |
| Website | `https://simplemanplumbing.tech/` | **APPROVED—OWNER CONFIRMED** | Owner directive 2026-11-04; live check 2026-11-13 (apex 200, `www` and `.net` redirect to it) |
| Phone | `+1-765-860-8667` | **APPROVED—AUTHORITATIVE SOURCE** | BBB and Nextdoor profiles, 2026-09-16; matches live site 2026-11-13 |
| Email | `service@simplemanplumbing.tech` | **APPROVED—OWNER CONFIRMED** | Owner directive 2026-11-13 (PR #9); Purelymail mailbox redirecting to Dave's Gmail, delivery confirmed by Dave 2026-11-14 |
| Hours | Open 24 hours, 7 days a week | **APPROVED—OWNER CONFIRMED** | Directive 2026-12-11 to match the Google Business Profile; visible text and JSON-LD agree |
| Owner | David (Dave) Kropczynski | **APPROVED—AUTHORITATIVE SOURCE** | PLA lists him as manager of CO52600043, BBB as owner (2026-09-16); "lead plumber" is site wording |
| Contractor license | PC12300114, David Kropczynski, active through 2027-12-31 | **APPROVED—AUTHORITATIVE SOURCE** | Indiana PLA, checked 2026-08-17 and 2026-09-16 |
| Corporation license | CO52600043, Simple Man Plumbing, issued 2026-08-28, active through 2027-12-31 | **APPROVED—AUTHORITATIVE SOURCE** | Indiana PLA, checked 2026-09-16 |
| Experience | 8+ years of hands-on plumbing experience | **APPROVED—OWNER CONFIRMED** | Owner copy update 2026-09-16 (`public/index.html:142`) |
| Workmanship guarantee | One year on workmanship; manufacturer warranties separate | **APPROVED—OWNER CONFIRMED** | Owner 2026-09-16, reconfirmed 2026-09-21 |
| Form response | Contact within one business day of a form submission | **APPROVED—OWNER CONFIRMED** | Owner 2026-09-21 |
| Contact-form recipient | `simplemanplumbing@gmail.com` via FormSubmit | Owner-supplied 2026-09-16 | Delivery confirmed by owner test submissions 2026-11-13 and 2026-11-14 |
| Licensed, bonded and insured | Wording published site-wide | **APPROVED—OWNER CONFIRMED** | Owner email 2026-08-18; publication approved 2026-12-11 |
| Prices | Installed prices labelled "Prices as of December 2026" (`public/prices.html`) | **APPROVED—OWNER CONFIRMED** | Owner email 2026-11-16 |
| Service areas | 13 areas: Indianapolis, Carmel, Fishers, Westfield, Noblesville, Zionsville, Pendleton, Greenwood, Broad Ripple, Castleton, Keystone at the Crossing, Fortville, McCordsville | **APPROVED—SITE MANAGER** | 8 owner-supplied 2026-09-16; Fortville and McCordsville 2026-12-11; all 13 approved 2026-12-15 |
| Services | Residential plumbing, everyday repairs, home system upgrades (`public/services.html`) | **APPROVED—SITE MANAGER** | Approved 2026-12-15 |
| Partner companies | Drain cleaning through Indiana Drain Company (Dave subcontracts drain work); sewer camera inspections through Precision Sewer Inspections (booked directly); water damage restoration through Restore & Renew Professionals (randrpros.com, the restoration specialist Dave uses). Not co-owned with Simple Man Plumbing; non-exclusive. No partner prices, phone numbers or reviews on this site. | **APPROVED—SITE MANAGER** | Directive 2026-12-15; partner websites read 2026-12-15 |
| Google reviews | Three verbatim quotes and the dated rating on Home and About; no review markup | **APPROVED—SITE MANAGER** | Google Business Profile verified 2026-12-14; approved 2026-12-15 |
| Flood-prevention guidance | Indiana DHS, FEMA, Citizens Energy links | **APPROVED—AUTHORITATIVE SOURCE** | Checked 2026-08-17; guidance only, no affiliation or emergency claim |

## Still missing

| Subject | Status | Note |
| --- | --- | --- |
| Legal name | **MISSING—DO NOT INVENT** | Not published; see open item 2 |
| Street address, ZIP, coordinates | **MISSING—DO NOT INVENT** | Deliberately unpublished (service-area business); only the locality Fortville, IN is in the structured data |

## No longer on the site (retired)

Checked against every public page on 2026-12-15. Keep these off unless they gain an approved entry.

- The old price ranges (diagnostic $89, faucet $149–$320, water heater $1,800–$3,400, repipe $9,000–$22,000) and the `$89-$22,000` schema price range. The current owner-confirmed prices replaced them.
- The 2–3-business-day visit window (removed by `scripts/clean-go-live-claims.mjs`). "Open 24/7" was re-approved on 2026-12-11 and is published.
- The "Serving Indianapolis and the Northside" address string, ZIP and geographic coordinates in structured data.
- Tuesday-office hours.

## Do not publish without an approved entry

- A street address, ZIP or coordinates (aggregator listings show an address; do not copy it).
- Review or rating structured data (`AggregateRating`, `Review`): Google treats a business marking up its own reviews as self-serving.
- Any new pricing, arrival-time or visit-window promise.

## Domain history

- **2026-11-04:** `https://simplemanplumbing.tech` (apex) became the permanent canonical host. `simplemanplumbing.net` was never recovered and redirects to `.tech`. Verified live on 2026-11-13.
- **2026-11-13:** published email changed from `sales@simplemanplumbing.net` to `service@simplemanplumbing.tech` at the owner's direction (an interim change to `sales@simplemanplumbing.tech` the same day was superseded). The form recipient is unchanged.
- **2026-11-14:** Purelymail mailbox and DNS records set up for `service@simplemanplumbing.tech`; mail redirects to Dave's Gmail. DMARC added 2026-11-16.
