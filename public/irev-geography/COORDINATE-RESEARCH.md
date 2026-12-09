# External coordinate verification — 28 September 2026

## Outcome

Ten Bagega polling-unit coordinates were replaced with coordinates returned by the live INEC locator for the same official unit code and name. Original CSV values are retained in each record. The dashboard shows source, date, coordinates and displacement. These are INEC-sourced updates, not a claim of on-the-ground verification or certified 2023 coordinates.

All 176,846 CSV records received a national comparison against one public coordinate dataset. Individual live-INEC checks covered **55 units**: all 22 in Bagega, 13 in Ilode II and 20 in Panisau. This is not a claim that all Nigerian units have been independently verified in Google Maps or INEC.

## Sources checked

| Source | What was checked | Finding / limitation |
|---|---|---|
| [INEC live polling-unit locator](https://cvr.inecnigeria.org/pu) | Official state/LGA/ward lists and directions for 55 exact units | 46 numeric coordinates; nine Panisau records produced Google place-name searches, not coordinates. Of the numeric results, 36 were within 100 m of the CSV; ten differed by more than 100 m and were updated. |
| [Edonkast supplied view](https://app.edonkast.com/?type=fc72d181-9bc0-4df8-acf3-c2e25f331744&year=2023&state=19&lga=405&ward=4637) | Panisau, Ungogo, Kano; 20 unit codes and Gera I drill-down | Map/results UI inspected. No numeric-coordinate export was exposed in the inspected screens. A displayed marker or basemap is not independent evidence of an exact polling station. No coordinates were copied from private application internals. |
| [Google Maps, Ooni Girls' High School](https://www.google.com/maps/place/ooni+Girls'+High+School/@7.470501,4.5749393,17z/) | Named school on Oke-Ogbo Road, Ile-Ife | School marker at 7.470501, 4.5749393, about 83 m from the CSV. Both points lie outside the selected GRID3 Ilode II polygon. This is landmark evidence, not precise evidence of the polling table's location. |
| [OpenStreetMap, Tungar Daji](https://www.openstreetmap.org/node/3503564503) | Village feature sourced from eHealth Africa | Village at 11.9048636, 6.0931374. A village point cannot replace an exact school polling-unit coordinate. |
| [OpenStreetMap, Duza](https://www.openstreetmap.org/node/5836545362) | Village feature sourced from an MSF survey | Village at 11.9014704, 6.0781240, consistent with the general vicinity of INEC's Duza primary-school coordinate. Not an exact school fix. |
| [Public INEC-derived coordinate dataset](https://github.com/mykeels/inec-polling-units) | Countrywide unique normalized state/LGA/ward/unit-name matching | Useful for candidate generation but includes coordinates outside Nigeria and widely repeated coordinates. It is not a verified replacement dataset; possible Google-derived provenance means agreement may not be independent. |
| [INEC EFLOC](https://efloc.inecnigeria.org) | Direct access attempted | Unavailable during this check. No EFLOC data was obtained. |

INEC's public hierarchy uses internal portal IDs that differ from electoral codes. These were resolved through the live dropdown data, not assumed equal. Coordinate evidence was the numeric destination returned by INEC's “Get Directions” action. Google merely displays that destination; such a redirect does not independently validate INEC's point.

## Applied updates

All ten are in Bagega, Anka, Zamfara. Their official coordinates lie within the mapped Bagega ward. Values below are latitude, longitude. IDs identify the same unit in the live INEC hierarchy.

| Unit ID | Name | New latitude | New longitude | Approximate shift |
|---|---|---:|---:|---:|
| 36-01-01-003 | TUBUKI/GARKA | 11.8552 | 6.0262 | 3.10 km |
| 36-01-01-004 | MALLAMAWA/PRI. SCH. | 11.8693 | 6.0294 | 2.55 km |
| 36-01-01-005 | KAWAYE I /MAKARANTA | 11.8231 | 6.0336 | 6.24 km |
| 36-01-01-006 | KAWAYE II/KANWURI | 11.8199 | 6.0316 | 6.36 km |
| 36-01-01-007 | DAWON -JIYA/KANWURI | 11.8194 | 6.1122 | 13.31 km |
| 36-01-01-008 | DUZA/PRI. SCH | 11.8993 | 6.0793 | 9.11 km |
| 36-01-01-009 | DANGAZAU/PRI. SCH | 11.9129 | 6.0325 | 5.84 km |
| 36-01-01-011 | ZAMFARAWA/PRI. SCHOOL | 11.9553 | 5.93 | 12.27 km |
| 36-01-01-012 | KASUMKA/PRI. SCHOOL | 11.8961 | 5.9119 | 10.32 km |
| 36-01-01-013 | MAKAKARI/PRI. SCHOOL | 11.9232 | 5.8998 | 12.58 km |

Differences up to 100 m were retained as consistent, not identical or physically verified: rounded coordinates, entrances and positions within premises can differ. The exact displacement appears in each checked unit's details. This threshold does not establish correctness. Only numeric official-code matches with a substantial difference and a matching ward containment check were applied. No third-party candidates, school centroids or village centroids were applied.

## Why amber records remain

The two Ilode II amber records, 29-13-03-006 and 29-13-03-010, agree with INEC's locator within rounding. The three Bagega amber records, 36-01-01-019, 36-01-01-021 and 36-01-01-022, exactly match INEC's numeric destinations. INEC also assigns those records to their stated wards. Moving them inside GRID3 would contradict the available official point records without proving where the physical stations are.

For Ooni Girls' High School, [INEC's historical Osun directory](https://inecnigeria.org/wp-content/uploads/2019/02/PU_Directory_Revised_January_2015_Osun.pdf) also assigns the unit to Ilode II. The live locator returns 7.4704, 4.5757; Google’s landmark differs by about 83 m. This supports separating electoral assignment from operational polygon membership. It does not certify either polygon or point.

Tungar Daji has conflicting evidence: INEC's exact unit point agrees with the CSV, but OSM's village is considerably farther north. The school needs authoritative correction or field evidence; a village label cannot substitute for the station.

## National comparison

Exact normalized names were required within the same state, LGA and ward; ambiguous records were not joined. Great-circle distances were computed from the candidate and supplied coordinates.

| Comparison result | CSV records |
|---|---:|
| No unique external name match | 22,765 |
| Matched external record lacks numeric coordinates | 48,750 |
| External coordinate outside broad Nigeria extent | 1,333 |
| Valid external coordinate within 25 m | 5,862 |
| Valid external coordinate more than 25 m away, or current coordinate absent | 98,136 |
| Total | 176,846 |

Among unresolved records, 3,674 external candidates fall in the assigned polygon and differ from the CSV. Of those, 2,397 share their candidate coordinate with another unresolved record, further weakening any assumption of precise station-level geocoding. The separate review CSV labels every candidate **unverified—not applied**. A candidate being inside a polygon is not enough to accept it.

## Remaining work and evidence required

Nationwide ground-truth validation remains unfinished. A complete correction programme needs a bulk authoritative coordinate extract keyed by full polling-unit code, source dates, and a reconciliation process for electoral versus operational ward boundaries. Exact school/building evidence or geotagged field verification is needed where official coordinates conflict with local maps. Edonkast data could be compared if an authorised numeric export/API and its provenance are available. No outreach, submissions or source-map edits were made.

Machine-readable applied changes and individual checks: `dist/location-source-audit.json`. All current/default pins still pass the spatial audit; all source CSV coordinate values are retained as current or original values. Election results remain separate and unavailable where not supplied.
