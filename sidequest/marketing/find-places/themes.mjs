// The daily discovery themes (Steve's seven-day programme, 23 Dec 2026), how each is found in OpenStreetMap,
// and how a place's short facts are written from its map tags. Facts only: every sentence comes from a tag.
export const DAY_THEME = ['mix', 'dark', 'mystery', 'ancient', 'folk', 'front', 'forgot']; // Sunday = 0
export const THEME_NAME = { dark: 'Dark stories', mystery: 'Mysteries & quirky history', ancient: 'Ancient Britain', folk: 'Folklore', front: 'Forgotten front lines', forgot: 'Forgotten heritage', mix: 'All six' };

// Overpass filters per theme (run inside a bounding box). Most need a name; wartime defences are named from the nearest town.
export const FILTERS = {
  dark: [
    'nwr["historic"~"^(gallows|gibbet|battlefield|wreck|pillory|stocks|execution_site)$"]',
    'nwr["historic"="memorial"]["name"~"disaster|explosion|tragedy|massacre|plague|drown|shipwreck|colliery|pit |lifeboat|air raid|bomb",i]',
    'nwr["historic"]["name"~"plague|gallows|gibbet|murder|hanging|witch",i]',
  ],
  mystery: [
    'nwr["historic"="folly"]["name"]', 'nwr["building"="folly"]["name"]', 'nwr["historic"="grotto"]["name"]',
    'nwr["man_made"="obelisk"]["name"]', 'nwr["historic"="monument"]["name"~"obelisk|needle|pyramid|tower",i]',
    'nwr["tourism"="attraction"]["name"~"folly|grotto|hermit|maze|labyrinth|curious",i]',
  ],
  ancient: [
    'nwr["historic"="archaeological_site"]["name"]', 'nwr["historic"~"^(standing_stone|stone_circle|tumulus|hillfort)$"]["name"]',
  ],
  folk: [
    'nwr["natural"="spring"]["name"~"holy|saint|st\\\\.? |lady|wishing|well",i]', 'nwr["man_made"="water_well"]["name"~"holy|saint|st\\\\.? |lady|wishing",i]',
    'nwr["historic"="wayside_cross"]["name"]', 'nwr["historic"="stone"]["name"]', 'nwr["natural"="stone"]["name"]',
    'nwr["natural"~"^(stone|rock|cave_entrance|peak)$"]["name"~"devil|witch|giant|fairy|fairies|druid|dragon|ghost|boggart|hob|king arthur|robin hood",i]',
  ],
  front: [
    'nwr["military"="bunker"]', 'nwr["building"="bunker"]', 'nwr["historic"~"^(fort|battery|bunker|pillbox|military)$"]',
    'nwr["military"="trench"]["name"]', 'nwr["disused:aeroway"="aerodrome"]["name"]', 'nwr["abandoned:aeroway"="aerodrome"]["name"]',
    'nwr["historic"="aerodrome"]["name"]', 'nwr["historic"="tank_trap"]', 'nwr["barrier"="tank_trap"]["name"]',
  ],
  forgot: [
    'nwr["historic"~"^(ruins|mine|mine_shaft|lime_kiln|kiln|mill|manor|castle|industrial|railway_station|charcoal_pile|engine_house)$"]["name"]',
    'nwr["disused:railway"="station"]["name"]', 'nwr["abandoned:railway"="station"]["name"]',
  ],
};
FILTERS.mix = [...new Set(Object.values(FILTERS).flat())];

// UK in tiles small enough for Overpass to answer quickly
export const TILES = (() => { const t = []; for (let la = 49.8; la < 60.9; la += 1.4) for (let lo = -8.7; lo < 1.9; lo += 1.6) t.push([+la.toFixed(2), +lo.toFixed(2), +Math.min(la + 1.4, 60.9).toFixed(2), +Math.min(lo + 1.6, 1.9).toFixed(2)]); return t; })();

const has = (t, k, re) => re.test(String(t[k] || ''));
// map tags -> [category, kind]; null if the place doesn't fit any discovery kind
export function classify(t) {
  const h = t.historic || '', n = String(t.name || ''), st = String(t.site_type || t['archaeological_site'] || ''), mt = String(t.megalith_type || '');
  if (/^(gallows|gibbet|execution_site|pillory|stocks)$/.test(h) || /gallows|gibbet|hanging/i.test(n)) return ['dark', 'gallows'];
  if (h === 'battlefield') return ['dark', 'battlefield'];
  if (h === 'wreck') return ['dark', 'shipwreck'];
  if (/plague/i.test(n)) return ['dark', 'plague'];
  if (h === 'memorial' && /disaster|explosion|tragedy|massacre|drown|colliery|pit |lifeboat|air raid|bomb|shipwreck/i.test(n)) return ['dark', 'disaster-memorial'];
  if (/murder|witch/i.test(n) && h) return ['dark', 'dark-place'];
  if (h === 'folly' || t.building === 'folly' || /folly/i.test(n)) return ['mystery', 'folly'];
  if (h === 'grotto' || /grotto|hermit/i.test(n)) return ['mystery', 'grotto'];
  if (t.man_made === 'obelisk' || /obelisk|needle|pyramid/i.test(n)) return ['mystery', 'obelisk'];
  if (/maze|labyrinth|curious/i.test(n)) return ['mystery', 'curiosity'];
  if (/holy|saint|st\.? |lady|wishing/i.test(n) && (t.natural === 'spring' || t.man_made === 'water_well' || /well/i.test(n))) return ['folk', 'holy-well'];
  if (h === 'wayside_cross') return ['folk', 'wayside-cross'];
  if ((h === 'stone' || t.natural === 'stone' || t.natural === 'rock') && n) return ['folk', 'legend-stone'];
  if (/devil|witch|giant|fair(y|ies)|druid|dragon|ghost|boggart|\bhob\b|arthur|robin hood/i.test(n) && (t.natural || h)) return ['folk', 'folklore-place'];
  if (h === 'archaeological_site' || /^(standing_stone|stone_circle|tumulus|hillfort)$/.test(h)) {
    if (/stone_circle/.test(mt) || /stone circle/i.test(n) || h === 'stone_circle') return ['ancient', 'stone-circle'];
    if (/menhir|standing/.test(mt) || h === 'standing_stone' || /standing stone/i.test(n)) return ['ancient', 'standing-stone'];
    if (/hillfort|fortification/.test(st) || h === 'hillfort' || /hill ?fort|camp\b|castle ring/i.test(n)) return ['ancient', 'hillfort'];
    if (/long barrow|chambered/i.test(n) || /long_barrow|chamber/.test(st + mt)) return ['ancient', 'long-barrow'];
    if (/tumulus|barrow|burial/.test(st) || h === 'tumulus' || /barrow|tumul|cairn|howe\b|low\b/i.test(n)) return ['ancient', 'barrow'];
    if (/roman/i.test(String(t['historic:civilization'] || '')) || /roman/i.test(n)) return ['ancient', 'roman'];
    return ['ancient', 'ancient-site'];
  }
  if (t.military === 'bunker' || t.building === 'bunker' || /^(bunker|pillbox)$/.test(h)) return ['front', /pillbox/.test(String(t.bunker_type || '') + h + n.toLowerCase()) ? 'pillbox' : 'bunker'];
  if (h === 'fort') return ['front', 'fort'];
  if (h === 'battery') return ['front', 'battery'];
  if (t['disused:aeroway'] === 'aerodrome' || t['abandoned:aeroway'] === 'aerodrome' || h === 'aerodrome') return ['front', 'airfield'];
  if (h === 'tank_trap' || t.barrier === 'tank_trap' || t.military === 'trench' || h === 'military') return ['front', 'frontline-place'];
  if (h === 'castle') return ['forgot', 'castle-ruin'];
  if (h === 'ruins' && /abbey|priory|chapel|church/i.test(n)) return ['forgot', 'abbey-ruin'];
  if (h === 'ruins') return ['forgot', 'ruins'];
  if (/^(mine|mine_shaft|engine_house)$/.test(h)) return ['forgot', 'mine'];
  if (/kiln/.test(h)) return ['forgot', 'kiln'];
  if (h === 'mill') return ['forgot', /windmill/i.test(n + (t.man_made || '')) ? 'windmill' : 'mill'];
  if (h === 'railway_station' || t['disused:railway'] === 'station' || t['abandoned:railway'] === 'station') return ['forgot', 'old-station'];
  if (h === 'manor') return ['forgot', 'manor'];
  if (h === 'industrial' || h === 'charcoal_pile') return ['forgot', 'industrial'];
  return null;
}

const KIND_WORDS = { hillfort: 'an ancient hillfort', 'stone-circle': 'a prehistoric stone circle', 'standing-stone': 'a prehistoric standing stone', barrow: 'an ancient burial mound', 'long-barrow': 'a long barrow (an ancient chambered tomb)', roman: 'a Roman site', 'ancient-site': 'an archaeological site', battlefield: 'the site of a battle', gallows: 'a site linked to old punishments', 'disaster-memorial': 'a memorial to a disaster', plague: 'a place linked to the plague', shipwreck: 'a shipwreck', 'dark-place': 'a place with a dark history', folly: 'a folly', grotto: 'a grotto', obelisk: 'an obelisk', curiosity: 'a local curiosity', 'holy-well': 'a holy or wishing well', 'legend-stone': 'a named stone', 'wayside-cross': 'an old wayside cross', 'folklore-place': 'a place named in local folklore', pillbox: 'a wartime pillbox', bunker: 'a military bunker', fort: 'a fort', battery: 'a gun battery', airfield: 'a former airfield', 'frontline-place': 'a wartime defence', ruins: 'a ruin', 'castle-ruin': 'a castle site', 'abbey-ruin': 'a ruined abbey, priory or church', mill: 'an old mill', windmill: 'a windmill', mine: 'an old mine', kiln: 'an old kiln', 'old-station': 'a former railway station', industrial: 'a piece of industrial heritage', manor: 'a manor house', 'heritage-place': 'a heritage site' };
const ERA = { prehistoric: 'prehistoric', neolithic: 'Neolithic (New Stone Age)', bronze_age: 'Bronze Age', iron_age: 'Iron Age', roman: 'Roman', 'romano-british': 'Romano-British', anglo_saxon: 'Anglo-Saxon', medieval: 'medieval', viking: 'Viking', norman: 'Norman', mesolithic: 'Mesolithic (Middle Stone Age)', modern: 'modern' };
const clean = (v, n = 240) => { const t = String(v || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, '') + '…'; };
// names that are only a type of thing ("Mound 1", "Rath", "Hut circle") get the nearest town added so they mean something
const GENERIC = /^(the )?(burned |burnt |round |long |bowl |chambered |ring )?(mound|rath|enclosure|earthwork|cairn|barrow|tumulus|tumuli|dun|fort|camp|settlement|hut circles?|field system|ringfort|ring fort|standing stones?|stones?|well|cross|ruins?|homestead|cist|motte|bank|ditch|dyke|pit|site)( \d+[a-z]?| [a-z])?$/i;

// the name shown, and the short facts. near: name of the nearest town or village (from OpenStreetMap too).
export function words(t, kind, near) {
  const unnamed = !t.name;
  const raw = clean(t.name, 90).replace(/^\p{Ll}/u, c => c.toUpperCase()), name = (raw && (GENERIC.test(raw) || /^(old|probable|possible|site of|remains of|motte (&|and) bailey|disused|former)\b/i.test(raw)) && near ? raw + ' near ' + near : raw) || (kind === 'pillbox' ? 'Wartime pillbox' : kind === 'bunker' ? 'Military bunker' : kind === 'frontline-place' ? 'Wartime defence' : 'Historic site') + (near ? ' near ' + near : '');
  const s = [];
  const era = ERA[String(t['historic:civilization'] || t['historic:period'] || '').toLowerCase()];
  const kw = KIND_WORDS[kind], what = era ? (/^[aeiou]/i.test(era) ? 'an ' : 'a ') + era + ' ' + kw.replace(/^(an?|the) /, '').replace(/^(ancient|old|prehistoric) /, '') : kw;
  s.push((unnamed ? 'This is ' : name + ' is ') + what + (near && !unnamed && !name.endsWith(' near ' + near) ? ' near ' + near : '') + '.');
  if (kind === 'pillbox') s.push('Pillboxes are small concrete gun posts. Most in Britain were built in 1940 and 1941, when invasion was feared.');
  const sd = clean(t.start_date, 30);
  if (/^(c\. ?)?\d{3,4}(s|-\d{2,4})?$|^\d{1,2}(st|nd|rd|th) century$/i.test(sd)) s.push('The map records its date as ' + sd + '.');
  const ls = clean(t.listed_status || t['heritage:designation'], 60);
  if (/scheduled/i.test(ls)) s.push('It is protected as a Scheduled Monument.');
  else if (/grade (i|ii\*?|iii|a|b|c)/i.test(ls)) s.push('It is a ' + ls.replace(/grade/i, 'Grade') + ' listed site.');
  else if (String(t.heritage || '') === '2' || String(t.heritage || '') === '1') s.push('It is recorded as a protected heritage site.');
  const ins = String(t.inscription || '').trim();
  if (ins && !(ins.length > 150 && !/[.!?)"”]$/.test(ins))) s.push('The inscription reads: “' + clean(t.inscription, 200) + '”.');
  const d = clean(t.description, 220);
  if (d && d.length > 20 && !/https?:|www\./i.test(d)) s.push('Map notes: ' + d + (/[.!?]$/.test(d) ? '' : '.'));
  if (t.wikipedia) s.push('There is a Wikipedia article about it.');
  if (/^(yes|true)$/.test(String(t.ruins || ''))) s.push('Only ruins remain.');
  if (t.access && /^(private|no)$/.test(t.access)) s.push('It is on private land: please view it from a public path.');
  return { name, about: s.join(' ').slice(0, 1100) };
}
