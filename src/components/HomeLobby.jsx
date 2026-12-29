import React, { useState } from 'react';
import {
  Swords,
  Bot,
  Wrench,
  Trophy,
  Eye,
  Users,
  MessageSquare,
  Plus,
  Megaphone,
  Search,
} from 'lucide-react';
import { getAniSpriteUrl, getStaticSpriteUrl, getTrainerAvatarUrl, handleSpriteFallback, toSpriteId } from '../utils/sprites';
import GlassSurface from './GlassSurface';

export default function HomeLobby({
  formats,
  teams,
  selectedFormat,
  onSelectFormat,
  selectedTeamId,
  onSelectTeamId,
  searching,
  onSearchBattle,
  onCancelSearch,
  onBattleBot,
  onOpenTab,
  onOpenRoom,
  onCreateRoom,
  onPostNews,
  onChallengeUser,
  onSpectateBattle,
  news,
  rooms,
  users,
  activeBattles,
  self,
}) {
  const [showNewRoom, setShowNewRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [showNewsForm, setShowNewsForm] = useState(false);
  const [newsTitle, setNewsTitle] = useState('');
  const [newsBody, setNewsBody] = useState('');
  const [userSearch, setUserSearch] = useState('');

  const isOwner = self?.name?.toLowerCase() === 'metros' || self?.rank === '~';
  const currentFormat = formats.find((f) => f.id === selectedFormat) || formats[0];
  const currentTeam = teams.find((t) => t.id === selectedTeamId) || teams[0];

  const officialRooms = rooms.filter((r) => r.category === 'Official chat rooms');
  const otherRooms = rooms.filter((r) => r.category !== 'Official chat rooms');

  const filteredUsers = users.filter(
    (u) => u.id !== self.id && u.name.toLowerCase().includes(userSearch.toLowerCase())
  );

  const handleCreateRoom = (e) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;
    onCreateRoom(newRoomName.trim());
    setNewRoomName('');
    setShowNewRoom(false);
  };

  const handleCreateNews = (e) => {
    e.preventDefault();
    if (!newsTitle.trim() || !newsBody.trim()) return;
    onPostNews(newsTitle.trim(), newsBody.trim());
    setNewsTitle('');
    setNewsBody('');
    setShowNewsForm(false);
  };

  return (
    <div className="max-w-[1360px] mx-auto p-3 grid grid-cols-1 lg:grid-cols-12 gap-3">
      {/* LEFT COLUMN: Battle Controls & Navigation */}
      <div className="lg:col-span-3 flex flex-col gap-2.5">
        <div className="showdown-panel p-3 bg-gradient-to-b from-[#f6f9fd] to-[#e9f0f8] dark:from-[#161f33] dark:to-[#111827]">
          <label className="block text-[11px] font-bold text-[#324661] dark:text-slate-300 mb-1">Format:</label>
          <select
            value={selectedFormat}
            onChange={(e) => onSelectFormat(e.target.value)}
            className="w-full px-2 py-1.5 text-xs bg-white dark:bg-[#0f172a] border border-[#9cb0c7] dark:border-[#334155] rounded shadow-xs font-semibold text-[#1b2a3e] dark:text-slate-100 mb-2.5 outline-none focus:border-blue-500"
          >
            {formats.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <label className="block text-[11px] font-bold text-[#324661] mb-1">Team:</label>
          {currentFormat && !currentFormat.teamRequired ? (
            <div className="bg-[#eef4fb] border border-[#c3d1e2] rounded p-2 mb-3 text-center">
              <div className="text-[11px] font-bold text-[#354c6b] mb-1">Random team</div>
              <div className="flex justify-center gap-1.5 text-slate-400">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <span
                    key={i}
                    className="w-7 h-7 rounded-full bg-white border border-[#c3d1e2] flex items-center justify-center font-bold text-xs text-slate-500"
                  >
                    ?
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="mb-3">
              <select
                value={selectedTeamId}
                onChange={(e) => onSelectTeamId(e.target.value)}
                className="w-full px-2 py-1.5 text-xs bg-white border border-[#9cb0c7] rounded shadow-xs font-semibold text-[#1b2a3e] mb-1.5 outline-none"
              >
                {teams.length === 0 && <option value="">No teams (build one!)</option>}
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.sets.length} Pokémon)
                  </option>
                ))}
              </select>
              {currentTeam && (
                <div className="flex items-center justify-center gap-1 bg-white/80 border border-[#c8d4e3] rounded p-1.5">
                  {currentTeam.sets.slice(0, 6).map((s, idx) => {
                    const sid = toSpriteId(s.species);
                    return (
                      <img
                        key={idx}
                        src={getStaticSpriteUrl(sid)}
                        onError={(e) => handleSpriteFallback(e, sid)}
                        alt={s.species}
                        title={s.species}
                        className="w-8 h-8 object-contain"
                      />
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2">
            {searching ? (
              <GlassSurface
                height={42}
                borderRadius={12}
                tint="rgba(245, 158, 11, 0.45)"
                onClick={onCancelSearch}
                className="text-xs sm:text-sm font-bold text-[#2b1d00] dark:text-amber-100"
              >
                Searching... (Cancel)
              </GlassSurface>
            ) : (
              <GlassSurface
                height={44}
                borderRadius={12}
                tint="rgba(196, 160, 96, 0.55)"
                onClick={onSearchBattle}
                className="text-xs sm:text-sm font-bold text-[#281d0a] dark:text-amber-100"
              >
                <span className="flex flex-col items-center leading-tight px-2">
                  <span className="flex items-center gap-1.5"><Swords className="w-4 h-4" /> Battle!</span>
                  <span className="text-[10px] font-normal opacity-80">Find a live opponent</span>
                </span>
              </GlassSurface>
            )}

            <GlassSurface
              height={44}
              borderRadius={12}
              tint="rgba(34, 197, 94, 0.42)"
              onClick={onBattleBot}
              className="text-xs font-bold text-[#09290c] dark:text-emerald-100"
            >
              <Bot className="w-4 h-4" />
              <span>Practice vs Bot</span>
            </GlassSurface>
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="showdown-panel p-2.5 flex flex-wrap items-center justify-center gap-2">
          <GlassSurface
            height={36}
            borderRadius={12}
            tint="rgba(124, 58, 237, 0.55)"
            onClick={() => onOpenTab('teambuilder')}
            className="text-xs font-bold text-white"
          >
            <Wrench className="w-3.5 h-3.5" /> Teambuilder
          </GlassSurface>
          <GlassSurface
            height={36}
            borderRadius={12}
            tint="rgba(217, 119, 6, 0.55)"
            onClick={() => onOpenTab('leagues')}
            className="text-xs font-bold text-white"
          >
            <Trophy className="w-3.5 h-3.5" /> Masters League
          </GlassSurface>
          <GlassSurface
            height={36}
            borderRadius={12}
            tint="rgba(2, 132, 199, 0.55)"
            onClick={() => onOpenRoom('masters-league')}
            className="text-xs font-bold text-white"
          >
            <MessageSquare className="w-3.5 h-3.5" /> Masters League Chat
          </GlassSurface>
        </div>

        {/* Active Battles to Watch */}
        <div className="showdown-panel p-2.5">
          <div className="flex items-center justify-between mb-1.5">
            <h3 className="text-xs font-bold text-[#1e324d] flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-amber-600" /> Watch a Battle ({activeBattles.length})
            </h3>
          </div>
          {activeBattles.length === 0 ? (
            <p className="text-[11px] text-slate-500 italic">No active battles right now. Start one!</p>
          ) : (
            <div className="flex flex-col gap-1 max-h-36 overflow-y-auto">
              {activeBattles.map((b) => (
                <button
                  key={b.id}
                  onClick={() => onSpectateBattle(b.id)}
                  className="text-left px-2 py-1.5 rounded bg-[#f2f6fb] hover:bg-blue-50 border border-[#d0dceb] text-[11px] cursor-pointer"
                >
                  <div className="font-bold text-blue-800 truncate">
                    {b.p1} vs {b.p2}
                  </div>
                  <div className="text-[10px] text-slate-500 flex justify-between">
                    <span>{b.format}</span>
                    <span>Turn {b.turn}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Find a User & Challenge */}
        <div className="showdown-panel p-2.5">
          <h3 className="text-xs font-bold text-[#1e324d] flex items-center gap-1.5 mb-1.5">
            <Users className="w-3.5 h-3.5 text-indigo-600" /> Online Trainers ({users.length})
          </h3>
          <div className="relative mb-1.5">
            <Search className="w-3 h-3 text-slate-400 absolute left-2 top-2" />
            <input
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Find a user..."
              className="w-full pl-6 pr-2 py-1 text-[11px] bg-white border border-[#c0cee0] rounded outline-none focus:border-blue-400"
            />
          </div>
          <div className="max-h-36 overflow-y-auto flex flex-col gap-1">
            {filteredUsers.length === 0 ? (
              <p className="text-[11px] text-slate-400 italic">No other trainers online yet.</p>
            ) : (
              filteredUsers.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between px-2 py-1 rounded bg-[#f6f9fd] dark:bg-slate-800/70 border border-[#dce5f0] dark:border-slate-700 text-[11px]"
                >
                  <span className="font-semibold truncate flex items-center gap-1.5">
                    <img src={getTrainerAvatarUrl(u.avatar)} alt={u.avatar || 'red'} className="w-4 h-4 object-contain" />
                    {u.rank && <span className="text-red-500 font-bold">{u.rank}</span>}
                    {u.name}
                  </span>
                  <button
                    onClick={() => onChallengeUser(u)}
                    className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold hover:bg-blue-700 cursor-pointer"
                  >
                    Challenge
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* MIDDLE COLUMN: League & Arena News */}
      <div className="lg:col-span-4 flex flex-col gap-2.5">
        <div className="showdown-panel p-3 h-full flex flex-col">
          <div className="flex items-center justify-between border-b border-[#d4dfec] dark:border-[#2d3b52] pb-2 mb-2.5">
            <h2 className="text-sm font-bold text-[#182c47] dark:text-slate-100 flex items-center gap-1.5">
              <Megaphone className="w-4 h-4 text-blue-600" /> Masters League News
            </h2>
            {isOwner && (
              <button
                onClick={() => setShowNewsForm((v) => !v)}
                className="px-2 py-1 rounded bg-[#e8f0fa] hover:bg-[#d8e6f7] border border-[#b6c8de] text-[11px] font-bold text-[#21426d] cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Post News
              </button>
            )}
          </div>

          {showNewsForm && (
            <form onSubmit={handleCreateNews} className="mb-3 p-2.5 rounded bg-[#f3f7fc] border border-[#c5d5e8] flex flex-col gap-2">
              <input
                value={newsTitle}
                onChange={(e) => setNewsTitle(e.target.value)}
                placeholder="Announcement title..."
                className="px-2 py-1 text-xs bg-white border border-[#b6c8de] rounded outline-none"
              />
              <textarea
                value={newsBody}
                onChange={(e) => setNewsBody(e.target.value)}
                placeholder="League details, schedule, rules..."
                rows={3}
                className="px-2 py-1 text-xs bg-white border border-[#b6c8de] rounded outline-none resize-none"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowNewsForm(false)}
                  className="px-2.5 py-1 text-xs rounded border border-slate-300 bg-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-2.5 py-1 text-xs rounded bg-blue-600 text-white font-bold cursor-pointer"
                >
                  Publish
                </button>
              </div>
            </form>
          )}

          <div className="flex flex-col gap-3 overflow-y-auto pr-1">
            {news.map((item) => (
              <article key={item.id} className="border-b border-[#e4ecf5] pb-2.5 last:border-b-0">
                <h3 className="font-bold text-xs text-[#193861] mb-1">{item.title}</h3>
                <p className="text-xs text-[#2d3b4e] leading-relaxed mb-1">{item.body}</p>
                <div className="text-[11px] text-slate-500 italic">
                  — {item.author} on {item.date}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Stats Counters & Official Chat Rooms */}
      <div className="lg:col-span-5 flex flex-col gap-2.5">
        {/* Online & Active Battles Counters */}
        <div className="flex items-center justify-center gap-3 py-1">
          <div className="showdown-panel px-4 py-2 flex items-center gap-2.5 bg-gradient-to-b from-white to-[#eef3f8] dark:from-[#1b263b] dark:to-[#131b2e]">
            <img
              src={getAniSpriteUrl('meloetta')}
              onError={(e) => handleSpriteFallback(e, 'meloetta')}
              alt="Meloetta"
              className="w-10 h-10 object-contain"
            />
            <div className="text-center">
              <div className="text-xl font-bold text-[#1f324d] dark:text-white leading-tight">{users.length}</div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300">users online</div>
            </div>
          </div>

          <div className="showdown-panel px-4 py-2 flex items-center gap-2.5 bg-gradient-to-b from-white to-[#eef3f8] dark:from-[#1b263b] dark:to-[#131b2e]">
            <div className="text-center">
              <div className="text-xl font-bold text-[#1f324d] dark:text-white leading-tight">{activeBattles.length}</div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300">active battles</div>
            </div>
            <img
              src={getAniSpriteUrl('victini')}
              onError={(e) => handleSpriteFallback(e, 'victini')}
              alt="Victini"
              className="w-10 h-10 object-contain"
            />
          </div>
        </div>

        {/* Rooms List */}
        <div className="showdown-panel p-3 flex-1 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-base font-bold text-[#1b2c44] dark:text-slate-100">Official chat rooms</h2>
            {isOwner ? (
              <button
                onClick={() => setShowNewRoom((v) => !v)}
                className="px-2 py-1 rounded bg-[#e8f0fa] hover:bg-[#d8e6f7] border border-[#b6c8de] text-[11px] font-bold text-[#21426d] cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> New Room
              </button>
            ) : (
              <span className="text-[10px] text-slate-500 dark:text-slate-400">Owner: ~metros</span>
            )}
          </div>

          {showNewRoom && (
            <form onSubmit={handleCreateRoom} className="mb-2.5 flex gap-1.5">
              <input
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="Room name (e.g. Draft League)..."
                className="flex-1 px-2 py-1 text-xs bg-white border border-[#b6c8de] rounded outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1 text-xs rounded bg-blue-600 text-white font-bold cursor-pointer"
              >
                Create
              </button>
            </form>
          )}

          <div className="flex flex-col gap-2 mb-3">
            {officialRooms.map((room) => (
              <div
                key={room.id}
                onClick={() => onOpenRoom(room.id)}
                className="p-2.5 rounded bg-[#f7fafe] dark:bg-[#1b263b] hover:bg-[#eaf2fc] dark:hover:bg-[#23324d] border border-[#cddae9] dark:border-[#334155] cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#1d56a3] dark:text-blue-400 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" /> {room.name}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Click to join</span>
                </div>
                <p className="text-[11px] text-[#3f5066] dark:text-slate-300 mt-0.5">{room.description}</p>
              </div>
            ))}
          </div>

          {otherRooms.length > 0 && (
            <>
              <h2 className="text-base font-bold text-[#1b2c44] mb-2">Chat rooms</h2>
              <div className="flex flex-col gap-2">
                {otherRooms.map((room) => (
                  <div
                    key={room.id}
                    onClick={() => onOpenRoom(room.id)}
                    className="p-2 rounded bg-[#f7fafe] hover:bg-[#eaf2fc] border border-[#cddae9] cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[#1d56a3] flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5" /> {room.name}
                      </span>
                      <span className="text-[11px] text-slate-500">Click to join</span>
                    </div>
                    <p className="text-[11px] text-[#3f5066] mt-0.5">{room.description}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
