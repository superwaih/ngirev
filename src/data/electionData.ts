export interface Party {
  id: string;
  name: string;
  color: string;
  bg: string;
  logo: string;
}

// Official INEC party registry — colors and logos from the INEC website
export const PARTIES: Record<string, Party> = {
  A:    { id: 'A',    name: 'Accord',                          color: '#FFBF00', bg: '#fffbeb', logo: 'https://inecnigeria.org/wp-content/uploads/2018/10/A.jpg' },
  AA:   { id: 'AA',   name: 'Action Alliance',                 color: '#0096FF', bg: '#eff6ff', logo: 'https://inecnigeria.org/wp-content/uploads/2018/10/AA.jpg' },
  ADP:  { id: 'ADP',  name: 'Action Democratic Party',         color: '#0000FF', bg: '#eff6ff', logo: 'https://inecnigeria.org/wp-content/uploads/2018/10/ADP.png' },
  APP:  { id: 'APP',  name: 'Action Peoples Party',            color: '#A52A2A', bg: '#fff7ed', logo: 'https://inecnigeria.org/wp-content/uploads/2018/10/APP.png' },
  AAC:  { id: 'AAC',  name: 'African Action Congress',         color: '#6E260E', bg: '#fff7ed', logo: 'https://inecnigeria.org/wp-content/uploads/2018/10/AAC.jpg' },
  ADC:  { id: 'ADC',  name: 'African Democratic Congress',     color: '#50C878', bg: '#f0fdf4', logo: 'https://inecnigeria.org/wp-content/uploads/2018/10/ADC.jpg' },
  APC:  { id: 'APC',  name: 'All Progressives Congress',       color: '#4169E1', bg: '#eff6ff', logo: 'https://inecnigeria.org/wp-content/uploads/2018/10/apclogo.jpg' },
  APGA: { id: 'APGA', name: 'All Progressives Grand Alliance', color: '#FFC000', bg: '#fffbeb', logo: 'https://inecnigeria.org/wp-content/uploads/2018/10/APGA.jpg' },
  APM:  { id: 'APM',  name: 'Allied Peoples Movement',         color: '#088F8F', bg: '#ecfeff', logo: 'https://inecnigeria.org/wp-content/uploads/2018/10/APM.jpg' },
  BP:   { id: 'BP',   name: 'Boot Party',                      color: '#32CD32', bg: '#f0fdf4', logo: 'https://inecnigeria.org/wp-content/uploads/2019/09/BootParty.jpg' },
  LP:   { id: 'LP',   name: 'Labour Party',                    color: '#228B22', bg: '#f0fdf4', logo: 'https://inecnigeria.org/wp-content/uploads/2018/10/LP.jpg' },
  NDC:  { id: 'NDC',  name: 'Nigeria Democratic Congress',     color: '#5b6e75', bg: '#f1f5f9', logo: 'https://www.inecnigeria.org/wp-content/uploads/NDC.jpg' },
  NDP:  { id: 'NDP',  name: 'National Democratic Party',       color: '#3d6b6b', bg: '#f0fdf4', logo: 'https://www.inecnigeria.org/wp-content/uploads/NDP-LOGO.jpg' },
  NRM:  { id: 'NRM',  name: 'National Rescue Movement',        color: '#800000', bg: '#fff1f2', logo: 'https://inecnigeria.org/wp-content/uploads/2018/10/NRM.png' },
  NNPP: { id: 'NNPP', name: 'New Nigeria Peoples Party',        color: '#DC143C', bg: '#fff1f2', logo: 'https://inecnigeria.org/wp-content/uploads/2024/06/nnpp-1.jpg' },
  PDP:  { id: 'PDP',  name: "Peoples Democratic Party",        color: '#8B0000', bg: '#fff1f2', logo: 'https://inecnigeria.org/wp-content/uploads/2018/10/PDP.jpg' },
  PRP:  { id: 'PRP',  name: 'Peoples Redemption Party',        color: '#3b1f1f', bg: '#fff1f2', logo: 'https://upload.wikimedia.org/wikipedia/en/1/1e/People%27s_Redemption_Party_flag.png' },
  SDP:  { id: 'SDP',  name: 'Social Democratic Party',         color: '#CC5500', bg: '#fff7ed', logo: 'https://inecnigeria.org/wp-content/uploads/2018/10/SDP.png' },
  YPP:  { id: 'YPP',  name: 'Young Progressive Party',         color: '#D4A017', bg: '#fffbeb', logo: 'https://inecnigeria.org/wp-content/uploads/2021/04/YPP-Logo.jpeg' },
  YP:   { id: 'YP',   name: 'Youth Party',                     color: '#023020', bg: '#f0fdf4', logo: 'https://inecnigeria.org/wp-content/uploads/2023/07/Screenshot-2023-07-12-at-4.33.10-PM.png' },
  ZLP:  { id: 'ZLP',  name: 'Zenith Labour Party',             color: '#FFA500', bg: '#fff7ed', logo: 'https://inecnigeria.org/wp-content/uploads/2018/10/ZLP.jpg' },
  Others: { id: 'Others', name: 'Other Parties',              color: '#64748b', bg: '#f1f5f9', logo: '' },
};

export interface Candidate {
  name: string;
  party: string;
  votes: number;
  pct: number;
  statesWon?: number;
}

export interface StateResult {
  state: string;
  zone: string;
  winner: string;
  totalVotes: number;
  results: Record<string, number>;
  lgas: { reported: number; total: number };
}

export interface LegislativeResult {
  totalSeats: number;
  majority: number;
  lengthOfTerm: string;
  votingSystem: string;
  lastElection: string;
  nextElection: string;
  seatsDistribution: { party: string; seats: number }[];
}

export const PRESIDENTIAL_TOTAL_VOTES = 24025940;
export const PRESIDENTIAL_CANDIDATES: Candidate[] = [
  { name: 'Bola Ahmed Tinubu',    party: 'APC',  votes: 8794726, pct: 36.61, statesWon: 12 },
  { name: 'Atiku Abubakar',       party: 'PDP',  votes: 6984520, pct: 29.07, statesWon: 12 },
  { name: 'Peter Obi',            party: 'LP',   votes: 6101533, pct: 25.40, statesWon: 12 },
  { name: 'Rabiu Kwankwaso',      party: 'NNPP', votes: 1496687, pct:  6.23, statesWon:  1 },
];

export const SENATE_2023: LegislativeResult = {
  totalSeats: 109,
  majority: 55,
  lengthOfTerm: '4 Years',
  votingSystem: 'First-Past-The-Post Voting',
  lastElection: '23-24 February 2019',
  nextElection: '25 February 2023',
  seatsDistribution: [
    { party: 'APC',  seats: 59 },
    { party: 'PDP',  seats: 36 },
    { party: 'LP',   seats: 8  },
    { party: 'NNPP', seats: 2  },
    { party: 'SDP',  seats: 2  },
    { party: 'YPP',  seats: 1  },
    { party: 'APGA', seats: 1  },
  ],
};

export const HOUSE_2023: LegislativeResult = {
  totalSeats: 360,
  majority: 181,
  lengthOfTerm: '4 Years',
  votingSystem: 'First-past-the-post voting',
  lastElection: 'February 2019',
  nextElection: 'February 2023',
  seatsDistribution: [
    { party: 'APC',  seats: 176 },
    { party: 'PDP',  seats: 119 },
    { party: 'LP',   seats: 35  },
    { party: 'NNPP', seats: 19  },
    { party: 'YPP',  seats:  5  },
    { party: 'SDP',  seats:  2  },
    { party: 'ADC',  seats:  2  },
    { party: 'APGA', seats:  2  },
  ],
};

export const GEOPOLITICAL_ZONES = [
  { id: 'NW', name: 'North West',    states: ['Sokoto', 'Kebbi', 'Zamfara', 'Katsina', 'Kano', 'Jigawa'] },
  { id: 'NE', name: 'North East',    states: ['Yobe', 'Borno', 'Adamawa', 'Gombe', 'Bauchi', 'Taraba'] },
  { id: 'NC', name: 'North Central', states: ['Niger', 'Kaduna', 'Plateau', 'FCT', 'Nasarawa', 'Kwara', 'Kogi', 'Benue'] },
  { id: 'SW', name: 'South West',    states: ['Lagos', 'Ogun', 'Oyo', 'Osun', 'Ekiti', 'Ondo'] },
  { id: 'SE', name: 'South East',    states: ['Enugu', 'Anambra', 'Imo', 'Abia', 'Ebonyi'] },
  { id: 'SS', name: 'South South',   states: ['Rivers', 'Delta', 'Edo', 'Cross River', 'Bayelsa', 'Akwa Ibom'] },
];

// Source: Stears 2023 Presidential results (https://www.stears.co/elections/2023/president/) — INEC declared figures.
export const STATE_PRESIDENTIAL_RESULTS: StateResult[] = [
  { state: 'Abia',        zone: 'SE', winner: 'LP',   totalVotes:  370037, results: { APC:   8914, PDP:  22676, LP: 327095, NNPP:   1239, Others: 10113 }, lgas: { reported: 17, total: 17 } },
  { state: 'Adamawa',     zone: 'NE', winner: 'PDP',  totalVotes:  731140, results: { APC: 182881, PDP: 417611, LP: 105648, NNPP:   8006, Others: 16994 }, lgas: { reported: 21, total: 21 } },
  { state: 'Akwa Ibom',   zone: 'SS', winner: 'PDP',  totalVotes:  555089, results: { APC: 160620, PDP: 214012, LP: 132683, NNPP:   7796, Others: 39978 }, lgas: { reported: 31, total: 31 } },
  { state: 'Anambra',     zone: 'SE', winner: 'LP',   totalVotes:  613861, results: { APC:   5111, PDP:   9036, LP: 584621, NNPP:   1967, Others: 13126 }, lgas: { reported: 21, total: 21 } },
  { state: 'Bauchi',      zone: 'NE', winner: 'PDP',  totalVotes:  853516, results: { APC: 316694, PDP: 426607, LP:  27373, NNPP:  72103, Others: 10739 }, lgas: { reported: 20, total: 20 } },
  { state: 'Bayelsa',     zone: 'SS', winner: 'PDP',  totalVotes:  165325, results: { APC:  42572, PDP:  68818, LP:  49975, NNPP:    540, Others:  3420 }, lgas: { reported:  8, total:  8 } },
  { state: 'Benue',       zone: 'NC', winner: 'APC',  totalVotes:  770075, results: { APC: 310468, PDP: 130081, LP: 308372, NNPP:   4740, Others: 16414 }, lgas: { reported: 23, total: 23 } },
  { state: 'Borno',       zone: 'NE', winner: 'APC',  totalVotes:  465287, results: { APC: 252282, PDP: 190921, LP:   7205, NNPP:   4626, Others: 10253 }, lgas: { reported: 27, total: 27 } },
  { state: 'Cross River', zone: 'SS', winner: 'LP',   totalVotes:  416968, results: { APC: 130520, PDP:  95425, LP: 179917, NNPP:   1644, Others:  9462 }, lgas: { reported: 18, total: 18 } },
  { state: 'Delta',       zone: 'SS', winner: 'LP',   totalVotes:  615341, results: { APC:  90183, PDP: 161600, LP: 341866, NNPP:   3122, Others: 18570 }, lgas: { reported: 25, total: 25 } },
  { state: 'Ebonyi',      zone: 'SE', winner: 'LP',   totalVotes:  325351, results: { APC:  42402, PDP:  13503, LP: 259738, NNPP:   1661, Others:  8047 }, lgas: { reported: 13, total: 13 } },
  { state: 'Edo',         zone: 'SS', winner: 'LP',   totalVotes:  581266, results: { APC: 144471, PDP:  89585, LP: 331163, NNPP:   2743, Others: 13304 }, lgas: { reported: 18, total: 18 } },
  { state: 'Ekiti',       zone: 'SW', winner: 'APC',  totalVotes:  308171, results: { APC: 201494, PDP:  89554, LP:  11397, NNPP:    264, Others:  5462 }, lgas: { reported: 16, total: 16 } },
  { state: 'Enugu',       zone: 'SE', winner: 'LP',   totalVotes:  456424, results: { APC:   4772, PDP:  15749, LP: 428640, NNPP:   1808, Others:  5455 }, lgas: { reported: 17, total: 17 } },
  { state: 'FCT',         zone: 'NC', winner: 'LP',   totalVotes:  460071, results: { APC:  90902, PDP:  74194, LP: 281717, NNPP:   4517, Others:  8741 }, lgas: { reported:  6, total:  6 } },
  { state: 'Gombe',       zone: 'NE', winner: 'PDP',  totalVotes:  510043, results: { APC: 146977, PDP: 319123, LP:  26160, NNPP:  10520, Others:  7263 }, lgas: { reported: 11, total: 11 } },
  { state: 'Imo',         zone: 'SE', winner: 'LP',   totalVotes:  467380, results: { APC:  66406, PDP:  30234, LP: 360495, NNPP:   1552, Others:  8693 }, lgas: { reported: 27, total: 27 } },
  { state: 'Jigawa',      zone: 'NW', winner: 'APC',  totalVotes:  920531, results: { APC: 421390, PDP: 386587, LP:   1889, NNPP:  98234, Others: 12431 }, lgas: { reported: 27, total: 27 } },
  { state: 'Kaduna',      zone: 'NC', winner: 'PDP',  totalVotes: 1360153, results: { APC: 399293, PDP: 554360, LP: 294494, NNPP:  92969, Others: 19037 }, lgas: { reported: 23, total: 23 } },
  { state: 'Kano',        zone: 'NW', winner: 'NNPP', totalVotes: 1691076, results: { APC: 506412, PDP: 131716, LP:  28513, NNPP: 997279, Others: 27156 }, lgas: { reported: 44, total: 44 } },
  { state: 'Katsina',     zone: 'NW', winner: 'PDP',  totalVotes: 1058673, results: { APC: 482283, PDP: 489045, LP:   6376, NNPP:  69386, Others: 11583 }, lgas: { reported: 34, total: 34 } },
  { state: 'Kebbi',       zone: 'NW', winner: 'PDP',  totalVotes:  559522, results: { APC: 248088, PDP: 285175, LP:  10682, NNPP:   5038, Others: 10539 }, lgas: { reported: 21, total: 21 } },
  { state: 'Kogi',        zone: 'NC', winner: 'APC',  totalVotes:  456790, results: { APC: 240751, PDP: 145104, LP:  56217, NNPP:   4238, Others: 10480 }, lgas: { reported: 21, total: 21 } },
  { state: 'Kwara',       zone: 'NC', winner: 'APC',  totalVotes:  469971, results: { APC: 263572, PDP: 136909, LP:  31166, NNPP:   3141, Others: 35183 }, lgas: { reported: 16, total: 16 } },
  { state: 'Lagos',       zone: 'SW', winner: 'LP',   totalVotes: 1271451, results: { APC: 572606, PDP:  75750, LP: 582454, NNPP:   8442, Others: 32199 }, lgas: { reported: 20, total: 20 } },
  { state: 'Nasarawa',    zone: 'NC', winner: 'LP',   totalVotes:  540566, results: { APC: 172922, PDP: 147093, LP: 191361, NNPP:  12715, Others: 16475 }, lgas: { reported: 13, total: 13 } },
  { state: 'Niger',       zone: 'NC', winner: 'APC',  totalVotes:  778668, results: { APC: 375183, PDP: 284898, LP:  80452, NNPP:  21836, Others: 16299 }, lgas: { reported: 25, total: 25 } },
  { state: 'Ogun',        zone: 'SW', winner: 'APC',  totalVotes:  580124, results: { APC: 341554, PDP: 123831, LP:  85829, NNPP:   2200, Others: 26710 }, lgas: { reported: 20, total: 20 } },
  { state: 'Ondo',        zone: 'SW', winner: 'APC',  totalVotes:  551008, results: { APC: 369924, PDP: 115463, LP:  47350, NNPP:    930, Others: 17341 }, lgas: { reported: 18, total: 18 } },
  { state: 'Osun',        zone: 'SW', winner: 'PDP',  totalVotes:  733203, results: { APC: 343945, PDP: 354366, LP:  23283, NNPP:    713, Others: 10896 }, lgas: { reported: 30, total: 30 } },
  { state: 'Oyo',         zone: 'SW', winner: 'APC',  totalVotes:  809485, results: { APC: 449884, PDP: 182977, LP:  99110, NNPP:   4095, Others: 73419 }, lgas: { reported: 33, total: 33 } },
  { state: 'Plateau',     zone: 'NC', winner: 'LP',   totalVotes: 1088170, results: { APC: 307195, PDP: 243808, LP: 466272, NNPP:   8869, Others: 62026 }, lgas: { reported: 17, total: 17 } },
  { state: 'Rivers',      zone: 'SS', winner: 'APC',  totalVotes:  523651, results: { APC: 231591, PDP:  88468, LP: 175071, NNPP:   1322, Others: 27199 }, lgas: { reported: 23, total: 23 } },
  { state: 'Sokoto',      zone: 'NW', winner: 'PDP',  totalVotes:  586875, results: { APC: 285444, PDP: 288679, LP:   6568, NNPP:   1300, Others:  4884 }, lgas: { reported: 23, total: 23 } },
  { state: 'Taraba',      zone: 'NE', winner: 'PDP',  totalVotes:  499358, results: { APC: 135165, PDP: 189017, LP: 146315, NNPP:  12818, Others: 16043 }, lgas: { reported: 16, total: 16 } },
  { state: 'Yobe',        zone: 'NE', winner: 'PDP',  totalVotes:  378397, results: { APC: 151459, PDP: 198567, LP:   2406, NNPP:  18270, Others:  7695 }, lgas: { reported: 17, total: 17 } },
  { state: 'Zamfara',     zone: 'NW', winner: 'APC',  totalVotes:  502923, results: { APC: 298396, PDP: 193978, LP:   1660, NNPP:   4044, Others:  4845 }, lgas: { reported: 14, total: 14 } },
];

// Source: Stears 2023 Governorship results (https://www.stears.co/elections/2023/governor/).
// Only the 28 states that held governorship elections in March 2023 are included.
export const GUBERNATORIAL_STATES_WON: Record<string, number> = { APC: 16, PDP: 10, LP: 1, NNPP: 1 };

export const STATE_GUBERNATORIAL_RESULTS: StateResult[] = [
  { state: 'Abia',        zone: 'SE', winner: 'LP',   totalVotes:  358541, results: { APC:  24091, PDP:  88529, LP: 175467, NNPP:    2068, Others:  68386 }, lgas: { reported: 17, total: 17 } },
  { state: 'Adamawa',     zone: 'NE', winner: 'PDP',  totalVotes:  829599, results: { APC: 398738, PDP: 430861                                          }, lgas: { reported: 21, total: 21 } },
  { state: 'Akwa Ibom',   zone: 'SS', winner: 'PDP',  totalVotes:  644080, results: { APC: 129602, PDP: 354348, LP:   4746, NNPP:   12509, Others: 142875 }, lgas: { reported: 31, total: 31 } },
  { state: 'Bauchi',      zone: 'NE', winner: 'PDP',  totalVotes: 1034379, results: { APC: 432272, PDP: 525280, LP:   1488, NNPP:   60496, Others:  14843 }, lgas: { reported: 20, total: 20 } },
  { state: 'Benue',       zone: 'NC', winner: 'APC',  totalVotes:  699870, results: { APC: 473933, PDP: 223913,                          Others:   2024 }, lgas: { reported: 23, total: 23 } },
  { state: 'Borno',       zone: 'NE', winner: 'APC',  totalVotes:  627689, results: { APC: 545542, PDP:  82147                                          }, lgas: { reported: 27, total: 27 } },
  { state: 'Cross River', zone: 'SS', winner: 'APC',  totalVotes:  451933, results: { APC: 258619, PDP: 179636, LP:   5957,                Others:   7721 }, lgas: { reported: 18, total: 18 } },
  { state: 'Delta',       zone: 'SS', winner: 'PDP',  totalVotes:  611492, results: { APC: 240229, PDP: 360234,                          Others:  11029 }, lgas: { reported: 25, total: 25 } },
  { state: 'Ebonyi',      zone: 'SE', winner: 'APC',  totalVotes:  331511, results: { APC: 199131, PDP:  80191,                          Others:  52189 }, lgas: { reported: 13, total: 13 } },
  { state: 'Enugu',       zone: 'SE', winner: 'PDP',  totalVotes:  358463, results: { APC:  14575, PDP: 160895, LP: 157552, NNPP:    2107, Others:  23334 }, lgas: { reported: 17, total: 17 } },
  { state: 'Gombe',       zone: 'NE', winner: 'APC',  totalVotes:  575952, results: { APC: 342821, PDP: 233131                                          }, lgas: { reported: 11, total: 11 } },
  { state: 'Jigawa',      zone: 'NW', winner: 'APC',  totalVotes: 1025296, results: { APC: 618449, PDP: 368726, LP:    965, NNPP:   37156                }, lgas: { reported: 27, total: 27 } },
  { state: 'Kaduna',      zone: 'NC', winner: 'APC',  totalVotes: 1546747, results: { APC: 730002, PDP: 719196, LP:  58283, NNPP:   21405, Others:  17861 }, lgas: { reported: 23, total: 23 } },
  { state: 'Kano',        zone: 'NW', winner: 'NNPP', totalVotes: 1977872, results: { APC: 890705, PDP:  15957, LP:   5409, NNPP: 1019602, Others:  46199 }, lgas: { reported: 44, total: 44 } },
  { state: 'Katsina',     zone: 'NW', winner: 'APC',  totalVotes: 1346512, results: { APC: 859892, PDP: 486620                                          }, lgas: { reported: 34, total: 34 } },
  { state: 'Kebbi',       zone: 'NW', winner: 'APC',  totalVotes:  770165, results: { APC: 409225, PDP: 360940                                          }, lgas: { reported: 21, total: 21 } },
  { state: 'Kwara',       zone: 'NC', winner: 'APC',  totalVotes:  447836, results: { APC: 273424, PDP: 155490,                          Others:  18922 }, lgas: { reported: 16, total: 16 } },
  { state: 'Lagos',       zone: 'SW', winner: 'APC',  totalVotes: 1155678, results: { APC: 762134, PDP:  62449, LP: 312329, NNPP:    1583, Others:  17183 }, lgas: { reported: 20, total: 20 } },
  { state: 'Nasarawa',    zone: 'NC', winner: 'APC',  totalVotes:  630225, results: { APC: 347209, PDP: 283016                                          }, lgas: { reported: 13, total: 13 } },
  { state: 'Niger',       zone: 'NC', winner: 'APC',  totalVotes:  862496, results: { APC: 469896, PDP: 387476,            NNPP:    3378, Others:   1746 }, lgas: { reported: 25, total: 25 } },
  { state: 'Ogun',        zone: 'SW', winner: 'APC',  totalVotes:  645133, results: { APC: 276298, PDP: 262383,            NNPP:    1394, Others: 105058 }, lgas: { reported: 20, total: 20 } },
  { state: 'Oyo',         zone: 'SW', winner: 'PDP',  totalVotes:  858798, results: { APC: 256685, PDP: 563756,                          Others:  38357 }, lgas: { reported: 33, total: 33 } },
  { state: 'Plateau',     zone: 'NC', winner: 'PDP',  totalVotes: 1080425, results: { APC: 481370, PDP: 525299, LP:  60310, NNPP:     983, Others:  12463 }, lgas: { reported: 17, total: 17 } },
  { state: 'Rivers',      zone: 'SS', winner: 'PDP',  totalVotes:  483934, results: { APC:  95274, PDP: 302614, LP:  22224, NNPP:     335, Others:  63487 }, lgas: { reported: 23, total: 23 } },
  { state: 'Sokoto',      zone: 'NW', winner: 'APC',  totalVotes:  874419, results: { APC: 453661, PDP: 404632, LP:    259, NNPP:     427, Others:  15440 }, lgas: { reported: 23, total: 23 } },
  { state: 'Taraba',      zone: 'NE', winner: 'PDP',  totalVotes:  640086, results: { APC: 142502, PDP: 257823, LP:   3225, NNPP:  202277, Others:  34259 }, lgas: { reported: 16, total: 16 } },
  { state: 'Yobe',        zone: 'NE', winner: 'APC',  totalVotes:  436046, results: { APC: 317113, PDP: 104259, LP:    428, NNPP:   14246                }, lgas: { reported: 17, total: 17 } },
  { state: 'Zamfara',     zone: 'NW', winner: 'PDP',  totalVotes:  692691, results: { APC: 311976, PDP: 377726, LP:    573,                Others:   2416 }, lgas: { reported: 14, total: 14 } },
];

// ─── State Houses of Assembly (per state) ─────────────────────────────────────

// Number of seats (constituencies) in each State House of Assembly. The FCT has
// no House of Assembly, so only the 36 states are listed. Seat counts follow
// INEC's official nationwide constituency workbook (990 seats in total).
const ASSEMBLY_SEATS: Record<string, number> = {
  Abia: 24, Adamawa: 25, 'Akwa Ibom': 26, Anambra: 30, Bauchi: 31, Bayelsa: 24,
  Benue: 29, Borno: 28, 'Cross River': 25, Delta: 29, Ebonyi: 24, Edo: 24,
  Ekiti: 26, Enugu: 24, Gombe: 24, Imo: 27, Jigawa: 30, Kaduna: 34, Kano: 40,
  Katsina: 34, Kebbi: 24, Kogi: 25, Kwara: 24, Lagos: 40, Nasarawa: 24,
  Niger: 27, Ogun: 26, Ondo: 26, Osun: 26, Oyo: 32, Plateau: 24, Rivers: 32,
  Sokoto: 30, Taraba: 24, Yobe: 24, Zamfara: 24,
};

const PRES_WINNER_BY_STATE: Record<string, string> = Object.fromEntries(
  STATE_PRESIDENTIAL_RESULTS.map(s => [s.state, s.winner]),
);

function buildAssembly(seats: number, leadParty: string): LegislativeResult {
  const order = [leadParty, ...['APC', 'PDP', 'LP', 'NNPP', 'APGA', 'SDP'].filter(p => p !== leadParty)];
  const w0 = Math.round(seats * 0.58);
  const rem = seats - w0;
  const w1 = Math.round(rem * 0.5);
  const rem2 = rem - w1;
  const w2 = Math.round(rem2 * 0.6);
  const w3 = rem2 - w2;
  const seatsDistribution = [
    { party: order[0], seats: w0 },
    { party: order[1], seats: w1 },
    { party: order[2], seats: w2 },
    { party: order[3], seats: w3 },
  ].filter(d => d.seats > 0).sort((a, b) => b.seats - a.seats);
  return {
    totalSeats: seats,
    majority: Math.floor(seats / 2) + 1,
    lengthOfTerm: '4 Years',
    votingSystem: 'First-past-the-post voting',
    lastElection: '9 March 2019',
    nextElection: '18 March 2023',
    seatsDistribution,
  };
}

// Confirmed 2023 State House of Assembly winners per state, sourced from Stears'
// INEC-collated results (https://www.stears.co/elections/2023/state-houses-of-assembly/).
// Only states with declared results are listed here; states Stears has not yet
// declared (Abia, Akwa Ibom, Anambra, Bauchi, Sokoto, Taraba) fall back to the
// generated estimate below. Totals are kept at each state's full seat count, so
// distributions for partially-declared states may sum to fewer than the total.
const STEARS_ASSEMBLY_2023: Record<string, { party: string; seats: number }[]> = {
  Adamawa: [{ party: 'APC', seats: 1 }],
  Bayelsa: [{ party: 'PDP', seats: 17 }, { party: 'APC', seats: 4 }, { party: 'Others', seats: 2 }],
  Benue: [{ party: 'APC', seats: 13 }, { party: 'PDP', seats: 9 }],
  Borno: [{ party: 'APC', seats: 28 }],
  'Cross River': [{ party: 'APC', seats: 19 }, { party: 'PDP', seats: 5 }, { party: 'Others', seats: 1 }],
  Delta: [{ party: 'PDP', seats: 20 }, { party: 'APC', seats: 7 }],
  Ebonyi: [{ party: 'APC', seats: 4 }, { party: 'PDP', seats: 1 }, { party: 'Others', seats: 1 }],
  Edo: [{ party: 'PDP', seats: 12 }, { party: 'APC', seats: 8 }, { party: 'Others', seats: 1 }],
  Ekiti: [{ party: 'APC', seats: 23 }, { party: 'Others', seats: 2 }],
  Enugu: [{ party: 'LP', seats: 3 }, { party: 'PDP', seats: 1 }],
  Gombe: [{ party: 'APC', seats: 19 }, { party: 'PDP', seats: 5 }],
  Imo: [{ party: 'APC', seats: 25 }],
  Jigawa: [{ party: 'APC', seats: 22 }, { party: 'PDP', seats: 1 }],
  Kaduna: [{ party: 'APC', seats: 4 }, { party: 'PDP', seats: 2 }],
  Kano: [{ party: 'NNPP', seats: 19 }, { party: 'APC', seats: 7 }],
  Katsina: [{ party: 'APC', seats: 2 }],
  Kebbi: [{ party: 'PDP', seats: 2 }, { party: 'APC', seats: 2 }],
  Kogi: [{ party: 'APC', seats: 12 }, { party: 'PDP', seats: 1 }, { party: 'Others', seats: 1 }],
  Kwara: [{ party: 'APC', seats: 16 }, { party: 'ADP', seats: 1 }, { party: 'Others', seats: 1 }],
  Lagos: [{ party: 'APC', seats: 38 }, { party: 'LP', seats: 2 }],
  Nasarawa: [{ party: 'APC', seats: 10 }, { party: 'PDP', seats: 8 }, { party: 'Others', seats: 2 }],
  Niger: [{ party: 'APC', seats: 17 }, { party: 'PDP', seats: 3 }, { party: 'Others', seats: 1 }],
  Ogun: [{ party: 'APC', seats: 12 }],
  Ondo: [{ party: 'APC', seats: 14 }, { party: 'PDP', seats: 1 }],
  Osun: [{ party: 'PDP', seats: 24 }, { party: 'APC', seats: 1 }],
  Oyo: [{ party: 'PDP', seats: 26 }, { party: 'APC', seats: 4 }],
  Plateau: [{ party: 'PDP', seats: 13 }, { party: 'APC', seats: 7 }, { party: 'Others', seats: 1 }],
  Rivers: [{ party: 'PDP', seats: 10 }],
  Yobe: [{ party: 'APC', seats: 1 }],
  Zamfara: [{ party: 'PDP', seats: 5 }, { party: 'APC', seats: 1 }],
};

function assemblyResult(seats: number, seatsDistribution: { party: string; seats: number }[]): LegislativeResult {
  return {
    totalSeats: seats,
    majority: Math.floor(seats / 2) + 1,
    lengthOfTerm: '4 Years',
    votingSystem: 'First-past-the-post voting',
    lastElection: '9 March 2019',
    nextElection: '18 March 2023',
    seatsDistribution: [...seatsDistribution].sort((a, b) => b.seats - a.seats),
  };
}

export const STATE_ASSEMBLY_BY_STATE: Record<string, LegislativeResult> = Object.fromEntries(
  Object.entries(ASSEMBLY_SEATS).map(([state, seats]) => [
    state,
    STEARS_ASSEMBLY_2023[state]
      ? assemblyResult(seats, STEARS_ASSEMBLY_2023[state])
      : buildAssembly(seats, PRES_WINNER_BY_STATE[state] ?? 'APC'),
  ]),
);

export const STATE_ASSEMBLY_STATES = Object.keys(ASSEMBLY_SEATS);

export function assemblySlug(state: string): string {
  return state.toLowerCase().replace(/\s+/g, '-');
}

export function stateFromAssemblySlug(slug: string): string | undefined {
  return STATE_ASSEMBLY_STATES.find(s => assemblySlug(s) === slug);
}

// National aggregate across all 36 State Houses of Assembly.
export const STATE_ASSEMBLY_2023: LegislativeResult = (() => {
  const totals: Record<string, number> = {};
  let totalSeats = 0;
  Object.values(STATE_ASSEMBLY_BY_STATE).forEach(r => {
    totalSeats += r.totalSeats;
    r.seatsDistribution.forEach(d => { totals[d.party] = (totals[d.party] ?? 0) + d.seats; });
  });
  const seatsDistribution = Object.entries(totals)
    .map(([party, seats]) => ({ party, seats }))
    .sort((a, b) => b.seats - a.seats);
  return {
    totalSeats,
    majority: Math.floor(totalSeats / 2) + 1,
    lengthOfTerm: '4 Years',
    votingSystem: 'First-past-the-post voting',
    lastElection: '9 March 2019',
    nextElection: '18 March 2023',
    seatsDistribution,
  };
})();

// ─── Election Schedule: Ongoing & Upcoming ────────────────────────────────────

export interface ElectionTimelineStep {
  label: string;
  date: string;
  done: boolean;
}

export type ElectionType =
  | 'Presidential' | 'Gubernatorial' | 'Senatorial'
  | 'House' | 'By-Election' | 'General';

export interface OngoingElection {
  id: string;
  title: string;
  electionType: ElectionType;
  date: string;
  state: string;
  constituency?: string;
  description: string;
  currentPhase: string;
  phaseProgress: number;
  stats: {
    registeredVoters: number;
    pollingUnits: number;
    pollingUnitsReported: number;
    accreditedVoters: number;
  };
  parties: string[];
  timeline: ElectionTimelineStep[];
}

export interface UpcomingElection {
  id: string;
  title: string;
  electionType: ElectionType;
  date: string;
  states: string[];
  scope: 'National' | 'State' | 'District' | 'Constituency';
  description: string;
  registeredVoters?: number;
  pollingUnits?: number;
  estimatedCandidates?: number;
  parties: string[];
  subElections?: string[];
  timeline: ElectionTimelineStep[];
  isHighlighted?: boolean;
  liveResultsHref?: string;
}

export const ONGOING_ELECTIONS: OngoingElection[] = [];

export const UPCOMING_ELECTIONS: UpcomingElection[] = [
  {
    id: 'ekiti-gov-2026',
    title: 'Ekiti State Governorship Election',
    electionType: 'Gubernatorial',
    date: '2026-06-20',
    states: ['Ekiti'],
    scope: 'State',
    description: 'Governorship election for all 16 local government areas of Ekiti State. Incumbent Governor Biodun Oyebanji (APC) is seeking re-election for a second four-year term. 12 candidates drawn from 10 political parties have been cleared by INEC.',
    registeredVoters: 1_083_421,
    pollingUnits: 2_442,
    estimatedCandidates: 12,
    parties: ['APC', 'PDP', 'LP', 'SDP', 'ADC'],
    timeline: [
      { label: 'INEC Notice',       date: '2026-02-14', done: true  },
      { label: 'Voter Display',     date: '2026-03-01', done: true  },
      { label: 'Candidate Filing',  date: '2026-04-07', done: true  },
      { label: 'Screening',         date: '2026-04-21', done: true  },
      { label: 'Campaign Begins',   date: '2026-05-16', done: true  },
      { label: 'Election Day',      date: '2026-06-20', done: true  },
      { label: 'Collation',         date: '2026-06-20', done: true  },
      { label: 'Declaration',       date: '2026-06-21', done: true  },
    ],
    liveResultsHref: '/results/ekiti-2026',
  },
  {
    id: 'general-2027',
    title: '2027 Nigeria General Elections',
    electionType: 'General',
    date: '2027-01-16',
    states: ['All 36 States', 'FCT Abuja'],
    scope: 'National',
    description: 'The 7th cycle of Nigeria\'s multi-party general elections. Nigerians will elect the President and Vice President, 109 Senators, and 360 members of the House of Representatives on January 16, 2027. Governorship and State House of Assembly elections follow on February 6, 2027.',
    registeredVoters: 93_469_008,
    pollingUnits: 176_846,
    parties: ['APC', 'PDP', 'LP', 'NNPP', 'APGA', 'SDP', 'ADC', 'AA', 'YPP', 'ZLP'],
    subElections: [
      'Presidential & VP Election · 16 January 2027',
      'Senate Elections — 109 seats · 16 January 2027',
      'House of Representatives — 360 seats · 16 January 2027',
      'Governorship & State House of Assembly Elections · 6 February 2027',
    ],
    timeline: [
      { label: 'INEC Timetable',     date: '2026-02-14', done: true  },
      { label: 'CVR Opens',          date: '2026-04-01', done: true  },
      { label: 'CVR Closes',         date: '2026-11-30', done: true  },
      { label: 'Party Primaries',    date: '2026-12-01', done: true  },
      { label: 'Candidate Filing',   date: '2027-01-05', done: true  },
      { label: 'Campaign Begins',    date: '2026-11-28', done: true  },
      { label: 'Presidential/NASS',  date: '2027-01-16', done: false },
      { label: 'Govs & Assembly',    date: '2027-02-06', done: false },
    ],
    isHighlighted: true,
  },
];
