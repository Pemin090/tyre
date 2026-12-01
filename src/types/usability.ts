export type WorkspaceTab =
  | 'plan'
  | 'sessions'
  | 'observations'
  | 'report'
  | 'tutorial';

export type TestingMethod =
  | 'Moderated Remote'
  | 'Moderated In-Person'
  | 'Unmoderated Remote'
  | 'Guerrilla / Hallway';

export type ParticipantStatus =
  | 'Screened'
  | 'Scheduled'
  | 'Completed'
  | 'No-Show';

export type TaskOutcome = 'direct' | 'indirect' | 'failed';

export type ObservationType =
  | 'Friction'
  | 'Critical Error'
  | 'Confusion'
  | 'Quote'
  | 'Positive';

export type SeverityRating = 0 | 1 | 2 | 3 | 4;

export type RecommendationPriority = 'P0 Critical' | 'P1 High' | 'P2 Medium';
export type RecommendationStatus = 'Proposed' | 'In Design' | 'Verified in v2';

export interface TaskScenario {
  id: string;
  code: string;
  title: string;
  scenarioPrompt: string;
  successCriteria: string;
  expectedPath: string;
  targetTimeSec: number;
}

export interface Participant {
  id: string;
  code: string;
  name: string;
  role: string;
  experienceLevel: 'Novice' | 'Intermediate' | 'Power User';
  device: string;
  status: ParticipantStatus;
  scheduledDate: string;
  screenerNotes: string;
}

export interface TaskAttempt {
  taskId: string;
  outcome: TaskOutcome;
  durationSec: number;
  errors: number;
  seqScore: number; // 1 to 7 Single Ease Question
  notes: string;
}

export interface SessionRecord {
  id: string;
  participantId: string;
  conductedAt: string;
  moderator: string;
  durationMin: number;
  taskAttempts: TaskAttempt[];
  susResponses: number[]; // length 10, values 1..5
  susScore: number;
  generalFeedback: string;
}

export interface Observation {
  id: string;
  participantId: string;
  taskId: string;
  timestampSec: number;
  type: ObservationType;
  severity: SeverityRating;
  heuristic: string;
  summary: string;
  quote?: string;
}

export interface Recommendation {
  id: string;
  priority: RecommendationPriority;
  status: RecommendationStatus;
  taskId: string;
  title: string;
  problemEvidence: string;
  suggestion: string;
  expectedImpact: string;
  metricTarget: string;
}

export interface IterationComparison {
  baselineLabel: string;
  iterationLabel: string;
  iterationCompletionRate: number;
  iterationMeanSus: number;
  iterationMeanTimeSec: number;
  iterationCriticalErrors: number;
  iterationNotes: string;
}

export interface UsabilityStudy {
  id: string;
  title: string;
  productName: string;
  version: string;
  method: TestingMethod;
  objective: string;
  targetUserProfile: string;
  environmentSetup: string;
  moderatorScriptIntro: string;
  consentChecklist: string[];
  tasks: TaskScenario[];
  participants: Participant[];
  sessions: SessionRecord[];
  observations: Observation[];
  recommendations: Recommendation[];
  iterationComparison: IterationComparison;
}

export const NIELSEN_HEURISTICS = [
  '1. Visibility of system status',
  '2. Match between system and the real world',
  '3. User control and freedom',
  '4. Consistency and standards',
  '5. Error prevention',
  '6. Recognition rather than recall',
  '7. Flexibility and efficiency of use',
  '8. Aesthetic and minimalist design',
  '9. Help users recognize, diagnose, and recover from errors',
  '10. Help and documentation',
] as const;

export const SEVERITY_LABELS: Record<SeverityRating, { label: string; description: string }> = {
  0: { label: '0 · No Issue', description: 'Not a usability problem at all' },
  1: { label: '1 · Cosmetic', description: 'Fix only if extra time is available' },
  2: { label: '2 · Minor', description: 'Low priority fix; slight hesitation' },
  3: { label: '3 · Major', description: 'High priority fix; causes significant delay or error' },
  4: { label: '4 · Catastrophic', description: 'Imperative to fix before release; blocks task completion' },
};

export const SUS_QUESTIONS: string[] = [
  'I think that I would like to use this system frequently.',
  'I found the system unnecessarily complex.',
  'I thought the system was easy to use.',
  'I think that I would need the support of a technical person to be able to use this system.',
  'I found the various functions in this system were well integrated.',
  'I thought there was too much inconsistency in this system.',
  'I would imagine that most people would learn to use this system very quickly.',
  'I found the system very cumbersome to use.',
  'I felt very confident using the system.',
  'I needed to learn a lot of things before I could get going with this system.',
];
