import React, { useState, useEffect, useRef } from 'react';
import { Shield, Trophy, Users, Info, ChevronUp, ChevronDown, X } from 'lucide-react';
import GlassSurface, { GlassGroup } from './GlassSurface';
import { getAniSpriteUrl, getTrainerAvatarUrl, handleSpriteFallback } from '../utils/sprites';
import { RANK_LABELS } from './TopBar';

const RANK_ORDER = ['#', '~', '&', '@', '%', '+', ''];

const USER_COLORS = [
  '#2563eb', '#059669', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#65a30d', '#ea580c',
];

function getUserColor(name, rank) {
  if (rank === '@') return '#16a34a'; // Moderator name in green
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return USER_COLORS[Math.abs(hash) % USER_COLORS.length];
}

export default function ChatRoom({ room, messages, users, gyms = [], self, onSendChat, onChallengeUser, onOpenLeagues }) {
  const [input, setInput] = useState('');
  const [showBanner, setShowBanner] = useState(true);
  const [bannerPanel, setBannerPanel] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const inputRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendChat(room.id, input.trim());
    setInput('');
  };

  const sortedUsers = [...users].sort((a, b) => {
    const ra = RANK_ORDER.indexOf(a.rank || '');
    const rb = RANK_ORDER.indexOf(b.rank || '');
    if (ra !== rb) return ra - rb;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="h-[calc(100vh-44px)] flex bg-white dark:bg-[#0f172a] border-t border-[#b6c4d4] dark:border-[#2d3b52]">
      {/* Left Slim Showdown Userlist (matches Image 3) */}
      <aside className="w-48 shrink-0 bg-[#f2f5f9] dark:bg-[#131b2b] border-r border-[#c5d1e0] dark:border-[#2d3b52] flex flex-col overflow-hidden">
        <div className="py-1.5 px-2 text-center text-[11px] font-semibold text-slate-600 dark:text-slate-300 border-b border-[#d4dfec] dark:border-[#2d3b52]">
          {users.length} user{users.length === 1 ? '' : 's'}
        </div>

        <div className="flex-1 overflow-y-auto py-1 px-1.5">
          {sortedUsers.map((u) => (
            <div
              key={u.id}
              onClick={() => setSelectedUser(u)}
              title={`Click to view ${u.name}`}
              className={`px-1.5 py-0.5 rounded text-xs truncate cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                u.rank ? 'font-bold' : 'font-medium'
              }`}
              style={{ color: getUserColor(u.name, u.rank) }}
            >
              {u.rank && (
                <span className="font-extrabold mr-0.5" style={{ color: RANK_LABELS[u.rank]?.symbolColor || '#dc2626' }}>
                  {u.rank}
                </span>
              )}
              {u.name}
            </div>
          ))}
        </div>
      </aside>

      {/* Showdown-Style User Profile Popup (matches Image 2) */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 bg-black/25 flex items-center justify-center p-3"
          onClick={() => setSelectedUser(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-80 rounded-xl bg-gradient-to-b from-[#f5f7fa] to-[#e6ebf2] dark:from-[#1e293b] dark:to-[#151e2e] border-2 border-[#a8b6c8] dark:border-[#3b4c68] shadow-2xl p-3 text-[#1a2230] dark:text-slate-100 relative"
          >
            <button
              onClick={() => setSelectedUser(null)}
              className="absolute right-2 top-2 p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 text-slate-500 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-20 h-20 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-[#c5d1e0] dark:border-slate-700 flex items-center justify-center shrink-0 p-1">
                <img
                  src={getTrainerAvatarUrl(selectedUser.avatar, selectedUser.name)}
                  alt={selectedUser.name}
                  className="max-w-full max-h-full object-contain"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div
                  className="text-base font-extrabold underline truncate"
                  style={{ color: getUserColor(selectedUser.name, selectedUser.rank) }}
                >
                  {selectedUser.rank && (
                    <span style={{ color: RANK_LABELS[selectedUser.rank]?.symbolColor || '#dc2626' }}>
                      {selectedUser.rank}
                    </span>
                  )}
                  {selectedUser.name}
                </div>
                {selectedUser.rank && (
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {RANK_LABELS[selectedUser.rank]?.title}
                  </div>
                )}
                <div className="text-xs italic text-slate-600 dark:text-slate-300 mt-1">
                  Chatrooms:{' '}
                  <span className="not-italic font-semibold text-purple-700 dark:text-purple-300">
                    {(selectedUser.rooms && selectedUser.rooms.length > 0 ? selectedUser.rooms : ['masters-league']).join(', ')}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 mt-3 pt-2.5 border-t border-[#cbd5e1] dark:border-slate-700">
              {selectedUser.id !== self.id && (
                <button
                  onClick={() => {
                    onChallengeUser(selectedUser);
                    setSelectedUser(null);
                  }}
                  className="px-4 py-1.5 rounded bg-gradient-to-b from-white to-[#e2e8f0] dark:from-slate-700 dark:to-slate-800 border border-[#94a3b8] dark:border-slate-600 hover:brightness-95 text-xs font-bold shadow-xs cursor-pointer"
                >
                  Challenge
                </button>
              )}
              <button
                onClick={() => {
                  setInput((prev) => `@${selectedUser.name} ${prev}`);
                  setSelectedUser(null);
                  setTimeout(() => inputRef.current?.focus(), 30);
                }}
                className="px-4 py-1.5 rounded bg-gradient-to-b from-white to-[#e2e8f0] dark:from-slate-700 dark:to-slate-800 border border-[#94a3b8] dark:border-slate-600 hover:brightness-95 text-xs font-bold shadow-xs cursor-pointer"
              >
                Chat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Chat Pane (matches Image 3) */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Compact Toggle Bar for Masters League Banner */}
        <div className="px-3 py-1 bg-[#f7f9fc] dark:bg-[#161f33] border-b border-[#d4dfec] dark:border-[#2d3b52] flex items-center justify-between text-[11px]">
          <span className="font-bold text-[#1e324d] dark:text-slate-200">
            #{room.name} — <span className="font-normal text-slate-500 dark:text-slate-400">{room.description}</span>
          </span>
          <button
            onClick={() => setShowBanner((v) => !v)}
            className="px-2 py-0.5 rounded border border-[#c5d2e3] dark:border-slate-600 bg-white dark:bg-slate-800 text-[10px] font-bold cursor-pointer flex items-center gap-1"
          >
            {showBanner ? <><ChevronUp className="w-3 h-3" /> Hide Room Intro</> : <><ChevronDown className="w-3 h-3" /> Masters League Banner</>}
          </button>
        </div>

        {/* Masters League Intro Banner (Collapsible) */}
        {showBanner && (
          <div
            className="relative p-3 text-white bg-cover bg-center border-b border-[#8fa3bd] dark:border-[#2d3b52] shrink-0"
            style={{
              backgroundImage: `linear-gradient(to bottom, rgba(16, 30, 62, 0.55), rgba(14, 24, 48, 0.78)), url('/assets/room-bg.jpg')`,
            }}
          >
            <div className="max-w-3xl mx-auto flex flex-col items-center text-center gap-2">
              <h2 className="text-lg sm:text-xl font-extrabold tracking-wider uppercase drop-shadow">
                MASTERS LEAGUE
              </h2>

              <div className="flex items-center justify-center gap-3">
                <div className="w-16 h-16 rounded-lg border-2 border-cyan-300 bg-slate-900/50 flex items-center justify-center relative">
                  <img src={getAniSpriteUrl('charizard')} onError={(e) => handleSpriteFallback(e, 'charizard')} alt="Charizard" className="w-12 h-12 object-contain -ml-2" />
                  <img src={getTrainerAvatarUrl('metros-custom', 'metros')} alt="metros" className="w-10 h-10 object-contain -ml-3 mt-1" />
                </div>
                <div className="w-16 h-16 rounded-lg border-2 border-blue-400 bg-slate-900/50 flex items-center justify-center relative">
                  <img src={getAniSpriteUrl('kyogre')} onError={(e) => handleSpriteFallback(e, 'kyogre')} alt="Kyogre" className="w-12 h-12 object-contain -ml-2" />
                  <img src={getTrainerAvatarUrl('cynthia')} alt="Gym" className="w-9 h-9 object-contain -ml-3 mt-2" />
                </div>
                <div className="w-16 h-16 rounded-lg border-2 border-rose-400 bg-slate-900/50 flex items-center justify-center relative">
                  <img src={getAniSpriteUrl('groudon')} onError={(e) => handleSpriteFallback(e, 'groudon')} alt="Groudon" className="w-12 h-12 object-contain -ml-2" />
                  <img src={getTrainerAvatarUrl('red')} alt="Masters" className="w-9 h-9 object-contain -ml-3 mt-2" />
                </div>
              </div>

              <GlassGroup merge={2} className="flex-wrap justify-center">
                <GlassSurface
                  width={120}
                  height={32}
                  borderRadius={16}
                  tint="rgba(56, 189, 248, 0.35)"
                  onClick={() => setBannerPanel((p) => (p === 'gym' ? null : 'gym'))}
                  className="text-xs font-bold text-white"
                >
                  <Shield className="w-3.5 h-3.5" /> Gym
                </GlassSurface>
                <GlassSurface
                  width={162}
                  height={32}
                  borderRadius={16}
                  tint="rgba(139, 92, 246, 0.42)"
                  onClick={onOpenLeagues}
                  className="text-xs font-bold text-white"
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-300" /> League Registration
                </GlassSurface>
                <GlassSurface
                  width={100}
                  height={32}
                  borderRadius={16}
                  tint="rgba(59, 130, 246, 0.35)"
                  onClick={() => setBannerPanel((p) => (p === 'staff' ? null : 'staff'))}
                  className="text-xs font-bold text-white"
                >
                  <Users className="w-3.5 h-3.5" /> Staff
                </GlassSurface>
                <GlassSurface
                  width={110}
                  height={32}
                  borderRadius={16}
                  tint="rgba(168, 85, 247, 0.35)"
                  onClick={() => setBannerPanel((p) => (p === 'info' ? null : 'info'))}
                  className="text-xs font-bold text-white"
                >
                  <Info className="w-3.5 h-3.5" /> Room Info
                </GlassSurface>
              </GlassGroup>

              <div className="w-full max-w-xl overflow-hidden rounded-full bg-gradient-to-r from-cyan-500/80 via-indigo-600/85 to-purple-600/80 border border-white/35 px-3 py-0.5">
                <div className="marquee-track text-[11px] font-bold text-white">
                  Welcome to Masters League! Challenge the Gyms, register your squad, and battle in Champions Arena! — Owner: ~metros
                </div>
              </div>

              {bannerPanel && (
                <div className="w-full max-w-2xl p-3 rounded-lg bg-slate-950/88 border border-white/25 text-[11px] text-slate-100 text-left">
                  {bannerPanel === 'gym' && (
                    <div>
                      <div className="font-bold text-xs text-cyan-300 mb-2">
                        Masters League — 8 Gym Leaders (Click Challenge if Online)
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {gyms.map((g) => {
                          const onlineLeader = users.find(
                            (u) => u.name.toLowerCase() === g.leader.toLowerCase()
                          );
                          return (
                            <div
                              key={g.id}
                              className="p-2 rounded bg-slate-900/90 border border-slate-700 flex flex-col items-center text-center gap-1"
                            >
                              <span className={`type-badge type-${g.type}`}>{g.type}</span>
                              <img
                                src={getTrainerAvatarUrl(g.avatar, g.leader)}
                                alt={g.leader}
                                className="w-10 h-10 object-contain"
                              />
                              <div className="font-bold text-white truncate max-w-full">{g.leader}</div>
                              <div className="text-[9px] text-slate-400 truncate max-w-full">{g.badge}</div>
                              {onlineLeader ? (
                                <button
                                  onClick={() => onChallengeUser(onlineLeader)}
                                  className="w-full mt-0.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer"
                                >
                                  Challenge
                                </button>
                              ) : (
                                <span className="w-full mt-0.5 py-1 rounded bg-slate-800 text-slate-500 text-[10px] font-semibold">
                                  Offline
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {bannerPanel === 'staff' && 'League Owner: ~metros. Staff positions: & Leader, @ Mod, % Driver, + Voice.'}
                  {bannerPanel === 'info' && room.description}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Clean Showdown Chat Stream (matches Image 3) */}
        <div className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-0.5 bg-white dark:bg-[#0f172a] text-[13px] leading-snug">
          {messages.length === 0 && (
            <div className="text-xs text-slate-400 py-2">
              Joined <strong>{room.name}</strong>.
            </div>
          )}
          {messages.map((m) => (
            <div
              key={m.id}
              className={
                m.isAnnouncement
                  ? 'bg-amber-50 dark:bg-amber-950/50 border border-amber-300 px-2 py-1 rounded font-bold text-amber-900 dark:text-amber-200 my-0.5'
                  : m.isSystem
                  ? 'text-slate-500 dark:text-slate-400 italic text-xs py-0.5'
                  : 'py-0.5 break-words'
              }
            >
              {!m.isSystem && !m.isAnnouncement && (
                <span
                  className="font-bold mr-1 cursor-pointer hover:underline"
                  style={{ color: getUserColor(m.user, m.rank) }}
                  onClick={() => {
                    const found = users.find((u) => u.name.toLowerCase() === m.user.toLowerCase());
                    if (found) setSelectedUser(found);
                  }}
                >
                  {m.rank && (
                    <span style={{ color: RANK_LABELS[m.rank]?.symbolColor || '#dc2626' }}>
                      {m.rank}
                    </span>
                  )}
                  {m.user}:
                </span>
              )}
              <span className="text-[#1a2230] dark:text-slate-200">{m.text}</span>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* Bottom Showdown Input Bar (matches Image 3) */}
        <form
          onSubmit={handleSubmit}
          className="px-2 py-1.5 bg-[#f2f5f9] dark:bg-[#161f33] border-t border-[#c5d1e0] dark:border-[#2d3b52] flex items-center gap-2"
        >
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0 max-w-[110px] truncate">
            {self.name || 'Trainer'}:
          </span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Chat in ${room.name}...`}
            className="flex-1 px-2.5 py-1 text-xs bg-white dark:bg-[#0f172a] border border-[#7ea2cf] dark:border-[#3b4c68] rounded outline-none focus:ring-1 focus:ring-blue-500 dark:text-white"
          />
        </form>
      </div>
    </div>
  );
}
