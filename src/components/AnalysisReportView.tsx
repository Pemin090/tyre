import React, { useMemo, useState } from 'react';
import { Download, Printer, Plus, ArrowRight, Check } from 'lucide-react';
import {
  Recommendation,
  RecommendationPriority,
  RecommendationStatus,
  UsabilityStudy,
} from '../types/usability';
import {
  computeStudyMetrics,
  exportStudyMarkdown,
  formatDuration,
  getSusGrade,
} from '../utils/metrics';

interface AnalysisReportViewProps {
  study: UsabilityStudy;
  onUpdateStudy: (updated: UsabilityStudy) => void;
}

export const AnalysisReportView: React.FC<AnalysisReportViewProps> = ({
  study,
  onUpdateStudy,
}) => {
  const metrics = useMemo(() => computeStudyMetrics(study), [study]);
  const susGrade = getSusGrade(metrics.meanSusScore);

  const [showAddRec, setShowAddRec] = useState(false);
  const [recForm, setRecForm] = useState({
    priority: 'P1 High' as RecommendationPriority,
    taskId: study.tasks[0]?.id || '',
    title: '',
    problemEvidence: '',
    suggestion: '',
    expectedImpact: '',
    metricTarget: '',
  });

  const handleExportMarkdown = () => {
    const md = exportStudyMarkdown(study);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${study.productName.toLowerCase().replace(/\s+/g, '-')}-usability-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddRecommendation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recForm.title.trim() || !recForm.suggestion.trim()) return;
    const created: Recommendation = {
      id: `rec-${Date.now()}`,
      priority: recForm.priority,
      status: 'Proposed',
      taskId: recForm.taskId || study.tasks[0]?.id || 't1',
      title: recForm.title.trim(),
      problemEvidence: recForm.problemEvidence.trim() || 'Observed across user sessions.',
      suggestion: recForm.suggestion.trim(),
      expectedImpact: recForm.expectedImpact.trim() || 'Reduces friction and task errors.',
      metricTarget: recForm.metricTarget.trim() || 'Completion >= 90%',
    };
    onUpdateStudy({
      ...study,
      recommendations: [created, ...study.recommendations],
    });
    setRecForm({
      priority: 'P1 High',
      taskId: study.tasks[0]?.id || '',
      title: '',
      problemEvidence: '',
      suggestion: '',
      expectedImpact: '',
      metricTarget: '',
    });
    setShowAddRec(false);
  };

  const updateRecommendationStatus = (id: string, status: RecommendationStatus) => {
    onUpdateStudy({
      ...study,
      recommendations: study.recommendations.map((r) =>
        r.id === id ? { ...r, status } : r
      ),
    });
  };

  const updateIterationField = (
    field: keyof UsabilityStudy['iterationComparison'],
    value: string | number
  ) => {
    onUpdateStudy({
      ...study,
      iterationComparison: {
        ...study.iterationComparison,
        [field]: value,
      },
    });
  };

  const maxTaskTime = Math.max(
    60,
    ...metrics.taskMetrics.map((t) => Math.max(t.meanTimeSec, t.targetTimeSec))
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Usability Analysis & Findings Report
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {study.productName} ({study.version}) · {study.method} ·{' '}
            <span className="tabular-nums">{metrics.completedSessionsCount} sessions analyzed</span>
          </p>
        </div>

        <div className="flex items-center gap-2 no-print shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Markdown</span>
          </button>
        </div>
      </div>

      {/* 4-Column Executive KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Task Completion Rate</div>
          <div className="font-mono text-3xl font-bold text-slate-900 tabular-nums mt-1.5">
            {metrics.overallCompletionRate}%
          </div>
          <div className="text-xs text-slate-600 mt-1.5 tabular-nums">
            {metrics.directSuccessRate}% direct · Target ≥ 80%
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Mean SUS Score</div>
          <div className="font-mono text-3xl font-bold text-slate-900 tabular-nums mt-1.5">
            {metrics.meanSusScore}
            <span className="text-base font-normal text-slate-400"> / 100</span>
          </div>
          <div className="text-xs text-slate-600 mt-1.5 tabular-nums">
            Grade {susGrade.grade} ({susGrade.adjective}) · Avg: 68.0
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Mean Time on Task</div>
          <div className="font-mono text-3xl font-bold text-slate-900 tabular-nums mt-1.5">
            {formatDuration(metrics.meanTimeOnTaskSec)}
          </div>
          <div className="text-xs text-slate-600 mt-1.5 tabular-nums">
            {metrics.meanErrorsPerTask} errors/attempt · SEQ {metrics.meanSeqScore}/7
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Critical & Major Findings</div>
          <div className="font-mono text-3xl font-bold text-red-700 tabular-nums mt-1.5">
            {metrics.criticalMajorIssues}
          </div>
          <div className="text-xs text-slate-600 mt-1.5 tabular-nums">
            {metrics.severityCounts[4]} catastrophic · {metrics.severityCounts[3]} major
          </div>
        </div>
      </section>

      {/* Quantitative Charts & Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Task Completion & Time Comparison */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Task Performance & Time Benchmark
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Stacked completion outcomes and observed mean duration vs. target benchmark.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-600">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-emerald-600 rounded-xs inline-block" /> Direct
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-amber-500 rounded-xs inline-block" /> Indirect
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-red-600 rounded-xs inline-block" /> Failed
              </span>
            </div>
          </div>

          {metrics.taskMetrics.length === 0 ? (
            <p className="text-xs text-slate-500">No tasks configured.</p>
          ) : (
            <div className="space-y-5">
              {metrics.taskMetrics.map((t) => {
                const total = Math.max(1, t.attemptsCount);
                const directPct = (t.directCount / total) * 100;
                const indirectPct = (t.indirectCount / total) * 100;
                const failedPct = (t.failedCount / total) * 100;
                const timePct = Math.min(100, (t.meanTimeSec / maxTaskTime) * 100);
                const targetPct = Math.min(100, (t.targetTimeSec / maxTaskTime) * 100);
                const overTarget = t.meanTimeSec > t.targetTimeSec;

                return (
                  <div key={t.taskId} className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="font-medium text-slate-900 truncate">
                        <span className="font-mono text-blue-700 mr-1.5">{t.code}</span>
                        {t.title}
                      </div>
                      <div className="font-mono text-slate-600 tabular-nums shrink-0">
                        {t.completionRate}% success · SEQ {t.meanSeq}/7
                      </div>
                    </div>

                    {/* Completion Stacked Bar */}
                    <div className="h-2.5 w-full bg-slate-100 rounded overflow-hidden flex">
                      {t.attemptsCount > 0 && (
                        <>
                          <div
                            style={{ width: `${directPct}%` }}
                            className="bg-emerald-600 h-full"
                            title={`Direct: ${t.directCount}`}
                          />
                          <div
                            style={{ width: `${indirectPct}%` }}
                            className="bg-amber-500 h-full"
                            title={`Indirect: ${t.indirectCount}`}
                          />
                          <div
                            style={{ width: `${failedPct}%` }}
                            className="bg-red-600 h-full"
                            title={`Failed: ${t.failedCount}`}
                          />
                        </>
                      )}
                    </div>

                    {/* Time vs Target Bar */}
                    <div className="flex items-center gap-3 text-[11px]">
                      <span className="text-slate-500 w-24 shrink-0 tabular-nums">
                        Time: {formatDuration(t.meanTimeSec)}
                      </span>
                      <div className="relative flex-1 h-2 bg-slate-100 rounded">
                        <div
                          style={{ width: `${timePct}%` }}
                          className={`h-full rounded ${overTarget ? 'bg-amber-600' : 'bg-blue-600'}`}
                        />
                        <div
                          style={{ left: `${targetPct}%` }}
                          className="absolute -top-1 -bottom-1 w-0.5 bg-slate-900"
                          title={`Target benchmark: ${formatDuration(t.targetTimeSec)}`}
                        />
                      </div>
                      <span className="text-slate-500 w-24 text-right shrink-0 tabular-nums">
                        Target: {formatDuration(t.targetTimeSec)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* SUS Benchmark + Heuristic Violations */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              SUS Benchmark & Heuristic Impact
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Industry average SUS is 68.0. Heuristics ranked by observed frequency.
            </p>
          </div>

          {/* SUS Scale Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">System Usability Scale Position</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {metrics.meanSusScore} / 100 ({susGrade.acceptability})
              </span>
            </div>
            <div className="relative h-4 bg-slate-100 rounded-md overflow-hidden flex">
              <div className="w-[51.7%] bg-red-100 border-r border-white" title="Poor (<51.7)" />
              <div className="w-[16.3%] bg-amber-100 border-r border-white" title="Marginal (51.7-68)" />
              <div className="w-[32%] bg-emerald-100" title="Acceptable (>=68)" />
              {/* Industry 68 Marker */}
              <div
                style={{ left: '68%' }}
                className="absolute top-0 bottom-0 w-0.5 bg-slate-500"
                title="Industry Average: 68.0"
              />
              {/* Current Study Score Marker */}
              <div
                style={{ left: `${Math.min(98, Math.max(2, metrics.meanSusScore))}%` }}
                className="absolute top-0 bottom-0 w-1.5 -ml-0.75 bg-blue-700"
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-500 font-mono tabular-nums">
              <span>0 Poor</span>
              <span>51.7 Marginal</span>
              <span>68 Avg</span>
              <span>80.8+ Grade A</span>
            </div>
          </div>

          {/* Heuristic Frequency */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-900">
              Top Violated Nielsen Heuristics
            </div>
            {metrics.heuristicCounts.length === 0 ? (
              <p className="text-xs text-slate-500">No negative heuristic violations recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {metrics.heuristicCounts.slice(0, 5).map((h) => {
                  const maxCount = metrics.heuristicCounts[0].count || 1;
                  return (
                    <div key={h.heuristic} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-700 truncate pr-2">{h.heuristic}</span>
                        <span className="font-mono text-slate-900 font-medium tabular-nums shrink-0">
                          {h.count} {h.count === 1 ? 'issue' : 'issues'} · Max Sev {h.maxSeverity}
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded overflow-hidden">
                        <div
                          style={{ width: `${(h.count / maxCount) * 100}%` }}
                          className={`h-full ${
                            h.maxSeverity >= 3 ? 'bg-red-600' : 'bg-amber-500'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Task Data Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Task-Level Usability Metrics Table
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Task Scenario</th>
                <th className="py-3 px-4 text-right">Attempts</th>
                <th className="py-3 px-4 text-right">Completion</th>
                <th className="py-3 px-4 text-right">Direct</th>
                <th className="py-3 px-4 text-right">Mean Time</th>
                <th className="py-3 px-4 text-right">Errors/Task</th>
                <th className="py-3 px-6 text-right">Mean SEQ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm tabular-nums">
              {metrics.taskMetrics.map((t) => (
                <tr key={t.taskId} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-6">
                    <span className="font-mono text-xs font-semibold text-blue-700 mr-2">
                      {t.code}
                    </span>
                    <span className="font-medium text-slate-900">{t.title}</span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-600">
                    {t.attemptsCount}
                  </td>
                  <td
                    className={`py-3.5 px-4 text-right font-mono text-xs font-semibold ${
                      t.completionRate < 70 ? 'text-red-700' : 'text-slate-900'
                    }`}
                  >
                    {t.completionRate}%
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-600">
                    {t.directRate}%
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700">
                    {formatDuration(t.meanTimeSec)}{' '}
                    <span className="text-slate-400">/ {formatDuration(t.targetTimeSec)}</span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700">
                    {t.meanErrors}
                  </td>
                  <td className="py-3.5 px-6 text-right font-mono text-xs text-slate-900">
                    {t.meanSeq} / 7
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Design Improvement Recommendations */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Findings & Design Improvement Suggestions ({study.recommendations.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Prioritized UX fixes directly tied to observed friction and measurable metric targets.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddRec((v) => !v)}
            className="no-print inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Recommendation</span>
          </button>
        </div>

        {showAddRec && (
          <form
            onSubmit={handleAddRecommendation}
            className="p-6 bg-slate-50 border-b border-slate-200 space-y-4 no-print"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={recForm.priority}
                onChange={(e) =>
                  setRecForm({ ...recForm, priority: e.target.value as RecommendationPriority })
                }
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="P0 Critical">P0 Critical</option>
                <option value="P1 High">P1 High</option>
                <option value="P2 Medium">P2 Medium</option>
              </select>
              <select
                value={recForm.taskId}
                onChange={(e) => setRecForm({ ...recForm, taskId: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {study.tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.code} · {t.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={recForm.metricTarget}
                onChange={(e) => setRecForm({ ...recForm, metricTarget: e.target.value })}
                placeholder="Target (e.g. T2 Completion: 60% → 95%)"
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
            </div>
            <input
              type="text"
              required
              value={recForm.title}
              onChange={(e) => setRecForm({ ...recForm, title: e.target.value })}
              placeholder="Recommendation headline..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <textarea
                rows={2}
                value={recForm.problemEvidence}
                onChange={(e) => setRecForm({ ...recForm, problemEvidence: e.target.value })}
                placeholder="Evidence from test sessions..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
              <textarea
                rows={2}
                required
                value={recForm.suggestion}
                onChange={(e) => setRecForm({ ...recForm, suggestion: e.target.value })}
                placeholder="Specific UI / interaction design change..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddRec(false)}
                className="px-3 py-1.5 text-xs text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Recommendation</span>
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-slate-200">
          {study.recommendations.map((rec) => {
            const task = study.tasks.find((t) => t.id === rec.taskId);
            const prioColor = rec.priority.startsWith('P0')
              ? 'text-red-700'
              : rec.priority.startsWith('P1')
                ? 'text-amber-700'
                : 'text-slate-700';

            return (
              <div key={rec.id} className="p-6 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className={`font-semibold ${prioColor}`}>{rec.priority}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-blue-700">{task?.code || 'All'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{rec.metricTarget}</span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {rec.title}
                    </h3>
                  </div>

                  <select
                    aria-label={`Implementation status for ${rec.title}`}
                    value={rec.status}
                    onChange={(e) =>
                      updateRecommendationStatus(rec.id, e.target.value as RecommendationStatus)
                    }
                    className={`px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white self-start sm:self-auto ${
                      rec.status === 'Verified in v2'
                        ? 'text-emerald-700'
                        : rec.status === 'In Design'
                          ? 'text-blue-700'
                          : 'text-slate-700'
                    }`}
                  >
                    <option value="Proposed">Proposed</option>
                    <option value="In Design">In Design</option>
                    <option value="Verified in v2">Verified in v2</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed text-slate-700 pt-1">
                  <div>
                    <span className="font-semibold text-slate-900">Observed Evidence: </span>
                    {rec.problemEvidence}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-900">Design Improvement: </span>
                    {rec.suggestion}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Iterative Design Improvement Tracker */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Iterative Design Impact ({study.iterationComparison.baselineLabel} vs.{' '}
              {study.iterationComparison.iterationLabel})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track how design improvements shift core usability benchmarks across test rounds.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <div className="text-xs text-slate-500">Task Completion Rate</div>
            <div className="flex items-center gap-3 font-mono text-lg font-bold tabular-nums">
              <span className="text-slate-600">{metrics.overallCompletionRate}%</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
              <input
                type="number"
                min={0}
                max={100}
                aria-label="Iteration completion rate"
                value={study.iterationComparison.iterationCompletionRate}
                onChange={(e) =>
                  updateIterationField(
                    'iterationCompletionRate',
                    Math.min(100, Math.max(0, Number(e.target.value) || 0))
                  )
                }
                className="w-20 px-2 py-0.5 text-emerald-700 bg-white border border-slate-200 rounded"
              />
              <span className="text-sm font-normal text-emerald-700">%</span>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <div className="text-xs text-slate-500">Mean SUS Score</div>
            <div className="flex items-center gap-3 font-mono text-lg font-bold tabular-nums">
              <span className="text-slate-600">{metrics.meanSusScore}</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
              <input
                type="number"
                step="0.5"
                min={0}
                max={100}
                aria-label="Iteration SUS score"
                value={study.iterationComparison.iterationMeanSus}
                onChange={(e) =>
                  updateIterationField(
                    'iterationMeanSus',
                    Math.min(100, Math.max(0, Number(e.target.value) || 0))
                  )
                }
                className="w-20 px-2 py-0.5 text-emerald-700 bg-white border border-slate-200 rounded"
              />
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <div className="text-xs text-slate-500">Mean Time on Task (sec)</div>
            <div className="flex items-center gap-3 font-mono text-lg font-bold tabular-nums">
              <span className="text-slate-600">{metrics.meanTimeOnTaskSec}s</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
              <input
                type="number"
                min={1}
                aria-label="Iteration mean time in seconds"
                value={study.iterationComparison.iterationMeanTimeSec}
                onChange={(e) =>
                  updateIterationField(
                    'iterationMeanTimeSec',
                    Math.max(1, Number(e.target.value) || 1)
                  )
                }
                className="w-20 px-2 py-0.5 text-emerald-700 bg-white border border-slate-200 rounded"
              />
              <span className="text-sm font-normal text-emerald-700">s</span>
            </div>
          </div>
        </div>

        <textarea
          rows={2}
          value={study.iterationComparison.iterationNotes}
          onChange={(e) => updateIterationField('iterationNotes', e.target.value)}
          className="w-full px-3 py-2 text-xs text-slate-700 border border-slate-200 rounded-lg bg-white"
        />
      </section>
    </div>
  );
};
