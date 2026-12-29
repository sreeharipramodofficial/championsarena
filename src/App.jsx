import React, { useState, useEffect, useRef } from 'react';
import TopBar from './components/TopBar';
import HomeLobby from './components/HomeLobby';
import TeamBuilder from './components/TeamBuilder';
import ChatRoom from './components/ChatRoom';
import BattleView from './components/BattleView';
import LeaguesHub from './components/LeaguesHub';
import AuthModal from './components/AuthModal';
import { musicPlayer } from './utils/music';
import { Swords, Check, X } from 'lucide-react';

const STARTER_TEAMS = [
  {
    id: 'starter-ou',
    name: 'Champions OU Sample',
    format: 'gen9ou',
    sets: [
      {
        name: '',
        species: 'Dragapult',
        item: 'Choice Specs',
        ability: 'Infiltrator',
        moves: ['Draco Meteor', 'Shadow Ball', 'Flamethrower', 'U-turn'],
        nature: 'Timid',
        evs: { hp: 0, atk: 0, def: 0, spa: 252, spd: 4, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        level: 100,
        teraType: 'Ghost',
      },
      {
        name: '',
        species: 'Corviknight',
        item: 'Leftovers',
        ability: 'Mirror Armor',
        moves: ['Brave Bird', 'Body Press', 'Defog', 'Roost'],
        nature: 'Impish',
        evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        level: 100,
        teraType: 'Dragon',
      },
      {
        name: '',
        species: 'Cinderace',
        item: 'Heavy-Duty Boots',
        ability: 'Libero',
        moves: ['Pyro Ball', 'High Jump Kick', 'U-turn', 'Court Change'],
        nature: 'Jolly',
        evs: { hp: 0, atk: 252, def: 0, spa: 0, spd: 4, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        level: 100,
        teraType: 'Fire',
      },
      {
        name: '',
        species: 'Clefable',
        item: 'Leftovers',
        ability: 'Magic Guard',
        moves: ['Moonblast', 'Stealth Rock', 'Thunder Wave', 'Moonlight'],
        nature: 'Bold',
        evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        level: 100,
        teraType: 'Water',
      },
      {
        name: '',
        species: 'Dragonite',
        item: 'Heavy-Duty Boots',
        ability: 'Multiscale',
        moves: ['Dragon Dance', 'Extreme Speed', 'Earthquake', 'Roost'],
        nature: 'Adamant',
        evs: { hp: 0, atk: 252, def: 0, spa: 0, spd: 4, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        level: 100,
        teraType: 'Normal',
      },
      {
        name: '',
        species: 'Alomomola',
        item: 'Rocky Helmet',
        ability: 'Regenerator',
        moves: ['Flip Turn', 'Wish', 'Protect', 'Scald'],
        nature: 'Bold',
        evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        level: 100,
        teraType: 'Fairy',
      },
    ],
  },
];

export default function App() {
  const [dex, setDex] = useState({ species: [], items: [], abilities: [], formats: [] });
  const [moveMap, setMoveMap] = useState({});
  const [rooms, setRooms] = useState([]);
  const [news, setNews] = useState([]);
  const [leagues, setLeagues] = useState([]);
  const [gyms, setGyms] = useState([]);

  const [self, setSelf] = useState(() => {
    let cid = localStorage.getItem('ca_cid');
    if (!cid) {
      cid = `http-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem('ca_cid', cid);
    }
    const savedName = localStorage.getItem('ca_name') || `Trainer${Math.floor(1000 + Math.random() * 9000)}`;
    const isMetros = savedName.toLowerCase() === 'metros';
    return {
      id: cid,
      name: savedName,
      rank: isMetros ? '#' : '',
      avatar: isMetros ? 'metros-custom' : localStorage.getItem('ca_avatar') || 'red',
    };
  });
  const [showAuth, setShowAuth] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('ca_theme') || 'light');
  const [users, setUsers] = useState([]);
  const [activeBattles, setActiveBattles] = useState([]);

  const [tabs, setTabs] = useState([
    { id: 'home', label: 'Home', closable: false },
    { id: 'teambuilder', label: 'Teambuilder', closable: false },
    { id: 'leagues', label: 'Masters League', closable: false },
  ]);
  const [activeTab, setActiveTab] = useState('home');

  const [teams, setTeams] = useState(() => {
    try {
      const saved = localStorage.getItem('ca_teams');
      return saved ? JSON.parse(saved) : STARTER_TEAMS;
    } catch {
      return STARTER_TEAMS;
    }
  });
  const [selectedFormat, setSelectedFormat] = useState('gen9randombattle');
  const [selectedTeamId, setSelectedTeamId] = useState(teams[0]?.id || '');
  const [searching, setSearching] = useState(false);

  const [roomMessages, setRoomMessages] = useState({});
  const [battles, setBattles] = useState({}); // battleId -> { battleId, formatName, p1, p2, side, lines, request, chat }
  const [incomingChallenge, setIncomingChallenge] = useState(null);
  const [muted, setMuted] = useState(false);

  const wsRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('ca_theme', theme);
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('ca_teams', JSON.stringify(teams));
  }, [teams]);

  // Load Dex & Arena State
  useEffect(() => {
    fetch('/api/dex/bootstrap')
      .then((r) => r.json())
      .then((d) => setDex(d))
      .catch(console.error);

    fetch('/api/dex/moves')
      .then((r) => r.json())
      .then((d) => {
        const map = {};
        for (const m of d.moves || []) {
          map[m.name.toLowerCase()] = m;
        }
        setMoveMap(map);
      })
      .catch(console.error);

    fetch('/api/arena/state')
      .then((r) => r.json())
      .then((d) => {
        setRooms(d.rooms || []);
        setNews(d.news || []);
        setLeagues(d.leagues || []);
        setGyms(d.gyms || []);
      })
      .catch(console.error);
  }, []);

  // WebSocket Connection
  useEffect(() => {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      const savedName = localStorage.getItem('ca_name');
      const savedAvatar = localStorage.getItem('ca_avatar') || 'red';
      if (savedName) {
        ws.send(JSON.stringify({ type: 'set_name', name: savedName, avatar: savedAvatar }));
      } else if (savedAvatar) {
        ws.send(JSON.stringify({ type: 'set_avatar', avatar: savedAvatar }));
      }
    };

    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);

      if (msg.type === 'welcome') {
        setSelf((prev) => ({ ...msg.self, name: prev.name || msg.self.name }));
        setUsers(msg.users || []);
        setActiveBattles(msg.activeBattles || []);
        if (msg.roomHistory) {
          setRoomMessages((prev) => ({ ...prev, ...msg.roomHistory }));
        }
      } else if (msg.type === 'self_update') {
        setSelf(msg.self);
      } else if (msg.type === 'presence') {
        setUsers(msg.users || []);
        setActiveBattles(msg.activeBattles || []);
      } else if (msg.type === 'rooms_update') {
        setRooms(msg.rooms || []);
      } else if (msg.type === 'news_update') {
        setNews(msg.news || []);
      } else if (msg.type === 'leagues_update') {
        setLeagues(msg.leagues || []);
      } else if (msg.type === 'gyms_update') {
        setGyms(msg.gyms || []);
      } else if (msg.type === 'room_joined') {
        setRoomMessages((prev) => ({ ...prev, [msg.roomId]: msg.history || [] }));
      } else if (msg.type === 'chat_message') {
        setRoomMessages((prev) => ({
          ...prev,
          [msg.roomId]: [...(prev[msg.roomId] || []), msg.message],
        }));
      } else if (msg.type === 'search_status') {
        setSearching(msg.searching);
      } else if (msg.type === 'challenge_received') {
        setIncomingChallenge(msg.challenge);
      } else if (msg.type === 'battle_init') {
        if (!muted) musicPlayer.play();
        setBattles((prev) => ({
          ...prev,
          [msg.battleId]: {
            battleId: msg.battleId,
            formatId: msg.formatId,
            formatName: msg.formatName,
            p1: msg.p1,
            p2: msg.p2,
            p1Avatar: msg.p1Avatar || 'red',
            p2Avatar: msg.p2Avatar || 'leon',
            side: msg.side,
            lines: [],
            request: null,
            chat: [],
          },
        }));
        const tabId = `battle:${msg.battleId}`;
        setTabs((prev) =>
          prev.some((t) => t.id === tabId)
            ? prev
            : [...prev, { id: tabId, label: `${msg.p1} vs ${msg.p2}`, closable: true }]
        );
        setActiveTab(tabId);
      } else if (msg.type === 'battle_output') {
        setBattles((prev) => {
          const b = prev[msg.battleId];
          if (!b) return prev;
          return { ...prev, [msg.battleId]: { ...b, lines: [...b.lines, ...msg.lines] } };
        });
      } else if (msg.type === 'battle_request') {
        setBattles((prev) => {
          const b = prev[msg.battleId];
          if (!b) return prev;
          return { ...prev, [msg.battleId]: { ...b, request: msg.request } };
        });
      } else if (msg.type === 'battle_chat') {
        setBattles((prev) => {
          const b = prev[msg.battleId];
          if (!b) return prev;
          return { ...prev, [msg.battleId]: { ...b, chat: [...b.chat, msg] } };
        });
      } else if (msg.type === 'battle_timer') {
        setBattles((prev) => {
          const b = prev[msg.battleId];
          if (!b) return prev;
          const field = msg.side === 'p1' ? 'p1Timer' : 'p2Timer';
          return { ...prev, [msg.battleId]: { ...b, [field]: msg.enabled } };
        });
      }
    };

    return () => ws.close();
  }, []);

  const sendWs = (payload) => {
    if (wsRef.current && wsRef.current.readyState === 1) {
      wsRef.current.send(JSON.stringify(payload));
      return true;
    }
    return false;
  };

  // HTTP Chat & Presence Polling Fallback (for Vercel / when WS is not connected)
  useEffect(() => {
    const poll = () => {
      if (wsRef.current && wsRef.current.readyState === 1) return;
      const roomId = activeTab.startsWith('room:') ? activeTab.slice(5) : 'masters-league';
      const params = new URLSearchParams({
        roomId,
        userId: self.id || 'guest',
        name: self.name || 'Trainer',
        avatar: self.avatar || 'red',
      });
      fetch(`/api/chat/poll?${params}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.users) setUsers(d.users);
          if (d.messages) setRoomMessages((prev) => ({ ...prev, [roomId]: d.messages }));
          if (d.self) setSelf((prev) => ({ ...prev, rank: d.self.rank, avatar: d.self.avatar }));
        })
        .catch(() => {});
    };
    poll();
    const t = setInterval(poll, 2500);
    return () => clearInterval(t);
  }, [activeTab, self.id, self.name, self.avatar]);

  const handleSendChat = async (roomId, text) => {
    if (sendWs({ type: 'chat_send', roomId, text })) return;
    try {
      const res = await fetch('/api/chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId,
          userId: self.id,
          name: self.name || 'Trainer',
          avatar: self.avatar || 'red',
          text,
        }),
      });
      const d = await res.json();
      if (d.messages) setRoomMessages((prev) => ({ ...prev, [roomId]: d.messages }));
      if (d.users) setUsers(d.users);
      if (d.self) setSelf((prev) => ({ ...prev, rank: d.self.rank, avatar: d.self.avatar }));
    } catch (err) {
      console.error(err);
    }
  };

  const getSelectedTeamSets = (fmtId = selectedFormat) => {
    const fmt = dex.formats.find((f) => f.id === fmtId);
    if (fmt && !fmt.teamRequired) return null;
    const t = teams.find((x) => x.id === selectedTeamId) || teams[0];
    return t?.sets || null;
  };

  const handleStartBotBattle = async () => {
    const payload = {
      type: 'battle_bot',
      formatId: selectedFormat,
      team: getSelectedTeamSets(selectedFormat),
    };
    if (sendWs(payload)) return;
    try {
      const res = await fetch('/api/battle/bot/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formatId: selectedFormat,
          p1Name: self.name || 'Trainer',
          p1Avatar: self.avatar || 'red',
          team: getSelectedTeamSets(selectedFormat),
        }),
      });
      const b = await res.json();
      if (!b.battleId) return;
      if (!muted) musicPlayer.play();
      setBattles((prev) => ({
        ...prev,
        [b.battleId]: { ...b, chat: [] },
      }));
      const tabId = `battle:${b.battleId}`;
      setTabs((prev) =>
        prev.some((t) => t.id === tabId)
          ? prev
          : [...prev, { id: tabId, label: `${b.p1} vs ${b.p2}`, closable: true }]
      );
      setActiveTab(tabId);
    } catch (err) {
      console.error(err);
    }
  };

  const handleBattleChoose = async (battleId, side, choice) => {
    const b = battles[battleId];
    if (b?.httpBot) {
      try {
        const res = await fetch('/api/battle/bot/choose', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            httpBot: b.httpBot,
            choice,
            prevLineCount: b.lines.length,
          }),
        });
        const d = await res.json();
        setBattles((prev) => {
          const cur = prev[battleId];
          if (!cur) return prev;
          return {
            ...prev,
            [battleId]: {
              ...cur,
              lines: d.allLines || [...cur.lines, ...(d.newLines || [])],
              request: d.request,
              httpBot: { ...cur.httpBot, choices: d.choices || cur.httpBot.choices },
            },
          };
        });
      } catch (err) {
        console.error(err);
      }
      return;
    }
    sendWs({ type: 'battle_choice', battleId, side, choice });
  };

  const handleBattleForfeit = (battleId, side) => {
    const b = battles[battleId];
    if (b?.httpBot) {
      setBattles((prev) => {
        const cur = prev[battleId];
        if (!cur) return prev;
        return {
          ...prev,
          [battleId]: { ...cur, lines: [...cur.lines, `|win|${cur.p2}`] },
        };
      });
      return;
    }
    sendWs({ type: 'battle_forfeit', battleId, side });
  };

  const handleAuthSuccess = (user) => {
    const isMetros = user.name?.toLowerCase() === 'metros';
    const nextAvatar = isMetros ? 'metros-custom' : (user.avatar || 'red');
    const nextRank = isMetros ? '#' : (user.rank || '');
    localStorage.setItem('ca_name', user.name);
    localStorage.setItem('ca_avatar', nextAvatar);
    setSelf((prev) => ({ ...prev, name: user.name, rank: nextRank, avatar: nextAvatar }));
    sendWs({ type: 'set_name', name: user.name, avatar: nextAvatar });
  };

  const handleSelectAvatar = (avatar) => {
    localStorage.setItem('ca_avatar', avatar);
    setSelf((prev) => ({ ...prev, avatar }));
    sendWs({ type: 'set_avatar', avatar });
  };

  const handleOpenRoom = (roomId) => {
    sendWs({ type: 'join_room', roomId });
    const room = rooms.find((r) => r.id === roomId);
    const tabId = `room:${roomId}`;
    setTabs((prev) =>
      prev.some((t) => t.id === tabId)
        ? prev
        : [...prev, { id: tabId, label: room?.name || roomId, closable: true }]
    );
    setActiveTab(tabId);
  };

  const handleCloseTab = (tabId) => {
    if (tabId.startsWith('room:')) {
      sendWs({ type: 'leave_room', roomId: tabId.slice(5) });
    } else if (tabId.startsWith('battle:')) {
      sendWs({ type: 'leave_battle', battleId: tabId.slice(7) });
    }
    setTabs((prev) => prev.filter((t) => t.id !== tabId));
    if (activeTab === tabId) setActiveTab('home');
  };

  const handlePostNews = async (title, body) => {
    await fetch('/api/news', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body, author: self.name }),
    });
  };

  const handleCreateLeague = async (payload) => {
    const res = await fetch('/api/leagues', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.leagues) setLeagues(data.leagues);
  };

  const handleJoinLeague = async (leagueId) => {
    const res = await fetch(`/api/leagues/${leagueId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerName: self.name }),
    });
    const data = await res.json();
    if (data.leagues) setLeagues(data.leagues);
  };

  const handleStartLeague = async (leagueId) => {
    const res = await fetch(`/api/leagues/${leagueId}/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actor: self.name }),
    });
    const data = await res.json();
    if (data.leagues) setLeagues(data.leagues);
  };

  const handleReportMatch = async (leagueId, matchId, winner) => {
    const res = await fetch(`/api/leagues/${leagueId}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matchId, winner, actor: self.name }),
    });
    const data = await res.json();
    if (data.leagues) setLeagues(data.leagues);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar
        tabs={tabs}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onCloseTab={handleCloseTab}
        self={self}
        onOpenAuth={() => setShowAuth(true)}
        muted={muted}
        onToggleMute={() =>
          setMuted((m) => {
            const next = !m;
            musicPlayer.setMuted(next);
            return next;
          })
        }
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onAuthSuccess={handleAuthSuccess}
          currentAvatar={self.avatar}
          onSelectAvatar={handleSelectAvatar}
          currentUser={self}
        />
      )}

      {/* Incoming Challenge Banner */}
      {incomingChallenge && (
        <div className="bg-amber-50 border-b border-amber-300 px-4 py-2 flex items-center justify-between text-xs shadow-sm">
          <div className="flex items-center gap-2 font-bold text-amber-900">
            <Swords className="w-4 h-4 text-amber-600" />
            <span>
              <strong>{incomingChallenge.fromName}</strong> challenged you to{' '}
              <strong>{incomingChallenge.formatName}</strong>!
            </span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                sendWs({
                  type: 'accept_challenge',
                  challengeId: incomingChallenge.id,
                  team: getSelectedTeamSets(incomingChallenge.formatId),
                });
                setIncomingChallenge(null);
              }}
              className="px-3 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Accept
            </button>
            <button
              onClick={() => {
                sendWs({ type: 'decline_challenge', challengeId: incomingChallenge.id });
                setIncomingChallenge(null);
              }}
              className="px-3 py-1 rounded bg-rose-600 text-white font-bold cursor-pointer flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Decline
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'home' && (
          <HomeLobby
            formats={dex.formats}
            teams={teams}
            selectedFormat={selectedFormat}
            onSelectFormat={setSelectedFormat}
            selectedTeamId={selectedTeamId}
            onSelectTeamId={setSelectedTeamId}
            searching={searching}
            onSearchBattle={() =>
              sendWs({
                type: 'search_battle',
                formatId: selectedFormat,
                team: getSelectedTeamSets(selectedFormat),
              })
            }
            onCancelSearch={() => sendWs({ type: 'cancel_search' })}
            onBattleBot={handleStartBotBattle}
            onOpenTab={setActiveTab}
            onOpenRoom={handleOpenRoom}
            onCreateRoom={(name) => sendWs({ type: 'create_room', name })}
            onPostNews={handlePostNews}
            onChallengeUser={(u) =>
              sendWs({
                type: 'challenge_user',
                targetId: u.id,
                formatId: selectedFormat,
                team: getSelectedTeamSets(selectedFormat),
              })
            }
            onSpectateBattle={(battleId) => sendWs({ type: 'spectate_battle', battleId })}
            news={news}
            rooms={rooms}
            users={users}
            activeBattles={activeBattles}
            self={self}
          />
        )}

        {activeTab === 'teambuilder' && (
          <TeamBuilder teams={teams} setTeams={setTeams} dex={dex} formats={dex.formats} />
        )}

        {activeTab === 'leagues' && (
          <LeaguesHub
            leagues={leagues}
            formats={dex.formats}
            self={self}
            users={users}
            onCreateLeague={handleCreateLeague}
            onJoinLeague={handleJoinLeague}
            onStartLeague={handleStartLeague}
            onReportMatch={handleReportMatch}
            onLaunchLeagueBattle={(league, match, oppUser) =>
              sendWs({
                type: 'challenge_user',
                targetId: oppUser.id,
                formatId: league.format,
                team: getSelectedTeamSets(league.format),
                leagueId: league.id,
                matchId: match.id,
              })
            }
          />
        )}

        {activeTab.startsWith('room:') && (() => {
          const roomId = activeTab.slice(5);
          const room = rooms.find((r) => r.id === roomId) || { id: roomId, name: roomId, description: '' };
          return (
            <ChatRoom
              room={room}
              messages={roomMessages[roomId] || []}
              users={users}
              gyms={gyms}
              self={self}
              onSendChat={handleSendChat}
              onChallengeUser={(u) =>
                sendWs({
                  type: 'challenge_user',
                  targetId: u.id,
                  formatId: selectedFormat,
                  team: getSelectedTeamSets(selectedFormat),
                })
              }
              onOpenLeagues={() => setActiveTab('leagues')}
            />
          );
        })()}

        {activeTab.startsWith('battle:') && (() => {
          const bId = activeTab.slice(7);
          const battle = battles[bId];
          if (!battle) return null;
          return (
            <BattleView
              battle={battle}
              moveMap={moveMap}
              onChoose={handleBattleChoose}
              onForfeit={handleBattleForfeit}
              onSendBattleChat={(battleId, text) => {
                if (!sendWs({ type: 'battle_chat', battleId, text })) {
                  setBattles((prev) => {
                    const cur = prev[battleId];
                    if (!cur) return prev;
                    return {
                      ...prev,
                      [battleId]: {
                        ...cur,
                        chat: [...(cur.chat || []), { user: self.name, rank: self.rank, text }],
                      },
                    };
                  });
                }
              }}
              onToggleTimer={(battleId, side, enabled) =>
                sendWs({ type: 'battle_timer', battleId, side, enabled })
              }
            />
          );
        })()}
      </main>
    </div>
  );
}
