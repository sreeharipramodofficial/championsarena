const { Dex, Teams, TeamValidator, toID } = require('@pkmn/sim');

// Build cached Dex datasets once at startup for fast API responses
let cachedSpecies = null;
let cachedMoves = null;
let cachedItems = null;
let cachedAbilities = null;
let cachedFormats = null;

function toSpriteId(species) {
  // Showdown sprite IDs: lowercase, strip non-alphanumeric except hyphen for forms
  // e.g. "Deoxys-Speed" -> "deoxys-speed", "Mr. Mime" -> "mrmime", "Ho-Oh" -> "hooh"
  if (!species) return 'substitute';
  const base = species.baseSpecies ? toID(species.baseSpecies) : toID(species.name);
  const forme = species.forme ? toID(species.forme) : '';
  return forme ? `${base}-${forme}` : base;
}

function getAllSpecies() {
  if (cachedSpecies) return cachedSpecies;
  cachedSpecies = Dex.species
    .all()
    .filter((s) => s.exists && s.num > 0 && !s.isNonstandard || (s.isNonstandard === 'Past' || s.isNonstandard === 'LGPE' || s.isNonstandard === 'Gigantamax'))
    .filter((s) => s.exists && s.num > 0 && s.isNonstandard !== 'CAP' && s.isNonstandard !== 'Custom')
    .map((s) => {
      const bs = s.baseStats;
      const bst = bs.hp + bs.atk + bs.def + bs.spa + bs.spd + bs.spe;
      return {
        id: s.id,
        name: s.name,
        num: s.num,
        types: s.types,
        baseStats: bs,
        bst,
        abilities: Object.values(s.abilities).filter(Boolean),
        tier: s.tier || 'Unranked',
        natDexTier: s.natDexTier || s.tier || 'Unranked',
        baseSpecies: s.baseSpecies,
        forme: s.forme || '',
        spriteId: toSpriteId(s),
        isNonstandard: s.isNonstandard || null,
      };
    })
    .sort((a, b) => a.num - b.num || a.name.localeCompare(b.name));
  return cachedSpecies;
}

function getAllMoves() {
  if (cachedMoves) return cachedMoves;
  cachedMoves = Dex.moves
    .all()
    .filter((m) => m.exists && m.isNonstandard !== 'CAP' && m.isNonstandard !== 'Custom')
    .map((m) => ({
      id: m.id,
      name: m.name,
      type: m.type,
      category: m.category,
      basePower: m.basePower,
      accuracy: m.accuracy,
      pp: m.pp,
      priority: m.priority,
      shortDesc: m.shortDesc || m.desc || '',
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return cachedMoves;
}

function getAllItems() {
  if (cachedItems) return cachedItems;
  cachedItems = Dex.items
    .all()
    .filter((i) => i.exists && i.isNonstandard !== 'CAP' && i.isNonstandard !== 'Custom')
    .map((i) => ({
      id: i.id,
      name: i.name,
      num: i.num,
      shortDesc: i.shortDesc || i.desc || '',
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return cachedItems;
}

function getAllAbilities() {
  if (cachedAbilities) return cachedAbilities;
  cachedAbilities = Dex.abilities
    .all()
    .filter((a) => a.exists && a.isNonstandard !== 'CAP' && a.isNonstandard !== 'Custom')
    .map((a) => ({
      id: a.id,
      name: a.name,
      shortDesc: a.shortDesc || a.desc || '',
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return cachedAbilities;
}

function getFormats() {
  if (cachedFormats) return cachedFormats;
  const preferred = [
    { id: 'gen9randombattle', name: '[Gen 9] Random Battle', teamRequired: false, desc: 'Randomized 6v6 singles with balanced sets.' },
    { id: 'gen9ou', name: '[Gen 9] OU', teamRequired: true, desc: 'Standard Scarlet/Violet OverUsed singles.' },
    { id: 'gen9ubers', name: '[Gen 9] Ubers', teamRequired: true, desc: 'Legendaries and top-tier powerhouses allowed.' },
    { id: 'gen9uu', name: '[Gen 9] UU', teamRequired: true, desc: 'UnderUsed singles metagame.' },
    { id: 'gen9ru', name: '[Gen 9] RU', teamRequired: true, desc: 'RarelyUsed singles metagame.' },
    { id: 'gen9nu', name: '[Gen 9] NU', teamRequired: true, desc: 'NeverUsed singles metagame.' },
    { id: 'gen9lc', name: '[Gen 9] LC', teamRequired: true, desc: 'Little Cup — Level 5 unevolved Pokémon.' },
    { id: 'gen9doublesou', name: '[Gen 9] Doubles OU', teamRequired: true, desc: '2v2 Doubles standard format.' },
    { id: 'gen9nationaldex', name: '[Gen 9] National Dex', teamRequired: true, desc: 'All Pokémon, Megas, Z-Moves & Tera.' },
    { id: 'gen9anythinggoes', name: '[Gen 9] Anything Goes', teamRequired: true, desc: 'No species/clause restrictions.' },
  ];
  cachedFormats = preferred.map((f) => {
    const dexFmt = Dex.formats.get(f.id);
    return {
      ...f,
      exists: dexFmt.exists,
      gameType: dexFmt.gameType || 'singles',
    };
  });
  return cachedFormats;
}

async function getLearnsetForSpecies(speciesId) {
  const species = Dex.species.get(speciesId);
  if (!species.exists) return [];
  const moveIds = new Set();
  let cur = species;
  while (cur && cur.exists) {
    const learnsetData = await Dex.species.getLearnsetData(cur.id);
    if (learnsetData && learnsetData.learnset) {
      for (const mId of Object.keys(learnsetData.learnset)) {
        moveIds.add(mId);
      }
    }
    if (cur.prevo) {
      cur = Dex.species.get(cur.prevo);
    } else if (cur.baseSpecies && cur.baseSpecies !== cur.name) {
      cur = Dex.species.get(cur.baseSpecies);
    } else {
      break;
    }
  }
  const allMoves = getAllMoves();
  const moveMap = new Map(allMoves.map((m) => [m.id, m]));
  const result = [];
  for (const id of moveIds) {
    const m = moveMap.get(id);
    if (m) result.push(m);
  }
  return result.sort((a, b) => b.basePower - a.basePower || a.name.localeCompare(b.name));
}

const COMPETITIVE_ITEMS = [
  'Leftovers', 'Choice Scarf', 'Choice Band', 'Choice Specs',
  'Life Orb', 'Heavy-Duty Boots', 'Focus Sash', 'Assault Vest',
  'Rocky Helmet', 'Expert Belt', 'Sitrus Berry', 'Booster Energy',
];

const NATURES = [
  { name: 'Adamant', plus: 'atk', minus: 'spa' },
  { name: 'Jolly', plus: 'spe', minus: 'spa' },
  { name: 'Modest', plus: 'spa', minus: 'atk' },
  { name: 'Timid', plus: 'spe', minus: 'atk' },
  { name: 'Bold', plus: 'def', minus: 'atk' },
  { name: 'Impish', plus: 'def', minus: 'spa' },
  { name: 'Calm', plus: 'spd', minus: 'atk' },
  { name: 'Careful', plus: 'spd', minus: 'spa' },
];

async function generateRandomTeam(size = 6) {
  const pool = getAllSpecies().filter(
    (s) => s.bst >= 460 && !s.isNonstandard && s.tier !== 'Illegal' && s.tier !== 'CAP'
  );
  const picked = [];
  const usedNums = new Set();
  let guard = 0;
  while (picked.length < size && guard < 500) {
    guard++;
    const candidate = pool[Math.floor(Math.random() * pool.length)];
    if (!candidate || usedNums.has(candidate.num)) continue;
    const moves = await getLearnsetForSpecies(candidate.id);
    const attacking = moves.filter((m) => m.category !== 'Status' && m.basePower >= 60);
    const statusMoves = moves.filter((m) => m.category === 'Status');
    if (attacking.length < 2) continue;

    usedNums.add(candidate.num);
    const isPhysical = candidate.baseStats.atk >= candidate.baseStats.spa;
    const preferredAtk = attacking.filter((m) =>
      isPhysical ? m.category === 'Physical' : m.category === 'Special'
    );
    const chosenMoves = [];
    const stabMoves = (preferredAtk.length ? preferredAtk : attacking).filter((m) =>
      candidate.types.includes(m.type)
    );
    for (const m of [...stabMoves, ...preferredAtk, ...attacking]) {
      if (chosenMoves.length >= 3) break;
      if (!chosenMoves.some((c) => c.id === m.id)) chosenMoves.push(m);
    }
    if (statusMoves.length > 0 && chosenMoves.length < 4) {
      const randStatus = statusMoves[Math.floor(Math.random() * Math.min(statusMoves.length, 6))];
      if (randStatus && !chosenMoves.some((c) => c.id === randStatus.id)) {
        chosenMoves.push(randStatus);
      }
    }
    for (const m of attacking) {
      if (chosenMoves.length >= 4) break;
      if (!chosenMoves.some((c) => c.id === m.id)) chosenMoves.push(m);
    }

    const nature = isPhysical
      ? candidate.baseStats.spe >= 85 ? 'Jolly' : 'Adamant'
      : candidate.baseStats.spe >= 85 ? 'Timid' : 'Modest';

    const evs = isPhysical
      ? { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 }
      : { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 };

    picked.push({
      name: '',
      species: candidate.name,
      item: COMPETITIVE_ITEMS[Math.floor(Math.random() * COMPETITIVE_ITEMS.length)],
      ability: candidate.abilities[0] || 'Pressure',
      moves: chosenMoves.map((m) => m.name),
      nature,
      evs,
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      level: 100,
      teraType: candidate.types[0],
    });
  }
  return picked;
}

function importTeamText(text) {
  return Teams.import(text) || [];
}

function exportTeamText(sets) {
  return Teams.export(sets) || '';
}

function validateTeam(formatId, sets) {
  try {
    const validator = new TeamValidator(formatId);
    const problems = validator.validateTeam(sets);
    return { valid: !problems || problems.length === 0, problems: problems || [] };
  } catch (err) {
    return { valid: false, problems: [err.message] };
  }
}

module.exports = {
  getAllSpecies,
  getAllMoves,
  getAllItems,
  getAllAbilities,
  getFormats,
  getLearnsetForSpecies,
  generateRandomTeam,
  importTeamText,
  exportTeamText,
  validateTeam,
  NATURES,
  toSpriteId,
};
