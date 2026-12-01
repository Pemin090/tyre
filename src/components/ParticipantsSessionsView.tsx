import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Plus,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Search,
  Check,
} from 'lucide-react';
import {
  NIELSEN_HEURISTICS,
  Observation,
  ObservationType,
  Participant,
  ParticipantStatus,
  SessionRecord,
  SeverityRating,
  SUS_QUESTIONS,
  TaskAttempt,
  TaskOutcome,
  UsabilityStudy,
} from '../types/usability';
import { calculateSusScore, formatDuration, formatStopwatch, getSusGrade } from '../utils/metrics';
import { TestablePrototypeSandbox } from './TestablePrototypeSandbox';

interface ParticipantsSessionsViewProps {
  study: UsabilityStudy;
  onUpdateStudy: (updated: UsabilityStudy) => void;
  initialMode?: 'roster' | 'runner';
  onGoToReport: () => void;
}

export const ParticipantsSessionsView: React.FC<ParticipantsSessionsViewProps> = ({
  study,
  onUpdateStudy,
  initialMode = 'roster',
  onGoToReport,
}) => {
  const [mode, setMode] = useState<'roster' | 'runner'>(initialMode);
  const [statusFilter, setStatusFilter] = useState<'all' | ParticipantStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddParticipant, setShowAddParticipant] = useState(false);

  const [newParticipant, setNewParticipant] = useState({
    name: '',
    role: '',
    experienceLevel: 'Intermediate' as Participant['experienceLevel'],
    device: 'MacBook Pro · Chrome',
    scheduledDate: '2026-12-01',
    screenerNotes: '',
  });

  // Live Session Runner state
  const defaultRunnerParticipantId = useMemo(() => {
    const scheduled = study.participants.find((p) => p.status === 'Scheduled');
    return scheduled?.id || study.participants[0]?.id || '';
  }, [study.participants]);

  const [activeParticipantId, setActiveParticipantId] = useState<string>(defaultRunnerParticipantId);
  const [runnerStep, setRunnerStep] = useState<number>(0); // 0..tasks.length-1 are tasks, tasks.length is SUS wrap-up
  const [showSandbox, setShowSandbox] = useState<boolean>(true);
  const [moderatorName, setModeratorName] = useState<string>('UX Research Lead');

  // Timer state
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  // Draft attempts keyed by taskId
  const [draftAttempts, setDraftAttempts] = useState<Record<string, TaskAttempt>>({});
  const [draftObservations, setDraftObservations] = useState<Observation[]>([]);
  const [susResponses, setSusResponses] = useState<number[]>([4, 2, 4, 2, 4, 2, 4, 2, 4, 2]);
  const [generalFeedback, setGeneralFeedback] = useState<string>('');
  const [sessionSavedBanner, setSessionSavedBanner] = useState<string>('');

  // Quick observation inside runner
  const [quickObsType, setQuickObsType] = useState<ObservationType>('Friction');
  const [quickObsSeverity, setQuickObsSeverity] = useState<SeverityRating>(2);
  const [quickObsHeuristic, setQuickObsHeuristic] = useState<string>(NIELSEN_HEURISTICS[0]);
  const [quickObsSummary, setQuickObsSummary] = useState<string>('');
  const [quickObsQuote, setQuickObsQuote] = useState<string>('');
  const [sandboxNotice, setSandboxNotice] = useState<string>('');

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const currentTask = study.tasks[runnerStep];

  const getAttempt = (taskId: string): TaskAttempt => {
    return (
      draftAttempts[taskId] || {
        taskId,
        outcome: 'direct',
        durationSec: 0,
        errors: 0,
        seqScore: 5,
        notes: '',
      }
    );
  };

  const updateAttempt = (taskId: string, patch: Partial<TaskAttempt>) => {
    const existing = getAttempt(taskId);
    setDraftAttempts((prev) => ({
      ...prev,
      [taskId]: { ...existing, ...patch },
    }));
  };

  const handleSelectTaskStep = (nextIndex: number) => {
    if (currentTask && elapsedSec > 0) {
      updateAttempt(currentTask.id, { durationSec: elapsedSec });
    }
    setTimerRunning(false);
    setRunnerStep(nextIndex);
    const nextTask = study.tasks[nextIndex];
    setElapsedSec(nextTask ? getAttempt(nextTask.id).durationSec : 0);
    setSandboxNotice('');
  };

  const handleSandboxError = (reason: string) => {
    if (!currentTask) return;
    const curr = getAttempt(currentTask.id);
    updateAttempt(currentTask.id, {
      errors: curr.errors + 1,
      durationSec: elapsedSec,
      outcome: curr.outcome === 'direct' ? 'indirect' : curr.outcome,
    });
    setSandboxNotice(reason);
  };

  const handleSandboxGoalReached = (message: string) => {
    setTimerRunning(false);
    if (currentTask) {
      updateAttempt(currentTask.id, {
        durationSec: elapsedSec > 0 ? elapsedSec : currentTask.targetTimeSec,
      });
    }
    setSandboxNotice(message);
  };

  const handleLogQuickObservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickObsSummary.trim() || !currentTask || !activeParticipantId) return;
    const obs: Observation = {
      id: `obs-${Date.now()}`,
      participantId: activeParticipantId,
      taskId: currentTask.id,
      timestampSec: elapsedSec,
      type: quickObsType,
      severity: quickObsType === 'Positive' ? 0 : quickObsSeverity,
      heuristic: quickObsHeuristic,
      summary: quickObsSummary.trim(),
      quote: quickObsQuote.trim() || undefined,
    };
    setDraftObservations((prev) => [obs, ...prev]);
    setQuickObsSummary('');
    setQuickObsQuote('');
  };

  const handleAddParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newParticipant.name.trim()) return;
    const nextNum = study.participants.length + 1;
    const created: Participant = {
      id: `p-${Date.now()}`,
      code: `P${nextNum.toString().padStart(2, '0')}`,
      name: newParticipant.name.trim(),
      role: newParticipant.role.trim() || 'Product User',
      experienceLevel: newParticipant.experienceLevel,
      device: newParticipant.device,
      status: 'Scheduled',
      scheduledDate: newParticipant.scheduledDate,
      screenerNotes: newParticipant.screenerNotes.trim(),
    };
    onUpdateStudy({
      ...study,
      participants: [...study.participants, created],
    });
    setActiveParticipantId(created.id);
    setShowAddParticipant(false);
    setNewParticipant({
      name: '',
      role: '',
      experienceLevel: 'Intermediate',
      device: 'MacBook Pro · Chrome',
      scheduledDate: '2026-12-01',
      screenerNotes: '',
    });
  };

  const handleStatusChange = (participantId: string, status: ParticipantStatus) => {
    onUpdateStudy({
      ...study,
      participants: study.participants.map((p) =>
        p.id === participantId ? { ...p, status } : p
      ),
    });
  };

  const startSessionForParticipant = (participantId: string) => {
    setActiveParticipantId(participantId);
    setRunnerStep(0);
    setElapsedSec(0);
    setTimerRunning(false);
    setDraftAttempts({});
    setDraftObservations([]);
    setGeneralFeedback('');
    setSessionSavedBanner('');
    setSandboxNotice('');
    setMode('runner');
  };

  const handleSaveCompletedSession = () => {
    if (!activeParticipantId) return;
    const completedAttempts: TaskAttempt[] = study.tasks.map((task) => {
      const attempt = getAttempt(task.id);
      return {
        ...attempt,
        durationSec: attempt.durationSec > 0 ? attempt.durationSec : task.targetTimeSec,
      };
    });

    const totalSec = completedAttempts.reduce((acc, a) => acc + a.durationSec, 0);
    const susScore = calculateSusScore(susResponses);

    const newSession: SessionRecord = {
      id: `s-${Date.now()}`,
      participantId: activeParticipantId,
      conductedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      moderator: moderatorName,
      durationMin: Math.max(5, Math.round(totalSec / 60) + 8),
      taskAttempts: completedAttempts,
      susResponses: [...susResponses],
      susScore,
      generalFeedback: generalFeedback.trim() || 'Completed full moderated test session.',
    };

    const existingSessionIdx = study.sessions.findIndex(
      (s) => s.participantId === activeParticipantId
    );
    const nextSessions =
      existingSessionIdx >= 0
        ? study.sessions.map((s, idx) => (idx === existingSessionIdx ? newSession : s))
        : [...study.sessions, newSession];

    const nextParticipants = study.participants.map((p) =>
      p.id === activeParticipantId ? { ...p, status: 'Completed' as ParticipantStatus } : p
    );

    onUpdateStudy({
      ...study,
      participants: nextParticipants,
      sessions: nextSessions,
      observations: [...draftObservations, ...study.observations],
    });

    const participant = study.participants.find((p) => p.id === activeParticipantId);
    setSessionSavedBanner(
      `Session saved for ${participant?.code || ''} ${participant?.name || ''} (SUS ${susScore}). Metrics and report updated.`
    );
    setTimerRunning(false);
  };

  const filteredParticipants = study.participants.filter((p) => {
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.role.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const liveSusScore = calculateSusScore(susResponses);
  const liveSusGrade = getSusGrade(liveSusScore);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Participants & Live Sessions
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Recruit representative sample users, track screening status, and run timed usability testing sessions.
          </p>
        </div>

        {/* Mode Switch */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('roster')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'roster'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Participant Roster ({study.participants.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('runner')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'runner'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Conduct Live Session
          </button>
        </div>
      </div>

      {mode === 'roster' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search participants..."
                  className="pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg w-52 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                {(['all', 'Scheduled', 'Completed', 'Screened'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatusFilter(s)}
                    className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                      statusFilter === s
                        ? 'bg-white text-slate-900 font-medium shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {s === 'all' ? 'All' : s}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAddParticipant((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap self-start md:self-auto"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Recruit Participant</span>
            </button>
          </div>

          {showAddParticipant && (
            <form
              onSubmit={handleAddParticipant}
              className="p-6 bg-slate-50 border-b border-slate-200 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">Add Recruited Participant</h3>
                <button
                  type="button"
                  onClick={() => setShowAddParticipant(false)}
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={newParticipant.name}
                    onChange={(e) => setNewParticipant({ ...newParticipant, name: e.target.value })}
                    placeholder="e.g., Jordan Lee"
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Role / Segment</label>
                  <input
                    type="text"
                    value={newParticipant.role}
                    onChange={(e) => setNewParticipant({ ...newParticipant, role: e.target.value })}
                    placeholder="e.g., Operations Analyst"
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Experience</label>
                  <select
                    value={newParticipant.experienceLevel}
                    onChange={(e) =>
                      setNewParticipant({
                        ...newParticipant,
                        experienceLevel: e.target.value as Participant['experienceLevel'],
                      })
                    }
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white"
                  >
                    <option value="Novice">Novice</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Power User">Power User</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Device & Browser</label>
                  <input
                    type="text"
                    value={newParticipant.device}
                    onChange={(e) => setNewParticipant({ ...newParticipant, device: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white"
                  />
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 items-end">
                <div className="flex-1 w-full">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Screener Notes</label>
                  <input
                    type="text"
                    value={newParticipant.screenerNotes}
                    onChange={(e) =>
                      setNewParticipant({ ...newParticipant, screenerNotes: e.target.value })
                    }
                    placeholder="Relevant domain habits or familiarity..."
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 whitespace-nowrap"
                >
                  Save Participant
                </button>
              </div>
            </form>
          )}

          {filteredParticipants.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900">No participants match this filter</p>
              <p className="text-xs text-slate-500 mt-1">
                Recruit 5 representative participants (Nielsen benchmark) to uncover ~85% of usability issues.
              </p>
              <button
                type="button"
                onClick={() => setShowAddParticipant(true)}
                className="mt-4 px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Recruit First Participant
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4 sm:px-6">Participant</th>
                    <th className="py-3 px-4">Role & Experience</th>
                    <th className="py-3 px-4">Environment</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">SUS</th>
                    <th className="py-3 px-4 sm:px-6 text-right">Session Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredParticipants.map((p) => {
                    const session = study.sessions.find((s) => s.participantId === p.id);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4 sm:px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center font-mono text-xs font-semibold text-slate-700 shrink-0">
                              {p.code}
                            </div>
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 truncate">{p.name}</div>
                              <div className="text-xs text-slate-500 truncate max-w-xs">
                                {p.screenerNotes || p.scheduledDate}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-slate-900 text-xs font-medium">{p.role}</div>
                          <div className="text-xs text-slate-500">{p.experienceLevel}</div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">{p.device}</td>
                        <td className="py-3.5 px-4">
                          <select
                            aria-label={`Status for ${p.name}`}
                            value={p.status}
                            onChange={(e) =>
                              handleStatusChange(p.id, e.target.value as ParticipantStatus)
                            }
                            className={`text-xs font-medium bg-transparent border border-slate-200 rounded-md px-2 py-1 ${
                              p.status === 'Completed'
                                ? 'text-emerald-700'
                                : p.status === 'Scheduled'
                                  ? 'text-blue-700'
                                  : 'text-slate-600'
                            }`}
                          >
                            <option value="Screened">Screened</option>
                            <option value="Scheduled">Scheduled</option>
                            <option value="Completed">Completed</option>
                            <option value="No-Show">No-Show</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                          {session ? (
                            <span className="font-semibold text-slate-900">{session.susScore}</span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 sm:px-6 text-right">
                          <button
                            type="button"
                            onClick={() => startSessionForParticipant(p.id)}
                            className="px-3 py-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 hover:bg-blue-50 border border-blue-200 rounded-md transition-colors whitespace-nowrap"
                          >
                            {session ? 'Re-run Session' : 'Start Session'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* LIVE SESSION RUNNER */
        <div className="space-y-6">
          {sessionSavedBanner && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm font-medium text-emerald-900">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                <span>{sessionSavedBanner}</span>
              </div>
              <button
                type="button"
                onClick={onGoToReport}
                className="px-3.5 py-1.5 text-xs font-medium bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 whitespace-nowrap"
              >
                View Updated Report
              </button>
            </div>
          )}

          {/* Runner Header Control Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                  Active Participant
                </label>
                <select
                  value={activeParticipantId}
                  onChange={(e) => setActiveParticipantId(e.target.value)}
                  className="px-3 py-1.5 text-sm font-medium border border-slate-200 rounded-lg bg-white text-slate-900"
                >
                  {study.participants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.name} ({p.status})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                  Moderator
                </label>
                <input
                  type="text"
                  value={moderatorName}
                  onChange={(e) => setModeratorName(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white w-44"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSandbox((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                {showSandbox ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showSandbox ? 'Hide Prototype Sandbox' : 'Show Prototype Sandbox'}</span>
              </button>
            </div>
          </div>

          {/* Stepper */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {study.tasks.map((task, idx) => {
              const attempt = draftAttempts[task.id];
              const isCurrent = runnerStep === idx;
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => handleSelectTaskStep(idx)}
                  className={`flex items-center gap-2 px-3.5 py-2 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                      : attempt
                        ? 'bg-white text-slate-800 border-slate-300 font-medium'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-mono">{task.code}</span>
                  <span className="truncate max-w-[140px]">{task.title}</span>
                  {attempt && !isCurrent && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleSelectTaskStep(study.tasks.length)}
              className={`px-3.5 py-2 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                runnerStep === study.tasks.length
                  ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Post-Session SUS ({liveSusScore})
            </button>
          </div>

          {runnerStep < study.tasks.length && currentTask ? (
            <div className={`grid grid-cols-1 ${showSandbox ? 'xl:grid-cols-12' : ''} gap-6`}>
              {/* Left: Moderator Timer & Observation Console */}
              <div className={`${showSandbox ? 'xl:col-span-6' : ''} space-y-5`}>
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                  <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {currentTask.code} · Target {formatDuration(currentTask.targetTimeSec)}
                      </div>
                      <h2 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                        {currentTask.title}
                      </h2>
                      <p className="text-sm text-slate-700 mt-1.5">
                        “{currentTask.scenarioPrompt}”
                      </p>
                    </div>
                  </div>

                  {/* Stopwatch + Error Counter */}
                  <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <div>
                      <div className="text-xs text-slate-500">Task Timer</div>
                      <div
                        className={`font-mono text-3xl font-semibold tabular-nums mt-0.5 ${
                          elapsedSec > currentTask.targetTimeSec ? 'text-amber-700' : 'text-slate-900'
                        }`}
                      >
                        {formatStopwatch(elapsedSec)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTimerRunning((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                          timerRunning
                            ? 'bg-amber-600 text-white hover:bg-amber-700'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span>{timerRunning ? 'Pause' : 'Start Timer'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTimerRunning(false);
                          setElapsedSec(0);
                          updateAttempt(currentTask.id, { durationSec: 0 });
                        }}
                        className="p-2 text-slate-600 border border-slate-200 bg-white rounded-lg hover:bg-slate-100"
                        aria-label="Reset timer"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {sandboxNotice && (
                    <div className="px-3.5 py-2.5 bg-slate-900 text-slate-100 rounded-lg text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>{sandboxNotice}</span>
                    </div>
                  )}

                  {/* Outcome, Errors & SEQ */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Task Outcome
                      </label>
                      <select
                        value={getAttempt(currentTask.id).outcome}
                        onChange={(e) =>
                          updateAttempt(currentTask.id, {
                            outcome: e.target.value as TaskOutcome,
                            durationSec: elapsedSec,
                          })
                        }
                        className="w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="direct">Direct Success</option>
                        <option value="indirect">Indirect Success (with friction)</option>
                        <option value="failed">Failed / Abandoned</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Observed Errors
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateAttempt(currentTask.id, {
                              errors: Math.max(0, getAttempt(currentTask.id).errors - 1),
                            })
                          }
                          className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md hover:bg-slate-50"
                        >
                          -
                        </button>
                        <span className="font-mono text-sm font-semibold tabular-nums w-8 text-center">
                          {getAttempt(currentTask.id).errors}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateAttempt(currentTask.id, {
                              errors: getAttempt(currentTask.id).errors + 1,
                            })
                          }
                          className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md hover:bg-slate-50"
                        >
                          +1
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Post-Task SEQ (1 Hard – 7 Easy)
                      </label>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5, 6, 7].map((score) => (
                          <button
                            key={score}
                            type="button"
                            onClick={() =>
                              updateAttempt(currentTask.id, {
                                seqScore: score,
                                durationSec: elapsedSec,
                              })
                            }
                            className={`flex-1 py-1.5 text-xs font-mono rounded border transition-colors ${
                              getAttempt(currentTask.id).seqScore === score
                                ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {score}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Quick Timestamped Observation Logger */}
                  <form
                    onSubmit={handleLogQuickObservation}
                    className="pt-4 border-t border-slate-100 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-900">
                        Log Live Observation (at {formatStopwatch(elapsedSec)})
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {draftObservations.length} logged this session
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={quickObsType}
                        onChange={(e) => setQuickObsType(e.target.value as ObservationType)}
                        className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
                      >
                        <option value="Friction">Friction</option>
                        <option value="Critical Error">Critical Error</option>
                        <option value="Confusion">Confusion</option>
                        <option value="Quote">Quote</option>
                        <option value="Positive">Positive Delight</option>
                      </select>
                      <select
                        value={quickObsSeverity}
                        onChange={(e) => setQuickObsSeverity(Number(e.target.value) as SeverityRating)}
                        disabled={quickObsType === 'Positive'}
                        className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white disabled:opacity-50"
                      >
                        <option value={1}>Sev 1 · Cosmetic</option>
                        <option value={2}>Sev 2 · Minor</option>
                        <option value={3}>Sev 3 · Major</option>
                        <option value={4}>Sev 4 · Catastrophic</option>
                      </select>
                      <select
                        value={quickObsHeuristic}
                        onChange={(e) => setQuickObsHeuristic(e.target.value)}
                        className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
                      >
                        {NIELSEN_HEURISTICS.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      value={quickObsSummary}
                      onChange={(e) => setQuickObsSummary(e.target.value)}
                      placeholder="Observation summary (what happened and why)..."
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-md"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={quickObsQuote}
                        onChange={(e) => setQuickObsQuote(e.target.value)}
                        placeholder="Optional verbatim participant quote..."
                        className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-md"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-800 border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Log</span>
                      </button>
                    </div>
                  </form>

                  <div className="flex justify-between pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      disabled={runnerStep === 0}
                      onClick={() => handleSelectTaskStep(runnerStep - 1)}
                      className="px-3.5 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                    >
                      Previous Task
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectTaskStep(runnerStep + 1)}
                      className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      {runnerStep === study.tasks.length - 1
                        ? 'Proceed to SUS Questionnaire'
                        : 'Save & Next Task'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: Embedded Interactive Digital Product Sandbox */}
              {showSandbox && (
                <div className="xl:col-span-6 space-y-3">
                  <TestablePrototypeSandbox
                    activeTaskCode={currentTask.code}
                    onRecordError={handleSandboxError}
                    onTaskGoalReached={handleSandboxGoalReached}
                  />
                  <p className="text-xs text-slate-500 px-1">
                    Interactions and friction inside the prototype automatically increment errors and record task timestamps. Start the timer above before asking the participant to act.
                  </p>
                </div>
              )}
            </div>
          ) : (
            /* Post-Session System Usability Scale (SUS) */
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900">
                    Post-Session System Usability Scale (SUS)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    1 = Strongly Disagree · 5 = Strongly Agree. Computed via Brooke (1996) formula.
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Calculated SUS Score</div>
                  <div className="font-mono text-2xl font-bold text-blue-700 tabular-nums">
                    {liveSusScore} <span className="text-sm font-medium text-slate-600">/ 100 · {liveSusGrade.grade} ({liveSusGrade.adjective})</span>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-slate-200">
                {SUS_QUESTIONS.map((q, idx) => (
                  <div
                    key={idx}
                    className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <span className="text-sm text-slate-800">
                      <span className="font-mono text-xs text-slate-400 mr-2">
                        {(idx + 1).toString().padStart(2, '0')}.
                      </span>
                      {q}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {[1, 2, 3, 4, 5].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() =>
                            setSusResponses((prev) => prev.map((v, i) => (i === idx ? val : v)))
                          }
                          className={`w-9 h-8 text-xs font-mono rounded-md border transition-colors ${
                            susResponses[idx] === val
                              ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Post-Session Debrief & Overall Participant Feedback
                </label>
                <textarea
                  rows={2}
                  value={generalFeedback}
                  onChange={(e) => setGeneralFeedback(e.target.value)}
                  placeholder="Key takeaways from debrief interview..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleSelectTaskStep(Math.max(0, study.tasks.length - 1))}
                  className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Back to Tasks
                </button>
                <button
                  type="button"
                  onClick={handleSaveCompletedSession}
                  className="px-5 py-2.5 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Save Completed Session & Update Report
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
