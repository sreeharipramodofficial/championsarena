import React from 'react';
import {
  Home,
  Wrench,
  Trophy,
  MessageSquare,
  Swords,
  X,
  Shield,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  UserCheck,
} from 'lucide-react';
import { getTrainerAvatarUrl } from '../utils/sprites';

export const RANK_LABELS = {
  '#': { title: 'Administrator', color: 'text-red-600 bg-red-50 border-red-200', symbolColor: '#dc2626' },
  '~': { title: 'Administrator', color: 'text-red-600 bg-red-50 border-red-200', symbolColor: '#dc2626' },
  '&': { title: 'Leader', color: 'text-blue-900 bg-blue-50 border-blue-200', symbolColor: '#1e3a8a' },
  '@': { title: 'Moderator', color: 'text-green-600 bg-green-50 border-green-200', symbolColor: '#16a34a' },
  '%': { title: 'Driver', color: 'text-amber-800 bg-amber-50 border-amber-200', symbolColor: '#92400e' },
  '+': { title: 'Voice', color: 'text-yellow-500 bg-yellow-50 border-yellow-200', symbolColor: '#eab308' },
  '': { title: 'Trainer', color: 'text-slate-600 bg-slate-50 border-slate-200', symbolColor: '' },
};

export default function TopBar({
  tabs,
  activeTab,
  onSelectTab,
  onCloseTab,
  self,
  onOpenAuth,
  muted,
  onToggleMute,
  theme,
  onToggleTheme,
}) {
  const renderIcon = (tab) => {
    if (tab.id === 'home') return <Home className="w-3.5 h-3.5" />;
    if (tab.id === 'teambuilder') return <Wrench className="w-3.5 h-3.5" />;
    if (tab.id === 'leagues') return <Trophy className="w-3.5 h-3.5 text-amber-500" />;
    if (tab.id.startsWith('battle:')) return <Swords className="w-3.5 h-3.5 text-rose-500" />;
    return <MessageSquare className="w-3.5 h-3.5 text-sky-500" />;
  };

  return (
    <header className="h-11 bg-gradient-to-b from-[#f8fbff] to-[#d9e4f1] dark:from-[#161f33] dark:to-[#0f172a] border-b border-[#9cb0c7] dark:border-[#2a374f] flex items-center justify-between px-2 select-none shadow-sm z-30">
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        {/* Brand */}
        <button
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-1.5 px-2.5 py-1 mr-1 rounded bg-gradient-to-r from-[#1d3f72] to-[#2c5aa0] text-white font-bold text-xs shadow-sm hover:brightness-110 cursor-pointer shrink-0"
        >
          <Shield className="w-3.5 h-3.5 text-amber-300" />
          <span>Champions Arena</span>
        </button>

        {/* Tabs */}
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <div
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`group flex items-center gap-1.5 px-2.5 py-1.5 rounded-t border text-xs cursor-pointer shrink-0 transition-colors ${
                isActive
                  ? 'bg-white dark:bg-[#1e293b] border-[#9cb0c7] dark:border-[#334155] border-b-white dark:border-b-[#1e293b] font-bold text-[#18273c] dark:text-white -mb-px pb-2'
                  : 'bg-[#e6eef8]/80 dark:bg-[#111a2d] border-[#b8c7da] dark:border-[#26334a] text-[#3a4d66] dark:text-slate-300 hover:bg-white/80 dark:hover:bg-[#1b263b]'
              }`}
            >
              {renderIcon(tab)}
              <span className="max-w-[130px] truncate">{tab.label}</span>
              {tab.closable && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.id);
                  }}
                  className="ml-0.5 p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white"
                  title="Close tab"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Right User Controls */}
      <div className="flex items-center gap-1.5 shrink-0 pl-2">
        <button
          onClick={onOpenAuth}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white dark:bg-[#1e293b] border border-[#9cb0c7] dark:border-[#3b4c68] hover:border-blue-500 text-xs font-semibold text-[#1e2d42] dark:text-slate-100 shadow-xs cursor-pointer"
          title="Register, Login, or Choose Trainer Avatar"
        >
          <img
            src={getTrainerAvatarUrl(self.avatar, self.name)}
            alt={self.avatar || 'red'}
            className="w-5 h-5 object-contain rounded-full bg-slate-100 dark:bg-slate-800"
          />
          {self.rank && (
            <span className="font-extrabold" style={{ color: RANK_LABELS[self.rank]?.symbolColor || '#dc2626' }}>
              {self.rank}
            </span>
          )}
          <span>{self.name || 'Register / Login'}</span>
          <UserCheck className="w-3 h-3 text-blue-500 ml-0.5" />
        </button>

        <button
          onClick={onToggleTheme}
          className="p-1.5 rounded bg-white/80 dark:bg-[#1e293b] border border-[#b8c7da] dark:border-[#3b4c68] hover:bg-white dark:hover:bg-[#26354d] text-slate-700 dark:text-amber-300 cursor-pointer"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        <button
          onClick={onToggleMute}
          className="p-1.5 rounded bg-white/80 dark:bg-[#1e293b] border border-[#b8c7da] dark:border-[#3b4c68] hover:bg-white dark:hover:bg-[#26354d] text-slate-600 dark:text-slate-300 cursor-pointer"
          title={muted ? 'Unmute UI sounds' : 'Mute UI sounds'}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </header>
  );
}
