// ISED RBR-4, issue 3 (July 2022), Schedule I, Canada only. Checked 17 Dec 2026.
// Item, lower and upper edges in kHz (null upper = exact channel centre),
// maximum bandwidth and operating provision. Never infer from a service name.
export const scheduleURL = 'https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/regulations-reference-rbr/rbr-4-standards-operation-radio-stations-amateur-radio-service#t1';
export const schedule = [
  [1, 135.7, 137.8, '100 Hz', '5.67A'],
  [2, 472, 479, '1 kHz', '5.80A'],
  [3, 1800, 2000, '6 kHz'],
  [4, 3500, 4000, '6 kHz'],
  [5, 5332, null, '2.8 kHz', 'C21'],
  [6, 5348, null, '2.8 kHz', 'C21'],
  [7, 5351.5, 5366.5, '2.8 kHz', 'C21'],
  [8, 5373, null, '2.8 kHz', 'C21'],
  [9, 5405, null, '2.8 kHz', 'C21'],
  [10, 7000, 7300, '6 kHz', '5.142'],
  [11, 10100, 10150, '1 kHz', 'C6'],
  [12, 14000, 14350, '6 kHz'],
  [13, 18068, 18168, '6 kHz'],
  [14, 21000, 21450, '6 kHz'],
  [15, 24890, 24990, '6 kHz'],
  [16, 28000, 29700, '20 kHz'],
  [17, 50000, 54000, '30 kHz'],
  [18, 144000, 148000, '30 kHz'],
  [19, 219000, 220000, '100 kHz', 'C11'],
  [20, 220000, 222000, '100 kHz', 'C11'],
  [21, 222000, 225000, '100 kHz'],
  [22, 430000, 450000, '12 MHz', '*'],
  [23, 902000, 928000, '12 MHz', '*'],
  [24, 1240000, 1300000, null, '*'],
  [25, 2300000, 2450000, null, '*'],
  [26, 3300000, 3500000, null, '*'],
  [27, 5650000, 5925000, null, '*'],
  [28, 10000000, 10500000, null, '*'],
  [29, 24000000, 24050000, null],
  [30, 24050000, 24250000, null, '*'],
  [31, 47000000, 47200000, null],
  [32, 76000000, 77500000, null, '*'],
  [33, 77500000, 78000000, null],
  [34, 78000000, 81000000, null, '*'],
  [35, 81000000, 81500000, null, '5.561A'],
  [36, 122250000, 123000000, null, '*'],
  [37, 134000000, 136000000, null],
  [38, 136000000, 141000000, null, '*'],
  [39, 241000000, 248000000, null, '*'],
  [40, 248000000, 250000000, null],
];

const provisions = {
  '5.67A': 'Check the radiated power limit and radionavigation protections in 5.67A.',
  '5.80A': 'Check the power, distance and interference conditions in 5.80A.',
  C21: 'C21 restricts modes, power and interference. The four separate channel centres do not form a continuous band.',
  '5.142': 'See 5.142 for broadcasting protections at 7.2–7.3 MHz.',
  C6: 'C6 protects foreign fixed services from interference.',
  C11: 'C11 lists amateur use as secondary.',
  '*': 'Amateur stations must avoid interference to other services and cannot claim protection from them.',
  '5.561A': 'See the special allocation conditions under 5.561A.'
};

// Links go to the relevant RAC plan, including its notes. Where the plan
// index and the approved page differ (2 m), use the dated approved page.
function racPlan(item) {
  if (item >= 5 && item <= 9) return ['60 m channels · 2022', '60metres'];
  if (item <= 16) return ['0–30 MHz · 2023', 'rac-0-30-mhz-band-plan'];
  if (item === 17) return ['6 m · 1997', '50-mhz-6m-page'];
  if (item === 18) return ['2 m · 2020', '144-mhz-2m-page'];
  if (item === 21) return ['222–225 MHz · 1997', '220-mhz-135-cm-page'];
  if (item === 22) return ['70 cm · 1995', '432-mhz-70-cm-page'];
  if (item === 23) return ['33 cm · 1997', '902-mhz-33-cm-page'];
  if (item === 24) return ['23 cm · 1997', '1240-mhz-23-cm-page'];
  if (item === 25) return ['13 cm · 1997', '2300-mhz-13-cm-page'];
  if (item >= 26 && item <= 31) return ['Microwave bands', 'microwave-bands-page'];
  return null;
}

// Selected points, not a transcription of the RAC charts. Keyed by exact
// kHz so an adjacent channel never inherits the calling-frequency label.
// 20 m examples reviewed against the RAC 0–30 MHz chart (notes 2 and 7)
// on 18 December 2026. Its mode ranges are voluntary, independent of ISED.
const phone = ['20 m · Phone (voice)', 'RAC marks this part of the band for voice. For single sideband (SSB), the convention is upper sideband (USB).'];
export const examples = new Map([
  [5332, ['60 m channel centre', 'A channel centre can differ from the frequency shown on a radio dial. See RAC’s 60 m guide.']],
  [14100, ['20 m beacons', 'Listen for propagation beacons here to compare how signals travel. RAC asks operators to keep this frequency clear for the beacons.']],
  [14200, phone],
  [14300, phone],
  [50070, ['6 m · CW and beacons', 'RAC marks 50.050–50.100 MHz for continuous wave (CW) and beacons. Reception depends on propagation and whether a beacon is active.']],
  [50125, ['6 m SSB calling', 'This is a Canadian calling frequency for single sideband voice.']],
  [52525, ['6 m FM calling', 'The 6 m plan identifies this frequency for making contact by FM voice.']],
  [144200, ['2 m SSB and CW calling', 'After contact, operators generally move higher for single sideband voice or lower for Morse code (note 4).']],
  [144390, ['2 m APRS', 'This national packet radio frequency carries data such as position reports. Check local coordination (notes 5 and 6).']],
  [145800, ['2 m satellite and ISS', 'This is the lower edge of the satellite segment used for space communications, including amateur radio on the ISS.']],
  [146520, ['2 m national FM calling', 'Simplex means stations talk directly. Once they make contact, RAC recommends moving to another clear FM simplex channel (note 4).']],
  [446000, ['70 cm national FM calling', 'After contact, move to a different frequency so others can call (note 2).']]
]);

function operatingTip(khz, item) {
  if (examples.has(khz)) return examples.get(khz);
  if (item === 12) {
    if (khz >= 14230 && khz < 14236) return ['20 m · Slow-scan TV', 'RAC marks 14.230–14.236 MHz for slow-scan television (SSTV), a way to send still pictures by radio.'];
    if (khz >= 14112) return phone;
    if (khz < 14070) return ['20 m · Morse code', 'The RAC chart shows continuous wave (CW) here. Operators use short and long bursts of a carrier to send Morse code.'];
    if (khz >= 14073 && khz < 14100.5) return ['20 m · Digital and CW', 'RAC shows both digital modes and continuous wave (CW) here. Keep 14.100 MHz clear for propagation beacons.'];
    return ['20 m · Digital', 'The RAC chart shows digital modes here. Check the full chart and its notes for nearby uses.'];
  }
  if (item >= 32) return ['Check the latest allocations', 'RAC flags older microwave plans above 70 GHz. Confirm current conditions with ISED.'];
  if (item === 19 || item === 20) return ['Outside the 222–225 MHz plan', 'The nearby RAC plan does not cover this frequency. Read C11 below.'];
  if (item === 17 && khz >= 50050 && khz < 50100) return examples.get(50070);
  if (item === 18) {
    if ([146400, 146430, 146460].includes(khz)) return ['Check for local repeaters', 'Some areas use this frequency as a repeater input. Check with the local coordinator (note 10).'];
    if (khz >= 146415 && khz <= 146595 && (khz-146415)%15 === 0)
      return ['2 m FM simplex', 'This is one of the 15 kHz-spaced channels in note 11. Local use varies.'];
    if (khz >= 145800 && khz < 146000) return ['2 m satellite segment', 'RAC sets this segment aside for space communications. A satellite pass alone cannot establish activity.'];
    if (khz === 145790) return ['2 m · Guard band boundary', 'The guard band begins here. Note 9 also lists this frequency for digital use. Check with your local coordinator.'];
    if ((khz > 145790 && khz < 145800) || (khz >= 146000 && khz < 146010))
      return ['2 m · Satellite guard band', 'RAC asks operators to avoid transmitting here to protect the adjacent satellite segment.'];
  }
  return ['Amateur radio', 'Check the plan for recommended modes and channels. Local coordination can vary.'];
}

export function amateurGuide(khz) {
  if (!Number.isFinite(khz)) return null;
  const row = schedule.find(([,low,high])=>high === null ? khz === low : khz >= low && khz < high);
  if (!row) return null;
  const [item,low,high,bandwidth,code] = row;
  const [title,tip] = operatingTip(khz,item);
  const [plan,path] = racPlan(item) ?? ['All band plans','operating/bandplans'];
  const condition = item === 20
    ? 'C11 limits possible secondary use to exceptional disaster relief. Routine amateur operation is outside this provision.'
    : provisions[code] || '';
  const qualifications = item <= 16
    ? 'Basic with Honours, Basic plus Morse (5 wpm), or Basic plus Advanced'
    : 'Basic';
  return {item,low,high,bandwidth,condition,qualifications,title,tip,plan,planURL:'https://www.rac.ca/'+path+'/'};
}
