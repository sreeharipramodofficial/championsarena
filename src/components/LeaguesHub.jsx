import React, { useState } from 'react';
import { Trophy, Plus, Users, Play, Swords, CheckCircle2, Calendar } from 'lucide-react';

export default function LeaguesHub({
  leagues,
  formats,
  self,
  users,
  onCreateLeague,
  onJoinLeague,
  onStartLeague,
  onReportMatch,
  onLaunchLeagueBattle,
}) {
  const [selectedId, setSelectedId] = useState(leagues[0]?.id || null);
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState('');
  const [format, setFormat] = useState('gen9ou');
  const [type, setType] = useState('round-robin');
  const [maxPlayers, setMaxPlayers] = useState(8);
  const [description, setDescription] = useState('');

  const isAdmin = self?.name?.toLowerCase() === 'metros' || self?.rank === '#';
  const selectedLeague = leagues.find((l) => l.id === selectedId) || leagues[0] || null;

  const handleCreate = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateLeague({
      name: name.trim(),
      format,
      type,
      host: self.name,
      maxPlayers,
      description: description.trim() || `Hosted by ${self.name}`,
    });
    setName('');
    setDescription('');
    setShowCreate(false);
  };

  return (
    <div className="max-w-[1360px] mx-auto p-3 grid grid-cols-1 lg:grid-cols-12 gap-3">
      {/* Left: Leagues List */}
      <div className="lg:col-span-4 showdown-panel p-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between border-b border-[#d4dfec] pb-2">
          <h2 className="text-sm font-bold text-[#182c47] dark:text-slate-100 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-600" /> Hosted Leagues ({leagues.length})
          </h2>
          {isAdmin && (
            <button
              onClick={() => setShowCreate((v) => !v)}
              className="px-2.5 py-1 showdown-btn bg-gradient-to-b from-amber-400 to-amber-600 text-white text-xs cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Host League
            </button>
          )}
        </div>

        {showCreate && (
          <form onSubmit={handleCreate} className="p-2.5 rounded bg-[#f4f8fd] border border-[#c3d3e7] flex flex-col gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="League / Tournament Name..."
              className="px-2 py-1.5 text-xs bg-white border border-[#9cb0c7] rounded outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="px-2 py-1.5 text-xs bg-white border border-[#9cb0c7] rounded outline-none"
              >
                {formats.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="px-2 py-1.5 text-xs bg-white border border-[#9cb0c7] rounded outline-none"
              >
                <option value="round-robin">Round Robin</option>
                <option value="elimination">Single Elimination</option>
              </select>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-600 font-semibold">Max Players:</span>
              <input
                type="number"
                min={2}
                max={32}
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value) || 8)}
                className="w-16 px-2 py-1 bg-white border border-[#9cb0c7] rounded outline-none"
              />
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Rules, prizes, schedule..."
              rows={2}
              className="px-2 py-1 text-xs bg-white border border-[#9cb0c7] rounded outline-none resize-none"
            />
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-2.5 py-1 text-xs rounded border border-slate-300 bg-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1 text-xs rounded bg-blue-600 text-white font-bold cursor-pointer"
              >
                Create League
              </button>
            </div>
          </form>
        )}

        <div className="flex flex-col gap-2">
          {leagues.map((l) => {
            const active = selectedLeague?.id === l.id;
            return (
              <div
                key={l.id}
                onClick={() => setSelectedId(l.id)}
                className={`p-2.5 rounded border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#e8f1fc] border-blue-500 shadow-xs'
                    : 'bg-[#f8fbff] border-[#cddae9] hover:bg-[#eef5fd]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs text-[#182d4a] truncate">{l.name}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                      l.status === 'active'
                        ? 'bg-emerald-100 text-emerald-800'
                        : l.status === 'completed'
                        ? 'bg-slate-200 text-slate-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {l.status}
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 mt-1 flex items-center justify-between">
                  <span>{l.format} • {l.type}</span>
                  <span>{l.players.length}/{l.maxPlayers} players</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Selected League Dashboard */}
      <div className="lg:col-span-8 showdown-panel p-4 flex flex-col gap-4">
        {!selectedLeague ? (
          <div className="text-center text-xs text-slate-500 py-12">
            Select a league or host a new one to get started!
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#d4dfec] pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#182c47]">{selectedLeague.name}</h2>
                <p className="text-xs text-slate-600 mt-0.5">{selectedLeague.description}</p>
                <div className="flex flex-wrap gap-3 mt-2 text-[11px] text-slate-600">
                  <span><strong>Host:</strong> {selectedLeague.host}</span>
                  <span><strong>Format:</strong> {selectedLeague.format}</span>
                  <span><strong>Type:</strong> {selectedLeague.type}</span>
                </div>
              </div>

              <div className="flex gap-2">
                {!selectedLeague.players.some((p) => p.name.toLowerCase() === self.name.toLowerCase()) &&
                  selectedLeague.status === 'registration' && (
                    <button
                      onClick={() => onJoinLeague(selectedLeague.id)}
                      className="px-3 py-1.5 showdown-btn bg-gradient-to-b from-blue-500 to-blue-700 text-white text-xs cursor-pointer flex items-center gap-1"
                    >
                      <Users className="w-3.5 h-3.5" /> Join League
                    </button>
                  )}

                {isAdmin && selectedLeague.status === 'registration' && selectedLeague.players.length >= 2 && (
                  <button
                    onClick={() => onStartLeague(selectedLeague.id)}
                    className="px-3 py-1.5 showdown-btn bg-gradient-to-b from-emerald-500 to-emerald-700 text-white text-xs cursor-pointer flex items-center gap-1"
                  >
                    <Play className="w-3.5 h-3.5" /> Start & Generate Schedule
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Standings */}
              <div className="md:col-span-5">
                <h3 className="text-xs font-bold text-[#1e324d] mb-2 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-600" /> Standings
                </h3>
                <div className="border border-[#c5d2e3] rounded overflow-hidden bg-white">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#eef3f9] border-b border-[#c5d2e3] text-[11px] text-[#2c4260]">
                      <tr>
                        <th className="py-1.5 px-2">#</th>
                        <th className="py-1.5 px-2">Trainer</th>
                        <th className="py-1.5 px-2 text-center">W</th>
                        <th className="py-1.5 px-2 text-center">L</th>
                        <th className="py-1.5 px-2 text-right">Pts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eef2f7]">
                      {[...selectedLeague.players]
                        .sort((a, b) => b.points - a.points || b.wins - a.wins)
                        .map((p, idx) => (
                          <tr key={p.name} className="hover:bg-blue-50/40">
                            <td className="py-1.5 px-2 font-bold text-slate-500">{idx + 1}</td>
                            <td className="py-1.5 px-2 font-bold text-[#182a45]">{p.name}</td>
                            <td className="py-1.5 px-2 text-center text-emerald-700 font-semibold">{p.wins}</td>
                            <td className="py-1.5 px-2 text-center text-rose-600">{p.losses}</td>
                            <td className="py-1.5 px-2 text-right font-bold text-blue-800">{p.points}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Matchups / Schedule */}
              <div className="md:col-span-7">
                <h3 className="text-xs font-bold text-[#1e324d] mb-2 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" /> Match Schedule ({selectedLeague.matches.length})
                </h3>
                {selectedLeague.matches.length === 0 ? (
                  <div className="p-4 rounded bg-[#f6f9fd] border border-[#dce5f0] text-xs text-slate-500 text-center">
                    Schedule will appear once the host starts the league.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
                    {selectedLeague.matches.map((m) => {
                      const isMyMatch =
                        m.p1.toLowerCase() === self.name.toLowerCase() ||
                        m.p2.toLowerCase() === self.name.toLowerCase();
                      const oppName = m.p1.toLowerCase() === self.name.toLowerCase() ? m.p2 : m.p1;
                      const oppOnline = users.find((u) => u.name.toLowerCase() === oppName.toLowerCase());

                      return (
                        <div
                          key={m.id}
                          className="p-2.5 rounded bg-white border border-[#cddae9] flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="font-bold text-[#182a45]">
                              {m.p1} <span className="text-slate-400 font-normal">vs</span> {m.p2}
                            </div>
                            <div className="text-[11px] text-slate-500">Round {m.round}</div>
                          </div>

                          {m.status === 'completed' ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Winner: {m.winner}
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {isMyMatch && oppOnline && (
                                <button
                                  onClick={() => onLaunchLeagueBattle(selectedLeague, m, oppOnline)}
                                  className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer flex items-center gap-1"
                                >
                                  <Swords className="w-3 h-3" /> Battle Now
                                </button>
                              )}
                              {isAdmin && (
                                <>
                                  <button
                                    onClick={() => onReportMatch(selectedLeague.id, m.id, m.p1)}
                                    className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 border border-slate-300 dark:border-slate-600 text-[10px] font-semibold cursor-pointer"
                                    title="Admin: Record winner"
                                  >
                                    {m.p1} Won
                                  </button>
                                  <button
                                    onClick={() => onReportMatch(selectedLeague.id, m.id, m.p2)}
                                    className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 border border-slate-300 dark:border-slate-600 text-[10px] font-semibold cursor-pointer"
                                    title="Admin: Record winner"
                                  >
                                    {m.p2} Won
                                  </button>
                                </>
                              )}
                              {!isAdmin && !(isMyMatch && oppOnline) && (
                                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-semibold">
                                  Pending
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
