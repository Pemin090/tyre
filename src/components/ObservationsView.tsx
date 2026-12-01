import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2, Quote } from 'lucide-react';
import {
  NIELSEN_HEURISTICS,
  Observation,
  ObservationType,
  SEVERITY_LABELS,
  SeverityRating,
  UsabilityStudy,
} from '../types/usability';
import { formatStopwatch } from '../utils/metrics';

interface ObservationsViewProps {
  study: UsabilityStudy;
  onUpdateStudy: (updated: UsabilityStudy) => void;
}

export const ObservationsView: React.FC<ObservationsViewProps> = ({
  study,
  onUpdateStudy,
}) => {
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'high' | 'low' | 'positive'>('all');
  const [taskFilter, setTaskFilter] = useState<string>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  const [form, setForm] = useState({
    participantId: study.participants[0]?.id || '',
    taskId: study.tasks[0]?.id || '',
    timestampSec: 30,
    type: 'Friction' as ObservationType,
    severity: 2 as SeverityRating,
    heuristic: NIELSEN_HEURISTICS[0] as string,
    summary: '',
    quote: '',
  });

  const handleAddObservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.summary.trim()) return;
    const created: Observation = {
      id: `obs-${Date.now()}`,
      participantId: form.participantId || study.participants[0]?.id || 'p1',
      taskId: form.taskId || study.tasks[0]?.id || 't1',
      timestampSec: Math.max(0, Number(form.timestampSec) || 0),
      type: form.type,
      severity: form.type === 'Positive' ? 0 : form.severity,
      heuristic: form.heuristic,
      summary: form.summary.trim(),
      quote: form.quote.trim() || undefined,
    };
    onUpdateStudy({
      ...study,
      observations: [created, ...study.observations],
    });
    setForm({ ...form, summary: '', quote: '' });
    setShowAddForm(false);
  };

  const handleDelete = (id: string) => {
    onUpdateStudy({
      ...study,
      observations: study.observations.filter((o) => o.id !== id),
    });
  };

  const filteredObservations = useMemo(() => {
    const q = search.toLowerCase();
    return study.observations
      .filter((obs) => {
        if (taskFilter !== 'all' && obs.taskId !== taskFilter) return false;
        if (severityFilter === 'high' && obs.severity < 3) return false;
        if (severityFilter === 'low' && (obs.severity < 1 || obs.severity > 2)) return false;
        if (severityFilter === 'positive' && obs.type !== 'Positive' && obs.severity !== 0)
          return false;
        if (!q) return true;
        return (
          obs.summary.toLowerCase().includes(q) ||
          obs.heuristic.toLowerCase().includes(q) ||
          (obs.quote && obs.quote.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.severity - a.severity);
  }, [study.observations, search, severityFilter, taskFilter]);

  const highCount = study.observations.filter((o) => o.severity >= 3).length;
  const lowCount = study.observations.filter((o) => o.severity === 1 || o.severity === 2).length;
  const positiveCount = study.observations.filter((o) => o.type === 'Positive' || o.severity === 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Observations & Feedback Log
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Record qualitative friction notes, participant quotes, Nielsen heuristics, and 0–4 severity ratings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Record Observation</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Total Observations</div>
          <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {study.observations.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Critical & Major (Sev 3–4)</div>
          <div className="font-mono text-2xl font-bold text-red-700 tabular-nums mt-1">
            {highCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Minor & Cosmetic (Sev 1–2)</div>
          <div className="font-mono text-2xl font-bold text-amber-700 tabular-nums mt-1">
            {lowCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Positive Signals</div>
          <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {positiveCount}
          </div>
        </div>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddObservation}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Log Usability Observation
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Participant</label>
              <select
                value={form.participantId}
                onChange={(e) => setForm({ ...form, participantId: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {study.participants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Task</label>
              <select
                value={form.taskId}
                onChange={(e) => setForm({ ...form, taskId: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {study.tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.code} · {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as ObservationType })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="Friction">Friction</option>
                <option value="Critical Error">Critical Error</option>
                <option value="Confusion">Confusion</option>
                <option value="Quote">Quote</option>
                <option value="Positive">Positive</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Severity (0–4)</label>
              <select
                value={form.severity}
                disabled={form.type === 'Positive'}
                onChange={(e) => setForm({ ...form, severity: Number(e.target.value) as SeverityRating })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white disabled:opacity-50"
              >
                <option value={0}>0 · No Issue</option>
                <option value={1}>1 · Cosmetic</option>
                <option value={2}>2 · Minor</option>
                <option value={3}>3 · Major</option>
                <option value={4}>4 · Catastrophic</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Timestamp (sec)</label>
              <input
                type="number"
                min={0}
                value={form.timestampSec}
                onChange={(e) => setForm({ ...form, timestampSec: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nielsen Usability Heuristic
              </label>
              <select
                value={form.heuristic}
                onChange={(e) => setForm({ ...form, heuristic: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {NIELSEN_HEURISTICS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Verbatim Participant Quote (Optional)
              </label>
              <input
                type="text"
                value={form.quote}
                onChange={(e) => setForm({ ...form, quote: e.target.value })}
                placeholder='e.g., "I expected the button to be next to Save"'
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Observation Summary
            </label>
            <textarea
              rows={2}
              required
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder="Describe the observed behavior, UI root cause, and impact on task flow..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Save Observation
            </button>
          </div>
        </form>
      )}

      {/* Filter Toolbar & Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes, quotes, heuristics..."
                className="pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <select
              aria-label="Filter by task"
              value={taskFilter}
              onChange={(e) => setTaskFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="all">All Tasks</option>
              {study.tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code}: {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'high', label: 'Critical & Major' },
                { id: 'low', label: 'Minor & Cosmetic' },
                { id: 'positive', label: 'Positive' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSeverityFilter(f.id)}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                  severityFilter === f.id
                    ? 'bg-white text-slate-900 font-medium shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredObservations.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No observations logged for this filter</p>
            <p className="text-xs text-slate-500 mt-1">
              Log observations manually here or automatically during a Live Session Runner test.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredObservations.map((obs) => {
              const participant = study.participants.find((p) => p.id === obs.participantId);
              const task = study.tasks.find((t) => t.id === obs.taskId);
              const sevInfo = SEVERITY_LABELS[obs.severity];

              const sevTextClass =
                obs.severity >= 3
                  ? 'text-red-700 font-semibold'
                  : obs.severity >= 1
                    ? 'text-amber-700 font-semibold'
                    : 'text-emerald-700 font-semibold';

              return (
                <div key={obs.id} className="p-5 sm:px-6 hover:bg-slate-50/60 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2 max-w-4xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                        <span className={sevTextClass}>{sevInfo.label}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-slate-800">
                          {task?.code || 'Task'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {participant?.code || 'P?'} ({participant?.name || 'Participant'})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">@{formatStopwatch(obs.timestampSec)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-600">{obs.heuristic}</span>
                      </div>

                      <p className="text-sm text-slate-900 leading-relaxed">{obs.summary}</p>

                      {obs.quote && (
                        <div className="flex items-start gap-2 text-xs text-slate-600 italic pt-0.5">
                          <Quote className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>“{obs.quote}”</span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(obs.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded shrink-0"
                      aria-label="Delete observation"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
