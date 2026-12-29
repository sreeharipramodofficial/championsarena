const { BattleStreams, Teams, RandomPlayerAI } = require('@pkmn/sim');
const { generateRandomTeam } = require('./dexService');

class BattleManager {
  constructor({ onBattleEnd, onBroadcastActiveBattles }) {
    this.battles = new Map();
    this.onBattleEnd = onBattleEnd;
    this.onBroadcastActiveBattles = onBroadcastActiveBattles;
    this.counter = 1;
  }

  getActiveBattlesSummary() {
    const list = [];
    for (const b of this.battles.values()) {
      if (!b.ended) {
        list.push({
          id: b.id,
          format: b.formatName,
          formatId: b.formatId,
          p1: b.p1Name,
          p2: b.p2Name,
          turn: b.turn,
          spectators: b.spectators.size,
          isBot: b.isBot,
          leagueId: b.leagueId || null,
          matchId: b.matchId || null,
        });
      }
    }
    return list;
  }

  async createBattle({
    formatId = 'gen9randombattle',
    formatName = '[Gen 9] Random Battle',
    p1Name,
    p2Name,
    p1Avatar = 'red',
    p2Avatar = 'leon',
    p1Team,
    p2Team,
    p1Send,
    p2Send,
    isBot = false,
    leagueId = null,
    matchId = null,
  }) {
    const battleId = `battle-${formatId}-${this.counter++}`;
    const resolvedP1Team = p1Team && p1Team.length > 0 ? p1Team : await generateRandomTeam(6);
    const resolvedP2Team = p2Team && p2Team.length > 0 ? p2Team : await generateRandomTeam(6);

    const engineFormat = formatId === 'gen9randombattle' ? 'gen9anythinggoes' : formatId;

    const stream = new BattleStreams.BattleStream();
    const streams = BattleStreams.getPlayerStreams(stream);

    const battle = {
      id: battleId,
      formatId,
      formatName,
      engineFormat,
      p1Name,
      p2Name,
      p1Avatar,
      p2Avatar,
      isBot,
      leagueId,
      matchId,
      turn: 0,
      ended: false,
      winner: null,
      log: [],
      spectators: new Map(), // clientId -> sendFn
      p1Send,
      p2Send,
      p1Request: null,
      p2Request: null,
      streams,
      chatHistory: [],
    };

    this.battles.set(battleId, battle);

    // Notify players that battle started
    const initPayload = {
      type: 'battle_init',
      battleId,
      formatId,
      formatName,
      p1: p1Name,
      p2: p2Name,
      p1Avatar,
      p2Avatar,
      isBot,
      leagueId,
      matchId,
    };
    p1Send({ ...initPayload, side: 'p1' });
    if (p2Send) p2Send({ ...initPayload, side: 'p2' });

    // Read omniscient stream (public battle log + turn + win)
    (async () => {
      try {
        for await (const chunk of streams.omniscient) {
          const lines = chunk.split('\n').filter(Boolean);
          for (const line of lines) {
            if (line.startsWith('|turn|')) {
              battle.turn = parseInt(line.split('|')[2], 10) || battle.turn;
            }
            if (line.startsWith('|win|')) {
              battle.ended = true;
              battle.winner = line.split('|')[2];
            } else if (line.startsWith('|tie|')) {
              battle.ended = true;
              battle.winner = 'tie';
            }
          }
          battle.log.push(...lines);
          const msg = { type: 'battle_output', battleId, lines };
          if (battle.p1Send) battle.p1Send(msg);
          if (battle.p2Send) battle.p2Send(msg);
          for (const sendSpec of battle.spectators.values()) {
            sendSpec(msg);
          }

          if (battle.ended) {
            if (this.onBattleEnd) {
              this.onBattleEnd(battle);
            }
            if (this.onBroadcastActiveBattles) {
              this.onBroadcastActiveBattles();
            }
          }
        }
      } catch (err) {
        console.error(`Battle ${battleId} omniscient stream error:`, err);
      }
    })();

    // Read p1 stream for |request|
    (async () => {
      try {
        for await (const chunk of streams.p1) {
          for (const line of chunk.split('\n')) {
            if (line.startsWith('|request|')) {
              const raw = line.slice('|request|'.length);
              if (raw) {
                battle.p1Request = JSON.parse(raw);
                if (battle.p1Send) {
                  battle.p1Send({ type: 'battle_request', battleId, side: 'p1', request: battle.p1Request });
                }
              }
            }
          }
        }
      } catch (err) {
        console.error(`Battle ${battleId} p1 stream error:`, err);
      }
    })();

    // Read p2 stream (either AI bot or human player)
    if (isBot) {
      const ai = new RandomPlayerAI(streams.p2);
      ai.start().catch((err) => console.error(`Battle ${battleId} AI error:`, err));
    } else {
      (async () => {
        try {
          for await (const chunk of streams.p2) {
            for (const line of chunk.split('\n')) {
              if (line.startsWith('|request|')) {
                const raw = line.slice('|request|'.length);
                if (raw) {
                  battle.p2Request = JSON.parse(raw);
                  if (battle.p2Send) {
                    battle.p2Send({ type: 'battle_request', battleId, side: 'p2', request: battle.p2Request });
                  }
                }
              }
            }
          }
        } catch (err) {
          console.error(`Battle ${battleId} p2 stream error:`, err);
        }
      })();
    }

    // Start the battle
    const p1Packed = Teams.pack(resolvedP1Team);
    const p2Packed = Teams.pack(resolvedP2Team);

    streams.omniscient.write(
      `>start ${JSON.stringify({ formatid: engineFormat })}\n` +
      `>player p1 ${JSON.stringify({ name: p1Name, team: p1Packed })}\n` +
      `>player p2 ${JSON.stringify({ name: p2Name, team: p2Packed })}\n`
    );

    if (this.onBroadcastActiveBattles) {
      this.onBroadcastActiveBattles();
    }

    return battle;
  }

  choose(battleId, side, choice) {
    const battle = this.battles.get(battleId);
    if (!battle || battle.ended) return false;
    if (side === 'p1') {
      battle.streams.p1.write(choice);
      return true;
    }
    if (side === 'p2' && !battle.isBot) {
      battle.streams.p2.write(choice);
      return true;
    }
    return false;
  }

  forfeit(battleId, side) {
    const battle = this.battles.get(battleId);
    if (!battle || battle.ended) return false;
    const winner = side === 'p1' ? battle.p2Name : battle.p1Name;
    battle.streams.omniscient.write(`>forcewin ${side === 'p1' ? 'p2' : 'p1'}\n`);
    return true;
  }

  addSpectator(battleId, clientId, sendFn) {
    const battle = this.battles.get(battleId);
    if (!battle) return false;
    battle.spectators.set(clientId, sendFn);
    sendFn({
      type: 'battle_init',
      battleId: battle.id,
      formatId: battle.formatId,
      formatName: battle.formatName,
      p1: battle.p1Name,
      p2: battle.p2Name,
      p1Avatar: battle.p1Avatar || 'red',
      p2Avatar: battle.p2Avatar || 'leon',
      isBot: battle.isBot,
      side: 'spectator',
      leagueId: battle.leagueId,
      matchId: battle.matchId,
    });
    if (battle.log.length > 0) {
      sendFn({ type: 'battle_output', battleId: battle.id, lines: battle.log });
    }
    if (this.onBroadcastActiveBattles) this.onBroadcastActiveBattles();
    return true;
  }

  removeSpectator(battleId, clientId) {
    const battle = this.battles.get(battleId);
    if (!battle) return;
    battle.spectators.delete(clientId);
    if (this.onBroadcastActiveBattles) this.onBroadcastActiveBattles();
  }
}

module.exports = BattleManager;
