import {
  NIELSEN_HEURISTICS,
  Observation,
  SeverityRating,
  UsabilityStudy,
} from '../types/usability';

/**
 * Exact Brooke (1996) System Usability Scale formula:
 * Odd-numbered items (0,2,4,6,8): contribution = score - 1
 * Even-numbered items (1,3,5,7,9): contribution = 5 - score
 * Multiply sum of contributions by 2.5 => range 0..100
 */
export function calculateSusScore(responses: number[]): number {
  if (!responses || responses.length !== 10) return 0;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const val = Math.min(5, Math.max(1, Number(responses[i]) || 3));
    if (i % 2 === 0) {
      sum += val - 1;
    } else {
      sum += 5 - val;
    }
  }
  return Math.round(sum * 2.5 * 10) / 10;
}

export function getSusGrade(score: number): {
  grade: string;
  adjective: string;
  acceptability: 'Acceptable' | 'Marginal' | 'Not Acceptable';
} {
  if (score >= 84.1) return { grade: 'A+', adjective: 'Best Imaginable', acceptability: 'Acceptable' };
  if (score >= 80.8) return { grade: 'A', adjective: 'Excellent', acceptability: 'Acceptable' };
  if (score >= 74.1) return { grade: 'B', adjective: 'Good', acceptability: 'Acceptable' };
  if (score >= 68.0) return { grade: 'C', adjective: 'Above Average', acceptability: 'Acceptable' };
  if (score >= 51.7) return { grade: 'D', adjective: 'OK / Marginal', acceptability: 'Marginal' };
  return { grade: 'F', adjective: 'Poor', acceptability: 'Not Acceptable' };
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}

export function formatStopwatch(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export interface TaskMetricSummary {
  taskId: string;
  code: string;
  title: string;
  targetTimeSec: number;
  attemptsCount: number;
  directCount: number;
  indirectCount: number;
  failedCount: number;
  completionRate: number; // (direct + indirect) / total * 100
  directRate: number;
  meanTimeSec: number;
  totalErrors: number;
  meanErrors: number;
  meanSeq: number;
  observationCount: number;
  criticalCount: number;
}

export interface StudyMetricsSummary {
  completedSessionsCount: number;
  totalParticipantsCount: number;
  overallCompletionRate: number;
  directSuccessRate: number;
  meanSusScore: number;
  meanTimeOnTaskSec: number;
  meanErrorsPerTask: number;
  meanSeqScore: number;
  totalObservations: number;
  criticalMajorIssues: number;
  severityCounts: Record<SeverityRating, number>;
  heuristicCounts: { heuristic: string; count: number; maxSeverity: SeverityRating }[];
  taskMetrics: TaskMetricSummary[];
}

export function computeStudyMetrics(study: UsabilityStudy): StudyMetricsSummary {
  const allAttempts = study.sessions.flatMap((s) => s.taskAttempts);
  const totalAttempts = allAttempts.length;

  const directCount = allAttempts.filter((a) => a.outcome === 'direct').length;
  const indirectCount = allAttempts.filter((a) => a.outcome === 'indirect').length;
  const completedCount = directCount + indirectCount;

  const overallCompletionRate =
    totalAttempts > 0 ? Math.round((completedCount / totalAttempts) * 100) : 0;
  const directSuccessRate =
    totalAttempts > 0 ? Math.round((directCount / totalAttempts) * 100) : 0;

  const meanSusScore =
    study.sessions.length > 0
      ? Math.round(
          (study.sessions.reduce((acc, s) => acc + s.susScore, 0) / study.sessions.length) * 10
        ) / 10
      : 0;

  const meanTimeOnTaskSec =
    totalAttempts > 0
      ? Math.round(allAttempts.reduce((acc, a) => acc + a.durationSec, 0) / totalAttempts)
      : 0;

  const meanErrorsPerTask =
    totalAttempts > 0
      ? Math.round((allAttempts.reduce((acc, a) => acc + a.errors, 0) / totalAttempts) * 10) / 10
      : 0;

  const meanSeqScore =
    totalAttempts > 0
      ? Math.round((allAttempts.reduce((acc, a) => acc + a.seqScore, 0) / totalAttempts) * 10) / 10
      : 0;

  const severityCounts: Record<SeverityRating, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
  study.observations.forEach((obs) => {
    severityCounts[obs.severity] = (severityCounts[obs.severity] || 0) + 1;
  });

  const criticalMajorIssues = severityCounts[3] + severityCounts[4];

  const heuristicMap = new Map<string, { count: number; maxSeverity: SeverityRating }>();
  NIELSEN_HEURISTICS.forEach((h) => heuristicMap.set(h, { count: 0, maxSeverity: 0 }));

  study.observations.forEach((obs: Observation) => {
    if (obs.type === 'Positive') return;
    const prev = heuristicMap.get(obs.heuristic) || { count: 0, maxSeverity: 0 };
    heuristicMap.set(obs.heuristic, {
      count: prev.count + 1,
      maxSeverity: Math.max(prev.maxSeverity, obs.severity) as SeverityRating,
    });
  });

  const heuristicCounts = Array.from(heuristicMap.entries())
    .map(([heuristic, stats]) => ({
      heuristic,
      count: stats.count,
      maxSeverity: stats.maxSeverity,
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count || b.maxSeverity - a.maxSeverity);

  const taskMetrics: TaskMetricSummary[] = study.tasks.map((task) => {
    const attempts = allAttempts.filter((a) => a.taskId === task.id);
    const n = attempts.length;
    const tDirect = attempts.filter((a) => a.outcome === 'direct').length;
    const tIndirect = attempts.filter((a) => a.outcome === 'indirect').length;
    const tFailed = attempts.filter((a) => a.outcome === 'failed').length;
    const tObs = study.observations.filter((o) => o.taskId === task.id && o.type !== 'Positive');

    return {
      taskId: task.id,
      code: task.code,
      title: task.title,
      targetTimeSec: task.targetTimeSec,
      attemptsCount: n,
      directCount: tDirect,
      indirectCount: tIndirect,
      failedCount: tFailed,
      completionRate: n > 0 ? Math.round(((tDirect + tIndirect) / n) * 100) : 0,
      directRate: n > 0 ? Math.round((tDirect / n) * 100) : 0,
      meanTimeSec: n > 0 ? Math.round(attempts.reduce((acc, a) => acc + a.durationSec, 0) / n) : 0,
      totalErrors: attempts.reduce((acc, a) => acc + a.errors, 0),
      meanErrors: n > 0 ? Math.round((attempts.reduce((acc, a) => acc + a.errors, 0) / n) * 10) / 10 : 0,
      meanSeq: n > 0 ? Math.round((attempts.reduce((acc, a) => acc + a.seqScore, 0) / n) * 10) / 10 : 0,
      observationCount: tObs.length,
      criticalCount: tObs.filter((o) => o.severity >= 3).length,
    };
  });

  return {
    completedSessionsCount: study.sessions.length,
    totalParticipantsCount: study.participants.length,
    overallCompletionRate,
    directSuccessRate,
    meanSusScore,
    meanTimeOnTaskSec,
    meanErrorsPerTask,
    meanSeqScore,
    totalObservations: study.observations.length,
    criticalMajorIssues,
    severityCounts,
    heuristicCounts,
    taskMetrics,
  };
}

export function exportStudyMarkdown(study: UsabilityStudy): string {
  const m = computeStudyMetrics(study);
  const susGrade = getSusGrade(m.meanSusScore);

  const lines: string[] = [
    `# Usability Testing & Analysis Report: ${study.title}`,
    ``,
    `- **Product Under Test:** ${study.productName} (${study.version})`,
    `- **Methodology:** ${study.method}`,
    `- **Sessions Completed:** ${m.completedSessionsCount} of ${m.totalParticipantsCount} participants`,
    `- **Objective:** ${study.objective}`,
    ``,
    `## 1. Executive Summary Metrics`,
    `| Metric | Value | Benchmark / Context |`,
    `| :--- | :--- | :--- |`,
    `| Overall Task Completion Rate | ${m.overallCompletionRate}% (${m.directSuccessRate}% direct) | Target >= 80% |`,
    `| Mean System Usability Scale (SUS) | ${m.meanSusScore} / 100 (${susGrade.grade} · ${susGrade.adjective}) | Industry Avg: 68.0 |`,
    `| Mean Time on Task | ${formatDuration(m.meanTimeOnTaskSec)} | Across ${study.tasks.length} tasks |`,
    `| Mean Errors per Task | ${m.meanErrorsPerTask} | Lower is better |`,
    `| Mean Ease Rating (SEQ) | ${m.meanSeqScore} / 7.0 | Target >= 5.5 |`,
    `| Critical / Major Issues (Sev 3-4) | ${m.criticalMajorIssues} | Immediate priority |`,
    ``,
    `## 2. Task-Level Performance Breakdown`,
    `| Task | Completion | Direct | Mean Time (Target) | Errors/Attempt | Mean SEQ |`,
    `| :--- | :--- | :--- | :--- | :--- | :--- |`,
    ...m.taskMetrics.map(
      (t) =>
        `| ${t.code}: ${t.title} | ${t.completionRate}% | ${t.directRate}% | ${formatDuration(t.meanTimeSec)} (${formatDuration(t.targetTimeSec)}) | ${t.meanErrors} | ${t.meanSeq}/7 |`
    ),
    ``,
    `## 3. Key Usability Findings & Observations`,
    ...study.observations
      .slice()
      .sort((a, b) => b.severity - a.severity)
      .map((o) => {
        const task = study.tasks.find((t) => t.id === o.taskId);
        const participant = study.participants.find((p) => p.id === o.participantId);
        return `- **[Severity ${o.severity}] ${task?.code || ''} · ${participant?.code || ''} (${o.heuristic}):** ${o.summary}${o.quote ? ` — *"${o.quote}"*` : ''}`;
      }),
    ``,
    `## 4. Design Improvement Recommendations`,
    ...study.recommendations.map(
      (r, idx) =>
        `### ${idx + 1}. [${r.priority}] ${r.title} (${r.status})\n- **Evidence:** ${r.problemEvidence}\n- **Recommendation:** ${r.suggestion}\n- **Expected Impact:** ${r.expectedImpact} (Target: ${r.metricTarget})`
    ),
    ``,
    `## 5. Iterative Validation Projection (${study.iterationComparison.baselineLabel} vs ${study.iterationComparison.iterationLabel})`,
    `- **Task Completion:** ${m.overallCompletionRate}% → ${study.iterationComparison.iterationCompletionRate}%`,
    `- **Mean SUS Score:** ${m.meanSusScore} → ${study.iterationComparison.iterationMeanSus}`,
    `- **Mean Time on Task:** ${formatDuration(m.meanTimeOnTaskSec)} → ${formatDuration(study.iterationComparison.iterationMeanTimeSec)}`,
    `- **Notes:** ${study.iterationComparison.iterationNotes}`,
  ];

  return lines.join('\n');
}
