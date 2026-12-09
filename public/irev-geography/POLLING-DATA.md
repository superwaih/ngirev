# Polling-unit coordinate audit — 28 September 2026

**Subsequent external-source update:** ten Bagega coordinates have now been replaced with live INEC locator values, with original CSV values preserved. The containment counts below remain unchanged. See `COORDINATE-RESEARCH.md` and `dist/location-source-audit.json` for the 55 individual checks and correction log. Statements below about unchanged coordinates describe the initial containment audit, before those source-backed replacements.

The supplied CSV contains 176,846 unique polling-unit IDs across 8,809 electoral ward IDs and 774 LGA files. Registered voters are not election vote totals. No coordinates have been moved, snapped, replaced with centroids or reassigned to another electoral ward.

Exact normalized names are matched within the same state and LGA. Roman numerals I–X are normalized. When no primary-name match exists, unique alternate names explicitly supplied by GRID3 v3.0 are used. Ambiguous and unmatched names remain unresolved. There is no fuzzy or nearest-ward reassignment. 2,095 electoral ward IDs remain unmatched, down from 4,065 before the update.

| Status | Units | Default map |
|---|---:|---|
| Inside the matched mapped ward | 100,479 | Green pin |
| Outside the assigned ward polygon | 26,659 | Hidden; retained in list |
| Edge differs between full v3.0 and display polygon | 13 | Hidden; retained in list |
| Usable coordinate but no matched ward polygon | 46,908 | Hidden; retained in list |
| Missing, malformed or outside broad Nigeria extent | 2,787 | No pin; retained in list |

All valid coordinates are preserved exactly from the CSV, reversing latitude/longitude for MapLibre only. Extent screening uses longitude 2–15 and latitude 4–14.5, not a claim of geographic accuracy. Containment includes multipart polygons and holes. v3.0 pins must lie within both the full source polygon and simplified displayed polygon to appear green. v1.0 checks use the retained legacy coverage. Coordinates in other polygons are reported for review but never used to change electoral membership.

The review checkbox optionally displays unresolved original coordinates as amber pins, which can be outside the selected ward. All records remain in the dropdown and searchable Table view. Containment is not independent field verification of the polling station.

## Ilode II, Ife East, Osun

11 of 13 reported unit coordinates fall inside v3.0 Ilode II. These two CSV coordinates instead fall in mapped **Okerewe I**:

| Polling-unit ID | Name | Reported latitude | Reported longitude |
|---|---|---:|---:|
| 29-13-03-006 | OONI GIRLS' HIGH SCHOOL, OKE-OGBO | 7.47042326722292 | 4.57568492623976 |
| 29-13-03-010 | O/S PLAYING FIELD ON OLORUNSOGO LINE 2 BESIDE STATE HOSPITAL OKE OGBO AREA | 7.463968411 | 4.57951013 |

Correct physical coordinates or electoral assignment cannot be established from containment alone. These require an authoritative electoral crosswalk, verified location evidence or corrected source coordinates.

Validation: all original coordinates compared against the CSV; every green pin checked against its displayed polygon; all 176,846 records, per-ward counts and unique IDs checked; default/review visibility, missing coordinates, rapid navigation, map-style reloads and Ilode II regressions tested. Source attribution and version coverage are in BOUNDARIES-LICENSE.md.
