// The reviewed list of disputed areas the country lookup marks, in our own
// wording. scripts/generateCountryLayers.mjs keeps only these from Natural
// Earth's disputed-areas layer, and fails if Natural Earth has an area this
// file doesn't mention, or this file names one Natural Earth doesn't have.
// Review it whenever Natural Earth releases.
//
// The rules (2026-12-08): show the country in control, with the claim in a
// Disputed badge. Russian territorial claims are not reflected: Crimea
// shows Ukraine, and the regions Russia claims elsewhere show the
// recognised country with no badge. Taiwan, Kosovo and Palestine (the West
// Bank and Gaza) are not marked disputed.
//
// No imports: the generator loads this file directly with Node.

export interface DisputedEntry {
  // Natural Earth's BRK_NAME.
  ne: string
  // Natural Earth's NOTE_BRK, only where two areas share a name.
  note?: string
  // The name shown when country-coder has no country here (the Spratly
  // Islands). Defaults to `ne`.
  name?: string
  claim: string
  // The country shown, overriding country-coder's.
  country?: string
}

const byIsraelClaimedByPalestine =
  'Administered by Israel, claimed by Palestine'
const byIndiaClaimedByChina = 'Administered by India, claimed by China'
const byFranceClaimedByMadagascar =
  'Administered by France, claimed by Madagascar'
const byUkClaimedByArgentina =
  'Administered by the United Kingdom, claimed by Argentina'
const byUkClaimedByMauritius =
  'Administered by the United Kingdom, claimed by Mauritius'
const bySpainClaimedByMorocco = 'Administered by Spain, claimed by Morocco'

export const disputedAreas: DisputedEntry[] = [
  // Europe
  { ne: 'Crimea', claim: 'Occupied by Russia since 2014', country: 'UA' },
  {
    ne: 'N. Cyprus',
    name: 'Northern Cyprus',
    claim: 'Self-governing, claimed by Cyprus'
  },
  {
    ne: 'Gibraltar',
    claim: 'Administered by the United Kingdom, claimed by Spain'
  },
  { ne: 'Olivenza', claim: 'Administered by Spain, claimed by Portugal' },
  {
    ne: 'Rockall I.',
    name: 'Rockall',
    claim:
      'Administered by the United Kingdom, claimed by Ireland, Denmark and Iceland'
  },
  { ne: 'Vukovar Island', claim: 'Claimed by Croatia and Serbia' },
  { ne: 'Šarengrad Island', claim: 'Claimed by Croatia and Serbia' },

  // Middle East
  { ne: 'East Jerusalem', claim: byIsraelClaimedByPalestine },
  { ne: 'Mount Scopus', claim: byIsraelClaimedByPalestine },
  {
    ne: "No Man's Land (Jerusalem)",
    name: "No Man's Land",
    claim: byIsraelClaimedByPalestine
  },
  {
    ne: "No Man's Land (Fort Latrun)",
    name: "No Man's Land",
    claim: byIsraelClaimedByPalestine
  },
  { ne: 'Golan Heights', claim: 'Administered by Israel, claimed by Syria' },
  { ne: 'Shebaa Farms', claim: 'Administered by Israel, claimed by Lebanon' },
  {
    ne: 'Abu Musa I.',
    name: 'Abu Musa',
    claim: 'Administered by Iran, claimed by the United Arab Emirates'
  },

  // South Asia
  {
    ne: 'Jammu and Kashmir',
    claim: 'Administered by India, claimed by Pakistan'
  },
  {
    ne: 'Junagadh and Manavadar',
    claim: 'Administered by India, claimed by Pakistan'
  },
  { ne: 'Azad Kashmir', claim: 'Administered by Pakistan, claimed by India' },
  {
    ne: 'Gilgit-Baltistan',
    claim: 'Administered by Pakistan, claimed by India'
  },
  { ne: 'Siachen Glacier', claim: 'Claimed by India and Pakistan' },
  { ne: 'Aksai Chin', claim: 'Administered by China, claimed by India' },
  { ne: 'Shaksam Valley', claim: 'Administered by China, claimed by India' },
  { ne: 'Arunachal Pradesh', claim: byIndiaClaimedByChina },
  { ne: 'Demchok', claim: byIndiaClaimedByChina },
  { ne: 'Samdu Valleys', claim: byIndiaClaimedByChina },
  { ne: 'Tirpani Valleys', claim: byIndiaClaimedByChina },
  { ne: 'Bara Hotii Valleys', claim: byIndiaClaimedByChina },
  { ne: 'Near Om Parvat', claim: 'Administered by India, claimed by Nepal' },
  {
    ne: 'Bhutan (northwest valleys)',
    name: 'Northwest valleys',
    claim: 'Administered by Bhutan, claimed by China'
  },
  {
    ne: 'Bhutan (Chumbi salient)',
    name: 'Chumbi salient',
    claim: 'Administered by Bhutan, claimed by China'
  },

  // East and Southeast Asia
  {
    ne: 'Paracel Is.',
    name: 'Paracel Islands',
    claim: 'Administered by China, claimed by Vietnam and Taiwan'
  },
  {
    ne: 'Spratly Is.',
    name: 'Spratly Islands',
    claim:
      'Claimed by China, Taiwan, Vietnam, Malaysia, the Philippines and Brunei'
  },
  {
    ne: 'Scarborough Reef',
    name: 'Scarborough Shoal',
    claim: 'Claimed by China, the Philippines and Taiwan'
  },
  {
    ne: 'Pinnacle Is.',
    name: 'Senkaku Islands',
    claim: 'Administered by Japan, claimed by China and Taiwan'
  },
  { ne: 'Dokdo', claim: 'Administered by South Korea, claimed by Japan' },
  {
    ne: 'North Borneo',
    claim: 'Administered by Malaysia, claimed by the Philippines'
  },

  // Africa
  {
    ne: 'W. Sahara',
    note: 'Admin. by Morocco; Claimed by Western Sahara',
    name: 'Western Sahara',
    claim: 'Administered by Morocco, claimed by the Sahrawi Republic'
  },
  {
    ne: 'W. Sahara',
    note: 'Self admin.; Claimed by Morocco',
    name: 'Western Sahara',
    claim: 'Administered by the Sahrawi Republic, claimed by Morocco'
  },
  { ne: 'Ceuta', claim: bySpainClaimedByMorocco },
  { ne: 'Melilla', claim: bySpainClaimedByMorocco },
  { ne: 'Peñón de Vélez de la Gomera', claim: bySpainClaimedByMorocco },
  {
    ne: 'Penon de Alhucemas',
    name: 'Peñón de Alhucemas',
    claim: bySpainClaimedByMorocco
  },
  { ne: 'Islas Chafarinas', claim: bySpainClaimedByMorocco },
  { ne: 'Isla del Perejil', claim: bySpainClaimedByMorocco },
  { ne: 'Halayib Triangle', claim: 'Administered by Egypt, claimed by Sudan' },
  { ne: 'Bir Tawil', claim: 'Claimed by neither Egypt nor Sudan' },
  { ne: 'Abyei', claim: 'Claimed by Sudan and South Sudan' },
  { ne: 'Ilemi Triangle', claim: 'Claimed by Kenya and South Sudan' },
  {
    ne: 'Ilemi Triange',
    name: 'Ilemi Triangle',
    claim: 'Claimed by Kenya and South Sudan'
  },
  {
    ne: 'Doumera Island',
    claim: 'Administered by Eritrea, claimed by Djibouti'
  },
  { ne: 'Mayotte', claim: 'Administered by France, claimed by Comoros' },
  {
    ne: 'Juan De Nova I.',
    name: 'Juan de Nova Island',
    claim: byFranceClaimedByMadagascar
  },
  { ne: 'Europa Island', claim: byFranceClaimedByMadagascar },
  { ne: 'Bassas da India', claim: byFranceClaimedByMadagascar },
  {
    ne: 'Glorioso Is.',
    name: 'Glorioso Islands',
    claim: byFranceClaimedByMadagascar
  },
  {
    ne: 'Tromelin I.',
    name: 'Tromelin Island',
    claim: 'Administered by France, claimed by Mauritius and the Seychelles'
  },
  {
    ne: 'Br. Indian Ocean Ter.',
    name: 'British Indian Ocean Territory',
    claim: byUkClaimedByMauritius
  },
  {
    ne: 'Diego Garcia NSF',
    name: 'Diego Garcia',
    claim: byUkClaimedByMauritius
  },

  // The Americas
  {
    ne: 'Falkland Is.',
    name: 'Falkland Islands',
    claim: byUkClaimedByArgentina
  },
  { ne: 'S. Georgia', name: 'South Georgia', claim: byUkClaimedByArgentina },
  {
    ne: 'S. Sandwich Is.',
    name: 'South Sandwich Islands',
    claim: byUkClaimedByArgentina
  },
  {
    ne: 'Southern Patagonian Ice Field',
    claim: 'Claimed by Argentina and Chile'
  },
  {
    ne: 'West of Essequibo River',
    name: 'Essequibo',
    claim: 'Administered by Guyana, claimed by Venezuela'
  },
  {
    ne: 'Lawa Headwaters',
    claim: 'Administered by France, claimed by Suriname'
  },
  {
    ne: 'Courantyne Headwaters',
    claim: 'Administered by Guyana, claimed by Suriname'
  },
  {
    ne: 'Corner of Artigas',
    claim: 'Administered by Brazil, claimed by Uruguay'
  },
  { ne: 'Brazilian Island', claim: 'Claimed by Brazil and Uruguay' },
  {
    ne: 'Guantanamo Bay USNB',
    name: 'Guantánamo Bay',
    claim: 'Leased to the United States, claimed by Cuba'
  },
  {
    ne: 'Navassa I.',
    name: 'Navassa Island',
    claim: 'Administered by the United States, claimed by Haiti'
  },
  {
    ne: 'Bajo Nuevo Bank (Petrel Is.)',
    name: 'Bajo Nuevo Bank',
    claim: 'Claimed by Colombia, Jamaica, Nicaragua and the United States'
  },
  {
    ne: 'Serranilla Bank',
    claim: 'Claimed by Colombia, Honduras, Nicaragua and the United States'
  },
  {
    ne: 'Sapodilla Cayes',
    claim: 'Administered by Belize, claimed by Honduras and Guatemala'
  },
  {
    ne: 'Bird Island',
    claim: 'Administered by Venezuela, claimed by Dominica'
  },

  // Oceania
  {
    ne: 'Wake Atoll',
    claim: 'Administered by the United States, claimed by the Marshall Islands'
  },
  {
    ne: 'Swains Island',
    claim: 'Administered by the United States, claimed by Tokelau'
  },
  {
    ne: 'Matthew and Hunter Is.',
    name: 'Matthew and Hunter Islands',
    claim: 'Administered by France, claimed by Vanuatu'
  }
]

// Natural Earth areas deliberately left unmarked, and why.
export const leftOut: Record<string, string> = {
  // Decided 2026-12-08.
  Taiwan: 'Shown as Taiwan, not disputed',
  Kosovo: 'Shown as Kosovo, not disputed',
  'West Bank': 'Shown as Palestine, not disputed',
  Gaza: 'Shown as Palestine, not disputed',
  "Donetsk People's Republic": 'A Russian claim: shown as Ukraine',
  "Luhansk People's Republic": 'A Russian claim: shown as Ukraine',
  Abkhazia: 'A Russian-backed breakaway: shown as Georgia',
  'South Ossetia': 'A Russian-backed breakaway: shown as Georgia',
  Transnistria: 'A Russian-backed breakaway: shown as Moldova',
  'Kuril Is.': 'Shown as Russia, not disputed',
  Baykonur: 'Leased to Russia, not a dispute',
  // Breakaway regions show the recognised country, as Georgia's do.
  Somaliland: 'A breakaway region: shown as Somalia',
  // Whole countries with no claim noted.
  Israel: 'A whole country, with no claim noted',
  Belize: 'A whole country, with no claim noted',
  // Zones without a claim of their own.
  'UNDOF Zone': 'A UN-patrolled zone in Syria',
  'Korean Demilitarized Zone (south)': 'A buffer zone',
  'Korean Demilitarized Zone (north)': 'A buffer zone',
  'Korean islands under UN jurisdiction':
    'Patrolled by South Korea, no claim noted',
  'Cyprus U.N. Buffer Zone': 'A buffer zone',
  'Dragonja River': 'A border line, no claim noted',
  // Out of date in Natural Earth.
  Artsakh: 'Held by Azerbaijan since 2023',
  'Hans Island': 'Divided between Canada and Denmark in 2022',
  'Mbane Island': 'Awarded to Equatorial Guinea by the ICJ in 2025',
  'Tiran and Sanafir Is.':
    'Being handed by Egypt to Saudi Arabia under a 2017 agreement'
}

export interface NaturalEarthArea {
  name: string
  note: string | null
}

// Pairs every Natural Earth area with its entry, or throws when the two
// lists disagree: an area with no entry and no reason to leave it out, or
// an entry or reason that matches no area.
export function matchDisputedAreas(
  areas: NaturalEarthArea[],
  entries: DisputedEntry[] = disputedAreas,
  skipped: Record<string, string> = leftOut
): Array<{ index: number; entry: DisputedEntry }> {
  const matched: Array<{ index: number; entry: DisputedEntry }> = []
  const usedEntries = new Set<DisputedEntry>()
  const usedSkips = new Set<string>()
  const problems: string[] = []

  areas.forEach((area, index) => {
    const entry = entries.find(
      (e) =>
        e.ne === area.name && (e.note === undefined || e.note === area.note)
    )
    if (entry) {
      matched.push({ index, entry })
      usedEntries.add(entry)
    } else if (area.name in skipped) {
      usedSkips.add(area.name)
    } else {
      problems.push(`no entry for "${area.name}" (${area.note ?? 'no note'})`)
    }
  })

  for (const entry of entries) {
    if (!usedEntries.has(entry))
      problems.push(`no area for entry "${entry.ne}"`)
  }
  for (const name of Object.keys(skipped)) {
    if (!usedSkips.has(name)) problems.push(`no area for left-out "${name}"`)
  }

  if (problems.length) {
    throw new Error(`Disputed areas need review:\n${problems.join('\n')}`)
  }
  return matched
}
