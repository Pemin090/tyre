/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { SEED_STUDY, TEMPLATE_BLANK_STUDY } from './data/seedStudy';
import { UsabilityStudy, WorkspaceTab } from './types/usability';
import { Sidebar } from './components/Sidebar';
import { TestPlanView } from './components/TestPlanView';
import { ParticipantsSessionsView } from './components/ParticipantsSessionsView';
import { ObservationsView } from './components/ObservationsView';
import { AnalysisReportView } from './components/AnalysisReportView';
import { TutorialView } from './components/TutorialView';

const STORAGE_KEY = 'usabilitylab_active_study_v1';

const TAB_TITLES: Record<WorkspaceTab, string> = {
  plan: 'Test Plan & Scenarios',
  sessions: 'Participants & Sessions',
  observations: 'Observations & Logs',
  report: 'Analysis & Report',
  tutorial: 'Task Tutorial',
};

export default function App() {
  const [study, setStudy] = useState<UsabilityStudy>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as UsabilityStudy;
      }
    } catch {
      // ignore storage errors
    }
    return SEED_STUDY;
  });

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('plan');
  const [sessionInitialMode, setSessionInitialMode] = useState<'roster' | 'runner'>('roster');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(study));
    } catch {
      // ignore quota errors
    }
  }, [study]);

  const handleResetSeed = () => {
    setStudy(SEED_STUDY);
  };

  const handleNewStudy = () => {
    setStudy(TEMPLATE_BLANK_STUDY());
    setActiveTab('plan');
  };

  const handlePrimaryHeaderAction = () => {
    if (activeTab === 'sessions' && sessionInitialMode === 'runner') {
      setActiveTab('report');
    } else {
      setSessionInitialMode('runner');
      setActiveTab('sessions');
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab === 'sessions') setSessionInitialMode('roster');
          setActiveTab(tab);
        }}
        study={study}
        onResetSeed={handleResetSeed}
        onNewStudy={handleNewStudy}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-8 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 whitespace-nowrap hidden sm:inline">
                {study.productName}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {TAB_TITLES[activeTab]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePrimaryHeaderAction}
            className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            {activeTab === 'sessions' && sessionInitialMode === 'runner'
              ? 'View Analysis Report'
              : 'Conduct Session'}
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-8 max-w-[1280px] w-full mx-auto">
          {activeTab === 'plan' && (
            <TestPlanView
              study={study}
              onUpdateStudy={setStudy}
              onStartSessionFlow={() => {
                setSessionInitialMode('roster');
                setActiveTab('sessions');
              }}
            />
          )}

          {activeTab === 'sessions' && (
            <ParticipantsSessionsView
              key={sessionInitialMode}
              study={study}
              onUpdateStudy={setStudy}
              initialMode={sessionInitialMode}
              onGoToReport={() => setActiveTab('report')}
            />
          )}

          {activeTab === 'observations' && (
            <ObservationsView study={study} onUpdateStudy={setStudy} />
          )}

          {activeTab === 'report' && (
            <AnalysisReportView study={study} onUpdateStudy={setStudy} />
          )}

          {activeTab === 'tutorial' && (
            <TutorialView
              onJumpToTab={(tab) => {
                if (tab === 'sessions') setSessionInitialMode('runner');
                setActiveTab(tab);
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
