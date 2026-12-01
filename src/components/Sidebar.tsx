import React from 'react';
import {
  ClipboardList,
  Users,
  MessageSquareWarning,
  BarChart3,
  BookOpen,
  RotateCcw,
  Plus,
  X,
} from 'lucide-react';
import { UsabilityStudy, WorkspaceTab } from '../types/usability';

interface SidebarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  study: UsabilityStudy;
  onResetSeed: () => void;
  onNewStudy: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'plan', label: 'Test Plan & Scenarios', icon: ClipboardList },
  { id: 'sessions', label: 'Participants & Sessions', icon: Users },
  { id: 'observations', label: 'Observations & Logs', icon: MessageSquareWarning },
  { id: 'report', label: 'Analysis & Report', icon: BarChart3 },
  { id: 'tutorial', label: 'Task Tutorial', icon: BookOpen },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  study,
  onResetSeed,
  onNewStudy,
  mobileOpen,
  onCloseMobile,
}) => {
  const completedCount = study.sessions.length;
  const totalParticipants = study.participants.length;

  const content = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200 w-64 shrink-0">
      <div>
        <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            UsabilityLab
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 pt-5 pb-3">
          <div className="text-xs font-medium text-slate-500 mb-1 px-2">Active Study</div>
          <div className="px-2 py-2 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-sm font-semibold text-slate-900 truncate" title={study.productName}>
              {study.productName}
            </div>
            <div className="text-xs text-slate-500 mt-0.5 truncate tabular-nums">
              {study.tasks.length} tasks · {completedCount}/{totalParticipants} sessions
            </div>
          </div>
        </div>

        <nav className="px-3 py-2 space-y-1" aria-label="Workspace sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-600 font-medium hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-200 space-y-2">
        <button
          type="button"
          onClick={() => {
            onNewStudy();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Blank Study</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onResetSeed();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Load Sample Study</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block h-screen sticky top-0 no-print">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full">{content}</aside>
        </div>
      )}
    </>
  );
};
