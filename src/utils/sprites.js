export function toSpriteId(nameOrId) {
  if (!nameOrId) return 'substitute';
  const raw = String(nameOrId).trim();
  // Preserve form hyphen if present in Showdown style, e.g. "Deoxys-Speed" -> "deoxys-speed"
  const parts = raw.split('-');
  if (parts.length > 1) {
    const base = parts[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    const rest = parts.slice(1).join('').toLowerCase().replace(/[^a-z0-9]/g, '');
    // Special species with hyphen in base name
    if (['ho', 'porygon', 'jangmo', 'hakamo', 'kommo', 'wo', 'chien', 'ting', 'chi'].includes(base)) {
      return (base + rest).replace(/[^a-z0-9]/g, '');
    }
    return rest ? `${base}-${rest}` : base;
  }
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function getAniSpriteUrl(spriteId, back = false) {
  const id = spriteId || 'substitute';
  return back
    ? `https://play.pokemonshowdown.com/sprites/ani-back/${id}.gif`
    : `https://play.pokemonshowdown.com/sprites/ani/${id}.gif`;
}

export function getStaticSpriteUrl(spriteId, back = false) {
  const id = spriteId || 'substitute';
  return back
    ? `https://play.pokemonshowdown.com/sprites/gen5-back/${id}.png`
    : `https://play.pokemonshowdown.com/sprites/gen5/${id}.png`;
}

export function getDexSpriteUrl(spriteId) {
  const id = spriteId || 'substitute';
  return `https://play.pokemonshowdown.com/sprites/dex/${id}.png`;
}

export function getTrainerAvatarUrl(avatar = 'red', trainerName = '') {
  if (
    avatar === 'metros-custom' ||
    String(trainerName || '').toLowerCase() === 'metros'
  ) {
    return '/assets/metros-avatar.jpg';
  }
  const id = String(avatar || 'red').toLowerCase().replace(/[^a-z0-9-]/g, '');
  return `https://play.pokemonshowdown.com/sprites/trainers/${id}.png`;
}

export function handleSpriteFallback(e, spriteId, back = false) {
  const img = e.currentTarget;
  const stage = img.dataset.fallbackStage || '0';
  if (stage === '0') {
    img.dataset.fallbackStage = '1';
    img.src = getStaticSpriteUrl(spriteId, back);
  } else if (stage === '1') {
    img.dataset.fallbackStage = '2';
    img.src = getDexSpriteUrl(spriteId);
  } else if (stage === '2') {
    img.dataset.fallbackStage = '3';
    img.src = 'https://play.pokemonshowdown.com/sprites/substitutes/substitute.png';
  }
}
