# Spectrum Explorer

[Spectrum Explorer](https://coolcode.ca/spectrum-explorer/) · [CoolCode](https://coolcode.ca/)

Look up a Canadian frequency band and compare published transmitter records by province and territory.

<!-- coolcode:guide -->
Tap the full spectrum or drag across a range to zoom. The slider steps through even the narrowest allocations. Open a band to compare neighbouring services, then select a region to see how that band ranks there. Try 3,550 MHz to compare terrestrial licence records across its entire allocation band. At 100 MHz, even a count of zero is compatible with FM reception. The map covers one published licence file. Turn Channel Compass toward an operating digital TV station from Halifax, Vancouver or your own coordinates. Compare the physical RF channel, distance and true bearing with your chosen antenna heading. The transmitter table also includes analog assignments. Your coordinates stay in the browser. Use the allocation search and provincial licence counts for other spectrum questions.
<!-- /coolcode:guide -->

## Interactive spectrum and allocation directory

The overview spans the full published table, currently zero up to but excluding 300 GHz. Both chart scales are linear and change units with the displayed span. The slider moves by allocation index so narrow bands remain selectable. Drag either strip to zoom, tap to select, or enter an exact frequency. The lower view starts around the selected band. The markers indicate the chosen frequency and band. A width on this chart measures frequency span.

Service rows use case-insensitive wording matches defined in `web/model.mjs`. They overlap and include secondary uses and mentions in exceptions. Read the full wording and official footnotes before interpreting an allocation. The green row indicates at least one terrestrial licence record somewhere in the band. A shaded interval cannot establish transmission at a particular frequency.

The [band directory](https://coolcode.ca/spectrum-explorer/bands/) links each allocation to its neighbours and all 13 regions. For example, open [3,500–3,650 MHz](https://coolcode.ca/spectrum-explorer/bands/3500000-khz/) and follow British Columbia to its regional ranking. Band share uses the national total for that band. Regional share uses all rows for that region. The published extract here contains aggregate counts only. Select **View records** beside a nonzero count to open individual records in [Spectrum Atlas](https://coolcode.ca/spectrumatlas/?province=BC&lowKHz=3500000&highKHz=3650000). The interactive map also offers this lookup for regions with zero records. Only the public province code and band limits in kHz pass to Atlas. Its own dated terrestrial extract is filtered by transmit centre, including the lower edge and excluding the upper. Check the dates and inclusion rules on both sites if counts differ.

The existing monthly import supplies the chart and all pages. Edit service patterns in `web/model.mjs`, chart examples in `web/index.html`, and directory rendering in `scripts/allocation_pages.py`. Run the development commands below and `python tests/browser_smoke.py` with the Playwright test dependencies and Chromium installed. Push to main for Pages publication. The offline build regenerates the directory and child sitemap. Band URLs encode the lower edge in kHz with a decimal point written as `p`.

## Allocation and licence records

A frequency lookup returns the national allocation containing the entered frequency in kHz, MHz or GHz. Search the official service wording, including secondary services, or move to an adjacent band. A keyboard-accessible map lets you select a province and compare record counts geographically. Its public-domain Natural Earth 1:50m outlines use a Lambert conformal conic projection. Run `python scripts/map_regions.py` to regenerate them. [Boundary source and terms](https://www.naturalearthdata.com/about/terms-of-use/).

The examples above the controls select a frequency and clear the filters. The checkbox limits browsing to bands with published rows. Use “Link to this frequency” to reopen a result in MHz. Unit conversion shifts decimal positions before rounding so shared boundaries such as 4.063 MHz select the same band in every unit.

The regional table ranks all ten provinces and three territories by published transmitter rows or distinct coordinate pairs. Follow [Spectrum Atlas](https://coolcode.ca/spectrumatlas/) to inspect the individual mapped records.

The allocation card shows the free-space wavelength calculated for the selected frequency. At 52 MHz, 299,792,458 metres per second divided by 52,000,000 hertz gives 5.77 metres after rounding. The card links to ISED’s source allocation table and the SI definition of the speed of light.

To share a frequency, add `?mhz=` and its value in megahertz to the tool address. For example, [open 52 MHz](https://coolcode.ca/spectrum-explorer/?mhz=52) to see the 50–54 MHz amateur allocation. A missing, invalid or out-of-range frequency opens the usual 3,550 MHz lookup.

The 2026 allocation table has 535 consecutive ranges. The November 3, 2026 terrestrial site extract contributes 2,108,492 rows with a usable TX centre frequency and recognized province or territory. At 3,550 MHz the table allocates 3,500–3,650 MHz to fixed and mobile services with a stated aeronautical exception. For the entire band, the initial edition counts 23,888 BC records at 1,221 distinct coordinate pairs and 3,734 Nova Scotia records at 384 pairs. The application shows the current edition for both sources.

Rows are placed by TX centre, including each band’s lower bound and excluding its upper. One site may publish multiple rows for technology, sector or frequency. Coordinate pairs are counted once within each province and band using the published positions. Missing or implausible coordinates do not contribute to that count. The Canadian allocation table covers services beyond this specific terrestrial licence file. A zero is a count in this extract. Spectrum utilization, interference, radio coverage and actual operation require different measurements. Consult ISED’s footnotes and authorization conditions for the specific service.

## Sources and updates

[Canadian Table of Frequency Allocations](https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/spectrum-allocation/canadian-table-frequency-allocations-sf10759) · [ISED terrestrial licence site file and field definitions](https://ised-isde.canada.ca/site/spectrum-management-system/en/spectrum-management-system-data/download-sms-data). Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

The monthly import discovers ISED’s published allocation JSON and streams its terrestrial ZIP. Only aggregate counts reach the browser. The status file records malformed and unclassifiable row totals. To reuse a downloaded source archive, pass `--sites /path/to/Site_Data_Extract_FX.zip` to the importer.

## Development

Run `python scripts/refresh.py` to retrieve public data, `node --test tests/*.test.mjs` and `python -m unittest discover -s tests` to test, and `python scripts/build.py` to build offline. Serve `dist/` over HTTP. GitHub Actions exercises the main user interaction on Chromium before publishing to Pages. A scheduled import that fails validation does not replace the published edition.

<!-- schedule-reliability -->
## Schedule reliability

Public GitHub repositories can have scheduled workflows disabled after 60 days of inactivity. A separate weekly [schedule guard](.github/workflows/schedule-guard.yml) calls GitHub's enable-workflow API for an explicit list of refresh workflows and itself. It can restore workflows disabled for inactivity, preserves manually disabled workflows, and runs independently of collection failures.

This is an interim mitigation, not a scheduling guarantee: GitHub does not document active-workflow renewal as a permanent exemption, and scheduled runs can be delayed or dropped. A scheduler on our own Linux server is the planned independent trigger. The guard does not collect data, create dummy commits, or change source/check timestamps; successful collection and published data freshness still need monitoring.
<!-- /schedule-reliability -->

## Canadian amateur radio clubs and special-event call signs

Look up sponsored club call signs by city or province and special-event call signs by event or date. [Open the collection](https://coolcode.ca/spectrum-explorer/amateur-call-signs/).

Edit the source URLs and example in `feature.json`. Run `python3 scripts/refresh_feature.py` to rebuild the saved collection, then run the normal project tests and build. Source dates and field definitions appear beside the results.

The [provincial assignment totals](https://coolcode.ca/spectrum-explorer/amateur-call-signs/provincial-counts/) use the province on an individual or sponsored club assignment. The separate special-event list is excluded. Unknown province codes stay in the unassigned-geography row. Totals describe call signs in a snapshot, not individuals or dates of licensing. Configure labels with `provinceLabels` in `feature.json`; rebuild with `python3 scripts/refresh_feature.py` and `python3 scripts/build.py`. The temporary official archive is removed when collection ends.

## Canadian over-the-air television

[Find operating transmitters](https://coolcode.ca/spectrum-explorer/tv-transmitters/) using any receiving coordinates, a radius between 1 and 500 km and a digital/analog filter. The service city is the ISED label. Results use transmitter coordinates, physical RF channel and initial great-circle bearing from true north. The browser never sends the receiving point or requests location permission. Terrain, signal strength, weather and virtual channel numbers are outside this dataset.

`scripts/television.py` reads `tvstatio.dbf` from [ISED’s broadcasting ZIP and manual](https://ised-isde.canada.ca/site/spectrum-management-system/en/broadcasting-services/download-broadcasting-data-files). Include Canadian province or territory codes, OP (regular operation) and RF channels 2–69. `ERPATA` identifies analog (0) and digital (1). Convert DMS longitude west to signed decimal degrees. Auxiliary, proposed, allotted, non-TV and foreign records are excluded, and unlocated eligible rows are counted separately. The DBF archive member date and the successful retrieval time have different meanings.

Refresh with `python3 scripts/television.py` or supply `--archive /path/to/baserad.zip` to reproduce a dated edition. The existing monthly Pages collection runs this step and retains tested records. Build offline with `python3 scripts/build.py`, run the documented test suite and publish through the existing Pages workflow. Edit `EXAMPLES` to change the starting points.

[Channel Compass](https://coolcode.ca/spectrum-explorer/channel-compass/) reads the complete digital subset of the same locally saved station file and shares the table’s distance and true-bearing calculation. Halifax and Vancouver begin with a 90 km radius. A custom receiving point supports a 1–500 km radius. Select a station and drag or tap the dial, use the native heading slider or choose “Aim at station.” Coincident coordinates have no defined compass bearing. The build regenerates the two dated examples with each edition.
