import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Flag, Send, Sparkles, ShieldAlert, Trophy, Music, Zap, Flame, Clock } from 'lucide-react';
import {
  getAniSpriteUrl,
  getStaticSpriteUrl,
  getTrainerAvatarUrl,
  handleSpriteFallback,
  toSpriteId,
} from '../utils/sprites';
import { BATTLE_TRACKS, musicPlayer } from '../utils/music';
import BattleFxCanvas from './BattleFxCanvas';

const BATTLE_BACKGROUNDS = [
  '/assets/stadium-bg.jpg',
  '/assets/bg-1.jpg',
  '/assets/bg-2.jpg',
  '/assets/bg-3.jpg',
  '/assets/bg-4.jpg',
  '/assets/bg-5.jpg',
];

const STAT_LABELS = {
  atk: 'Atk',
  def: 'Def',
  spa: 'SpA',
  spd: 'SpD',
  spe: 'Spe',
  accuracy: 'Acc',
  evasion: 'Eva',
};

const TYPE_HEX = {
  Normal: '#a8a77a',
  Fire: '#ee8130',
  Water: '#6390f0',
  Electric: '#f7d02c',
  Grass: '#7ac74c',
  Ice: '#96d9d6',
  Fighting: '#c22e28',
  Poison: '#a33ea1',
  Ground: '#e2bf65',
  Flying: '#a98ff3',
  Psychic: '#f95587',
  Bug: '#a6b91a',
  Rock: '#b6a136',
  Ghost: '#735797',
  Dragon: '#6f35fc',
  Dark: '#705746',
  Steel: '#b7b7ce',
  Fairy: '#d685ad',
  Stellar: '#4b8fe2',
};

function PokeballIcon({ fainted = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`w-5 h-5 ${fainted ? 'opacity-30 grayscale' : 'drop-shadow-xs'}`}
      title={fainted ? 'Fainted' : 'Healthy Pokémon'}
    >
      <circle cx="12" cy="12" r="10" fill="#fff" stroke="#1e293b" strokeWidth="1.8" />
      <path d="M2 12a10 10 0 0 1 20 0z" fill="#ef4444" stroke="#1e293b" strokeWidth="1.5" />
      <line x1="2" y1="12" x2="22" y2="12" stroke="#1e293b" strokeWidth="2" />
      <circle cx="12" cy="12" r="3.2" fill="#fff" stroke="#1e293b" strokeWidth="1.8" />
    </svg>
  );
}

function parseHp(hpStr) {
  if (!hpStr) return { pct: 100, status: '', fainted: false };
  if (hpStr.startsWith('0 fnt')) return { pct: 0, status: 'FNT', fainted: true };
  const [frac, status] = hpStr.split(' ');
  const [cur, max] = frac.split('/').map(Number);
  const pct = max ? Math.max(0, Math.min(100, Math.round((cur / max) * 100))) : 100;
  return { pct, status: status || '', fainted: pct <= 0 };
}

function hpGradient(pct) {
  if (pct > 50) return 'from-emerald-400 to-emerald-600';
  if (pct > 20) return 'from-amber-400 to-amber-500';
  return 'from-rose-500 to-red-600';
}

function parseProtocol(lines) {
  const state = {
    turn: 0,
    weather: '',
    terrain: '',
    winner: null,
    p1Active: null,
    p2Active: null,
    p1Team: {},
    p2Team: {},
    p1Count: 6,
    p2Count: 6,
    log: [],
  };

  for (const line of lines) {
    if (!line.startsWith('|')) continue;
    const parts = line.split('|').slice(1);
    const cmd = parts[0];

    if (cmd === 'teamsize') {
      const side = parts[1];
      const count = Number(parts[2]) || 6;
      if (side === 'p1') state.p1Count = count;
      else state.p2Count = count;
    } else if (cmd === 'turn') {
      state.turn = Number(parts[1]) || state.turn;
      state.log.push({ type: 'turn', text: `Turn ${state.turn}` });
    } else if (cmd === 'switch' || cmd === 'drag' || cmd === 'replace' || cmd === 'detailschange') {
      const ident = parts[1];
      const details = parts[2] || '';
      const hp = cmd === 'detailschange' ? null : parseHp(parts[3] || '100/100');
      const detailParts = details.split(',').map((s) => s.trim());
      const species = detailParts[0];
      const level = detailParts.find((d) => /^L\d+$/.test(d)) || 'L100';
      const gender = detailParts.find((d) => d === 'M' || d === 'F') || '';
      const side = ident.startsWith('p1') ? 'p1' : 'p2';
      const existing = (side === 'p1' ? state.p1Team : state.p2Team)[ident] || {};
      const mon = {
        ...existing,
        ident,
        species,
        level,
        gender,
        details,
        boosts: cmd === 'detailschange' ? existing.boosts || {} : {},
        ...(hp || { pct: existing.pct ?? 100, status: existing.status || '', fainted: existing.fainted || false }),
      };
      if (side === 'p1') {
        state.p1Active = mon;
        state.p1Team[ident] = mon;
      } else {
        state.p2Active = mon;
        state.p2Team[ident] = mon;
      }
      if (cmd !== 'detailschange') {
        state.log.push({ type: 'info', text: `${side === 'p1' ? 'P1' : 'P2'} sent out ${species}!` });
      }
    } else if (cmd === '-mega') {
      const ident = parts[1];
      state.log.push({ type: 'mega', text: `✨ ${ident?.split(': ')[1]} Mega Evolved!` });
    } else if (cmd === '-zpower') {
      const ident = parts[1];
      state.log.push({ type: 'zmove', text: `⚡ ${ident?.split(': ')[1]} unleashed its Z-Power!` });
    } else if (cmd === 'move') {
      const actor = parts[1]?.split(': ')[1] || parts[1];
      const move = parts[2];
      state.log.push({ type: 'move', text: `${actor} used ${move}!` });
    } else if (cmd === '-damage' || cmd === '-heal') {
      const ident = parts[1];
      const hp = parseHp(parts[2]);
      const side = ident?.startsWith('p1') ? 'p1' : 'p2';
      const active = side === 'p1' ? state.p1Active : state.p2Active;
      if (active && active.ident === ident) {
        active.pct = hp.pct;
        active.status = hp.status;
        active.fainted = hp.fainted;
      }
      const team = side === 'p1' ? state.p1Team : state.p2Team;
      if (team[ident]) {
        team[ident] = { ...team[ident], ...hp };
      }
    } else if (cmd === '-boost' || cmd === '-unboost') {
      const ident = parts[1];
      const stat = parts[2];
      const rawAmt = Number(parts[3]) || 1;
      const delta = cmd === '-unboost' ? -rawAmt : rawAmt;
      const side = ident?.startsWith('p1') ? 'p1' : 'p2';
      const active = side === 'p1' ? state.p1Active : state.p2Active;
      if (active && active.ident === ident) {
        active.boosts = {
          ...(active.boosts || {}),
          [stat]: Math.max(-6, Math.min(6, (active.boosts?.[stat] || 0) + delta)),
        };
      }
      const statName = STAT_LABELS[stat] || stat;
      state.log.push({
        type: delta > 0 ? 'boost' : 'unboost',
        text: `${ident?.split(': ')[1]}'s ${statName} ${delta > 0 ? 'rose' : 'fell'}!`,
      });
    } else if (cmd === '-setboost') {
      const ident = parts[1];
      const stat = parts[2];
      const amt = Number(parts[3]) || 0;
      const side = ident?.startsWith('p1') ? 'p1' : 'p2';
      const active = side === 'p1' ? state.p1Active : state.p2Active;
      if (active && active.ident === ident) {
        active.boosts = { ...(active.boosts || {}), [stat]: amt };
      }
    } else if (cmd === '-clearboost') {
      const ident = parts[1];
      const side = ident?.startsWith('p1') ? 'p1' : 'p2';
      const active = side === 'p1' ? state.p1Active : state.p2Active;
      if (active && active.ident === ident) active.boosts = {};
    } else if (cmd === '-clearallboost') {
      if (state.p1Active) state.p1Active.boosts = {};
      if (state.p2Active) state.p2Active.boosts = {};
    } else if (cmd === '-status') {
      const ident = parts[1];
      const status = parts[2]?.toUpperCase();
      const side = ident?.startsWith('p1') ? 'p1' : 'p2';
      const active = side === 'p1' ? state.p1Active : state.p2Active;
      if (active && active.ident === ident) active.status = status;
      state.log.push({ type: 'status', text: `${ident?.split(': ')[1]} was inflicted with ${status}!` });
    } else if (cmd === '-curestatus') {
      const ident = parts[1];
      const side = ident?.startsWith('p1') ? 'p1' : 'p2';
      const active = side === 'p1' ? state.p1Active : state.p2Active;
      if (active && active.ident === ident) active.status = '';
    } else if (cmd === '-terastallize') {
      const ident = parts[1];
      const tera = parts[2];
      const side = ident?.startsWith('p1') ? 'p1' : 'p2';
      const active = side === 'p1' ? state.p1Active : state.p2Active;
      if (active && active.ident === ident) active.tera = tera;
      state.log.push({ type: 'tera', text: `${ident?.split(': ')[1]} Terastallized into ${tera}!` });
    } else if (cmd === '-weather') {
      state.weather = parts[1] === 'none' ? '' : parts[1];
    } else if (cmd === '-fieldstart') {
      state.terrain = parts[1]?.replace('move: ', '') || '';
    } else if (cmd === '-fieldend') {
      state.terrain = '';
    } else if (cmd === '-supereffective') {
      state.log.push({ type: 'eff', text: "It's super effective!" });
    } else if (cmd === '-resisted') {
      state.log.push({ type: 'muted', text: "It's not very effective..." });
    } else if (cmd === '-immune') {
      state.log.push({ type: 'muted', text: "It doesn't affect the target..." });
    } else if (cmd === '-crit') {
      state.log.push({ type: 'eff', text: 'A critical hit!' });
    } else if (cmd === 'faint') {
      const ident = parts[1];
      const side = ident?.startsWith('p1') ? 'p1' : 'p2';
      const active = side === 'p1' ? state.p1Active : state.p2Active;
      if (active && active.ident === ident) {
        active.pct = 0;
        active.fainted = true;
      }
      const team = side === 'p1' ? state.p1Team : state.p2Team;
      if (team[ident]) {
        team[ident] = { ...team[ident], pct: 0, fainted: true };
      }
      state.log.push({ type: 'faint', text: `${ident?.split(': ')[1]} fainted!` });
    } else if (cmd === 'win') {
      state.winner = parts[1];
      state.log.push({ type: 'win', text: `${parts[1]} won the battle!` });
    } else if (cmd === 'tie') {
      state.winner = 'tie';
      state.log.push({ type: 'win', text: 'The battle ended in a tie!' });
    }
  }

  return state;
}

function ShowdownHpBar({ mon }) {
  if (!mon) return null;
  const boostEntries = Object.entries(mon.boosts || {}).filter(([, val]) => val !== 0);

  return (
    <div className="w-56 select-none bg-slate-950/85 backdrop-blur-sm border border-white/25 rounded-lg px-2.5 py-1.5 shadow-lg">
      <div className="flex items-center justify-between text-xs font-bold text-white mb-1">
        <span className="truncate flex items-center gap-1">
          <span>{mon.species}</span>
          {mon.gender === 'M' && <span className="text-sky-300">♂</span>}
          {mon.gender === 'F' && <span className="text-pink-300">♀</span>}
          {mon.tera && <span className={`type-badge type-${mon.tera}`}>{mon.tera}</span>}
        </span>
        <span className="px-1.5 py-0.2 rounded bg-white/15 text-[10px] font-mono ml-1 shrink-0">
          {mon.level}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <span className="text-[9px] font-extrabold tracking-wider text-amber-300 bg-black/50 px-1 rounded">
          HP
        </span>
        <div className="flex-1 h-2.5 bg-slate-700/90 rounded-full overflow-hidden border border-white/20 p-[1px]">
          <div
            className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${hpGradient(mon.pct)}`}
            style={{ width: `${mon.pct}%` }}
          />
        </div>
        <span className="text-[10px] font-mono font-bold text-white w-8 text-right shrink-0">
          {mon.pct}%
        </span>
      </div>

      {/* Stat Stages (Green for boosts, Red for drops) & Status */}
      {(boostEntries.length > 0 || mon.status) && (
        <div className="mt-1.5 flex flex-wrap gap-1 items-center">
          {mon.status && (
            <span className="px-1.5 py-0.2 rounded bg-purple-600 text-white text-[9px] font-bold uppercase tracking-wider">
              {mon.status}
            </span>
          )}
          {boostEntries.map(([stat, val]) => (
            <span
              key={stat}
              className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold border ${
                val > 0
                  ? 'bg-emerald-600/90 text-emerald-50 border-emerald-400'
                  : 'bg-rose-600/90 text-rose-50 border-rose-400'
              }`}
            >
              {val > 0 ? `+${val}` : val} {STAT_LABELS[stat] || stat}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function TrainerSidebar({ name, avatar, revealedMap, totalCount, align = 'left' }) {
  const revealed = Object.values(revealedMap || {});
  const slots = Array.from({ length: totalCount || 6 }, (_, i) => revealed[i] || null);

  return (
    <div
      className={`w-20 sm:w-28 md:w-32 bg-white/60 dark:bg-slate-950/65 backdrop-blur-sm flex flex-col items-center p-1.5 sm:p-2 gap-1.5 z-10 ${
        align === 'left'
          ? 'justify-end border-r border-white/40 dark:border-slate-700/60'
          : 'justify-start border-l border-white/40 dark:border-slate-700/60'
      }`}
    >
      <div className="text-[10px] sm:text-[11px] font-bold text-[#182942] dark:text-slate-100 truncate max-w-full text-center drop-shadow-xs">
        {name}
      </div>
      <img
        src={getTrainerAvatarUrl(avatar, name)}
        alt={name}
        className="w-12 h-12 sm:w-16 sm:h-16 object-contain drop-shadow"
      />
      <div className="grid grid-cols-3 gap-1 bg-white/50 dark:bg-slate-900/60 p-1.5 rounded-md border border-white/50 dark:border-slate-700/60">
        {slots.map((mon, idx) =>
          mon ? (
            <div key={idx} className="w-6 h-6 flex items-center justify-center" title={`${mon.species} (${mon.pct}%)`}>
              <img
                src={getStaticSpriteUrl(toSpriteId(mon.species))}
                onError={(e) => handleSpriteFallback(e, toSpriteId(mon.species))}
                alt={mon.species}
                className={`w-6 h-6 object-contain ${mon.fainted ? 'opacity-30 grayscale' : ''}`}
              />
            </div>
          ) : (
            <div key={idx} className="w-6 h-6 flex items-center justify-center">
              <PokeballIcon />
            </div>
          )
        )}
      </div>
    </div>
  );
}

export default function BattleView({ battle, moveMap = {}, onChoose, onForfeit, onSendBattleChat, onToggleTimer }) {
  const [teraChecked, setTeraChecked] = useState(false);
  const [megaChecked, setMegaChecked] = useState(false);
  const [zMoveChecked, setZMoveChecked] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [trackId, setTrackId] = useState(musicPlayer.currentTrack.id);
  const [musicOn, setMusicOn] = useState(musicPlayer.playing);

  // 2-minute battle timer (turns off only when both sides turn it off)
  const [myTimerOn, setMyTimerOn] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(120);

  // Pick a deterministic random background for each battle
  const bgUrl = useMemo(() => {
    let h = 0;
    const id = String(battle.battleId || 'default');
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return BATTLE_BACKGROUNDS[h % BATTLE_BACKGROUNDS.length];
  }, [battle.battleId]);

  // Canvas & sprite animations
  const [fxQueue, setFxQueue] = useState([]);
  const [spriteAnim, setSpriteAnim] = useState(null); // { attacker, kind }
  const [enterAnim, setEnterAnim] = useState({ p1: false, p2: false });
  const [faintAnim, setFaintAnim] = useState({ p1: false, p2: false });
  const [megaBanner, setMegaBanner] = useState(null);
  const [zMoveBanner, setZMoveBanner] = useState(null);
  const lastProcessedRef = useRef(0);
  const fxSeqRef = useRef(1);
  const logEndRef = useRef(null);

  const parsed = useMemo(() => parseProtocol(battle.lines || []), [battle.lines]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [parsed.log.length]);

  const isP2View = battle.side === 'p2';
  const oppTimerOn = battle.isBot ? false : (isP2View ? battle.p1Timer !== false : battle.p2Timer !== false);
  const timerActive = (myTimerOn || oppTimerOn) && !parsed.winner;

  // Reset 2-minute timer on each new turn
  useEffect(() => {
    setSecondsLeft(120);
  }, [parsed.turn]);

  // Countdown tick
  useEffect(() => {
    if (!timerActive) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          if (battle.side !== 'spectator' && !parsed.winner) {
            onForfeit(battle.battleId, battle.side);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [timerActive, battle.battleId, battle.side, parsed.winner]);

  // Process newly arriving protocol lines for Entry, Faint, Move, Boost, Mega, and 4s Z-Move animations
  useEffect(() => {
    const lines = battle.lines || [];
    if (lines.length <= lastProcessedRef.current) return;
    const newLines = lines.slice(lastProcessedRef.current);
    lastProcessedRef.current = lines.length;

    const newFx = [];
    let zPending = false;

    for (const line of newLines) {
      if (!line.startsWith('|')) continue;
      const parts = line.split('|').slice(1);
      const cmd = parts[0];

      if (cmd === 'switch' || cmd === 'drag' || cmd === 'replace') {
        const ident = parts[1] || '';
        const rawSide = ident.startsWith('p1') ? 'p1' : 'p2';
        const viewSide = isP2View ? (rawSide === 'p1' ? 'p2' : 'p1') : rawSide;
        setEnterAnim((prev) => ({ ...prev, [viewSide]: true }));
        setFaintAnim((prev) => ({ ...prev, [viewSide]: false }));
        setTimeout(() => setEnterAnim((prev) => ({ ...prev, [viewSide]: false })), 600);
      } else if (cmd === 'faint') {
        const ident = parts[1] || '';
        const rawSide = ident.startsWith('p1') ? 'p1' : 'p2';
        const viewSide = isP2View ? (rawSide === 'p1' ? 'p2' : 'p1') : rawSide;
        setFaintAnim((prev) => ({ ...prev, [viewSide]: true }));
        setTimeout(() => setFaintAnim((prev) => ({ ...prev, [viewSide]: false })), 680);
      } else if (cmd === '-mega') {
        const ident = parts[1] || '';
        const pokeName = ident.split(': ')[1] || 'Pokémon';
        const rawSide = ident.startsWith('p1') ? 'p1' : 'p2';
        const viewSide = isP2View ? (rawSide === 'p1' ? 'p2' : 'p1') : rawSide;
        newFx.push({ id: fxSeqRef.current++, kind: 'mega', target: viewSide });
        setMegaBanner(pokeName);
        setTimeout(() => setMegaBanner(null), 2200);
      } else if (cmd === '-zpower') {
        zPending = true;
      } else if (cmd === '-boost' || cmd === '-unboost') {
        const ident = parts[1] || '';
        const rawSide = ident.startsWith('p1') ? 'p1' : 'p2';
        const viewSide = isP2View ? (rawSide === 'p1' ? 'p2' : 'p1') : rawSide;
        newFx.push({
          id: fxSeqRef.current++,
          kind: cmd === '-boost' ? 'boost' : 'unboost',
          target: viewSide,
        });
      } else if (cmd === 'move') {
        const ident = parts[1] || '';
        const moveName = parts[2] || 'Attack';
        const rawSide = ident.startsWith('p1') ? 'p1' : 'p2';
        const viewAttacker = isP2View ? (rawSide === 'p1' ? 'p2' : 'p1') : rawSide;
        const mInfo = moveMap[moveName.toLowerCase()] || { type: 'Normal', category: 'Physical' };
        const color = TYPE_HEX[mInfo.type] || '#60a5fa';

        if (zPending || line.includes('[zeffect]')) {
          zPending = false;
          newFx.push({
            id: fxSeqRef.current++,
            kind: 'zmove',
            attacker: viewAttacker,
            color,
            moveName,
          });
          setZMoveBanner(moveName);
          setTimeout(() => setZMoveBanner(null), 4000);
        } else {
          newFx.push({
            id: fxSeqRef.current++,
            kind: 'move',
            attacker: viewAttacker,
            moveType: mInfo.type,
            category: mInfo.category,
            color,
            moveName,
          });
          setSpriteAnim({ attacker: viewAttacker, kind: mInfo.category });
          setTimeout(() => setSpriteAnim(null), 700);
        }
      }
    }

    if (newFx.length > 0) {
      setFxQueue((prev) => [...prev.slice(-20), ...newFx]);
    }
  }, [battle.lines, moveMap, isP2View]);

  const myActive = isP2View ? parsed.p2Active : parsed.p1Active;
  const oppActive = isP2View ? parsed.p1Active : parsed.p2Active;
  const myName = isP2View ? battle.p2 : battle.p1;
  const oppName = isP2View ? battle.p1 : battle.p2;
  const myAvatar = isP2View ? battle.p2Avatar || 'blue' : battle.p1Avatar || 'red';
  const oppAvatar = isP2View ? battle.p1Avatar || 'red' : battle.p2Avatar || 'leon';
  const myTeamMap = isP2View ? parsed.p2Team : parsed.p1Team;
  const oppTeamMap = isP2View ? parsed.p1Team : parsed.p2Team;

  const req = battle.request;
  const activeReq = req?.active?.[0];
  const sideTeam = req?.side?.pokemon || [];
  const mustSwitch = Boolean(req?.forceSwitch?.[0]);
  const isTeamPreview = Boolean(req?.teamPreview);

  const hasZMove = Boolean(activeReq?.canZMove?.some(Boolean));
  const hasMega = Boolean(activeReq?.canMegaEvo);

  const handleMove = (idx) => {
    let modifier = '';
    if (megaChecked && hasMega) modifier = ' mega';
    else if (zMoveChecked && hasZMove && activeReq?.canZMove?.[idx]) modifier = ' zmove';
    else if (teraChecked && activeReq?.canTerastallize) modifier = ' terastallize';

    onChoose(battle.battleId, battle.side, `move ${idx + 1}${modifier}`);
    setTeraChecked(false);
    setMegaChecked(false);
    setZMoveChecked(false);
  };

  const handleSwitch = (idx) => {
    onChoose(battle.battleId, battle.side, `switch ${idx + 1}`);
  };

  const handleChatSubmit = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendBattleChat(battle.battleId, chatInput.trim());
    setChatInput('');
  };

  const toggleMusic = () => {
    if (musicOn) {
      musicPlayer.pause();
      setMusicOn(false);
    } else {
      musicPlayer.play(trackId);
      setMusicOn(true);
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto p-3 grid grid-cols-1 lg:grid-cols-12 gap-3">
      {/* LEFT: Battle Stage + Controls */}
      <div className="lg:col-span-8 flex flex-col gap-2.5">
        {/* 3-Column Showdown Battle Canvas with Random Ground-Focused Background */}
        <div
          className="showdown-panel overflow-hidden relative flex items-stretch min-h-[380px] border-2 border-[#7b93b2] dark:border-[#334155] bg-cover bg-bottom"
          style={{ backgroundImage: `url('${bgUrl}')`, backgroundPosition: 'center bottom' }}
        >
          <TrainerSidebar
            name={myName}
            avatar={myAvatar}
            revealedMap={myTeamMap}
            totalCount={isP2View ? parsed.p2Count : parsed.p1Count}
            align="left"
          />

          {/* Center Arena */}
          <div className="flex-1 relative flex flex-col justify-between p-3 overflow-hidden">
            {/* 60fps Canvas Battle FX Layer */}
            <BattleFxCanvas fxQueue={fxQueue} />

            {/* Top HUD */}
            <div className="flex items-center justify-between z-10">
              <div className="flex items-center gap-1.5">
                <div className="px-2.5 py-1 rounded bg-slate-950/75 text-white text-xs font-bold border border-white/20">
                  Turn {parsed.turn}
                </div>
                <button
                  onClick={() => {
                    const next = !myTimerOn;
                    setMyTimerOn(next);
                    if (onToggleTimer) onToggleTimer(battle.battleId, battle.side, next);
                  }}
                  title={timerActive ? 'Click to turn off your timer (stops when both sides turn off)' : 'Timer Off — Click to turn on'}
                  className={`px-2 py-1 rounded text-[11px] font-bold flex items-center gap-1 border cursor-pointer ${
                    timerActive
                      ? secondsLeft <= 20
                        ? 'bg-rose-600/90 text-white border-rose-300 animate-pulse'
                        : 'bg-slate-950/75 text-amber-300 border-amber-400/50'
                      : 'bg-slate-900/60 text-slate-400 border-white/20'
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  {timerActive
                    ? `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`
                    : 'Timer Off'}
                </button>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {parsed.weather && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/90 text-white text-[10px] font-bold">
                    {parsed.weather}
                  </span>
                )}
                {parsed.terrain && (
                  <span className="px-2 py-0.5 rounded bg-emerald-600/90 text-white text-[10px] font-bold">
                    {parsed.terrain}
                  </span>
                )}
                <button
                  onClick={toggleMusic}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 border cursor-pointer ${
                    musicOn
                      ? 'bg-emerald-600/90 text-white border-emerald-400'
                      : 'bg-slate-950/75 text-slate-200 border-white/25'
                  }`}
                >
                  <Music className="w-3 h-3" /> {musicOn ? 'Music On' : 'Play Music'}
                </button>
                <select
                  value={trackId}
                  onChange={(e) => {
                    setTrackId(e.target.value);
                    if (musicOn) musicPlayer.play(e.target.value);
                  }}
                  className="bg-slate-950/80 text-white text-[10px] rounded px-1.5 py-0.5 border border-white/25 outline-none"
                >
                  {BATTLE_TRACKS.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Opponent Active Pokémon */}
            <div className="flex flex-col items-end pr-4 sm:pr-10 mt-2 z-10 relative">
              <ShowdownHpBar mon={oppActive} />
              <div className="w-36 h-28 flex items-center justify-center mt-1">
                {oppActive && (!oppActive.fainted || faintAnim.p2) && (
                  <img
                    src={getAniSpriteUrl(toSpriteId(oppActive.species), false)}
                    onError={(e) => handleSpriteFallback(e, toSpriteId(oppActive.species), false)}
                    alt={oppActive.species}
                    className={`max-h-28 object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)] ${
                      faintAnim.p2
                        ? 'anim-faint'
                        : enterAnim.p2
                        ? 'anim-enter'
                        : spriteAnim?.attacker === 'p2'
                        ? 'anim-lunge-p2'
                        : spriteAnim?.attacker === 'p1' && spriteAnim.kind !== 'Status'
                        ? 'anim-hit-shake'
                        : ''
                    }`}
                  />
                )}
              </div>
            </div>

            {/* Player Active Pokémon */}
            <div className="flex flex-col items-start pl-4 sm:pl-10 mb-1 z-10 relative">
              <ShowdownHpBar mon={myActive} />
              <div className="w-40 h-32 flex items-center justify-center mt-1">
                {myActive && (!myActive.fainted || faintAnim.p1) && (
                  <img
                    src={getAniSpriteUrl(toSpriteId(myActive.species), true)}
                    onError={(e) => handleSpriteFallback(e, toSpriteId(myActive.species), true)}
                    alt={myActive.species}
                    className={`max-h-32 object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)] ${
                      faintAnim.p1
                        ? 'anim-faint'
                        : enterAnim.p1
                        ? 'anim-enter'
                        : spriteAnim?.attacker === 'p1'
                        ? 'anim-lunge-p1'
                        : spriteAnim?.attacker === 'p2' && spriteAnim.kind !== 'Status'
                        ? 'anim-hit-shake'
                        : ''
                    }`}
                  />
                )}
              </div>
            </div>

            {/* Mega Evolution Callout */}
            {megaBanner && (
              <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
                <div className="px-5 py-2 rounded-full bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-500 text-white font-extrabold text-sm tracking-wider shadow-2xl border border-white/60">
                  ✨ {megaBanner} Mega Evolved! ✨
                </div>
              </div>
            )}

            {/* 4-Second Z-Move Callout */}
            {zMoveBanner && (
              <div className="anim-zmove absolute inset-0 flex flex-col items-center justify-center z-30 pointer-events-none">
                <div className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 text-slate-950 font-black text-base sm:text-lg tracking-widest uppercase shadow-[0_0_40px_rgba(251,191,36,0.95)] border-2 border-white">
                  ⚡ Z-MOVE: {zMoveBanner}! ⚡
                </div>
                <div className="mt-2 text-xs font-bold text-amber-200 tracking-wider uppercase drop-shadow">
                  Maximum Z-Power Unleashed!
                </div>
              </div>
            )}
          </div>

          <TrainerSidebar
            name={oppName}
            avatar={oppAvatar}
            revealedMap={oppTeamMap}
            totalCount={isP2View ? parsed.p1Count : parsed.p2Count}
            align="right"
          />

          {parsed.winner && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-40">
              <div className="bg-white dark:bg-[#161f33] rounded-xl p-6 text-center shadow-2xl border-2 border-amber-400">
                <Trophy className="w-10 h-10 text-amber-500 mx-auto mb-2" />
                <div className="text-lg font-bold text-[#182c47] dark:text-white">
                  {parsed.winner === 'tie' ? 'Battle Ended in a Tie!' : `${parsed.winner} Wins!`}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Controls Panel */}
        {battle.side === 'spectator' ? (
          <div className="showdown-panel p-3 text-center text-xs">
            You are spectating <strong>{battle.p1}</strong> vs <strong>{battle.p2}</strong>.
          </div>
        ) : parsed.winner ? (
          <div className="showdown-panel p-3 text-center text-xs font-bold">
            Battle finished! Check the battle log or return to Home / Masters League.
          </div>
        ) : !req || req.wait ? (
          <div className="showdown-panel p-4 text-center text-xs text-slate-500 dark:text-slate-300">
            Waiting for opponent's move...
          </div>
        ) : (
          <div className="showdown-panel p-3 flex flex-col gap-3">
            {isTeamPreview && (
              <div className="text-xs font-bold text-blue-800 dark:text-blue-200 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 p-2 rounded">
                Team Preview: Choose your lead Pokémon below!
              </div>
            )}

            {mustSwitch && (
              <div className="text-xs font-bold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 p-2 rounded flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" /> Choose a Pokémon to switch in!
              </div>
            )}

            {/* Moves + Mega / Z-Move / Tera Activation */}
            {activeReq && !mustSwitch && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold">Attack</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {hasMega && (
                      <button
                        type="button"
                        onClick={() => {
                          setMegaChecked((v) => !v);
                          setZMoveChecked(false);
                          setTeraChecked(false);
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-extrabold cursor-pointer flex items-center gap-1.5 border transition-all ${
                          megaChecked
                            ? 'bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-500 text-white border-white shadow-md scale-105'
                            : 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5" /> Mega Evolve
                      </button>
                    )}

                    {hasZMove && (
                      <button
                        type="button"
                        onClick={() => {
                          setZMoveChecked((v) => !v);
                          setMegaChecked(false);
                          setTeraChecked(false);
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-extrabold cursor-pointer flex items-center gap-1.5 border transition-all ${
                          zMoveChecked
                            ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 border-white shadow-md scale-105'
                            : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" /> Z-Power
                      </button>
                    )}

                    {activeReq.canTerastallize && (
                      <button
                        type="button"
                        onClick={() => {
                          setTeraChecked((v) => !v);
                          setMegaChecked(false);
                          setZMoveChecked(false);
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-extrabold cursor-pointer flex items-center gap-1.5 border transition-all ${
                          teraChecked
                            ? 'bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 text-white border-white shadow-md scale-105'
                            : 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300 border-cyan-300 dark:border-cyan-700'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Terastallize ({activeReq.canTerastallize})
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {activeReq.moves.map((m, idx) => {
                    const zEntry = activeReq.canZMove?.[idx];
                    const displayName = zMoveChecked && zEntry ? zEntry.move : m.move;
                    const mInfo = moveMap[m.move.toLowerCase()] || { type: 'Normal', category: 'Physical', basePower: 0 };
                    const typeColor = TYPE_HEX[mInfo.type] || '#64748b';
                    const isDisabled = m.disabled || (zMoveChecked && !zEntry);

                    return (
                      <button
                        key={m.id + idx}
                        disabled={isDisabled}
                        onClick={() => handleMove(idx)}
                        style={
                          isDisabled
                            ? undefined
                            : zMoveChecked && zEntry
                            ? {
                                background: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 50%, #d97706 100%)',
                                color: '#111827',
                              }
                            : {
                                background: `linear-gradient(145deg, ${typeColor}ee 0%, ${typeColor}bb 100%)`,
                                color: '#ffffff',
                              }
                        }
                        className={`relative overflow-hidden p-2.5 rounded-lg border text-left transition-all shadow-sm ${
                          isDisabled
                            ? 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-400 cursor-not-allowed'
                            : 'border-white/40 hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer'
                        }`}
                      >
                        <div className="font-extrabold text-xs truncate drop-shadow-xs">{displayName}</div>
                        <div className="flex items-center justify-between mt-1.5 text-[10px] font-bold opacity-95">
                          <span className="px-1.5 py-0.2 rounded bg-black/25 uppercase">
                            {mInfo.type} • {mInfo.category?.slice(0, 4)}
                          </span>
                          <span className="font-mono">
                            {m.pp}/{m.maxpp}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Switch Team */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold">Switch</span>
                <button
                  onClick={() => onForfeit(battle.battleId, battle.side)}
                  className="px-2.5 py-1 rounded-md bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/50 text-rose-600 dark:text-rose-300 text-[11px] font-bold cursor-pointer flex items-center gap-1"
                >
                  <Flag className="w-3 h-3" /> Forfeit
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                {sideTeam.map((mon, idx) => {
                  const spName = mon.details.split(',')[0];
                  const hp = parseHp(mon.condition);
                  const disabled = (!isTeamPreview && mon.active) || hp.fainted;
                  return (
                    <button
                      key={idx}
                      disabled={disabled}
                      onClick={() =>
                        isTeamPreview
                          ? onChoose(battle.battleId, battle.side, `team ${idx + 1}`)
                          : handleSwitch(idx)
                      }
                      className={`p-2 rounded-lg border text-left flex flex-col gap-1 transition-all ${
                        disabled
                          ? 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 opacity-55 cursor-not-allowed'
                          : 'bg-gradient-to-b from-white to-[#eef4fb] dark:from-[#1e293b] dark:to-[#151e2e] border-[#9cb0c7] dark:border-[#3b4c68] hover:border-blue-500 hover:-translate-y-0.5 cursor-pointer shadow-xs'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <img
                          src={getStaticSpriteUrl(toSpriteId(spName))}
                          onError={(e) => handleSpriteFallback(e, toSpriteId(spName))}
                          alt={spName}
                          className="w-7 h-7 object-contain shrink-0"
                        />
                        <span className="font-bold text-[11px] truncate">{spName}</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full bg-gradient-to-r ${hpGradient(hp.pct)}`}
                          style={{ width: `${hp.pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT: Battle Log & Battle Chat */}
      <div className="lg:col-span-4 showdown-panel flex flex-col h-[560px] overflow-hidden">
        <div className="p-2.5 bg-[#e8f0f8] dark:bg-[#1b263b] border-b border-[#c5d2e3] dark:border-[#2d3b52] font-bold text-xs">
          Battle Log &amp; Chat
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 flex flex-col gap-1 bg-white dark:bg-[#0f172a] text-xs">
          {parsed.log.map((entry, idx) => (
            <div
              key={idx}
              className={
                entry.type === 'turn'
                  ? 'font-bold text-sm text-[#182c47] dark:text-blue-300 border-b border-slate-200 dark:border-slate-700 pb-0.5 mt-2'
                  : entry.type === 'win'
                  ? 'font-bold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 px-2 py-1 rounded my-1'
                  : entry.type === 'mega'
                  ? 'font-bold text-fuchsia-700 dark:text-fuchsia-300 bg-fuchsia-50 dark:bg-fuchsia-950/40 px-2 py-0.5 rounded'
                  : entry.type === 'zmove'
                  ? 'font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded'
                  : entry.type === 'boost'
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : entry.type === 'unboost'
                  ? 'text-rose-600 dark:text-rose-400 font-semibold'
                  : entry.type === 'eff'
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : entry.type === 'faint'
                  ? 'text-rose-700 dark:text-rose-400 font-bold'
                  : entry.type === 'muted'
                  ? 'text-slate-400 italic'
                  : ''
              }
            >
              {entry.text}
            </div>
          ))}

          {(battle.chat || []).map((c, idx) => (
            <div key={`c-${idx}`} className="bg-[#f4f7fb] dark:bg-slate-800 px-2 py-1 rounded border border-[#e1e9f3] dark:border-slate-700">
              <strong className="text-blue-700 dark:text-blue-400">{c.rank}{c.user}:</strong> {c.text}
            </div>
          ))}
          <div ref={logEndRef} />
        </div>

        <form onSubmit={handleChatSubmit} className="p-2 bg-[#eef3f9] dark:bg-[#161f33] border-t border-[#c5d2e3] dark:border-[#2d3b52] flex gap-1.5">
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Chat in battle..."
            className="flex-1 px-2.5 py-1 text-xs bg-white dark:bg-[#0f172a] border border-[#9cb0c7] dark:border-[#334155] rounded outline-none dark:text-white"
          />
          <button
            type="submit"
            className="px-3 py-1 showdown-btn bg-blue-600 text-white text-xs cursor-pointer flex items-center gap-1"
          >
            <Send className="w-3 h-3" />
          </button>
        </form>
      </div>
    </div>
  );
}
