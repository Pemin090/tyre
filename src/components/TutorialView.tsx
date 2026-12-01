import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import {
  NIELSEN_HEURISTICS,
  SEVERITY_LABELS,
  SeverityRating,
  SUS_QUESTIONS,
  WorkspaceTab,
} from '../types/usability';
import { calculateSusScore, getSusGrade } from '../utils/metrics';

interface TutorialViewProps {
  onJumpToTab: (tab: WorkspaceTab) => void;
}

interface TutorialChapter {
  id: string;
  number: string;
  title: string;
  durationLabel: string;
  targetTab: WorkspaceTab;
  actionLabel: string;
  summary: string;
  keyTakeaways: string[];
  visualSteps: string[];
}

const CHAPTERS: TutorialChapter[] = [
  {
    id: 'c1',
    number: '01',
    title: 'Prepare Usability Test Plans & Scenarios',
    durationLabel: '01:30',
    targetTab: 'plan',
    actionLabel: 'Open Test Plan Builder',
    summary:
      'Start by defining clear research objectives, target user criteria, and goal-oriented scenarios. Never hint at UI labels inside the prompt—write what the user wants to accomplish in real life.',
    keyTakeaways: [
      'Write scenarios around user goals ("Split your $310 hotel bill"), not instructions ("Click the three-dots icon").',
      'Establish measurable success criteria and a target time benchmark before testing begins.',
      'Standardize your moderator intro script so every participant hears the same neutral framing.',
    ],
    visualSteps: [
      'Define Research Objective',
      'Write 4–5 Realistic Scenarios',
      'Set Target Time Benchmarks',
      'Confirm Consent Checklist',
    ],
  },
  {
    id: 'c2',
    number: '02',
    title: 'Recruit Sample Users & Conduct Sessions',
    durationLabel: '02:15',
    targetTab: 'sessions',
    actionLabel: 'Open Session Runner',
    summary:
      'Testing 5 representative participants per user segment typically uncovers ~85% of core usability issues. During sessions, ask participants to Think Aloud while you time tasks and count errors.',
    keyTakeaways: [
      'Recruit participants matching actual user roles and experience levels (Novice to Power User).',
      'Stay silent during struggle; wait before intervening unless a participant is completely blocked.',
      'Capture Task Outcome (Direct vs. Indirect vs. Failed), elapsed time, and Post-Task SEQ (1–7).',
    ],
    visualSteps: [
      'Screen 5+ Representative Users',
      'Brief Think-Aloud Protocol',
      'Run Task Timer & Count Errors',
      'Administer 10-Item SUS Survey',
    ],
  },
  {
    id: 'c3',
    number: '03',
    title: 'Record Observations & Collect Feedback',
    durationLabel: '01:45',
    targetTab: 'observations',
    actionLabel: 'Open Observation Log',
    summary:
      'Pair quantitative timings with qualitative evidence. Tag every friction point with a timestamp, Nielsen Usability Heuristic, severity score (0–4), and verbatim participant quote.',
    keyTakeaways: [
      'Distinguish between Severity 1 (Cosmetic) and Severity 4 (Catastrophic task blocker).',
      'Map issues to Nielsen Heuristics to identify systemic design flaws rather than one-off bugs.',
      'Direct quotes build empathy and clarity when presenting findings to engineering and product teams.',
    ],
    visualSteps: [
      'Timestamp Critical Friction',
      'Capture Verbatim User Quotes',
      'Assign Severity Rating (0–4)',
      'Classify Violated Heuristic',
    ],
  },
  {
    id: 'c4',
    number: '04',
    title: 'Analyze Metrics & Iterate on Design',
    durationLabel: '02:00',
    targetTab: 'report',
    actionLabel: 'Open Analysis Report',
    summary:
      'Synthesize completion rates, time-on-task, error frequency, and SUS scores into prioritized P0–P2 recommendations. Validate fixes in a second test round to confirm measurable improvement.',
    keyTakeaways: [
      'An average System Usability Scale (SUS) score is 68.0; aim for 80.8+ (Grade A) after iteration.',
      'Pair every recommendation with observed evidence and a concrete metric target.',
      'Re-test redesigned flows with new participants to verify reduced errors and faster completion.',
    ],
    visualSteps: [
      'Aggregate Completion & SUS',
      'Rank P0–P2 Fix Priorities',
      'Ship Prototype Improvements',
      'Re-test & Compare v1 vs. v2',
    ],
  },
];

const METHODS_MATRIX = [
  {
    method: 'Moderated Remote',
    bestFor: 'Complex workflows, probing "why" via Think-Aloud',
    sampleSize: '5–8 users',
    metrics: 'Completion, Time, Errors, SEQ, SUS, Rich Quotes',
  },
  {
    method: 'Moderated In-Person',
    bestFor: 'Hardware/mobile ergonomics, high-trust enterprise interviews',
    sampleSize: '5–8 users',
    metrics: 'Body language, Task success, Time, SUS',
  },
  {
    method: 'Unmoderated Remote',
    bestFor: 'Fast quantitative benchmarking on live sites or clear prototypes',
    sampleSize: '15–30+ users',
    metrics: 'Completion rate, Click paths, Time-on-task, SEQ',
  },
  {
    method: 'Guerrilla / Hallway',
    bestFor: 'Early-stage concept checks and navigation clarity',
    sampleSize: '5–10 users',
    metrics: 'First-click accuracy, 5-second comprehension',
  },
];

export const TutorialView: React.FC<TutorialViewProps> = ({ onJumpToTab }) => {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [stepProgress, setStepProgress] = useState(0);

  // Interactive SUS Sandbox state
  const [sandboxSus, setSandboxSus] = useState<number[]>([4, 2, 4, 2, 4, 2, 4, 2, 4, 2]);
  const sandboxScore = calculateSusScore(sandboxSus);
  const sandboxGrade = getSusGrade(sandboxScore);

  const chapter = CHAPTERS[chapterIdx];

  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setStepProgress((prev) => {
        if (prev >= 3) {
          setChapterIdx((c) => (c + 1) % CHAPTERS.length);
          return 0;
        }
        return prev + 1;
      });
    }, 2400);
    return () => window.clearInterval(interval);
  }, [isPlaying]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Usability Testing Task Tutorial
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Interactive step-by-step walkthrough covering test planning, moderated sessions, usability metrics, and iterative design improvement.
          </p>
        </div>
      </div>

      {/* Interactive Walkthrough Player */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="bg-slate-900 text-white p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-mono text-blue-400 tabular-nums">
                Chapter {chapter.number} of 04 · Guided Walkthrough ({chapter.durationLabel})
              </div>
              <h2 className="font-display text-xl font-bold text-white">
                {chapter.title}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause Tutorial' : 'Play Walkthrough'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStepProgress(0);
                  setChapterIdx((c) => (c + 1) % CHAPTERS.length);
                }}
                className="p-2 text-slate-300 hover:text-white border border-slate-700 rounded-lg"
                aria-label="Next chapter"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setChapterIdx(0);
                  setStepProgress(0);
                }}
                className="p-2 text-slate-300 hover:text-white border border-slate-700 rounded-lg"
                aria-label="Restart tutorial"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive Animated Pipeline Stage */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {chapter.visualSteps.map((step, idx) => {
              const active = idx === stepProgress;
              const done = idx < stepProgress;
              return (
                <button
                  key={step}
                  type="button"
                  onClick={() => setStepProgress(idx)}
                  className={`text-left p-4 rounded-lg border transition-colors ${
                    active
                      ? 'bg-blue-600/20 border-blue-500 text-white'
                      : done
                        ? 'bg-slate-800/80 border-slate-700 text-slate-200'
                        : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono mb-2">
                    <span>Step 0{idx + 1}</span>
                    {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  </div>
                  <div className="text-sm font-medium">{step}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chapter Selection & Details */}
        <div className="border-b border-slate-200 bg-slate-50 px-6 py-3 flex items-center gap-2 overflow-x-auto">
          {CHAPTERS.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setChapterIdx(idx);
                setStepProgress(0);
              }}
              className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 ${
                idx === chapterIdx
                  ? 'bg-white text-slate-900 font-semibold shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {c.number}. {c.title}
            </button>
          ))}
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-4">
            <p className="text-sm text-slate-700 leading-relaxed">{chapter.summary}</p>
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-900">Key Practice Guidelines</div>
              <ul className="space-y-2">
                {chapter.keyTakeaways.map((point, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <span className="font-mono text-xs text-blue-700 mt-0.5">0{i + 1}.</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="text-xs font-medium text-slate-500">Hands-On Practice</div>
            <p className="text-xs text-slate-700 leading-relaxed">
              Apply this step directly inside the live Kinetix Pay Portal study or create your own test plan.
            </p>
            <button
              type="button"
              onClick={() => onJumpToTab(chapter.targetTab)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <span>{chapter.actionLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Interactive SUS Formula Calculator Sandbox */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Interactive SUS Score Calculator
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust responses (1–5) to see how odd (positive) and even (negative) items compute SUS.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSandboxSus([2, 4, 2, 4, 2, 4, 2, 4, 2, 4])}
                className="px-2.5 py-1 text-xs border border-slate-200 rounded hover:bg-slate-50"
              >
                Poor UX
              </button>
              <button
                type="button"
                onClick={() => setSandboxSus([4, 3, 3, 2, 4, 3, 4, 3, 3, 2])}
                className="px-2.5 py-1 text-xs border border-slate-200 rounded hover:bg-slate-50"
              >
                Average
              </button>
              <button
                type="button"
                onClick={() => setSandboxSus([5, 1, 5, 1, 4, 1, 5, 1, 5, 1])}
                className="px-2.5 py-1 text-xs border border-slate-200 rounded hover:bg-slate-50"
              >
                Grade A+
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {SUS_QUESTIONS.slice(0, 6).map((q, idx) => (
              <div key={idx} className="py-2 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-700 truncate" title={q}>
                  <span className="font-mono text-slate-400 mr-1.5">Q{idx + 1}</span>
                  {q}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {[1, 2, 3, 4, 5].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setSandboxSus((prev) => prev.map((v, i) => (i === idx ? val : v)))
                      }
                      className={`w-7 h-6 text-[11px] font-mono rounded border ${
                        sandboxSus[idx] === val
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
            <div className="text-xs text-slate-600">
              Formula: <span className="font-mono">((Σ odd - 5) + (25 - Σ even)) × 2.5</span>
            </div>
            <div className="font-mono text-lg font-bold text-blue-700 tabular-nums">
              {sandboxScore} / 100 · {sandboxGrade.grade} ({sandboxGrade.adjective})
            </div>
          </div>
        </div>

        {/* Severity Scale & Heuristics Reference */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Jakob Nielsen’s Severity Scale (0–4)
            </h2>
          </div>
          <div className="space-y-2.5">
            {([4, 3, 2, 1, 0] as SeverityRating[]).map((sev) => (
              <div key={sev} className="flex items-start justify-between gap-3 text-xs">
                <span
                  className={`font-semibold shrink-0 ${
                    sev >= 3
                      ? 'text-red-700'
                      : sev >= 1
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                  }`}
                >
                  {SEVERITY_LABELS[sev].label}
                </span>
                <span className="text-slate-600 text-right">{SEVERITY_LABELS[sev].description}</span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-900 mb-2">
              10 Usability Heuristics Reference
            </h3>
            <div className="grid grid-cols-1 gap-1 text-xs text-slate-600">
              {NIELSEN_HEURISTICS.map((h) => (
                <div key={h} className="truncate">
                  {h}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Testing Methods Comparison Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Usability Testing Methods Comparison
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Method</th>
                <th className="py-3 px-4">Best Used For</th>
                <th className="py-3 px-4">Typical Cohort</th>
                <th className="py-3 px-6">Primary Metrics Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
              {METHODS_MATRIX.map((row) => (
                <tr key={row.method} className="hover:bg-slate-50/50">
                  <td className="py-3.5 px-6 font-semibold text-slate-900 whitespace-nowrap">
                    {row.method}
                  </td>
                  <td className="py-3.5 px-4">{row.bestFor}</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums whitespace-nowrap">
                    {row.sampleSize}
                  </td>
                  <td className="py-3.5 px-6">{row.metrics}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
