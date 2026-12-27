# Spectrum Explorer

[Spectrum Explorer](https://coolcode.ca/spectrum-explorer/) · [CoolCode](https://coolcode.ca/)

Look up a Canadian frequency band and compare published transmitter records by province and territory.

<!-- coolcode:guide -->
In the 2021 Canadian 3500 MHz auction, Bell paid $1.24 billion more than Vidéotron. Choose New blocks to see why the order switches. Vidéotron won 294 and Bell won 271. Try another pair or use the map to see where the companies bid.

Count radio wavelengths along a hockey rink, from Toronto’s 590 AM and 99.1 FM to GPS and Wi-Fi. Compare 14.200 and 14.300 MHz on the 20 m band. The amateur-satellite allocation ends at 14.250 MHz while ISED’s operator requirements stay the same. Hear VE7SAR in Morse code one character at a time or follow 145.800 MHz to an ISS pass. Try 146.520 MHz for RAC calling guidance, AM or FM to map broadcast records, or 3,550 MHz with Nova Scotia to inspect sites around Halifax in Spectrum Atlas.
<!-- /coolcode:guide -->

## How many radio waves fit on a hockey rink?

[Start at 99.1 FM](https://coolcode.ca/spectrum-explorer/?mhz=99.1#rink). Walk about three metres between the gold peaks. Switch to **AM radio** and it takes over eight rinks to travel one wavelength. **GPS** and **Wi-Fi** zoom in at centre ice. **Tune** brings the example into the Canadian allocation table and the transmitter explorer. **See on the rink** brings a positive frequency from the tuner into the illustration. **Link to this view** shares the frequency in MHz. These calculations run locally and save no history. Opening a link sends its URL query to the hosting service.

The sketch uses a 200-foot (60.96 m) [NHL rink, rule 1.2](https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf#page=12). One free-space wavelength in metres equals [299,792,458 metres per second](https://www.nist.gov/si-redefinition/definitions-si-base-units) divided by frequency in hertz. The diagram shows one instant with illustrative amplitude. For a wavelength longer than the ice the inset spans one wavelength. Above 24 cycles along the ice the inset uses a shorter labelled distance. Ratios use full precision before rounding.

The examples use nominal frequencies from [CRTC 96-659](https://crtc.gc.ca/eng/archive/1996/db96-659.htm), [CRTC 2011-369](https://crtc.gc.ca/eng/archive/2011/2011-369.htm), [IS-GPS-200N §3.3.1.1](https://www.gps.gov/sites/default/files/2025-07/IS-GPS-200N.pdf#page=33) and [Cisco’s 2.4 GHz channel table](https://www.cisco.com/en/US/docs/solutions/Enterprise/Mobility/emob30dg/RFDesign.pdf#page=3). They illustrate spacing only. The loaded ISED edition determines band links and services. Neither calculation establishes reception, current transmissions or permission to transmit.

## Using both spectrum tools

Use **Find band** for an exact value, drag the scale within the current allocation or step across its edges with the plus and minus buttons. Use **Compare** to hold A and tune B. [Compare 14.200 and 14.300 MHz](https://coolcode.ca/spectrum-explorer/?mhz=14.3&compare=14.2#memory) to see the change in wavelength and the satellite allocation. The A/B link includes both values. No tuning history is saved.

**Site map** and **Open Atlas** pass the selected frequency (`mhz`), allocation bounds, region and resolved record source to Spectrum Atlas. An incoming public city preset and radius travel with a compatible region. The displayed count covers the whole band in the province or territory, even if the city search covers a smaller area. The older regional links still open province and city summaries. The return link in Atlas restores the exact frequency if it falls in the current range.

The [band directory](https://coolcode.ca/spectrum-explorer/bands/) and its regional pages can filter by frequency, service and named radio range. Enter a unit for exact searches. The regional checkbox narrows the list to bands with terrestrial transmit records there. Filtering runs in the browser, and the original allocation pages are available without JavaScript.

[Explore 14.200 MHz](https://coolcode.ca/spectrum-explorer/?mhz=14.2#lookup) · [Hear VE7SAR in Morse code](https://coolcode.ca/spectrum-explorer/amateur-call-signs/?q=VE7SAR#station) · [Explore 145.800 MHz](https://coolcode.ca/spectrum-explorer/?mhz=145.8#lookup)

[Explore cell tower notices and Calgary application fees](https://coolcode.ca/spectrum-explorer/cell-tower-rules/). A fixed December 2026 example distinguishes ISED’s default process from the Calgary siting protocol. Recheck CPC-2-0-03 sections 4, 6 and 7 and Calgary’s linked schedule each year. Manual review updates the dated text, model, warning year and tests together. The page flags saved examples after 2026. These rules and prices are independent of the monthly spectrum refresh. Link parameters contain only height and the number of shared applications.

## Interactive spectrum and allocation directory

The overview spans the full published table, currently zero up to but excluding 300 GHz. Both chart scales are linear and change units with the displayed span. The slider moves by allocation index so narrow bands remain selectable. Drag either strip to zoom, tap to select, or enter an exact frequency. The lower view starts around the selected band. The markers indicate the chosen frequency and band. A width on this chart measures frequency span.

Service rows use case-insensitive wording matches defined in `web/model.mjs`. They overlap and include secondary uses and mentions in exceptions. Read the full wording and official footnotes before interpreting an allocation. The green row indicates at least one mapped transmit record in any source somewhere in the band. A shaded interval cannot establish transmission at a particular frequency.

Search for **AM radio** or **FM radio** to start at 600 kHz or 100 MHz. Choose another matching band in the list. The two named searches and presets open the broadcasting source, even after viewing an unrelated dataset. Selecting a different source remains possible. If it has no rows but another source has some, the receiver offers a switch with that source’s actual band count.

Search for **shortwave** (HF, 3–30 MHz) or **longwave** (LF, 30–300 kHz) to browse *all services* in overlapping allocations. These are search ranges. The results, counts and Atlas links always cover the entire selected allocation. For example, [ISED’s FM channel centres](https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/radio-authorizations/broadcasting-certification/fm-broadcasting) span 88.1–107.9 MHz within a wider 76–108 MHz band, so its count can include TV. See [ITU-R V.431 frequency bands](https://www.itu.int/dms_pubrec/itu-r/rec/v/R-REC-V.431-9-202510-I%21%21PDF-E.pdf).

Automatic source selection uses the first file with mapped TX rows (terrestrial first, then broadcasting and other authorizations). Choose Source for counts and maps, or select a source in the comparison table to compare its regional counts and open the corresponding map in Spectrum Atlas. The source table shows separate counts and dates; overlapping filings cannot be summed as unique transmitters. Authorization rows with missing or out-of-scope region/coordinates and receive-only rows are excluded. [Authorization import totals and editions](https://coolcode.ca/spectrum-explorer/data/authorizations.json) document those exclusions.

The [band directory](https://coolcode.ca/spectrum-explorer/bands/) links each allocation to its neighbours and all 13 regions. For example, open [3,500–3,650 MHz](https://coolcode.ca/spectrum-explorer/bands/3500000-khz/) and follow British Columbia to its regional ranking. Band share uses the national total for that band. Regional share uses all rows for that region. The published extract here contains aggregate counts only. Select **View records** beside a nonzero count to open individual records in [Spectrum Atlas](https://coolcode.ca/spectrumatlas/?province=BC&lowKHz=3500000&highKHz=3650000). The interactive map also offers this lookup for regions with zero records. Only the public province code, band limits in kHz and chosen source pass to Atlas. Its matching dated source file is filtered by transmit centre, including the lower edge and excluding the upper. Check the dates and inclusion rules on both sites if counts differ.

The existing monthly import supplies the chart and all pages. Edit service patterns in `web/model.mjs`, chart examples in `web/index.html`, and directory rendering in `scripts/allocation_pages.py`. Run the development commands below and `python tests/browser_smoke.py` with the Playwright test dependencies and Chromium installed. Push to main for Pages publication. The offline build regenerates the directory and child sitemap. Band URLs encode the lower edge in kHz with a decimal point written as `p`.

## Allocation and licence records

A frequency lookup returns the national allocation containing the entered frequency in kHz, MHz or GHz. Search the official service wording, including secondary services, or move to an adjacent band. A keyboard-accessible map lets you select a province and compare record counts geographically. Its public-domain Natural Earth 1:50m outlines use a Lambert conformal conic projection. Run `python scripts/map_regions.py` to regenerate them. [Boundary source and terms](https://www.naturalearthdata.com/about/terms-of-use/).

The example buttons select a frequency and clear the filters. The checkbox limits browsing to bands with published rows. Use “Link to this frequency” to reopen a result in MHz. Unit conversion shifts decimal positions before rounding so shared boundaries such as 4.063 MHz select the same band in every unit.

The regional table ranks all ten provinces and three territories by published transmitter rows or distinct coordinate pairs. Follow [Spectrum Atlas](https://coolcode.ca/spectrumatlas/) to inspect the individual mapped records.

The allocation card shows the free-space wavelength calculated for the selected frequency. At 52 MHz, 299,792,458 metres per second divided by 52,000,000 hertz gives 5.77 metres after rounding. The card links to ISED’s source allocation table and the SI definition of the speed of light.

To share a frequency, add `?mhz=` and its value in megahertz to the tool address. For example, [open 52 MHz](https://coolcode.ca/spectrum-explorer/?mhz=52) to see the 50–54 MHz amateur allocation. A missing, invalid or out-of-range frequency opens the usual 3,550 MHz lookup.

The 2026 allocation table has 535 consecutive ranges. The December 1, 2026 terrestrial site extract contributes 2,202,317 rows with a usable TX centre frequency and recognized province or territory. At 3,550 MHz the table allocates 3,500–3,650 MHz to fixed and mobile services with a stated aeronautical exception. The application shows the current edition for both sources.

The December file includes 944 rows with extra quotation marks in a location or antenna model or manufacturer. Recheck the complete set of 61 quoted fields, account for every extra comma, and validate the record ID, TX centre, province, coordinates and date before accepting a repair. The same test runs in Spectrum Atlas. A record without a TX centre cannot contribute to these band totals.

Rows are placed by TX centre, including each band’s lower bound and excluding its upper. One site may publish multiple rows for technology, sector or frequency. Coordinate pairs are counted once within each province and band using the published positions. An assignment with missing or implausible coordinates stops the import for review. The Canadian allocation table covers services beyond any individual file. A zero means no mapped TX row in the selected source. Spectrum utilization, interference, radio coverage and actual operation require different measurements. Consult ISED’s footnotes and authorization conditions for the specific service.

## Amateur radio operating guidance

[Why is the wavelength on 20 m about 21.11 m?](https://coolcode.ca/spectrum-explorer/?mhz=14.2#lookup) The band name is approximate. Divide the speed of light in vacuum (299,792,458 m/s) by 14,200,000 Hz. Switch to [14.300 MHz](https://coolcode.ca/spectrum-explorer/?mhz=14.3#lookup) to watch the free-space wavelength change. The amateur-satellite allocation ends at 14.250 MHz. Both voice examples fall under [ISED RBR-4, Schedule I, item 12](https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/regulations-reference-rbr/rbr-4-standards-operation-radio-stations-amateur-radio-service#t1). The [RAC 0–30 MHz plan](https://www.rac.ca/rac-0-30-mhz-band-plan/) marks both for phone and suggests upper sideband for single-sideband voice. Switch to 14.100 MHz for a propagation beacon example. These examples describe conventions. They cannot tell you whether anyone is transmitting.

Search for **20 m** or **20-metre band** to browse both allocations. The overview derives its breakpoint from the loaded Canadian table. It hides if the two service entries change. The display uses the same lower-inclusive, upper-exclusive convention for the RAC mode ranges. We checked the 20 m chart, the 6 m beacon segment and the 2 m satellite guard bands on 18 December 2026.

[Why do operators meet on 146.520 MHz?](https://coolcode.ca/spectrum-explorer/?mhz=146.52#lookup) The Canadian table shows AMATEUR at 146–148 MHz. [Radio Amateurs of Canada (RAC), 2 m plan, note 4](https://www.rac.ca/144-mhz-2m-page/) identifies the calling frequency and suggests moving to another clear simplex channel after contact. [ISED RBR-4, Schedule I, item 18](https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/regulations-reference-rbr/rbr-4-standards-operation-radio-stations-amateur-radio-service#t1) lists Basic and a maximum signal bandwidth of 30 kHz across 144–148 MHz. The allocation changes at 146 MHz, where the amateur-satellite entry ends. The qualification stays the same.

Type **amateur**, **2 m**, **APRS** or **70 cm** into the service search. The example menu also opens [20 m beacons](https://coolcode.ca/spectrum-explorer/?mhz=14.1#lookup), [the 2 m APRS channel](https://coolcode.ca/spectrum-explorer/?mhz=144.39#lookup) and [70 cm FM calling](https://coolcode.ca/spectrum-explorer/?mhz=446#lookup). Use **Copy link** to share a selected frequency, province and any explicit count source. The page shows a selectable URL if clipboard access is unavailable. The table counts filings anywhere in the allocation. Filings cannot identify a live signal. The [RAC plans](https://www.rac.ca/operating/bandplans/) are voluntary guidance. Verify your certificate, local coordination, signal edges, power, interference and other operating conditions with the current official sources before transmitting.

The lookup matches the selected frequency against the 40 Canadian entries in Schedule I, issue 3 (July 2022), independently of service wording. It uses half-open ranges for display. C21 also lists four separate [60 m channel centres](https://www.rac.ca/60metres/) matched exactly. Compare [5.332 MHz](https://coolcode.ca/spectrum-explorer/?mhz=5.332#lookup) with [5.333 MHz](https://coolcode.ca/spectrum-explorer/?mhz=5.333#lookup) in the same allocation. No signal bandwidth or dial offset is inferred. C11 restricts possible 220–222 MHz use to exceptional disaster relief. The lookup cannot assess personal authority or imply that a blank result means a clear channel.

**Reviewed 17 December 2026.** A manual review supplies the references in `web/amateur.mjs`, independently of monthly ISED imports. Verify all Schedule I columns and footnotes, the dated RAC pages and the example notes before revising the review date, guide and tests. The dedicated [2 m plan](https://www.rac.ca/144-mhz-2m-page/) records October 2020 approval, newer than the date in the plan index. For [0–30 MHz](https://www.rac.ca/rac-0-30-mhz-band-plan/) use the June 2023 chart. The [6 m](https://www.rac.ca/50-mhz-6m-page/) and [70 cm](https://www.rac.ca/432-mhz-70-cm-page/) examples follow the dated plans on those pages. The selected notes are CoolCode summaries. RAC flags older plans above 70 GHz, so those lookups refer readers back to the current authorities.

## From a band to a site

[Compare 3,550 MHz in Nova Scotia](https://coolcode.ca/spectrum-explorer/?mhz=3550&province=NS#sites).
The selector and map share one province or territory. Both outgoing links use the half-open allocation range, so the mapped frequencies can differ from the centre you started with. The city link adds one public 25 km preset. Atlas uses its own dated file and requires usable coordinates. Only the public band, region and optional preset go in these links. Keep the public preset keys in web/model.mjs aligned with Spectrum Atlas.

## Sources and updates

[Canadian Table of Frequency Allocations](https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/spectrum-allocation/canadian-table-frequency-allocations-sf10759) · [ISED terrestrial licence site file and field definitions](https://ised-isde.canada.ca/site/spectrum-management-system/en/spectrum-management-system-data/download-sms-data). Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

The monthly import discovers ISED’s published allocation JSON and streams its terrestrial ZIP and six separate TAFL authorization archives (broadcasting, fixed radio, land mobile, aeronautical, maritime and satellite earth stations). Only aggregate counts reach the browser. The [import totals](https://coolcode.ca/spectrum-explorer/data/status.json) include the extract date, uncompressed CSV size and SHA-256, accepted TX rows by region and all exclusions. To reuse a downloaded source archive, pass `--sites /path/to/Site_Data_Extract_FX.zip` to the importer.

### Reconciling a terrestrial download

In the December 1, 2026 file, 2,202,467 data rows = 2,202,317 transmit records + 114 receive-only records + 36 rows marked `#N/A` with no station details. The 944 repairs are already included in the transmit records. For example, a comma inside the name of an antenna model can create an extra column when the source adds stray quotes. Only the reviewed location and antenna patterns qualify for repair. The importer discards no other malformed rows.

Keep `scripts/site_rows.py` identical to the Spectrum Atlas reader. Both check the 61 column names and order, strict CSV parsing, the record ID, region, change date, coordinates and frequencies. An unknown defect stops the run. Each build checks the regional counts, the total and the digest of the actual band data. For the same site edition, even one complete line missing from a valid ZIP changes the CSV digest and requires review. A new edition may legitimately differ. The importer stops for a decline above 10% in any region or the national total, or when exclusions or repairs exceed 1% of accepted rows or source rows respectively.

A publisher could issue a shorter *new* edition without a control total. These checks cannot prove that every such omission was detected. Investigate a failed run against a fresh ISED download and the prior checked snapshot before updating a reviewed baseline. Confirm which rows changed in the source, rerun both importers and compare per-region TX counts with Spectrum Atlas, which also carries receive-only rows. Never lower a threshold solely to make the run pass. Raw contact fields stay out of version control.

## Development

Run `python scripts/refresh.py` to retrieve public data, `node --test tests/*.test.mjs` and `python -m unittest discover -s tests` to test, and `python scripts/build.py` to build offline. Serve `dist/` over HTTP. GitHub Actions exercises the main user interaction on Chromium before publishing to Pages. A scheduled import that fails validation does not replace the published edition.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [pages.yml](.github/workflows/pages.yml) and [refresh-feature.yml](.github/workflows/refresh-feature.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/spectrum-explorer/actions) with the published timestamps in the [target list](https://github.com/jsdyer/jsdyer.github.io/blob/main/services/refresh-watchdog/targets.json).
<!-- /schedule-reliability -->

## Amateur radio study planner

[Choose Basic or Advanced](https://coolcode.ca/spectrum-explorer/amateur-study/), select sections and set a daily pace. The schedule covers each selected question ID once. Ranges stop at subsection boundaries. Download all days as CSV or look up IDs on the matching ISED study page. Section sizes describe the question pool only. Choices stay in the current tab.

The 2026-12-23 index covers 984 Basic and 549 Advanced IDs. No questions or answer choices are republished. To review an update, check the section names against the study pages linked from [ISED’s exam generator](https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en/amateur-radio-exam-generator). From [ISED downloads](https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en/downloads) save both ZIPs outside the repository. Run `python3 scripts/study.py YYYY-MM-DD /path/to/amat_basic_quest.zip /path/to/amat_adv_quest.zip` with the check date. Review changes to the section counts and dates before committing.

## Canadian amateur radio clubs and special-event call signs

Look up sponsored club call signs by city or province and special-event call signs by event or date. [Open the collection](https://coolcode.ca/spectrum-explorer/amateur-call-signs/).

[Play VE7SAR](https://coolcode.ca/spectrum-explorer/amateur-call-signs/?q=VE7SAR#station) or select a single character. Compare the timing strip at 6, 12 and 18 words per minute. At 12 wpm the whole call has 18 tones over 5.5 seconds. The club describes its [VE7SAR/B beacon](https://www.ve7sar.net/beacons/6m-beacon) on [50.070 MHz](https://coolcode.ca/spectrum-explorer/?mhz=50.07#lookup). The browser synthesizes the selected call or prefix using a local 600 Hz oscillator. The player follows [International Morse code](https://www.itu.int/rec/R-REC-M.1677-1-200910-I/en) with a dot lasting 1,200 ms divided by the selected words per minute (PARIS convention). It starts only after a click, stops on a new selection and never transmits a signal. Select Special events to filter by an inclusive date. Conflicting published dates stay visible with a warning and are excluded from date filtering. The events shortcut uses the source check date. The Search button records the filters in the page URL.

For the 145.800 MHz example, [ARISS lists a direct voice downlink](https://www.ariss.org/contact-the-iss.html). The link opens the high-pass view in radio mode for Surrey, BC. Check the [current station status](https://www.ariss.org/current-status-of-iss-stations.html) for modes and interruptions. The HF example leads to a one-hour historical storm comparison. Neither example predicts actual reception.

Edit the source URLs and example in `feature.json`. Run `python3 scripts/refresh_feature.py` to rebuild the saved collection, then run the normal project tests and build. Source dates and field definitions appear beside the results.

The [provincial assignment totals](https://coolcode.ca/spectrum-explorer/amateur-call-signs/provincial-counts/) use the province on an individual or sponsored club assignment. The separate special-event list is excluded. Unknown province codes stay in the unassigned-geography row. Totals describe call signs in a snapshot, not individuals or dates of licensing. Configure labels with `provinceLabels` in `feature.json`; rebuild with `python3 scripts/refresh_feature.py` and `python3 scripts/build.py`. The temporary official archive is removed when collection ends.

## Canadian over-the-air television

[Find operating transmitters](https://coolcode.ca/spectrum-explorer/tv-transmitters/) using any receiving coordinates, a radius between 1 and 500 km and a digital/analog filter. The service city is the ISED label. Results use transmitter coordinates, physical RF channel and initial great-circle bearing from true north. The browser never sends the receiving point or requests location permission. Terrain, signal strength, weather and virtual channel numbers are outside this dataset.

`scripts/television.py` reads `tvstatio.dbf` from [ISED’s broadcasting ZIP and manual](https://ised-isde.canada.ca/site/spectrum-management-system/en/broadcasting-services/download-broadcasting-data-files). Include Canadian province or territory codes, OP (regular operation) and RF channels 2–69. `ERPATA` identifies analog (0) and digital (1). Convert DMS longitude west to signed decimal degrees. Auxiliary, proposed, allotted, non-TV and foreign records are excluded, and unlocated eligible rows are counted separately. The DBF archive member date and the successful retrieval time have different meanings.

Refresh with `python3 scripts/television.py` or supply `--archive /path/to/baserad.zip` to reproduce a dated edition. The existing monthly Pages collection runs this step and retains tested records. Build offline with `python3 scripts/build.py`, run the documented test suite and publish through the existing Pages workflow. Edit `EXAMPLES` to change the starting points.

[Channel Compass](https://coolcode.ca/spectrum-explorer/channel-compass/) reads the complete digital subset of the same locally saved station file and shares the table’s distance and true-bearing calculation. Halifax and Vancouver begin with a 90 km radius. A custom receiving point supports a 1–500 km radius. Select a station and drag or tap the dial, use the native heading slider or choose “Aim at station.” Coincident coordinates have no defined compass bearing. The build regenerates the two dated examples with each edition.


## What did carriers pay for 3500 MHz spectrum?

The opening chart compares each bidder’s national final price (base plus assignment) and newly awarded 10 MHz blocks. A block counts once per service area. Existing holdings are excluded from the new-block count. Different territories and populations make blocks unequal in value. Exact dollars appear beside the bars. The initial Bell and Vidéotron comparison is rendered by scripts/build.py from the same validated results.json used for the map. To change the featured pair, review its totals, introductory copy, homepage link and test expectations, then rebuild and run the browser checks. The two dropdowns work locally and independently of the map filters.


[Explore the 2021 auction by service area](https://coolcode.ca/spectrum-explorer/3500-mhz-auction/). This fixed historical edition is independent of monthly site imports. No new service, visitor data collection or scheduled job is required. The offline build validates the edition and generates a readable national table, including links that open the map for each bidder. Browser selections appear in shareable URLs. The map uses simplified ISED Tier 4 geometry for orientation. Some details are lost at small scales. A related IX Ledger link follows an example network associated with a carrier, without implying that the ASN itself held a licence.

Use the three ISED downloads linked under Sources on the page. Save the final workbook as `results.xlsx`, the English bidding ZIP as `bids.zip` and the service areas KML ZIP as `areas.zip` in a temporary directory. Run `python scripts/import_auction.py /path/to/downloads --check` to reproduce the saved edition. The importer checks the reviewed SHA-256 hashes. If ISED revises a file, inspect the changed source and any terms or totals before updating its fingerprint, page dates, examples and tests. Run the same command without `--check` to replace the derived JSON, then use the usual build and test commands.

The workbook’s area grid labels each of 20 blocks once. The separate details sheet repeats a transitioned Comcentric entry for Kincardine, so the importer uses the grid and reconciles it against every bidder’s national counts and the assigned block letters. ISED’s nine unallocated blocks are excluded from awards. The allocation file includes transitioned blocks in its count. Its base prices sum to CAD 8,831,029,798. The assignment results supply the actual assignment price field, distinct from bid amount. They add 80,533,745 nationally. Fifty-one positive charges cover multiple areas. We expose each group and suppress a complete local price when that extra cost cannot be isolated. CSV rows repeat group context for each member area. Count each group ID once when summing assignment charges.

## Annual mobile spectrum fees

[Compare the same licence across groups](https://coolcode.ca/spectrum-explorer/annual-spectrum-fees/). The examples use the ISED SPB-004-25 fee order, CPC-2-1-32 calculation guide and annual fee table linked on the page, reviewed 6 December 2026. These are fictional whole-MHz, full-year scenarios for one affiliated group. Inputs stay in the browser. Neither transmitter counts nor auction payments determine a group's eligible holdings.

This is a dated reference. Each autumn check the linked ISED schedules, scope and precision. Add verified rates in hundred-millionths of a dollar and the per-licence minimum to web/annual-spectrum-fees/model.mjs. Update the year selector, review date, catalogue and tests together. The calculator selects the published licensing year in Toronto time each April and flags expired coverage after the last reviewed year. The monthly transmitter importer does not change these rates.
