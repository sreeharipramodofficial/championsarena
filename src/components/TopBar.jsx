import React from 'react';
import {
  Shield,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  UserCheck,
  X,
} from 'lucide-react';
import { getTrainerAvatarUrl } from '../utils/sprites';
import RubberSegment from './RubberSegment';

export const RANK_LABELS = {
  '#': { title: 'Administrator', color: 'text-red-600 bg-red-50 border-red-200', symbolColor: '#dc2626' },
  '~': { title: 'Administrator', color: 'text-red-600 bg-red-50 border-red-200', symbolColor: '#dc2626' },
  '&': { title: 'Champion', color: 'text-purple-700 bg-purple-50 border-purple-200', symbolColor: '#9333ea' },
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
  const coreTabs = tabs.filter((t) => !t.closable);
  const dynamicTabs = tabs.filter((t) => t.closable);

  return (
    <header className="h-12 bg-white/45 dark:bg-slate-950/60 backdrop-blur-xl border-b border-white/60 dark:border-white/15 flex items-center justify-between px-3 select-none shadow-[0_4px_20px_rgba(0,0,0,0.12)] z-30">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {/* Brand */}
        <button
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#1d3f72] to-[#2c5aa0] text-white font-bold text-xs shadow-md border border-white/35 hover:brightness-110 cursor-pointer shrink-0"
        >
          <Shield className="w-3.5 h-3.5 text-amber-300" />
          <span className="hidden sm:inline">Champions Arena</span>
        </button>

        {/* Elastic RubberSegment Navigation */}
        <RubberSegment
          items={coreTabs.map((t) => ({ label: t.label, value: t.id }))}
          value={coreTabs.some((t) => t.id === activeTab) ? activeTab : null}
          onChange={(val) => onSelectTab(val)}
          trackColor={theme === 'dark' ? 'rgba(15, 23, 42, 0.7)' : 'rgba(28, 36, 56, 0.72)'}
          thumbColor="#fafafa"
          textColor="#f1f5f9"
          activeTextColor="#18181b"
          size="sm"
          radius={12}
          inset={3}
          equalSlots={false}
          stretch={100}
          squash={3}
          speed={1}
          glide={75}
          draggable
        />

        {/* Dynamic Open Rooms / Battle Tabs */}
        {dynamicTabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <div
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs cursor-pointer shrink-0 transition-all backdrop-blur-md ${
                isActive
                  ? 'bg-white/90 dark:bg-white/90 text-slate-900 border-white font-bold shadow-md'
                  : 'bg-white/35 dark:bg-white/10 text-[#18273c] dark:text-slate-200 border-white/50 dark:border-white/20 hover:bg-white/55'
              }`}
            >
              <span className="max-w-[130px] truncate">{tab.label}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.id);
                }}
                className="p-0.5 rounded-full hover:bg-black/10 text-slate-500 hover:text-slate-900"
                title="Close tab"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Right User Controls */}
      <div className="flex items-center gap-1.5 shrink-0 pl-2">
        <button
          onClick={onOpenAuth}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/75 dark:bg-white/15 backdrop-blur-md border border-white/70 dark:border-white/25 hover:border-blue-400 text-xs font-semibold text-[#1e2d42] dark:text-slate-100 shadow-sm cursor-pointer"
          title="Register, Login, or Choose Trainer Avatar"
        >
          <img
            src={getTrainerAvatarUrl(self.avatar, self.name)}
            alt={self.avatar || 'red'}
            className="w-5 h-5 object-contain rounded-full bg-white/70"
          />
          {self.rank && (
            <span className="font-extrabold" style={{ color: RANK_LABELS[self.rank]?.symbolColor || '#dc2626' }}>
              {self.rank}
            </span>
          )}
          <span className="hidden sm:inline">{self.name || 'Register / Login'}</span>
          <UserCheck className="w-3 h-3 text-blue-600 dark:text-blue-400 ml-0.5" />
        </button>

        <button
          onClick={onToggleTheme}
          className="p-1.5 rounded-xl bg-white/65 dark:bg-white/15 backdrop-blur-md border border-white/65 dark:border-white/25 hover:bg-white/85 text-slate-700 dark:text-amber-300 cursor-pointer"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        <button
          onClick={onToggleMute}
          className="p-1.5 rounded-xl bg-white/65 dark:bg-white/15 backdrop-blur-md border border-white/65 dark:border-white/25 hover:bg-white/85 text-slate-600 dark:text-slate-200 cursor-pointer"
          title={muted ? 'Unmute UI sounds' : 'Mute UI sounds'}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </header>
  );
}
