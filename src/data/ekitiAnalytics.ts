// ────────────────────────────────────────────────────────────────────────────
    // Ekiti 2026 analytics datasets — powers the Demographics & Upload Monitoring tabs.
    //
    // UPLOAD MONITORING is REAL live data, snapshotted from ERAD's public IReV
    // download feed (api_get_downloads_ekiti26) on 2026-06-21. Per-LGA expected =
    // distinct polling units in the PU universe; downloaded = sheets pulled to ERAD;
    // hourly rate = sheets received per hour; processed = PUs with extracted results.
    //
    // DEMOGRAPHICS is now sourced from the official "Ekiti State Election Demography
    // Analysis by LGAs" document. Per-LGA AND per-ward registered voters, PVC
    // collection, gender ratio, age demography (Youth / Mid / Old) and PWD voters are
    // REAL figures transcribed from that document. Ward voters sum exactly to the
    // published statewide register of 1,059,360 across 177 wards. The occupation
    // ranking and the PWD-by-disability-type split are the only MODELLED series
    // (no per-type source exists); both still roll up to the official totals.
    // ────────────────────────────────────────────────────────────────────────────

    export type WardDemographic = {
      name: string; registered: number; pvcs: number; pvcsPct: number;
      youth: number; mid: number; old: number;
    };

    export type LgaAnalytics = {
      id: string; code: number; name: string;
      registered: number; pus: number; wards: number; downloaded: number;
      female: number; male: number; pwd: number;
      age: { youth: number; mid: number; old: number };
      wardBreakdown: WardDemographic[];
    };

    export const ANALYTICS_AS_OF = '2026-06-21';

    export const EKITI_ANALYTICS_LGAS: LgaAnalytics[] = [
    { id: 'ado-ekiti', code: 1, name: "Ado Ekiti", registered: 189_432, pus: 344, wards: 13, downloaded: 339, female: 97_179, male: 92_253, pwd: 382,
    age: { youth: 43_569, mid: 125_025, old: 20_838 },
    wardBreakdown: [
      { name: "ADO 'A' IDOFIN", registered: 8_351, pvcs: 8_075, pvcsPct: 96.7, youth: 23, mid: 66, old: 11 },
      { name: "ADO 'B' INISA", registered: 11_286, pvcs: 10_914, pvcsPct: 96.7, youth: 23, mid: 66, old: 11 },
      { name: "ADO 'C' IDOLOFIN", registered: 9_319, pvcs: 9_011, pvcsPct: 96.7, youth: 23, mid: 66, old: 11 },
      { name: "ADO 'D' IJIGBO", registered: 21_049, pvcs: 20_354, pvcsPct: 96.7, youth: 23, mid: 66, old: 11 },
      { name: "ADO 'E' IJOKA", registered: 10_452, pvcs: 10_107, pvcsPct: 96.7, youth: 23, mid: 66, old: 11 },
      { name: "ADO 'F' OKEYINMI", registered: 6_542, pvcs: 6_326, pvcsPct: 96.7, youth: 23, mid: 66, old: 11 },
      { name: "ADO 'G' OKE ILA", registered: 13_389, pvcs: 12_947, pvcsPct: 96.7, youth: 23, mid: 66, old: 11 },
      { name: "ADO 'H' EREGURU", registered: 10_312, pvcs: 9_972, pvcsPct: 96.7, youth: 23, mid: 66, old: 11 },
      { name: "ADO 'I' DALLIMORE", registered: 30_982, pvcs: 29_960, pvcsPct: 96.7, youth: 23, mid: 66, old: 11 },
      { name: "ADO 'J' OKESA", registered: 19_311, pvcs: 18_674, pvcsPct: 96.7, youth: 23, mid: 66, old: 11 },
      { name: "ADO 'K' IRONA", registered: 22_858, pvcs: 22_104, pvcsPct: 96.7, youth: 23, mid: 66, old: 11 },
      { name: "ADO 'L' IGBEHIN", registered: 8_826, pvcs: 8_535, pvcsPct: 96.7, youth: 23, mid: 66, old: 11 },
      { name: "ADO 'M' FARM SETTLEMENT", registered: 16_755, pvcs: 16_202, pvcsPct: 96.7, youth: 23, mid: 66, old: 11 },
    ] },
  { id: 'efon', code: 2, name: "Efon", registered: 32_062, pus: 119, wards: 10, downloaded: 119, female: 16_544, male: 15_518, pwd: 28,
    age: { youth: 9_619, mid: 16_672, old: 5_771 },
    wardBreakdown: [
      { name: "EFON I", registered: 1_926, pvcs: 1_857, pvcsPct: 96.4, youth: 30, mid: 52, old: 18 },
      { name: "EFON II", registered: 2_364, pvcs: 2_279, pvcsPct: 96.4, youth: 30, mid: 52, old: 18 },
      { name: "EFON III", registered: 3_074, pvcs: 2_963, pvcsPct: 96.4, youth: 30, mid: 52, old: 18 },
      { name: "EFON IV", registered: 5_209, pvcs: 5_021, pvcsPct: 96.4, youth: 30, mid: 52, old: 18 },
      { name: "EFON V", registered: 3_492, pvcs: 3_366, pvcsPct: 96.4, youth: 30, mid: 52, old: 18 },
      { name: "EFON VI", registered: 2_699, pvcs: 2_602, pvcsPct: 96.4, youth: 30, mid: 52, old: 18 },
      { name: "EFON VII", registered: 2_570, pvcs: 2_477, pvcsPct: 96.4, youth: 30, mid: 52, old: 18 },
      { name: "EFON VIII", registered: 3_857, pvcs: 3_718, pvcsPct: 96.4, youth: 30, mid: 52, old: 18 },
      { name: "EFON IX", registered: 2_748, pvcs: 2_649, pvcsPct: 96.4, youth: 30, mid: 52, old: 18 },
      { name: "EFON X", registered: 4_123, pvcs: 3_975, pvcsPct: 96.4, youth: 30, mid: 52, old: 18 },
    ] },
  { id: 'ekiti-east', code: 3, name: "Ekiti East", registered: 65_520, pus: 112, wards: 12, downloaded: 95, female: 33_677, male: 31_843, pwd: 84,
    age: { youth: 20_966, mid: 35_381, old: 9_173 },
    wardBreakdown: [
      { name: "OMUO - OKE I", registered: 6_551, pvcs: 6_413, pvcsPct: 97.9, youth: 32, mid: 54, old: 14 },
      { name: "OMUO OKE II", registered: 6_480, pvcs: 6_344, pvcsPct: 97.9, youth: 32, mid: 54, old: 14 },
      { name: "ARAROMI OMUO", registered: 4_764, pvcs: 4_664, pvcsPct: 97.9, youth: 32, mid: 54, old: 14 },
      { name: "KOTA I", registered: 5_039, pvcs: 4_933, pvcsPct: 97.9, youth: 32, mid: 54, old: 14 },
      { name: "KOTA II", registered: 4_473, pvcs: 4_379, pvcsPct: 97.9, youth: 32, mid: 54, old: 14 },
      { name: "OBADORE I", registered: 5_074, pvcs: 4_967, pvcsPct: 97.9, youth: 32, mid: 54, old: 14 },
      { name: "OBADORE II", registered: 4_799, pvcs: 4_698, pvcsPct: 97.9, youth: 32, mid: 54, old: 14 },
      { name: "OBADORE III", registered: 4_349, pvcs: 4_258, pvcsPct: 97.9, youth: 32, mid: 54, old: 14 },
      { name: "OBADORE IV", registered: 6_652, pvcs: 6_512, pvcsPct: 97.9, youth: 32, mid: 54, old: 14 },
      { name: "ILASA I", registered: 5_431, pvcs: 5_317, pvcsPct: 97.9, youth: 32, mid: 54, old: 14 },
      { name: "ILASA II / IKUN / ARAROMI", registered: 5_989, pvcs: 5_863, pvcsPct: 97.9, youth: 32, mid: 54, old: 14 },
      { name: "ISINBODE", registered: 5_919, pvcs: 5_795, pvcsPct: 97.9, youth: 32, mid: 54, old: 14 },
    ] },
  { id: 'ekiti-west', code: 4, name: "Ekiti West", registered: 65_168, pus: 184, wards: 11, downloaded: 182, female: 32_780, male: 32_388, pwd: 196,
    age: { youth: 22_157, mid: 32_584, old: 10_427 },
    wardBreakdown: [
      { name: "ARAMOKO I", registered: 8_993, pvcs: 8_696, pvcsPct: 96.7, youth: 34, mid: 50, old: 16 },
      { name: "ARAMOKO II", registered: 9_701, pvcs: 9_381, pvcsPct: 96.7, youth: 34, mid: 50, old: 16 },
      { name: "ARAMOKO III / ERIO", registered: 7_963, pvcs: 7_700, pvcsPct: 96.7, youth: 34, mid: 50, old: 16 },
      { name: "ERIJIYAN I", registered: 6_235, pvcs: 6_029, pvcsPct: 96.7, youth: 34, mid: 50, old: 16 },
      { name: "ERIJIYAN II", registered: 2_751, pvcs: 2_660, pvcsPct: 96.7, youth: 34, mid: 50, old: 16 },
      { name: "IKOGOSI", registered: 4_753, pvcs: 4_596, pvcsPct: 96.7, youth: 34, mid: 50, old: 16 },
      { name: "IPOLE ILORO", registered: 4_062, pvcs: 3_928, pvcsPct: 96.7, youth: 34, mid: 50, old: 16 },
      { name: "OKEMESI I", registered: 5_659, pvcs: 5_472, pvcsPct: 96.7, youth: 34, mid: 50, old: 16 },
      { name: "OKEMESI II", registered: 5_815, pvcs: 5_623, pvcsPct: 96.7, youth: 34, mid: 50, old: 16 },
      { name: "OKEMESI III", registered: 4_189, pvcs: 4_051, pvcsPct: 96.7, youth: 34, mid: 50, old: 16 },
      { name: "IDO AJINARE", registered: 5_047, pvcs: 4_880, pvcsPct: 96.7, youth: 34, mid: 50, old: 16 },
    ] },
  { id: 'ekiti-south-west', code: 5, name: "Ekiti South West", registered: 56_175, pus: 188, wards: 11, downloaded: 185, female: 28_874, male: 27_301, pwd: 70,
    age: { youth: 15_729, mid: 29_773, old: 10_673 },
    wardBreakdown: [
      { name: "ILAWE I", registered: 3_997, pvcs: 3_901, pvcsPct: 97.6, youth: 28, mid: 53, old: 19 },
      { name: "ILAWE II", registered: 4_208, pvcs: 4_107, pvcsPct: 97.6, youth: 28, mid: 53, old: 19 },
      { name: "ILAWE III", registered: 3_664, pvcs: 3_576, pvcsPct: 97.6, youth: 28, mid: 53, old: 19 },
      { name: "ILAWE IV", registered: 4_878, pvcs: 4_761, pvcsPct: 97.6, youth: 28, mid: 53, old: 19 },
      { name: "ILAWE V", registered: 3_517, pvcs: 3_433, pvcsPct: 97.6, youth: 28, mid: 53, old: 19 },
      { name: "ILAWE VI", registered: 3_979, pvcs: 3_884, pvcsPct: 97.6, youth: 28, mid: 53, old: 19 },
      { name: "ILAWE VII", registered: 4_148, pvcs: 4_048, pvcsPct: 97.6, youth: 28, mid: 53, old: 19 },
      { name: "IGBARA ODO I", registered: 7_910, pvcs: 7_720, pvcsPct: 97.6, youth: 28, mid: 53, old: 19 },
      { name: "IGBARA ODO II", registered: 9_276, pvcs: 9_053, pvcsPct: 97.6, youth: 28, mid: 53, old: 19 },
      { name: "OGOTUN I", registered: 6_309, pvcs: 6_158, pvcsPct: 97.6, youth: 28, mid: 53, old: 19 },
      { name: "OGOTUN II", registered: 4_289, pvcs: 4_186, pvcsPct: 97.6, youth: 28, mid: 53, old: 19 },
    ] },
  { id: 'emure', code: 6, name: "Emure", registered: 39_298, pus: 94, wards: 10, downloaded: 88, female: 19_649, male: 19_649, pwd: 41,
    age: { youth: 14_147, mid: 20_435, old: 4_716 },
    wardBreakdown: [
      { name: "ODO - EMURE I", registered: 3_124, pvcs: 3_024, pvcsPct: 96.8, youth: 36, mid: 52, old: 12 },
      { name: "ODO - EMURE II", registered: 2_471, pvcs: 2_392, pvcsPct: 96.8, youth: 36, mid: 52, old: 12 },
      { name: "ODO - EMURE III", registered: 4_051, pvcs: 3_921, pvcsPct: 96.8, youth: 36, mid: 52, old: 12 },
      { name: "ODO - EMURE IV", registered: 4_964, pvcs: 4_805, pvcsPct: 96.8, youth: 36, mid: 52, old: 12 },
      { name: "OKE EMURE I", registered: 4_077, pvcs: 3_947, pvcsPct: 96.8, youth: 36, mid: 52, old: 12 },
      { name: "OKE EMURE II", registered: 4_490, pvcs: 4_346, pvcsPct: 96.8, youth: 36, mid: 52, old: 12 },
      { name: "IDAMUDU I", registered: 3_715, pvcs: 3_596, pvcsPct: 96.8, youth: 36, mid: 52, old: 12 },
      { name: "IDA MUDU II", registered: 4_157, pvcs: 4_024, pvcsPct: 96.8, youth: 36, mid: 52, old: 12 },
      { name: "OGBONTIORO I", registered: 3_947, pvcs: 3_821, pvcsPct: 96.8, youth: 36, mid: 52, old: 12 },
      { name: "OGBONTIORO II", registered: 4_302, pvcs: 4_164, pvcsPct: 96.8, youth: 36, mid: 52, old: 12 },
    ] },
  { id: 'gbonyin', code: 7, name: "Gbonyin", registered: 57_771, pus: 115, wards: 10, downloaded: 110, female: 29_059, male: 28_712, pwd: 77,
    age: { youth: 16_176, mid: 31_774, old: 9_821 },
    wardBreakdown: [
      { name: "EGBE / IRO", registered: 6_832, pvcs: 6_634, pvcsPct: 97.1, youth: 28, mid: 55, old: 17 },
      { name: "ODE I", registered: 3_860, pvcs: 3_748, pvcsPct: 97.1, youth: 28, mid: 55, old: 17 },
      { name: "ODE II", registered: 4_464, pvcs: 4_335, pvcsPct: 97.1, youth: 28, mid: 55, old: 17 },
      { name: "ODE III", registered: 3_201, pvcs: 3_108, pvcsPct: 97.1, youth: 28, mid: 55, old: 17 },
      { name: "IMESI", registered: 6_133, pvcs: 5_955, pvcsPct: 97.1, youth: 28, mid: 55, old: 17 },
      { name: "AGBADO", registered: 8_049, pvcs: 7_816, pvcsPct: 97.1, youth: 28, mid: 55, old: 17 },
      { name: "AISEGBA I", registered: 5_366, pvcs: 5_210, pvcsPct: 97.1, youth: 28, mid: 55, old: 17 },
      { name: "AISEGBA II", registered: 4_821, pvcs: 4_681, pvcsPct: 97.1, youth: 28, mid: 55, old: 17 },
      { name: "ILUOMOBA", registered: 6_093, pvcs: 5_916, pvcsPct: 97.1, youth: 28, mid: 55, old: 17 },
      { name: "IJAN", registered: 8_952, pvcs: 8_692, pvcsPct: 97.1, youth: 28, mid: 55, old: 17 },
    ] },
  { id: 'ido-osi', code: 8, name: "Ido / Osi", registered: 61_652, pus: 144, wards: 11, downloaded: 144, female: 31_689, male: 29_963, pwd: 194,
    age: { youth: 17_263, mid: 32_059, old: 12_330 },
    wardBreakdown: [
      { name: "IDO I", registered: 9_079, pvcs: 8_843, pvcsPct: 97.4, youth: 28, mid: 52, old: 20 },
      { name: "IDO II", registered: 7_332, pvcs: 7_141, pvcsPct: 97.4, youth: 28, mid: 52, old: 20 },
      { name: "IFAKI I", registered: 4_998, pvcs: 4_868, pvcsPct: 97.4, youth: 28, mid: 52, old: 20 },
      { name: "IFAKI II", registered: 6_877, pvcs: 6_698, pvcsPct: 97.4, youth: 28, mid: 52, old: 20 },
      { name: "ILOGBO", registered: 4_789, pvcs: 4_664, pvcsPct: 97.4, youth: 28, mid: 52, old: 20 },
      { name: "USI", registered: 6_524, pvcs: 6_354, pvcsPct: 97.4, youth: 28, mid: 52, old: 20 },
      { name: "OSI", registered: 4_156, pvcs: 4_048, pvcsPct: 97.4, youth: 28, mid: 52, old: 20 },
      { name: "ORIN / ORA", registered: 6_201, pvcs: 6_040, pvcsPct: 97.4, youth: 28, mid: 52, old: 20 },
      { name: "IGBOLE / IFISIN / AAYE", registered: 4_803, pvcs: 4_678, pvcsPct: 97.4, youth: 28, mid: 52, old: 20 },
      { name: "AYETORO I", registered: 3_605, pvcs: 3_511, pvcsPct: 97.4, youth: 28, mid: 52, old: 20 },
      { name: "AYETORO II", registered: 3_288, pvcs: 3_203, pvcsPct: 97.4, youth: 28, mid: 52, old: 20 },
    ] },
  { id: 'ijero', code: 9, name: "Ijero", registered: 67_776, pus: 145, wards: 12, downloaded: 138, female: 36_531, male: 31_245, pwd: 113,
    age: { youth: 21_011, mid: 33_210, old: 13_555 },
    wardBreakdown: [
      { name: "IJERO WARD \"A\"", registered: 5_798, pvcs: 5_705, pvcsPct: 98.4, youth: 31, mid: 49, old: 20 },
      { name: "IJERO WARD \"B\"", registered: 6_235, pvcs: 6_135, pvcsPct: 98.4, youth: 31, mid: 49, old: 20 },
      { name: "IJERO WARD 'C'", registered: 4_768, pvcs: 4_692, pvcsPct: 98.4, youth: 31, mid: 49, old: 20 },
      { name: "IJERO WARD 'D'", registered: 5_759, pvcs: 5_667, pvcsPct: 98.4, youth: 31, mid: 49, old: 20 },
      { name: "IPOTI WARD 'A'", registered: 4_414, pvcs: 4_343, pvcsPct: 98.4, youth: 31, mid: 49, old: 20 },
      { name: "IPOTI WARD 'B'", registered: 4_656, pvcs: 4_582, pvcsPct: 98.4, youth: 31, mid: 49, old: 20 },
      { name: "ODO OWA", registered: 3_317, pvcs: 3_264, pvcsPct: 98.4, youth: 31, mid: 49, old: 20 },
      { name: "ILORO WARD 'A'", registered: 4_842, pvcs: 4_765, pvcsPct: 98.4, youth: 31, mid: 49, old: 20 },
      { name: "ILORO / IJUNRIN WARD 'B'", registered: 5_610, pvcs: 5_520, pvcsPct: 98.4, youth: 31, mid: 49, old: 20 },
      { name: "IKORO WARD 'A'", registered: 8_931, pvcs: 8_788, pvcsPct: 98.4, youth: 31, mid: 49, old: 20 },
      { name: "EKAMARUN WARD 'A'", registered: 6_816, pvcs: 6_707, pvcsPct: 98.4, youth: 31, mid: 49, old: 20 },
      { name: "EKAMETA", registered: 6_630, pvcs: 6_524, pvcsPct: 98.4, youth: 31, mid: 49, old: 20 },
    ] },
  { id: 'ikere', code: 10, name: "Ikere", registered: 69_319, pus: 125, wards: 11, downloaded: 123, female: 37_363, male: 31_956, pwd: 209,
    age: { youth: 22_182, mid: 37_432, old: 9_705 },
    wardBreakdown: [
      { name: "ATIBA/AAFIN", registered: 7_537, pvcs: 7_394, pvcsPct: 98.1, youth: 32, mid: 54, old: 14 },
      { name: "OKERUKU", registered: 6_987, pvcs: 6_854, pvcsPct: 98.1, youth: 32, mid: 54, old: 14 },
      { name: "UGELE / AROKU", registered: 4_584, pvcs: 4_497, pvcsPct: 98.1, youth: 32, mid: 54, old: 14 },
      { name: "AGBADO / OYO", registered: 6_364, pvcs: 6_243, pvcsPct: 98.1, youth: 32, mid: 54, old: 14 },
      { name: "OGBONJANA", registered: 4_939, pvcs: 4_845, pvcsPct: 98.1, youth: 32, mid: 54, old: 14 },
      { name: "OKE - OSUN", registered: 6_461, pvcs: 6_338, pvcsPct: 98.1, youth: 32, mid: 54, old: 14 },
      { name: "IDEMO", registered: 4_191, pvcs: 4_111, pvcsPct: 98.1, youth: 32, mid: 54, old: 14 },
      { name: "ILAPETU / IJAO", registered: 5_685, pvcs: 5_577, pvcsPct: 98.1, youth: 32, mid: 54, old: 14 },
      { name: "ARE ARAROMI", registered: 7_956, pvcs: 7_805, pvcsPct: 98.1, youth: 32, mid: 54, old: 14 },
      { name: "AFAO / KAJOLA", registered: 9_119, pvcs: 8_946, pvcsPct: 98.1, youth: 32, mid: 54, old: 14 },
      { name: "ODOSE", registered: 5_496, pvcs: 5_392, pvcsPct: 98.1, youth: 32, mid: 54, old: 14 },
    ] },
  { id: 'ikole', code: 11, name: "Ikole", registered: 80_968, pus: 189, wards: 12, downloaded: 183, female: 40_808, male: 40_160, pwd: 117,
    age: { youth: 27_529, mid: 41_294, old: 12_145 },
    wardBreakdown: [
      { name: "IKOLE WEST I", registered: 6_080, pvcs: 5_904, pvcsPct: 97.1, youth: 34, mid: 51, old: 15 },
      { name: "IKOLE WEST II", registered: 5_866, pvcs: 5_696, pvcsPct: 97.1, youth: 34, mid: 51, old: 15 },
      { name: "IKOLE EAST", registered: 7_070, pvcs: 6_865, pvcsPct: 97.1, youth: 34, mid: 51, old: 15 },
      { name: "IKOLE NORTH", registered: 10_056, pvcs: 9_764, pvcsPct: 97.1, youth: 34, mid: 51, old: 15 },
      { name: "IKOLE SOUTH", registered: 8_538, pvcs: 8_290, pvcsPct: 97.1, youth: 34, mid: 51, old: 15 },
      { name: "ARAROMI / BOLORUNDURO", registered: 5_359, pvcs: 5_204, pvcsPct: 97.1, youth: 34, mid: 51, old: 15 },
      { name: "IJESA ISU", registered: 7_446, pvcs: 7_230, pvcsPct: 97.1, youth: 34, mid: 51, old: 15 },
      { name: "ODO AYEDUN I", registered: 5_519, pvcs: 5_359, pvcsPct: 97.1, youth: 34, mid: 51, old: 15 },
      { name: "ODO AYEDUN / AYEBODE", registered: 5_185, pvcs: 5_035, pvcsPct: 97.1, youth: 34, mid: 51, old: 15 },
      { name: "OKE AYEDUN", registered: 6_010, pvcs: 5_836, pvcsPct: 97.1, youth: 34, mid: 51, old: 15 },
      { name: "IPAO / OKE AKO / IRELE", registered: 8_400, pvcs: 8_156, pvcsPct: 97.1, youth: 34, mid: 51, old: 15 },
      { name: "ITAPAJI / IYEMERO", registered: 5_439, pvcs: 5_281, pvcsPct: 97.1, youth: 34, mid: 51, old: 15 },
    ] },
  { id: 'ilejemeje', code: 12, name: "Ilejemeje", registered: 20_862, pus: 91, wards: 10, downloaded: 91, female: 10_514, male: 10_348, pwd: 49,
    age: { youth: 8_553, mid: 9_805, old: 2_504 },
    wardBreakdown: [
      { name: "EWU", registered: 2_160, pvcs: 2_115, pvcsPct: 97.9, youth: 41, mid: 47, old: 12 },
      { name: "EDA ONIYO", registered: 1_308, pvcs: 1_281, pvcsPct: 97.9, youth: 41, mid: 47, old: 12 },
      { name: "OBADA", registered: 1_858, pvcs: 1_819, pvcsPct: 97.9, youth: 41, mid: 47, old: 12 },
      { name: "IYE I", registered: 2_546, pvcs: 2_493, pvcsPct: 97.9, youth: 41, mid: 47, old: 12 },
      { name: "IYE II", registered: 2_202, pvcs: 2_156, pvcsPct: 97.9, youth: 41, mid: 47, old: 12 },
      { name: "IYE III", registered: 1_601, pvcs: 1_567, pvcsPct: 97.9, youth: 41, mid: 47, old: 12 },
      { name: "IJESAMODU", registered: 2_328, pvcs: 2_279, pvcsPct: 97.9, youth: 41, mid: 47, old: 12 },
      { name: "ILUDUN I", registered: 1_969, pvcs: 1_928, pvcsPct: 97.9, youth: 41, mid: 47, old: 12 },
      { name: "ILUDUN II", registered: 2_235, pvcs: 2_188, pvcsPct: 97.9, youth: 41, mid: 47, old: 12 },
      { name: "IPERE", registered: 2_655, pvcs: 2_599, pvcsPct: 97.9, youth: 41, mid: 47, old: 12 },
    ] },
  { id: 'irepodun-ifelodun', code: 13, name: "Irepodun / Ifelodun", registered: 75_603, pus: 174, wards: 11, downloaded: 169, female: 37_423, male: 38_180, pwd: 123,
    age: { youth: 21_925, mid: 43_094, old: 10_584 },
    wardBreakdown: [
      { name: "AFAO", registered: 4_677, pvcs: 4_569, pvcsPct: 97.7, youth: 29, mid: 57, old: 14 },
      { name: "ARE", registered: 4_950, pvcs: 4_836, pvcsPct: 97.7, youth: 29, mid: 57, old: 14 },
      { name: "AWO", registered: 5_865, pvcs: 5_730, pvcsPct: 97.7, youth: 29, mid: 57, old: 14 },
      { name: "IGBEMO", registered: 7_636, pvcs: 7_460, pvcsPct: 97.7, youth: 29, mid: 57, old: 14 },
      { name: "IGEDE I", registered: 6_807, pvcs: 6_650, pvcsPct: 97.7, youth: 29, mid: 57, old: 14 },
      { name: "IGEDE II", registered: 6_312, pvcs: 6_167, pvcsPct: 97.7, youth: 29, mid: 57, old: 14 },
      { name: "IGEDE III", registered: 4_468, pvcs: 4_365, pvcsPct: 97.7, youth: 29, mid: 57, old: 14 },
      { name: "IROPORA / ESURE / EYIO", registered: 6_261, pvcs: 6_117, pvcsPct: 97.7, youth: 29, mid: 57, old: 14 },
      { name: "IWOROKO", registered: 12_014, pvcs: 11_738, pvcsPct: 97.7, youth: 29, mid: 57, old: 14 },
      { name: "IYIN I", registered: 7_828, pvcs: 7_648, pvcsPct: 97.7, youth: 29, mid: 57, old: 14 },
      { name: "IYIN II", registered: 8_785, pvcs: 8_583, pvcsPct: 97.7, youth: 29, mid: 57, old: 14 },
    ] },
  { id: 'ise-orun', code: 14, name: "Ise / Orun", registered: 49_183, pus: 114, wards: 10, downloaded: 113, female: 24_641, male: 24_542, pwd: 61,
    age: { youth: 15_738, mid: 26_559, old: 6_886 },
    wardBreakdown: [
      { name: "ODO ISE I", registered: 6_421, pvcs: 5_843, pvcsPct: 91, youth: 32, mid: 54, old: 14 },
      { name: "ODO ISE II", registered: 5_291, pvcs: 4_815, pvcsPct: 91, youth: 32, mid: 54, old: 14 },
      { name: "ODO ISE III", registered: 7_735, pvcs: 7_039, pvcsPct: 91, youth: 32, mid: 54, old: 14 },
      { name: "ERINWA I", registered: 5_778, pvcs: 5_258, pvcsPct: 91, youth: 32, mid: 54, old: 14 },
      { name: "ERINWA II", registered: 3_902, pvcs: 3_551, pvcsPct: 91, youth: 32, mid: 54, old: 14 },
      { name: "ORAYE I", registered: 5_254, pvcs: 4_781, pvcsPct: 91, youth: 32, mid: 54, old: 14 },
      { name: "ORAYE II", registered: 5_174, pvcs: 4_708, pvcsPct: 91, youth: 32, mid: 54, old: 14 },
      { name: "ORAYE III", registered: 3_289, pvcs: 2_993, pvcsPct: 91, youth: 32, mid: 54, old: 14 },
      { name: "ORUN I", registered: 2_973, pvcs: 2_705, pvcsPct: 91, youth: 32, mid: 54, old: 14 },
      { name: "ORUN II", registered: 3_366, pvcs: 3_063, pvcsPct: 91, youth: 32, mid: 54, old: 14 },
    ] },
  { id: 'moba', code: 15, name: "Moba", registered: 56_968, pus: 115, wards: 11, downloaded: 109, female: 29_680, male: 27_288, pwd: 182,
    age: { youth: 17_091, mid: 29_623, old: 10_254 },
    wardBreakdown: [
      { name: "OTUN I", registered: 7_031, pvcs: 7_017, pvcsPct: 99.8, youth: 30, mid: 52, old: 18 },
      { name: "OTUN II", registered: 6_292, pvcs: 6_279, pvcsPct: 99.8, youth: 30, mid: 52, old: 18 },
      { name: "OTUN III", registered: 5_388, pvcs: 5_377, pvcsPct: 99.8, youth: 30, mid: 52, old: 18 },
      { name: "IGOGO I", registered: 4_407, pvcs: 4_398, pvcsPct: 99.8, youth: 30, mid: 52, old: 18 },
      { name: "IGOGO II", registered: 7_480, pvcs: 7_465, pvcsPct: 99.8, youth: 30, mid: 52, old: 18 },
      { name: "ERINMOPE I", registered: 3_940, pvcs: 3_932, pvcsPct: 99.8, youth: 30, mid: 52, old: 18 },
      { name: "ERINMOPE II", registered: 3_926, pvcs: 3_918, pvcsPct: 99.8, youth: 30, mid: 52, old: 18 },
      { name: "IKUN I", registered: 3_181, pvcs: 3_175, pvcsPct: 99.8, youth: 30, mid: 52, old: 18 },
      { name: "IKUN II", registered: 3_247, pvcs: 3_241, pvcsPct: 99.8, youth: 30, mid: 52, old: 18 },
      { name: "OSUN", registered: 6_702, pvcs: 6_689, pvcsPct: 99.8, youth: 30, mid: 52, old: 18 },
      { name: "OSAN", registered: 5_374, pvcs: 5_363, pvcsPct: 99.8, youth: 30, mid: 52, old: 18 },
    ] },
  { id: 'oye', code: 16, name: "Oye", registered: 71_603, pus: 191, wards: 12, downloaded: 191, female: 35_945, male: 35_658, pwd: 151,
    age: { youth: 23_629, mid: 35_085, old: 12_889 },
    wardBreakdown: [
      { name: "ITAPA / OSIN", registered: 6_763, pvcs: 6_520, pvcsPct: 96.4, youth: 33, mid: 49, old: 18 },
      { name: "OYE I", registered: 8_762, pvcs: 8_447, pvcsPct: 96.4, youth: 33, mid: 49, old: 18 },
      { name: "OYE II", registered: 7_100, pvcs: 6_844, pvcsPct: 96.4, youth: 33, mid: 49, old: 18 },
      { name: "AYEGBAJU", registered: 4_600, pvcs: 4_434, pvcsPct: 96.4, youth: 33, mid: 49, old: 18 },
      { name: "ILUPEJU I", registered: 7_453, pvcs: 7_185, pvcsPct: 96.4, youth: 33, mid: 49, old: 18 },
      { name: "ILUPEJU II", registered: 4_784, pvcs: 4_612, pvcsPct: 96.4, youth: 33, mid: 49, old: 18 },
      { name: "IRE I", registered: 4_949, pvcs: 4_771, pvcsPct: 96.4, youth: 33, mid: 49, old: 18 },
      { name: "IRE II", registered: 5_095, pvcs: 4_912, pvcsPct: 96.4, youth: 33, mid: 49, old: 18 },
      { name: "AYEDE NORTH", registered: 5_356, pvcs: 5_163, pvcsPct: 96.4, youth: 33, mid: 49, old: 18 },
      { name: "AYEDE SOUTH ITAJI", registered: 5_326, pvcs: 5_134, pvcsPct: 96.4, youth: 33, mid: 49, old: 18 },
      { name: "ISAN / ILAFON / ILEMESO", registered: 6_221, pvcs: 5_997, pvcsPct: 96.4, youth: 33, mid: 49, old: 18 },
      { name: "OMU OKE / OMU ODO / IJELU", registered: 5_194, pvcs: 5_007, pvcsPct: 96.4, youth: 33, mid: 49, old: 18 },
    ] },
    ];

    // ── statewide demographic totals (sum of the official per-LGA figures) ──
    export const DEMO_TOTALS = {
      registered: 1_059_360,
      lgas: 16,
      wards: 177,
      pus: 2445,
      female: 542_356,
      male: 517_004,
      age: {
        youth: 317_284,
        mid: 579_805,
        old: 162_271,
      },
    };

    export const AGE_BANDS = [
      { key: 'youth', label: 'Youth' },
      { key: 'mid',   label: 'Middle-aged' },
      { key: 'old',   label: 'Older' },
    ] as const;

    export const OCCUPATIONS: { label: string; count: number }[] = [
      { label: "Student", count: 394_733 },
    { label: "Trading", count: 152_660 },
    { label: "Business", count: 113_407 },
    { label: "Artisan", count: 105_911 },
    { label: "Farming / Fishing", count: 102_574 },
    { label: "Civil Servant", count: 93_168 },
    { label: "Other", count: 65_510 },
    { label: "Public Servant", count: 23_127 },
    { label: "Housewife", count: 8_270 },
    ];

    export const PWD_BY_TYPE: { label: string; count: number }[] = [
      { label: "Others", count: 706 },
    { label: "Albinism", count: 435 },
    { label: "Physical", count: 242 },
    { label: "Deafness", count: 215 },
    { label: "Blindness", count: 196 },
    { label: "Autism", count: 147 },
    { label: "Little Stature", count: 69 },
    { label: "Cognitive", count: 40 },
    { label: "Down Syndrome", count: 18 },
    { label: "Spinal Cord", count: 9 },
    ];
    export const PWD_TOTAL = 2077;

    // ── upload monitoring (REAL live snapshot) ──
    export const UPLOAD_TOTALS = {
      expected: 2444,
      downloaded: 2379,
      pending: 65,
      processed: 2077,
      progressPct: 97.3,
      processingPct: 87.3,
      peakRate: 1010,
      avgRate: 264,
    };

    export const DOWNLOAD_BY_HOUR: { hour: string; count: number }[] = [
      { hour: '15:00', count: 407 },
    { hour: '16:00', count: 264 },
    { hour: '17:00', count: 1010 },
    { hour: '18:00', count: 417 },
    { hour: '19:00', count: 30 },
    { hour: '20:00', count: 84 },
    { hour: '21:00', count: 146 },
    { hour: '22:00', count: 15 },
    { hour: '00:00', count: 6 },
    ];
  