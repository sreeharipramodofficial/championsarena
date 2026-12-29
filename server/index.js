const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const cors = require('cors');
const { WebSocketServer } = require('ws');

const { BattleStreams, Teams, RandomPlayerAI } = require('@pkmn/sim');
const {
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
} = require('./dexService');
const { readStore, writeStore } = require('./store');
const BattleManager = require('./battleManager');

const PORT = process.env.PORT || 3000;
const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// --- REST API: Pokédex & Teambuilder ---
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, name: 'Champions Arena' });
});

app.get('/api/dex/bootstrap', (_req, res) => {
  res.json({
    species: getAllSpecies(),
    items: getAllItems(),
    abilities: getAllAbilities(),
    formats: getFormats(),
  });
});

app.get('/api/dex/moves', (_req, res) => {
  res.json({ moves: getAllMoves() });
});

app.get('/api/dex/learnset/:speciesId', async (req, res) => {
  try {
    const moves = await getLearnsetForSpecies(req.params.speciesId);
    res.json({ moves });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/teams/import', (req, res) => {
  const { text } = req.body || {};
  res.json({ sets: importTeamText(text || '') });
});

app.post('/api/teams/export', (req, res) => {
  const { sets } = req.body || {};
  res.json({ text: exportTeamText(sets || []) });
});

app.post('/api/teams/validate', (req, res) => {
  const { formatId, sets } = req.body || {};
  res.json(validateTeam(formatId || 'gen9ou', sets || []));
});

// --- Stateless HTTP Bot Battle (works on Vercel serverless & local) ---
async function replayStatelessBotBattle({ engineFormat, seed, p1Name, p1Packed, p2Packed, choices = [] }) {
  const stream = new BattleStreams.BattleStream();
  const streams = BattleStreams.getPlayerStreams(stream);
  const lines = [];
  let lastReq = null;
  let ended = false;

  const omniDone = (async () => {
    for await (const chunk of streams.omniscient) {
      for (const l of chunk.split('\n').filter(Boolean)) {
        lines.push(l);
        if (l.startsWith('|win|') || l.startsWith('|tie|')) ended = true;
      }
    }
  })();

  const p1Done = (async () => {
    for await (const chunk of streams.p1) {
      for (const l of chunk.split('\n')) {
        if (l.startsWith('|request|')) {
          const raw = l.slice('|request|'.length);
          if (raw) lastReq = JSON.parse(raw);
        }
      }
    }
  })();

  const ai = new RandomPlayerAI(streams.p2, { seed });
  ai.start().catch(() => {});

  streams.omniscient.write(
    `>start ${JSON.stringify({ formatid: engineFormat, seed })}\n` +
    `>player p1 ${JSON.stringify({ name: p1Name, team: p1Packed })}\n` +
    `>player p2 ${JSON.stringify({ name: 'Champions Bot', team: p2Packed })}\n`
  );

  for (const c of choices) {
    await new Promise((r) => setTimeout(r, 15));
    streams.p1.write(c);
  }
  await new Promise((r) => setTimeout(r, 40));
  stream.destroy();
  await Promise.allSettled([omniDone, p1Done]);
  return { lines, request: lastReq, ended };
}

app.post('/api/battle/bot/start', async (req, res) => {
  try {
    const { formatId = 'gen9randombattle', p1Name = 'Trainer', p1Avatar = 'red', team = null } = req.body || {};
    const formats = getFormats();
    const fmt = formats.find((f) => f.id === formatId) || formats[0];
    const engineFormat = fmt.id === 'gen9randombattle' ? 'gen9anythinggoes' : fmt.id;

    const resolvedP1 = team && team.length > 0 ? team : await generateRandomTeam(6);
    const resolvedP2 = await generateRandomTeam(6);
    const p1Packed = Teams.pack(resolvedP1);
    const p2Packed = Teams.pack(resolvedP2);
    const seed = [
      Math.floor(1 + Math.random() * 65000),
      Math.floor(1 + Math.random() * 65000),
      Math.floor(1 + Math.random() * 65000),
      Math.floor(1 + Math.random() * 65000),
    ];

    const state = await replayStatelessBotBattle({
      engineFormat,
      seed,
      p1Name,
      p1Packed,
      p2Packed,
      choices: [],
    });

    res.json({
      battleId: `bot-${Date.now()}`,
      formatId: fmt.id,
      formatName: fmt.name,
      engineFormat,
      p1: p1Name,
      p2: 'Champions Bot',
      p1Avatar: p1Name.toLowerCase() === 'metros' ? 'metros-custom' : p1Avatar,
      p2Avatar: 'leon',
      side: 'p1',
      isBot: true,
      httpBot: { engineFormat, seed, p1Name, p1Packed, p2Packed, choices: [] },
      lines: state.lines,
      request: state.request,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/battle/bot/choose', async (req, res) => {
  try {
    const { httpBot, choice, prevLineCount = 0 } = req.body || {};
    if (!httpBot || !choice) return res.status(400).json({ error: 'Invalid battle state' });
    const nextChoices = [...(httpBot.choices || []), choice];
    const state = await replayStatelessBotBattle({
      engineFormat: httpBot.engineFormat,
      seed: httpBot.seed,
      p1Name: httpBot.p1Name,
      p1Packed: httpBot.p1Packed,
      p2Packed: httpBot.p2Packed,
      choices: nextChoices,
    });
    res.json({
      newLines: state.lines.slice(prevLineCount),
      allLines: state.lines,
      request: state.request,
      choices: nextChoices,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/teams/random', async (_req, res) => {
  const sets = await generateRandomTeam(6);
  res.json({ sets });
});

// --- REST API: Auth & Avatars ---
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

app.post('/api/auth/register', (req, res) => {
  const { name, password, confirmPassword, avatar } = req.body || {};
  const cleanName = String(name || '').trim().slice(0, 20);
  if (!cleanName || !password) {
    return res.status(400).json({ error: 'Trainer name and password are required.' });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters.' });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match.' });
  }
  const store = readStore();
  const key = cleanName.toLowerCase();
  if (store.users[key]) {
    return res.status(409).json({ error: 'This trainer name is already registered. Please log in.' });
  }
  const { salt, hash } = hashPassword(password);
  const rank = store.ranks[key] || (key === 'metros' ? '#' : '');
  const cleanAvatar = String(avatar || 'red').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'red';
  store.users[key] = {
    name: cleanName,
    passwordHash: hash,
    salt,
    avatar: cleanAvatar,
    rank,
    createdAt: Date.now(),
  };
  writeStore(store);
  res.json({ user: { name: cleanName, avatar: cleanAvatar, rank } });
});

app.post('/api/auth/login', (req, res) => {
  const { name, password, avatar } = req.body || {};
  const cleanName = String(name || '').trim();
  const key = cleanName.toLowerCase();
  const store = readStore();
  const record = store.users[key];
  if (!record) {
    return res.status(404).json({ error: 'Account not found. Please register first.' });
  }
  const { hash } = hashPassword(String(password || ''), record.salt);
  if (hash !== record.passwordHash) {
    return res.status(401).json({ error: 'Incorrect password.' });
  }
  if (avatar) {
    record.avatar = String(avatar).toLowerCase().replace(/[^a-z0-9-]/g, '') || record.avatar;
    writeStore(store);
  }
  const rank = store.ranks[key] || record.rank || '';
  res.json({ user: { name: record.name, avatar: record.avatar || 'red', rank } });
});

// --- REST API: Rooms, News, Leagues ---
app.get('/api/arena/state', (_req, res) => {
  const store = readStore();
  res.json({
    rooms: store.rooms,
    news: store.news,
    leagues: store.leagues,
    ranks: store.ranks,
    gyms: store.gyms || [],
  });
});

app.post('/api/gyms/assign', (req, res) => {
  const { gymId, leader, avatar, actor } = req.body || {};
  const store = readStore();
  const actorKey = String(actor || '').toLowerCase();
  if (actorKey !== 'metros' && store.ranks[actorKey] !== '#') {
    return res.status(403).json({ error: 'Only metros can appoint Gym Leaders.' });
  }
  const gym = (store.gyms || []).find((g) => g.id === gymId);
  if (!gym) return res.status(404).json({ error: 'Gym not found' });
  if (leader) gym.leader = leader.trim();
  if (avatar) gym.avatar = avatar;
  writeStore(store);
  broadcastAll({ type: 'gyms_update', gyms: store.gyms });
  res.json({ gyms: store.gyms });
});

app.post('/api/news', (req, res) => {
  const { title, body, author } = req.body || {};
  if (!title || !body) return res.status(400).json({ error: 'Title and body required' });
  const store = readStore();
  const authorKey = String(author || '').toLowerCase();
  if (authorKey !== 'metros' && store.ranks[authorKey] !== '#') {
    return res.status(403).json({ error: 'Only the Administrator (metros) can post official news.' });
  }
  const item = {
    id: `news-${Date.now()}`,
    title,
    body,
    author: author || 'League Host',
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  };
  store.news.unshift(item);
  writeStore(store);
  broadcastAll({ type: 'news_update', news: store.news });
  res.json({ item, news: store.news });
});

app.post('/api/leagues', (req, res) => {
  const { name, format, type, host, maxPlayers, description } = req.body || {};
  const store = readStore();
  const actorKey = String(host || '').toLowerCase();
  if (actorKey !== 'metros' && store.ranks[actorKey] !== '#') {
    return res.status(403).json({ error: 'Only metros can host or create leagues.' });
  }
  if (!name) return res.status(400).json({ error: 'League name is required' });
  const league = {
    id: `league-${Date.now()}`,
    name,
    format: format || 'gen9ou',
    type: type || 'round-robin',
    host: host || 'Commissioner',
    status: 'registration',
    maxPlayers: Number(maxPlayers) || 8,
    description: description || 'Official Champions Arena League.',
    createdAt: Date.now(),
    players: host ? [{ name: host, wins: 0, losses: 0, points: 0 }] : [],
    matches: [],
  };
  store.leagues.unshift(league);
  writeStore(store);
  broadcastAll({ type: 'leagues_update', leagues: store.leagues });
  res.json({ league, leagues: store.leagues });
});

app.post('/api/leagues/:id/join', (req, res) => {
  const { playerName } = req.body || {};
  if (!playerName) return res.status(400).json({ error: 'Player name required' });
  const store = readStore();
  const league = store.leagues.find((l) => l.id === req.params.id);
  if (!league) return res.status(404).json({ error: 'League not found' });
  if (league.players.some((p) => p.name.toLowerCase() === playerName.toLowerCase())) {
    return res.json({ league, leagues: store.leagues });
  }
  if (league.players.length >= league.maxPlayers) {
    return res.status(400).json({ error: 'League is full' });
  }
  league.players.push({ name: playerName, wins: 0, losses: 0, points: 0 });
  writeStore(store);
  broadcastAll({ type: 'leagues_update', leagues: store.leagues });
  res.json({ league, leagues: store.leagues });
});

app.post('/api/leagues/:id/start', (req, res) => {
  const { actor } = req.body || {};
  const store = readStore();
  const actorKey = String(actor || '').toLowerCase();
  if (actorKey !== 'metros' && store.ranks[actorKey] !== '#') {
    return res.status(403).json({ error: 'Only metros can start leagues.' });
  }
  const league = store.leagues.find((l) => l.id === req.params.id);
  if (!league) return res.status(404).json({ error: 'League not found' });
  if (league.players.length < 2) {
    return res.status(400).json({ error: 'Need at least 2 players to start' });
  }
  const matches = [];
  let matchNum = 1;
  if (league.type === 'round-robin') {
    for (let i = 0; i < league.players.length; i++) {
      for (let j = i + 1; j < league.players.length; j++) {
        matches.push({
          id: `m-${Date.now()}-${matchNum++}`,
          round: 1,
          p1: league.players[i].name,
          p2: league.players[j].name,
          winner: null,
          status: 'pending',
          battleId: null,
        });
      }
    }
  } else {
    // Single elimination bracket Round 1
    const shuffled = [...league.players].sort(() => Math.random() - 0.5);
    for (let i = 0; i < shuffled.length; i += 2) {
      if (shuffled[i + 1]) {
        matches.push({
          id: `m-${Date.now()}-${matchNum++}`,
          round: 1,
          p1: shuffled[i].name,
          p2: shuffled[i + 1].name,
          winner: null,
          status: 'pending',
          battleId: null,
        });
      }
    }
  }
  league.status = 'active';
  league.matches = matches;
  writeStore(store);
  broadcastAll({ type: 'leagues_update', leagues: store.leagues });
  res.json({ league, leagues: store.leagues });
});

app.post('/api/leagues/:id/report', (req, res) => {
  const { matchId, winner, actor } = req.body || {};
  const store = readStore();
  const actorKey = String(actor || '').toLowerCase();
  if (actorKey !== 'metros' && store.ranks[actorKey] !== '#') {
    return res.status(403).json({ error: 'Only metros can report league match results.' });
  }
  const league = store.leagues.find((l) => l.id === req.params.id);
  if (!league) return res.status(404).json({ error: 'League not found' });
  const match = league.matches.find((m) => m.id === matchId);
  if (!match) return res.status(404).json({ error: 'Match not found' });
  if (match.status === 'completed') return res.json({ league, leagues: store.leagues });

  recordLeagueMatchResult(store, league, match, winner);
  writeStore(store);
  broadcastAll({ type: 'leagues_update', leagues: store.leagues });
  res.json({ league, leagues: store.leagues });
});

function recordLeagueMatchResult(store, league, match, winner) {
  match.winner = winner;
  match.status = 'completed';
  const p1 = league.players.find((p) => p.name.toLowerCase() === match.p1.toLowerCase());
  const p2 = league.players.find((p) => p.name.toLowerCase() === match.p2.toLowerCase());
  if (p1 && p2) {
    if (winner.toLowerCase() === p1.name.toLowerCase()) {
      p1.wins += 1;
      p1.points += 3;
      p2.losses += 1;
    } else if (winner.toLowerCase() === p2.name.toLowerCase()) {
      p2.wins += 1;
      p2.points += 3;
      p1.losses += 1;
    }
  }
  if (league.matches.every((m) => m.status === 'completed')) {
    league.status = 'completed';
  }
}

// Serve built frontend in production if dist/ exists
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

// --- Real-time State ---
const clients = new Map(); // clientId -> { ws, id, name, rank, rooms: Set, mutedUntil }
const roomMessages = new Map(); // roomId -> Array<{ id, user, rank, text, ts, isSystem }>
const searchQueue = new Map(); // formatId -> Array<{ clientId, team }>
const pendingChallenges = new Map(); // challengeId -> { id, fromId, fromName, toId, toName, formatId, formatName, team }
let clientSeq = 1;

function getRankForName(name) {
  const store = readStore();
  return store.ranks[name.toLowerCase()] || '';
}

function sendToClient(clientId, payload) {
  const c = clients.get(clientId);
  if (c && c.ws.readyState === 1) {
    c.ws.send(JSON.stringify(payload));
  }
}

function broadcastAll(payload) {
  const raw = JSON.stringify(payload);
  for (const c of clients.values()) {
    if (c.ws.readyState === 1) c.ws.send(raw);
  }
}

function broadcastRoom(roomId, payload) {
  const raw = JSON.stringify(payload);
  for (const c of clients.values()) {
    if (c.rooms.has(roomId) && c.ws.readyState === 1) {
      c.ws.send(raw);
    }
  }
}

function getOnlineUsers() {
  return Array.from(clients.values()).map((c) => ({
    id: c.id,
    name: c.name,
    rank: c.rank,
    avatar: c.avatar || 'red',
    rooms: Array.from(c.rooms),
  }));
}

function broadcastUsersAndCounts() {
  broadcastAll({
    type: 'presence',
    users: getOnlineUsers(),
    activeBattles: battleManager.getActiveBattlesSummary(),
  });
}

function getRoomMessagesForToday(roomId) {
  const store = readStore();
  return store.roomMessages[roomId] || roomMessages.get(roomId) || [];
}

function pushRoomMessage(roomId, msg) {
  const store = readStore();
  if (!store.roomMessages[roomId]) store.roomMessages[roomId] = [];
  store.roomMessages[roomId].push(msg);
  if (store.roomMessages[roomId].length > 300) store.roomMessages[roomId].shift();
  writeStore(store);
  roomMessages.set(roomId, store.roomMessages[roomId]);
  broadcastRoom(roomId, { type: 'chat_message', roomId, message: msg });
}

const battleManager = new BattleManager({
  onBattleEnd: (battle) => {
    if (battle.leagueId && battle.matchId && battle.winner && battle.winner !== 'tie') {
      const store = readStore();
      const league = store.leagues.find((l) => l.id === battle.leagueId);
      if (league) {
        const match = league.matches.find((m) => m.id === battle.matchId);
        if (match && match.status !== 'completed') {
          recordLeagueMatchResult(store, league, match, battle.winner);
          writeStore(store);
          broadcastAll({ type: 'leagues_update', leagues: store.leagues });
        }
      }
    }
  },
  onBroadcastActiveBattles: () => {
    broadcastUsersAndCounts();
  },
});

const RANK_LEVEL = { '#': 5, '~': 5, '&': 4, '@': 3, '%': 2, '+': 1, '': 0 };

const ROLE_TO_SYMBOL = {
  admin: '#',
  administrator: '#',
  champion: '&',
  leader: '&',
  mod: '@',
  moderator: '@',
  driver: '%',
  globalvoice: '+',
  voice: '+',
  none: '',
  regular: '',
  deauth: '',
};

const httpPresence = new Map(); // id -> { id, name, rank, avatar, rooms, lastSeen }

function getMergedOnlineUsers() {
  const now = Date.now();
  const byName = new Map();
  for (const c of clients.values()) {
    byName.set(c.name.toLowerCase(), {
      id: c.id,
      name: c.name,
      rank: c.rank,
      avatar: c.avatar || 'red',
      rooms: Array.from(c.rooms),
    });
  }
  for (const [key, hp] of httpPresence.entries()) {
    if (now - hp.lastSeen > 30000) {
      httpPresence.delete(key);
      continue;
    }
    if (!byName.has(hp.name.toLowerCase())) {
      byName.set(hp.name.toLowerCase(), {
        id: hp.id,
        name: hp.name,
        rank: hp.rank,
        avatar: hp.avatar || 'red',
        rooms: hp.rooms || ['masters-league'],
      });
    }
  }
  return Array.from(byName.values());
}

function handleChatCommandOrMessage({ roomId, senderName, senderRank, text }) {
  if (text.startsWith('/')) {
    const [cmd, ...args] = text.slice(1).split(' ');
    const lowerCmd = cmd.toLowerCase();

    if ((lowerCmd === 'set' || lowerCmd === 'rank') && args.length >= 2) {
      let targetName;
      let newRank;
      if (lowerCmd === 'set') {
        const roleKey = args[0].toLowerCase();
        targetName = args[1];
        newRank = ROLE_TO_SYMBOL[roleKey] !== undefined ? ROLE_TO_SYMBOL[roleKey] : '+';
      } else {
        targetName = args[0];
        newRank = ['#', '~', '&', '@', '%', '+', 'none'].includes(args[1]) ? (args[1] === 'none' ? '' : args[1]) : '+';
      }
      const canPromote =
        senderName.toLowerCase() === 'metros' ||
        RANK_LEVEL[senderRank] >= 4 ||
        targetName.toLowerCase() === senderName.toLowerCase();

      if (canPromote) {
        const store = readStore();
        if (newRank) store.ranks[targetName.toLowerCase()] = newRank;
        else delete store.ranks[targetName.toLowerCase()];
        writeStore(store);

        for (const c of clients.values()) {
          if (c.name.toLowerCase() === targetName.toLowerCase()) {
            c.rank = newRank;
            sendToClient(c.id, { type: 'self_update', self: { id: c.id, name: c.name, rank: c.rank, avatar: c.avatar } });
          }
        }
        for (const hp of httpPresence.values()) {
          if (hp.name.toLowerCase() === targetName.toLowerCase()) {
            hp.rank = newRank;
          }
        }
        broadcastUsersAndCounts();
        pushRoomMessage(roomId, {
          id: `sys-${Date.now()}`,
          user: 'System',
          rank: '#',
          text: `${targetName} was assigned role ${newRank || 'Regular User'} by ${senderName}.`,
          ts: Date.now(),
          isSystem: true,
        });
      } else {
        pushRoomMessage(roomId, {
          id: `sys-${Date.now()}`,
          user: 'System',
          rank: '#',
          text: `${senderName}: Insufficient rank to assign roles.`,
          ts: Date.now(),
          isSystem: true,
        });
      }
      return;
    }

    if (lowerCmd === 'announce' && args.length > 0 && (senderName.toLowerCase() === 'metros' || RANK_LEVEL[senderRank] >= 3)) {
      pushRoomMessage(roomId, {
        id: `ann-${Date.now()}`,
        user: `${senderRank}${senderName}`,
        rank: senderRank,
        text: `📢 ANNOUNCEMENT: ${args.join(' ')}`,
        ts: Date.now(),
        isAnnouncement: true,
      });
      return;
    }
  }

  pushRoomMessage(roomId, {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    user: senderName,
    rank: senderRank,
    text,
    ts: Date.now(),
  });
}

// --- HTTP Chat & Presence Fallback (for Vercel / serverless) ---
app.get('/api/chat/poll', (req, res) => {
  const roomId = String(req.query.roomId || 'masters-league');
  const userId = String(req.query.userId || '').trim();
  const name = String(req.query.name || '').trim().slice(0, 20);
  const avatar = String(req.query.avatar || 'red');
  if (userId && name) {
    const rank = getRankForName(name);
    httpPresence.set(userId, {
      id: userId,
      name,
      rank,
      avatar: name.toLowerCase() === 'metros' ? 'metros-custom' : avatar,
      rooms: [roomId],
      lastSeen: Date.now(),
    });
  }
  res.json({
    messages: getRoomMessagesForToday(roomId),
    users: getMergedOnlineUsers(),
    self: name ? { id: userId, name, rank: getRankForName(name), avatar: name.toLowerCase() === 'metros' ? 'metros-custom' : avatar } : null,
  });
});

app.post('/api/chat/send', (req, res) => {
  const { roomId = 'masters-league', userId, name, avatar, text } = req.body || {};
  const cleanText = String(text || '').trim();
  const cleanName = String(name || 'Trainer').trim().slice(0, 20);
  if (!cleanText) return res.status(400).json({ error: 'Message required' });

  const senderRank = getRankForName(cleanName);
  if (userId) {
    httpPresence.set(userId, {
      id: userId,
      name: cleanName,
      rank: senderRank,
      avatar: cleanName.toLowerCase() === 'metros' ? 'metros-custom' : (avatar || 'red'),
      rooms: [roomId],
      lastSeen: Date.now(),
    });
  }
  handleChatCommandOrMessage({ roomId, senderName: cleanName, senderRank, text: cleanText });
  res.json({
    messages: getRoomMessagesForToday(roomId),
    users: getMergedOnlineUsers(),
    self: { id: userId, name: cleanName, rank: senderRank, avatar: cleanName.toLowerCase() === 'metros' ? 'metros-custom' : (avatar || 'red') },
  });
});

wss.on('connection', (ws) => {
  const id = `u${clientSeq++}`;
  const defaultName = `Trainer${Math.floor(1000 + Math.random() * 9000)}`;
  const client = {
    id,
    ws,
    name: defaultName,
    rank: '',
    avatar: 'red',
    rooms: new Set(['masters-league']),
    mutedUntil: 0,
  };
  clients.set(id, client);

  sendToClient(id, {
    type: 'welcome',
    self: { id: client.id, name: client.name, rank: client.rank, avatar: client.avatar },
    users: getOnlineUsers(),
    activeBattles: battleManager.getActiveBattlesSummary(),
    roomHistory: {
      'masters-league': getRoomMessagesForToday('masters-league'),
    },
  });
  broadcastUsersAndCounts();

  ws.on('message', async (raw) => {
    let data;
    try {
      data = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (data.type === 'set_name') {
      const clean = String(data.name || '').trim().slice(0, 20);
      if (!clean) return;
      client.name = clean;
      client.rank = getRankForName(clean);
      if (data.avatar) {
        client.avatar = String(data.avatar).toLowerCase().replace(/[^a-z0-9-]/g, '') || client.avatar;
      }
      sendToClient(id, { type: 'self_update', self: { id: client.id, name: client.name, rank: client.rank, avatar: client.avatar } });
      broadcastUsersAndCounts();
      return;
    }

    if (data.type === 'set_avatar') {
      client.avatar = String(data.avatar || 'red').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'red';
      sendToClient(id, { type: 'self_update', self: { id: client.id, name: client.name, rank: client.rank, avatar: client.avatar } });
      broadcastUsersAndCounts();
      return;
    }

    if (data.type === 'join_room') {
      const roomId = String(data.roomId || '').trim();
      if (!roomId) return;
      client.rooms.add(roomId);
      sendToClient(id, {
        type: 'room_joined',
        roomId,
        history: getRoomMessagesForToday(roomId),
      });
      return;
    }

    if (data.type === 'leave_room') {
      client.rooms.delete(data.roomId);
      return;
    }

    if (data.type === 'create_room') {
      if (client.name.toLowerCase() !== 'metros' && client.rank !== '#') {
        sendToClient(id, {
          type: 'chat_message',
          roomId: 'masters-league',
          message: {
            id: `sys-${Date.now()}`,
            user: 'System',
            rank: '#',
            text: 'Only the Administrator (metros) is permitted to create new chat rooms.',
            ts: Date.now(),
            isSystem: true,
          },
        });
        return;
      }
      const name = String(data.name || '').trim().slice(0, 28);
      if (!name) return;
      const roomId = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const store = readStore();
      if (!store.rooms.some((r) => r.id === roomId)) {
        store.rooms.push({
          id: roomId,
          name,
          category: 'Chat rooms',
          description: data.description || `Custom room created by ${client.name}`,
          subrooms: [],
        });
        writeStore(store);
        broadcastAll({ type: 'rooms_update', rooms: store.rooms });
      }
      client.rooms.add(roomId);
      sendToClient(id, { type: 'room_joined', roomId, history: roomMessages.get(roomId) || [] });
      return;
    }

    if (data.type === 'chat_send') {
      const roomId = String(data.roomId || 'masters-league');
      const text = String(data.text || '').trim();
      if (!text) return;

      if (Date.now() < client.mutedUntil) {
        sendToClient(id, {
          type: 'chat_message',
          roomId,
          message: { id: `sys-${Date.now()}`, user: 'System', rank: '~', text: 'You are currently muted in chat.', ts: Date.now(), isSystem: true },
        });
        return;
      }

      handleChatCommandOrMessage({
        roomId,
        senderName: client.name,
        senderRank: client.rank,
        text,
      });
      return;
    }

    // --- Matchmaking / Bot Battle / Challenge ---
    if (data.type === 'battle_bot') {
      const formats = getFormats();
      const fmt = formats.find((f) => f.id === data.formatId) || formats[0];
      await battleManager.createBattle({
        formatId: fmt.id,
        formatName: fmt.name,
        p1Name: client.name,
        p2Name: 'Champions Bot',
        p1Avatar: client.avatar || 'red',
        p2Avatar: 'leon',
        p1Team: data.team || null,
        p2Team: null,
        p1Send: (msg) => sendToClient(id, msg),
        p2Send: null,
        isBot: true,
      });
      return;
    }

    if (data.type === 'search_battle') {
      const formatId = data.formatId || 'gen9randombattle';
      const formats = getFormats();
      const fmt = formats.find((f) => f.id === formatId) || formats[0];
      if (!searchQueue.has(formatId)) searchQueue.set(formatId, []);
      const q = searchQueue.get(formatId);
      // Remove self if already queued
      const existingIdx = q.findIndex((item) => item.clientId === id);
      if (existingIdx !== -1) q.splice(existingIdx, 1);

      if (q.length > 0) {
        const opp = q.shift();
        const oppClient = clients.get(opp.clientId);
        if (oppClient) {
          sendToClient(id, { type: 'search_status', searching: false });
          sendToClient(opp.clientId, { type: 'search_status', searching: false });
          await battleManager.createBattle({
            formatId: fmt.id,
            formatName: fmt.name,
            p1Name: oppClient.name,
            p2Name: client.name,
            p1Avatar: oppClient.avatar || 'red',
            p2Avatar: client.avatar || 'blue',
            p1Team: opp.team,
            p2Team: data.team || null,
            p1Send: (msg) => sendToClient(opp.clientId, msg),
            p2Send: (msg) => sendToClient(id, msg),
            isBot: false,
          });
          return;
        }
      }
      q.push({ clientId: id, team: data.team || null });
      sendToClient(id, { type: 'search_status', searching: true, formatId });
      return;
    }

    if (data.type === 'cancel_search') {
      for (const q of searchQueue.values()) {
        const idx = q.findIndex((item) => item.clientId === id);
        if (idx !== -1) q.splice(idx, 1);
      }
      sendToClient(id, { type: 'search_status', searching: false });
      return;
    }

    if (data.type === 'challenge_user') {
      const target = Array.from(clients.values()).find(
        (c) => c.id === data.targetId || c.name.toLowerCase() === String(data.targetName || '').toLowerCase()
      );
      if (!target || target.id === id) return;
      const formats = getFormats();
      const fmt = formats.find((f) => f.id === data.formatId) || formats[0];
      const chId = `ch-${Date.now()}`;
      const ch = {
        id: chId,
        fromId: id,
        fromName: client.name,
        toId: target.id,
        toName: target.name,
        formatId: fmt.id,
        formatName: fmt.name,
        team: data.team || null,
        leagueId: data.leagueId || null,
        matchId: data.matchId || null,
      };
      pendingChallenges.set(chId, ch);
      sendToClient(target.id, {
        type: 'challenge_received',
        challenge: {
          id: chId,
          fromName: client.name,
          formatId: fmt.id,
          formatName: fmt.name,
          leagueId: ch.leagueId,
          matchId: ch.matchId,
        },
      });
      return;
    }

    if (data.type === 'accept_challenge') {
      const ch = pendingChallenges.get(data.challengeId);
      if (!ch || ch.toId !== id) return;
      pendingChallenges.delete(ch.id);
      const fromClient = clients.get(ch.fromId);
      await battleManager.createBattle({
        formatId: ch.formatId,
        formatName: ch.formatName,
        p1Name: ch.fromName,
        p2Name: ch.toName,
        p1Avatar: fromClient?.avatar || 'red',
        p2Avatar: client.avatar || 'blue',
        p1Team: ch.team,
        p2Team: data.team || null,
        p1Send: (msg) => sendToClient(ch.fromId, msg),
        p2Send: (msg) => sendToClient(ch.toId, msg),
        isBot: false,
        leagueId: ch.leagueId,
        matchId: ch.matchId,
      });
      return;
    }

    if (data.type === 'decline_challenge') {
      pendingChallenges.delete(data.challengeId);
      return;
    }

    if (data.type === 'battle_choice') {
      battleManager.choose(data.battleId, data.side, data.choice);
      return;
    }

    if (data.type === 'battle_forfeit') {
      battleManager.forfeit(data.battleId, data.side);
      return;
    }

    if (data.type === 'battle_timer') {
      const battle = battleManager.battles.get(data.battleId);
      if (!battle) return;
      const msg = {
        type: 'battle_timer',
        battleId: data.battleId,
        side: data.side,
        enabled: Boolean(data.enabled),
      };
      if (battle.p1Send) battle.p1Send(msg);
      if (battle.p2Send) battle.p2Send(msg);
      for (const specSend of battle.spectators.values()) specSend(msg);
      return;
    }

    if (data.type === 'spectate_battle') {
      battleManager.addSpectator(data.battleId, id, (msg) => sendToClient(id, msg));
      return;
    }

    if (data.type === 'leave_battle') {
      battleManager.removeSpectator(data.battleId, id);
      return;
    }

    if (data.type === 'battle_chat') {
      const battle = battleManager.battles.get(data.battleId);
      if (!battle) return;
      const msg = {
        type: 'battle_chat',
        battleId: data.battleId,
        user: client.name,
        rank: client.rank,
        text: String(data.text || '').trim(),
      };
      if (battle.p1Send) battle.p1Send(msg);
      if (battle.p2Send) battle.p2Send(msg);
      for (const specSend of battle.spectators.values()) specSend(msg);
    }
  });

  ws.on('close', () => {
    clients.delete(id);
    for (const q of searchQueue.values()) {
      const idx = q.findIndex((item) => item.clientId === id);
      if (idx !== -1) q.splice(idx, 1);
    }
    broadcastUsersAndCounts();
  });
});

if (process.env.VERCEL) {
  module.exports = app;
} else {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Champions Arena server running at http://localhost:${PORT}`);
  });
}
