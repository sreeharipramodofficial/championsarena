import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Upload,
  Download,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Sparkles,
  Search,
} from 'lucide-react';
import { getAniSpriteUrl, getStaticSpriteUrl, handleSpriteFallback, toSpriteId } from '../utils/sprites';

const ALL_TYPES = [
  'Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison',
  'Ground', 'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy', 'Stellar',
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
  { name: 'Brave', plus: 'atk', minus: 'spe' },
  { name: 'Quiet', plus: 'spa', minus: 'spe' },
  { name: 'Relaxed', plus: 'def', minus: 'spe' },
  { name: 'Sassy', plus: 'spd', minus: 'spe' },
  { name: 'Hasty', plus: 'spe', minus: 'def' },
  { name: 'Naive', plus: 'spe', minus: 'spd' },
  { name: 'Hardy', plus: null, minus: null },
];

const STAT_KEYS = [
  { key: 'hp', label: 'HP' },
  { key: 'atk', label: 'Atk' },
  { key: 'def', label: 'Def' },
  { key: 'spa', label: 'SpA' },
  { key: 'spd', label: 'SpD' },
  { key: 'spe', label: 'Spe' },
];

function calcStat(base, ev, iv, level, isHp, statKey, natureName) {
  if (isHp) {
    if (base === 1) return 1; // Shedinja
    return Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + level + 10;
  }
  const nat = NATURES.find((n) => n.name === natureName);
  let mult = 1;
  if (nat?.plus === statKey) mult = 1.1;
  if (nat?.minus === statKey) mult = 0.9;
  return Math.floor((Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + 5) * mult);
}

export default function TeamBuilder({ teams, setTeams, dex, formats }) {
  const [activeTeamId, setActiveTeamId] = useState(teams[0]?.id || null);
  const [slotIndex, setSlotIndex] = useState(0); // -1 means picking new/species
  const [pickingSpecies, setPickingSpecies] = useState(false);

  // Filters & sorting for Pokédex table
  const [pokeSearch, setPokeSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('num');
  const [sortDir, setSortDir] = useState('asc');

  // Import/Export modal
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [validationResult, setValidationResult] = useState(null);

  // Learnset & Move picker
  const [learnset, setLearnset] = useState([]);
  const [activeMoveSlot, setActiveMoveSlot] = useState(null);
  const [moveSearch, setMoveSearch] = useState('');
  const [itemSearch, setItemSearch] = useState('');

  const activeTeam = teams.find((t) => t.id === activeTeamId) || null;
  const activeSet = activeTeam && !pickingSpecies ? activeTeam.sets[slotIndex] || null : null;
  const speciesObj = useMemo(() => {
    if (!activeSet) return null;
    return dex.species.find((s) => s.name.toLowerCase() === activeSet.species.toLowerCase() || s.id === toSpriteId(activeSet.species));
  }, [activeSet, dex.species]);

  useEffect(() => {
    if (!speciesObj) {
      setLearnset([]);
      return;
    }
    fetch(`/api/dex/learnset/${speciesObj.id}`)
      .then((r) => r.json())
      .then((d) => setLearnset(d.moves || []))
      .catch(() => setLearnset([]));
  }, [speciesObj?.id]);

  const filteredSpecies = useMemo(() => {
    const q = pokeSearch.trim().toLowerCase();
    let list = dex.species;
    if (q) {
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.types.some((t) => t.toLowerCase().includes(q)) ||
          s.abilities.some((a) => a.toLowerCase().includes(q))
      );
    }
    if (tierFilter !== 'ALL') {
      list = list.filter((s) => s.tier === tierFilter);
    }
    if (typeFilter !== 'ALL') {
      list = list.filter((s) => s.types.includes(typeFilter));
    }
    const sorted = [...list].sort((a, b) => {
      let va = 0;
      let vb = 0;
      if (sortBy === 'name') return sortDir === 'asc' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
      if (sortBy === 'num') { va = a.num; vb = b.num; }
      else if (sortBy === 'bst') { va = a.bst; vb = b.bst; }
      else { va = a.baseStats[sortBy] || 0; vb = b.baseStats[sortBy] || 0; }
      return sortDir === 'asc' ? va - vb : vb - va;
    });
    return sorted.slice(0, 120);
  }, [dex.species, pokeSearch, tierFilter, typeFilter, sortBy, sortDir]);

  const filteredMoves = useMemo(() => {
    const q = moveSearch.trim().toLowerCase();
    if (!q) return learnset.slice(0, 60);
    return learnset.filter((m) => m.name.toLowerCase().includes(q) || m.type.toLowerCase().includes(q)).slice(0, 60);
  }, [learnset, moveSearch]);

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    if (!q) return dex.items.slice(0, 40);
    return dex.items.filter((i) => i.name.toLowerCase().includes(q)).slice(0, 40);
  }, [dex.items, itemSearch]);

  const updateTeam = (updater) => {
    setTeams((prev) => prev.map((t) => (t.id === activeTeamId ? updater(t) : t)));
    setValidationResult(null);
  };

  const updateCurrentSet = (patch) => {
    updateTeam((t) => {
      const nextSets = [...t.sets];
      nextSets[slotIndex] = { ...nextSets[slotIndex], ...patch };
      return { ...t, sets: nextSets };
    });
  };

  const handleCreateTeam = () => {
    const newTeam = {
      id: `team-${Date.now()}`,
      name: `Champions Team ${teams.length + 1}`,
      format: 'gen9ou',
      sets: [],
    };
    setTeams((prev) => [newTeam, ...prev]);
    setActiveTeamId(newTeam.id);
    setPickingSpecies(true);
    setSlotIndex(0);
  };

  const handleGenerateRandomTeam = async () => {
    const res = await fetch('/api/teams/random');
    const data = await res.json();
    const newTeam = {
      id: `team-${Date.now()}`,
      name: `Random Squad ${teams.length + 1}`,
      format: 'gen9ou',
      sets: data.sets || [],
    };
    setTeams((prev) => [newTeam, ...prev]);
    setActiveTeamId(newTeam.id);
    setPickingSpecies(false);
    setSlotIndex(0);
  };

  const handlePickSpecies = (sp) => {
    const newSet = {
      name: '',
      species: sp.name,
      item: 'Leftovers',
      ability: sp.abilities[0] || 'Pressure',
      moves: ['', '', '', ''],
      nature: 'Hardy',
      evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      level: 100,
      teraType: sp.types[0],
    };
    if (pickingSpecies && activeTeam.sets.length < 6 && slotIndex >= activeTeam.sets.length) {
      updateTeam((t) => ({ ...t, sets: [...t.sets, newSet] }));
      setSlotIndex(activeTeam.sets.length);
    } else {
      updateTeam((t) => {
        const nextSets = [...t.sets];
        nextSets[slotIndex] = newSet;
        return { ...t, sets: nextSets };
      });
    }
    setPickingSpecies(false);
    setActiveMoveSlot(0);
  };

  const handleOpenImportExport = async () => {
    if (!showImport && activeTeam) {
      const res = await fetch('/api/teams/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sets: activeTeam.sets }),
      });
      const data = await res.json();
      setImportText(data.text || '');
    }
    setShowImport((v) => !v);
  };

  const handleApplyImport = async () => {
    const res = await fetch('/api/teams/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: importText }),
    });
    const data = await res.json();
    if (data.sets && data.sets.length > 0) {
      updateTeam((t) => ({ ...t, sets: data.sets.slice(0, 6) }));
      setPickingSpecies(false);
      setSlotIndex(0);
      setShowImport(false);
    }
  };

  const handleValidate = async () => {
    if (!activeTeam) return;
    const res = await fetch('/api/teams/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ formatId: activeTeam.format || 'gen9ou', sets: activeTeam.sets }),
    });
    const data = await res.json();
    setValidationResult(data);
  };

  const toggleSort = (col) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir(col === 'name' || col === 'num' ? 'asc' : 'desc');
    }
  };

  // If no team is selected, show Team List
  if (!activeTeam) {
    return (
      <div className="max-w-5xl mx-auto p-4">
        <div className="showdown-panel p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4dfec] pb-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-[#182c47]">Champions Arena Teambuilder</h2>
              <p className="text-xs text-slate-600">
                All Gen 1–9 Pokémon, regional forms, Megas, abilities, items & moves.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleGenerateRandomTeam}
                className="px-3 py-1.5 showdown-btn bg-gradient-to-b from-emerald-400 to-emerald-600 text-white text-xs cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> Auto-Generate Team
              </button>
              <button
                onClick={handleCreateTeam}
                className="px-3 py-1.5 showdown-btn bg-gradient-to-b from-blue-500 to-blue-700 text-white text-xs cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> New Team
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {teams.map((t) => (
              <div
                key={t.id}
                onClick={() => {
                  setActiveTeamId(t.id);
                  setSlotIndex(0);
                  setPickingSpecies(t.sets.length === 0);
                }}
                className="p-3 rounded-lg bg-[#f6f9fd] hover:bg-[#eaf2fc] border border-[#c6d4e6] cursor-pointer flex items-center justify-between transition-colors"
              >
                <div>
                  <div className="font-bold text-sm text-[#1a3760]">{t.name}</div>
                  <div className="text-[11px] text-slate-500 mb-1.5">{t.format} • {t.sets.length}/6 Pokémon</div>
                  <div className="flex items-center gap-1">
                    {t.sets.map((s, idx) => {
                      const sid = toSpriteId(s.species);
                      return (
                        <img
                          key={idx}
                          src={getStaticSpriteUrl(sid)}
                          onError={(e) => handleSpriteFallback(e, sid)}
                          alt={s.species}
                          className="w-9 h-9 object-contain"
                        />
                      );
                    })}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setTeams((prev) => prev.filter((x) => x.id !== t.id));
                  }}
                  className="p-1.5 rounded hover:bg-red-100 text-slate-400 hover:text-red-600"
                  title="Delete team"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const totalEvs = activeSet
    ? STAT_KEYS.reduce((acc, s) => acc + (Number(activeSet.evs?.[s.key]) || 0), 0)
    : 0;

  return (
    <div className="max-w-[1320px] mx-auto p-3 flex flex-col gap-2.5">
      {/* Top Team Navigation Bar (matches Showdown screenshot) */}
      <div className="showdown-panel p-2 flex flex-wrap items-center justify-between gap-2 bg-[#eef3f9]">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setActiveTeamId(null)}
            className="px-2.5 py-1.5 rounded bg-white border border-[#a8b8cc] hover:bg-slate-50 text-xs font-bold text-[#253b59] flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Team
          </button>

          {/* 6 Pokémon Slot Tabs */}
          {activeTeam.sets.map((s, idx) => {
            const sid = toSpriteId(s.species);
            const active = !pickingSpecies && slotIndex === idx;
            return (
              <button
                key={idx}
                onClick={() => {
                  setPickingSpecies(false);
                  setSlotIndex(idx);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs cursor-pointer ${
                  active
                    ? 'bg-white border-blue-500 font-bold text-[#142c4d] shadow-xs'
                    : 'bg-[#e3ebf5] border-[#bac8da] text-[#3c506b] hover:bg-white/80'
                }`}
              >
                <img
                  src={getStaticSpriteUrl(sid)}
                  onError={(e) => handleSpriteFallback(e, sid)}
                  alt={s.species}
                  className="w-6 h-6 object-contain"
                />
                <span className="max-w-[90px] truncate">{s.species}</span>
              </button>
            );
          })}

          {activeTeam.sets.length < 6 && (
            <button
              onClick={() => {
                setSlotIndex(activeTeam.sets.length);
                setPickingSpecies(true);
              }}
              className={`px-3 py-1.5 rounded border text-xs font-bold cursor-pointer flex items-center gap-1 ${
                pickingSpecies
                  ? 'bg-white border-blue-500 text-blue-700'
                  : 'bg-[#e3ebf5] border-[#bac8da] text-[#3c506b] hover:bg-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <input
            value={activeTeam.name}
            onChange={(e) => updateTeam((t) => ({ ...t, name: e.target.value }))}
            className="px-2 py-1 text-xs bg-white border border-[#a8b8cc] rounded font-bold text-[#1b2d47] w-40 outline-none"
            placeholder="Team Name"
          />
          <select
            value={activeTeam.format || 'gen9ou'}
            onChange={(e) => updateTeam((t) => ({ ...t, format: e.target.value }))}
            className="px-2 py-1 text-xs bg-white border border-[#a8b8cc] rounded font-semibold outline-none"
          >
            {formats.filter((f) => f.teamRequired).map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
          <button
            onClick={handleValidate}
            className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Validate
          </button>
          <button
            onClick={handleOpenImportExport}
            className="px-2.5 py-1 rounded bg-white border border-[#a8b8cc] hover:bg-slate-50 text-xs font-bold text-[#253b59] cursor-pointer flex items-center gap-1"
          >
            <Upload className="w-3.5 h-3.5" /> Import/Export
          </button>
        </div>
      </div>

      {validationResult && (
        <div
          className={`p-2.5 rounded border text-xs flex items-start gap-2 ${
            validationResult.valid
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {validationResult.valid ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Your team is valid for <strong>{activeTeam.format}</strong>!</span>
            </>
          ) : (
            <>
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Team validation issues:</div>
                <ul className="list-disc pl-4 mt-0.5">
                  {validationResult.problems.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </div>
            </>
          )}
        </div>
      )}

      {/* Import / Export Panel */}
      {showImport && (
        <div className="showdown-panel p-3 bg-white">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-[#1a2f4d]">Showdown Import / Export Format</span>
            <button onClick={() => setShowImport(false)} className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer">
              Close
            </button>
          </div>
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            rows={10}
            placeholder="Paste Showdown team export here..."
            className="w-full p-2 text-xs font-mono bg-[#f8fafc] border border-[#b6c6da] rounded outline-none mb-2"
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => navigator.clipboard?.writeText(importText)}
              className="px-3 py-1 rounded bg-slate-100 border border-slate-300 text-xs font-bold cursor-pointer flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" /> Copy
            </button>
            <button
              onClick={handleApplyImport}
              className="px-3 py-1 rounded bg-blue-600 text-white text-xs font-bold cursor-pointer"
            >
              Import Team
            </button>
          </div>
        </div>
      )}

      {/* POKÉMON PICKER (Matches Screenshot 1) */}
      {(pickingSpecies || !activeSet) ? (
        <div className="showdown-panel overflow-hidden">
          <div className="p-3 bg-[#dce6f2] border-b border-[#b6c4d4] flex flex-wrap items-center gap-3">
            <div className="w-16 h-16 rounded-full bg-white/80 border border-[#b6c4d4] flex items-center justify-center text-2xl font-bold text-slate-400">
              ?
            </div>
            <div className="flex-1 min-w-[220px]">
              <label className="block text-xs font-bold text-[#2b3f5c] mb-1">Pokémon (Gen 1–9 & All Forms)</label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input
                  autoFocus
                  value={pokeSearch}
                  onChange={(e) => setPokeSearch(e.target.value)}
                  placeholder="Search Pokémon, form (Alola, Galar, Mega...), type, or ability..."
                  className="w-full max-w-md pl-8 pr-3 py-1.5 text-xs bg-white border-2 border-blue-400 rounded outline-none"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                className="px-2 py-1.5 text-xs bg-white border border-[#9cb0c7] rounded outline-none"
              >
                <option value="ALL">All Tiers</option>
                <option value="OU">OU</option>
                <option value="Uber">Ubers</option>
                <option value="UU">UU</option>
                <option value="RU">RU</option>
                <option value="NU">NU</option>
                <option value="LC">LC</option>
              </select>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-2 py-1.5 text-xs bg-white border border-[#9cb0c7] rounded outline-none"
              >
                <option value="ALL">All Types</option>
                {ALL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          {/* Sort Header */}
          <div className="grid grid-cols-12 px-3 py-1.5 bg-[#e8eef6] border-b border-[#c5d1e0] text-[11px] font-bold text-[#2f4563] select-none">
            <div className="col-span-1">Tier</div>
            <div className="col-span-3 cursor-pointer hover:text-blue-700" onClick={() => toggleSort('name')}>
              Name {sortBy === 'name' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
            </div>
            <div className="col-span-2">Types</div>
            <div className="col-span-2">Abilities</div>
            <div className="col-span-4 grid grid-cols-7 text-center">
              {STAT_KEYS.map((s) => (
                <span key={s.key} onClick={() => toggleSort(s.key)} className="cursor-pointer hover:text-blue-700">
                  {s.label}
                </span>
              ))}
              <span onClick={() => toggleSort('bst')} className="cursor-pointer hover:text-blue-700">
                BST
              </span>
            </div>
          </div>

          {/* Species Rows */}
          <div className="max-h-[480px] overflow-y-auto divide-y divide-[#e6edf5] bg-white">
            {filteredSpecies.map((s) => (
              <div
                key={s.id}
                onClick={() => handlePickSpecies(s)}
                className="grid grid-cols-12 items-center px-3 py-1.5 hover:bg-[#eef5ff] cursor-pointer text-xs transition-colors"
              >
                <div className="col-span-1 text-[11px] font-semibold text-slate-500">{s.tier}</div>
                <div className="col-span-3 flex items-center gap-2 font-bold text-[#192c47]">
                  <img
                    src={getStaticSpriteUrl(s.spriteId)}
                    onError={(e) => handleSpriteFallback(e, s.spriteId)}
                    alt={s.name}
                    className="w-8 h-8 object-contain shrink-0"
                    loading="lazy"
                  />
                  <span className="truncate">{s.name}</span>
                </div>
                <div className="col-span-2 flex gap-1 flex-wrap">
                  {s.types.map((t) => (
                    <span key={t} className={`type-badge type-${t}`}>{t}</span>
                  ))}
                </div>
                <div className="col-span-2 text-[11px] text-slate-600 truncate pr-2">
                  {s.abilities.join(' / ')}
                </div>
                <div className="col-span-4 grid grid-cols-7 text-center text-[11px] font-mono">
                  <span>{s.baseStats.hp}</span>
                  <span>{s.baseStats.atk}</span>
                  <span>{s.baseStats.def}</span>
                  <span>{s.baseStats.spa}</span>
                  <span>{s.baseStats.spd}</span>
                  <span>{s.baseStats.spe}</span>
                  <span className="font-bold text-[#1a3e6e]">{s.bst}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* SET EDITOR FOR SELECTED POKÉMON */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Left: 3D Sprite, Details, Item, Ability, Tera, Moves */}
          <div className="lg:col-span-7 showdown-panel p-3 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-4 bg-[#eef4fb] p-3 rounded border border-[#cddae9]">
              <div className="w-24 h-24 bg-white rounded border border-[#c3d2e4] flex items-center justify-center p-1">
                <img
                  src={getAniSpriteUrl(speciesObj?.spriteId || toSpriteId(activeSet.species))}
                  onError={(e) => handleSpriteFallback(e, speciesObj?.spriteId || toSpriteId(activeSet.species))}
                  alt={activeSet.species}
                  className="max-w-full max-h-full object-contain"
                />
              </div>

              <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600">Pokémon</label>
                  <button
                    onClick={() => setPickingSpecies(true)}
                    className="w-full text-left px-2 py-1 text-xs bg-white border border-[#9cb0c7] rounded font-bold text-blue-800 hover:border-blue-500 cursor-pointer truncate"
                  >
                    {activeSet.species}
                  </button>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600">Nickname</label>
                  <input
                    value={activeSet.name || ''}
                    onChange={(e) => updateCurrentSet({ name: e.target.value })}
                    placeholder={activeSet.species}
                    className="w-full px-2 py-1 text-xs bg-white border border-[#9cb0c7] rounded outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600">Tera Type</label>
                  <select
                    value={activeSet.teraType || speciesObj?.types[0] || 'Normal'}
                    onChange={(e) => updateCurrentSet({ teraType: e.target.value })}
                    className="w-full px-2 py-1 text-xs bg-white border border-[#9cb0c7] rounded outline-none"
                  >
                    {ALL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600">Ability</label>
                  <select
                    value={activeSet.ability || ''}
                    onChange={(e) => updateCurrentSet({ ability: e.target.value })}
                    className="w-full px-2 py-1 text-xs bg-white border border-[#9cb0c7] rounded outline-none"
                  >
                    {(speciesObj?.abilities || [activeSet.ability]).map((ab) => (
                      <option key={ab} value={ab}>{ab}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600">Item</label>
                  <input
                    list="items-datalist"
                    value={activeSet.item || ''}
                    onChange={(e) => {
                      setItemSearch(e.target.value);
                      updateCurrentSet({ item: e.target.value });
                    }}
                    placeholder="Choose item..."
                    className="w-full px-2 py-1 text-xs bg-white border border-[#9cb0c7] rounded outline-none"
                  />
                  <datalist id="items-datalist">
                    {filteredItems.map((i) => <option key={i.id} value={i.name} />)}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600">Level</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={activeSet.level || 100}
                    onChange={(e) => updateCurrentSet({ level: Math.min(100, Math.max(1, Number(e.target.value) || 100)) })}
                    className="w-full px-2 py-1 text-xs bg-white border border-[#9cb0c7] rounded outline-none"
                  />
                </div>
              </div>

              <button
                onClick={() => {
                  updateTeam((t) => ({ ...t, sets: t.sets.filter((_, i) => i !== slotIndex) }));
                  setSlotIndex(0);
                  if (activeTeam.sets.length <= 1) setPickingSpecies(true);
                }}
                className="p-2 rounded bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer"
                title="Remove Pokémon from team"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* 4 Move Slots */}
            <div>
              <h3 className="text-xs font-bold text-[#1e324d] mb-1.5">Moves (Click a slot to pick from learnset)</h3>
              <div className="grid grid-cols-2 gap-2 mb-2">
                {[0, 1, 2, 3].map((mIdx) => (
                  <button
                    key={mIdx}
                    onClick={() => setActiveMoveSlot(mIdx)}
                    className={`px-2.5 py-2 rounded border text-left text-xs cursor-pointer ${
                      activeMoveSlot === mIdx
                        ? 'bg-blue-50 border-blue-500 font-bold text-blue-900'
                        : 'bg-white border-[#b6c4d4] hover:border-blue-400'
                    }`}
                  >
                    <span className="text-[10px] text-slate-400 mr-1.5">Move {mIdx + 1}:</span>
                    <span className="font-semibold">{activeSet.moves?.[mIdx] || '— Empty —'}</span>
                  </button>
                ))}
              </div>

              {/* Learnset Picker */}
              <div className="border border-[#c5d1e0] rounded overflow-hidden">
                <div className="p-1.5 bg-[#eef3f9] border-b border-[#c5d1e0] flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    value={moveSearch}
                    onChange={(e) => setMoveSearch(e.target.value)}
                    placeholder={`Search ${activeSet.species}'s moves (${learnset.length} available)...`}
                    className="flex-1 bg-transparent text-xs outline-none"
                  />
                </div>
                <div className="max-h-56 overflow-y-auto divide-y divide-[#eef2f7] bg-white">
                  {filteredMoves.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => {
                        const targetSlot = activeMoveSlot !== null ? activeMoveSlot : 0;
                        const nextMoves = [...(activeSet.moves || ['', '', '', ''])];
                        nextMoves[targetSlot] = m.name;
                        updateCurrentSet({ moves: nextMoves });
                        setActiveMoveSlot((targetSlot + 1) % 4);
                      }}
                      className="px-2.5 py-1.5 hover:bg-blue-50 cursor-pointer flex items-center justify-between text-xs gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`type-badge type-${m.type} shrink-0`}>{m.type}</span>
                        <span className="font-bold text-[#182a45] truncate">{m.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{m.category}</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-600 shrink-0">
                        {m.basePower ? `${m.basePower} BP` : '—'} • {m.accuracy === true ? '100%' : `${m.accuracy}%`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Stats, EVs, IVs, Nature */}
          <div className="lg:col-span-5 showdown-panel p-3 flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-[#d4dfec] pb-2">
              <h3 className="text-xs font-bold text-[#1e324d]">Stats & EVs ({totalEvs}/508 EVs)</h3>
              <select
                value={activeSet.nature || 'Hardy'}
                onChange={(e) => updateCurrentSet({ nature: e.target.value })}
                className="px-2 py-1 text-xs bg-white border border-[#9cb0c7] rounded font-semibold outline-none"
              >
                {NATURES.map((n) => (
                  <option key={n.name} value={n.name}>
                    {n.name} {n.plus ? `(+${n.plus.toUpperCase()}, -${n.minus.toUpperCase()})` : '(Neutral)'}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              {STAT_KEYS.map((s) => {
                const base = speciesObj?.baseStats?.[s.key] || 80;
                const ev = activeSet.evs?.[s.key] || 0;
                const iv = activeSet.ivs?.[s.key] ?? 31;
                const finalStat = calcStat(
                  base,
                  ev,
                  iv,
                  activeSet.level || 100,
                  s.key === 'hp',
                  s.key,
                  activeSet.nature
                );
                return (
                  <div key={s.key} className="grid grid-cols-12 items-center gap-2 text-xs">
                    <span className="col-span-2 font-bold text-slate-700">{s.label}</span>
                    <span className="col-span-1 text-right font-mono text-slate-500">{base}</span>
                    <input
                      type="range"
                      min={0}
                      max={252}
                      step={4}
                      value={ev}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        updateCurrentSet({ evs: { ...activeSet.evs, [s.key]: val } });
                      }}
                      className="col-span-4 accent-blue-600 cursor-pointer"
                    />
                    <input
                      type="number"
                      min={0}
                      max={252}
                      value={ev}
                      onChange={(e) => {
                        const val = Math.min(252, Math.max(0, Number(e.target.value) || 0));
                        updateCurrentSet({ evs: { ...activeSet.evs, [s.key]: val } });
                      }}
                      className="col-span-2 px-1 py-0.5 text-center font-mono bg-white border border-[#b6c4d4] rounded text-[11px]"
                    />
                    <input
                      type="number"
                      min={0}
                      max={31}
                      value={iv}
                      onChange={(e) => {
                        const val = Math.min(31, Math.max(0, Number(e.target.value) || 0));
                        updateCurrentSet({ ivs: { ...activeSet.ivs, [s.key]: val } });
                      }}
                      className="col-span-1 px-1 py-0.5 text-center font-mono bg-white border border-[#b6c4d4] rounded text-[11px]"
                      title="IV (0-31)"
                    />
                    <span className="col-span-2 text-right font-bold font-mono text-[#16345c]">{finalStat}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-2 p-2.5 rounded bg-[#f4f8fc] border border-[#d0dceb] text-[11px] text-slate-600">
              <strong>Quick EV Presets:</strong>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                <button
                  onClick={() => updateCurrentSet({ nature: 'Jolly', evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 } })}
                  className="px-2 py-1 rounded bg-white border border-[#b6c4d4] hover:bg-blue-50 cursor-pointer font-semibold"
                >
                  Physical Sweeper
                </button>
                <button
                  onClick={() => updateCurrentSet({ nature: 'Timid', evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 } })}
                  className="px-2 py-1 rounded bg-white border border-[#b6c4d4] hover:bg-blue-50 cursor-pointer font-semibold"
                >
                  Special Sweeper
                </button>
                <button
                  onClick={() => updateCurrentSet({ nature: 'Bold', evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 } })}
                  className="px-2 py-1 rounded bg-white border border-[#b6c4d4] hover:bg-blue-50 cursor-pointer font-semibold"
                >
                  Physically Defensive
                </button>
                <button
                  onClick={() => updateCurrentSet({ nature: 'Calm', evs: { hp: 252, atk: 0, def: 4, spa: 0, spd: 252, spe: 0 } })}
                  className="px-2 py-1 rounded bg-white border border-[#b6c4d4] hover:bg-blue-50 cursor-pointer font-semibold"
                >
                  Specially Defensive
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
