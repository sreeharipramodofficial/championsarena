const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.VERCEL ? '/tmp/champions-arena-data' : path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const DEFAULT_STORE = {
  rooms: [
    {
      id: 'masters-league',
      name: 'Masters League',
      category: 'Official chat rooms',
      description: 'Official Masters League chat room! Challenge trainers, register for the league, and battle live.',
      subrooms: [],
    },
  ],
  news: [
    {
      id: 'news-1',
      title: 'Masters League — Season 1 Open!',
      body: 'Welcome to Champions Arena! Register your trainer account, pick your Showdown avatar, join the Masters League, and battle live in the cheering Sword & Shield stadium.',
      author: 'metros',
      date: 'Dec 29, 2026',
    },
    {
      id: 'news-2',
      title: 'Gym Challenges & National Dex Cup',
      body: 'Challenge the Masters League Gyms and compete in Gen 9 OU, Random Battles, Doubles OU, and National Dex with full Mega & Tera support.',
      author: 'metros',
      date: 'Dec 28, 2026',
    },
  ],
  leagues: [
    {
      id: 'league-masters-s1',
      name: 'Masters League — Season 1',
      format: 'gen9ou',
      type: 'round-robin',
      host: 'metros',
      status: 'registration',
      maxPlayers: 16,
      description: 'Flagship Gen 9 OU Masters League hosted by metros. Register your trainer and battle for the Champion title!',
      createdAt: Date.now() - 86400000,
      players: [
        { name: 'metros', wins: 2, losses: 0, points: 6 },
        { name: 'Cynthia', wins: 1, losses: 1, points: 3 },
        { name: 'Leon', wins: 1, losses: 1, points: 3 },
        { name: 'Nemona', wins: 0, losses: 2, points: 0 },
      ],
      matches: [
        { id: 'm1', round: 1, p1: 'metros', p2: 'Nemona', winner: 'metros', status: 'completed', battleId: null },
        { id: 'm2', round: 1, p1: 'Cynthia', p2: 'Leon', winner: 'Cynthia', status: 'completed', battleId: null },
        { id: 'm3', round: 2, p1: 'metros', p2: 'Cynthia', winner: 'metros', status: 'completed', battleId: null },
        { id: 'm4', round: 2, p1: 'Leon', p2: 'Nemona', winner: 'Leon', status: 'completed', battleId: null },
        { id: 'm5', round: 3, p1: 'metros', p2: 'Leon', winner: null, status: 'pending', battleId: null },
        { id: 'm6', round: 3, p1: 'Cynthia', p2: 'Nemona', winner: null, status: 'pending', battleId: null },
      ],
    },
  ],
  // Persistent user ranks: '#' Admin, '&' Leader, '@' Mod, '%' Driver, '+' Voice
  ranks: {
    metros: '#',
    admin: '#',
  },
  // 8 Masters League Gym Leaders
  gyms: [
    { id: 'gym-ground', type: 'Ground', leader: 'Clay', avatar: 'giovanni', badge: 'Earthquake Badge' },
    { id: 'gym-fairy', type: 'Fairy', leader: 'Valerie', avatar: 'diantha', badge: 'Pixie Badge' },
    { id: 'gym-water', type: 'Water', leader: 'Wallace', avatar: 'wallace', badge: 'Tidal Badge' },
    { id: 'gym-psychic', type: 'Psychic', leader: 'Sabrina', avatar: 'cynthia', badge: 'Mind Badge' },
    { id: 'gym-ghost', type: 'Ghost', leader: 'Morty', avatar: 'n', badge: 'Phantom Badge' },
    { id: 'gym-fighting', type: 'Fighting', leader: 'Bea', avatar: 'may', badge: 'Valor Badge' },
    { id: 'gym-dragon', type: 'Dragon', leader: 'metros', avatar: 'metros-custom', badge: 'Draco Badge' },
    { id: 'gym-electric', type: 'Electric', leader: 'Volkner', avatar: 'ethan', badge: 'Volt Badge' },
  ],
  // Registered users: { [lowercaseName]: { name, passwordHash, salt, avatar, rank, createdAt } }
  users: {},
  chatDate: new Date().toDateString(),
  roomMessages: {},
};

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2));
  }
}

function readStore() {
  ensureStore();
  try {
    const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
    if (!parsed.users) parsed.users = {};
    if (!parsed.ranks) parsed.ranks = { metros: '#' };
    if (!parsed.ranks.metros || parsed.ranks.metros === '~') parsed.ranks.metros = '#';
    const today = new Date().toDateString();
    if (parsed.chatDate !== today) {
      parsed.chatDate = today;
      parsed.roomMessages = {};
    }
    if (!parsed.roomMessages) parsed.roomMessages = {};
    return parsed;
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_STORE));
  }
}

function writeStore(data) {
  ensureStore();
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2));
}

module.exports = {
  readStore,
  writeStore,
};
