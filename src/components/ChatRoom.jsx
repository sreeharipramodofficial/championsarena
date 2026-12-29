import React, { useState, useEffect, useRef } from 'react';
import { Shield, Trophy, Users, Info, ChevronUp, ChevronDown, X, Send } from 'lucide-react';
import GlassSurface, { GlassGroup } from './GlassSurface';
import { getTrainerAvatarUrl } from '../utils/sprites';
import { RANK_LABELS } from './TopBar';

const RANK_ORDER = ['#', '~', '&', '@', '%', '+', ''];

const USER_COLORS = [
  '#2563eb', '#059669', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#65a30d', '#ea580c',
];

function getUserColor(name, rank) {
  if (rank === '#') return '#dc2626'; // Administrator red
  if (rank === '&') return '#9333ea'; // Champion purple
  if (rank === '@') return '#16a34a'; // Moderator green
  if (rank === '%') return '#92400e'; // Driver brown
  if (rank === '+') return '#ca8a04'; // Voice yellow
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return USER_COLORS[Math.abs(hash) % USER_COLORS.length];
}

export default function ChatRoom({ room, messages, users, gyms = [], self, onSendChat, onChallengeUser, onOpenLeagues }) {
  const [input, setInput] = useState('');
  const [showBanner, setShowBanner] = useState(true);
  const [bannerPanel, setBannerPanel] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [mobileUsersOpen, setMobileUsersOpen] = useState(false);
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
    <div className="max-w-[1360px] mx-auto p-1.5 sm:p-3 h-[calc(100vh-48px)] flex gap-2 sm:gap-3 relative">
      {/* Desktop Left Userlist (hidden on mobile so chat gets 100% width like real Showdown) */}
      <aside className="hidden md:flex w-52 shrink-0 showdown-panel flex-col overflow-hidden">
        <div className="py-2 px-3 text-center text-xs font-bold text-[#182c47] dark:text-slate-100 border-b border-white/40 dark:border-white/15 bg-white/30 dark:bg-white/5">
          {users.length} online user{users.length === 1 ? '' : 's'}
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

      {/* Mobile Online Users Drawer (opened from top-left "X users" pill like Image 2) */}
      {mobileUsersOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/35 flex"
          onClick={() => setMobileUsersOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-60 h-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-r border-white/50 shadow-2xl flex flex-col"
          >
            <div className="p-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between font-bold text-xs">
              <span>{users.length} online user{users.length === 1 ? '' : 's'}</span>
              <button onClick={() => setMobileUsersOpen(false)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1">
              {sortedUsers.map((u) => (
                <div
                  key={u.id}
                  onClick={() => {
                    setMobileUsersOpen(false);
                    setSelectedUser(u);
                  }}
                  className="px-2 py-1.5 rounded text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 truncate cursor-pointer"
                  style={{ color: getUserColor(u.name, u.rank) }}
                >
                  {u.rank && (
                    <span className="font-extrabold mr-1" style={{ color: RANK_LABELS[u.rank]?.symbolColor || '#dc2626' }}>
                      {u.rank}
                    </span>
                  )}
                  {u.name}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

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

      {/* Main Glassy Chat Pane */}
      <div className="flex-1 showdown-panel flex flex-col min-w-0 overflow-hidden">
        {/* Compact Toggle Bar (Mobile: "X users" button + Hide Intro, matching Image 2) */}
        <div className="px-2.5 sm:px-3 py-1.5 bg-white/35 dark:bg-white/5 border-b border-white/40 dark:border-white/15 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => setMobileUsersOpen(true)}
              className="md:hidden px-2.5 py-0.5 rounded bg-white/80 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-[11px] font-bold text-[#182c47] dark:text-slate-100 shrink-0 cursor-pointer"
            >
              {users.length} users
            </button>
            <span className="font-bold text-[#182c47] dark:text-slate-100 truncate">
              #{room.name}
              <span className="hidden sm:inline font-normal text-slate-600 dark:text-slate-300"> — {room.description}</span>
            </span>
          </div>
          <button
            onClick={() => setShowBanner((v) => !v)}
            className="px-2.5 py-0.5 rounded-full border border-white/60 dark:border-white/20 bg-white/50 dark:bg-white/10 text-[10px] font-bold cursor-pointer flex items-center gap-1 hover:bg-white/80 dark:hover:bg-white/20 shrink-0"
          >
            {showBanner ? <><ChevronUp className="w-3 h-3" /> Hide Intro</> : <><ChevronDown className="w-3 h-3" /> Masters League</>}
          </button>
        </div>

        {/* Masters League Intro Banner (Clean, no Charizard/Kyogre/Groudon) */}
        {showBanner && (
          <div
            className="relative p-4 text-white bg-cover bg-center border-b border-white/35 dark:border-white/15 shrink-0"
            style={{
              backgroundImage: `linear-gradient(to bottom, rgba(12, 24, 52, 0.55), rgba(10, 18, 40, 0.8)), url('/assets/room-bg.jpg')`,
            }}
          >
            <div className="max-w-3xl mx-auto flex flex-col items-center text-center gap-3">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-widest uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                MASTERS LEAGUE
              </h2>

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

        {/* Clean Glassy Chat Stream */}
        <div className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-0.5 bg-white/55 dark:bg-slate-950/45 text-[13px] leading-snug">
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

        {/* Bottom Input Bar */}
        <form
          onSubmit={handleSubmit}
          className="px-3 py-2 bg-white/40 dark:bg-white/5 border-t border-white/45 dark:border-white/15 flex items-center gap-2"
        >
          <span className="text-xs font-bold text-[#182c47] dark:text-slate-200 shrink-0 max-w-[110px] truncate">
            {self.name || 'Trainer'}:
          </span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Chat in ${room.name}...`}
            className="flex-1 px-3 py-1.5 text-xs bg-white/85 dark:bg-slate-900/75 border border-white/60 dark:border-white/20 rounded-lg outline-none focus:ring-2 focus:ring-blue-400 dark:text-white"
          />
          <GlassSurface
            width={76}
            height={30}
            borderRadius={10}
            tint="rgba(37, 99, 235, 0.72)"
            type="submit"
            onClick={handleSubmit}
            className="text-xs font-bold text-white"
          >
            <Send className="w-3 h-3" /> Send
          </GlassSurface>
        </form>
      </div>
    </div>
  );
}
