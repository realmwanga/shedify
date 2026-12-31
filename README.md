# Shedify

Two sites in one repository:

| Folder | Goes live at | What it is |
|---|---|---|
| `website/` | https://shedifykits.com | Public site for customers: home, 3D designer, ready-made kits, How you save, Meet Pete Fehr, the ad landing page (`winnipeg-sheds.html`), Privacy, Build it together, FAQ, 404. Never contains prices, costs or owner links. |
| `crm/` | https://crm.shedifykits.com | Pete's CRM behind a login: leads, automatic quotes from the materials list, customers, production, deliveries, newsletter, settings. |

## How updates go live
Merging into `main` runs `.github/workflows/deploy.yml`, which uploads both folders to the cPanel host over FTPS
and stamps `version.json` with the number in `VERSION`. Each version also gets a tag (`v1.0.0`, …).

To release a change: edit files, bump `VERSION`, add a line to `CHANGELOG.md`, merge.
To go back to an earlier version: GitHub → Actions → open the run of that version → "Re-run all jobs".

## How the two sites talk
- The website posts quote requests, WhatsApp leads and newsletter sign-ups to `crm/api/submit.php`
  (allowed origins are set in `crm/api/_lib.php`). They wait in an inbox until the CRM is opened.
- The website reads the public contact details (WhatsApp, phone, email, area) from `crm/api/public.php`.
  Fallback values are in `website/assets/js/config.js`, which also holds the CRM address.
- The CRM loads and saves everything through `crm/api/state.php` after signing in (`crm/api/auth.php`).

## Google and Facebook ads
- IDs go in `TRACKING` in `website/assets/js/config.js`. Nothing loads for an ID that is empty.
- `assets/js/track.js` reports a quote request sent (Google `generate_lead` / Meta `Lead`), a tap on phone, WhatsApp or email
  (`contact` / `Contact`), a design started (`design_start` / `CustomizeProduct`) and a design downloaded (`design_download` / custom event `DesignDownload`). It also remembers the ad a visitor came from
  (utm tags, gclid, fbclid, and `loc`, the Google location ID from `{loc_physical_ms}`) for 90 days and adds it to the quote request, so the CRM shows the source.
- Send ads to `winnipeg-sheds.html`. Add `?town=selkirk` (or stonewall, steinbach, niverville, oakbank, beausejour, portage, gimli, arborg)
  to put that town in the headline.

## Website visitors (visit counting)
- `website/assets/js/api.js` (`Shedify.count`) sends small events to `crm/api/pulse.php`: page views, time spent, design started, kept or sent, contact taps.
  The list of event names is `VISIT_EVENTS` in `crm/api/_lib.php`. Bots are skipped.
- They are stored in `shedify-data/visits`, one file per day (Winnipeg time), deleted after 400 days. No names, phone numbers, full postal codes or IP addresses.
- `crm/api/metrics.php` adds them up for the CRM page (`crm/assets/js/visitors.js`).
- Areas, best first: a postal code or town the person typed, the place Google Ads reports (`loc`, looked up in `crm/api/_places.php`),
  then a town guessed by Cloudflare. For the guess, turn on Cloudflare > Rules > Settings > Managed Transforms > "Add visitor location headers".
- To leave out your own visits, open `shedifykits.com/?count=off` once on each device. `?count=on` undoes it.

## Where the data lives
On the server, in a `shedify-data` folder next to the CRM folder (outside the web), created automatically.
Daily backups for 30 days are in `shedify-data/backups`. Every file is wrapped so it can't be read over the web.
If everyone is locked out, delete `shedify-data/users.php` in cPanel File Manager and open the CRM to create a new owner login. Leads and settings are kept.

## Shared code
`assets/js/sheds.js`, `shed3d.js`, `shedcore.js`, `icons.js` and `vendor/` exist in both folders.
When you change one, copy it to the other. The website copy of `sheds.js` has the pricing section removed;
pricing and costing (`costing.js`) live only in the CRM.

## Try it on your computer
    cd crm && SHEDIFY_DEV=1 SHEDIFY_DATA=/tmp/shedify-data php -S 127.0.0.1:8091
    cd website && python3 -m http.server 8092
Then set `CRM_URL` in `website/assets/js/config.js` to `http://127.0.0.1:8091` (don't commit that).
