import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  CheckSquare,
  Square,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { TaskScenario, TestingMethod, UsabilityStudy } from '../types/usability';
import { formatDuration } from '../utils/metrics';

interface TestPlanViewProps {
  study: UsabilityStudy;
  onUpdateStudy: (updated: UsabilityStudy) => void;
  onStartSessionFlow: () => void;
}

const METHODS: TestingMethod[] = [
  'Moderated Remote',
  'Moderated In-Person',
  'Unmoderated Remote',
  'Guerrilla / Hallway',
];

export const TestPlanView: React.FC<TestPlanViewProps> = ({
  study,
  onUpdateStudy,
  onStartSessionFlow,
}) => {
  const [checkedConsent, setCheckedConsent] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: false,
    3: false,
  });
  const [newChecklistItem, setNewChecklistItem] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [addingTask, setAddingTask] = useState(false);

  const [taskForm, setTaskForm] = useState<Omit<TaskScenario, 'id' | 'code'>>({
    title: '',
    scenarioPrompt: '',
    successCriteria: '',
    expectedPath: '',
    targetTimeSec: 45,
  });

  const updateField = <K extends keyof UsabilityStudy>(key: K, value: UsabilityStudy[K]) => {
    onUpdateStudy({ ...study, [key]: value });
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistItem.trim()) return;
    updateField('consentChecklist', [...study.consentChecklist, newChecklistItem.trim()]);
    setNewChecklistItem('');
  };

  const handleRemoveChecklist = (idx: number) => {
    updateField(
      'consentChecklist',
      study.consentChecklist.filter((_, i) => i !== idx)
    );
  };

  const openEditTask = (task: TaskScenario) => {
    setAddingTask(false);
    setEditingTaskId(task.id);
    setTaskForm({
      title: task.title,
      scenarioPrompt: task.scenarioPrompt,
      successCriteria: task.successCriteria,
      expectedPath: task.expectedPath,
      targetTimeSec: task.targetTimeSec,
    });
  };

  const openAddTask = () => {
    setEditingTaskId(null);
    setAddingTask(true);
    setTaskForm({
      title: '',
      scenarioPrompt: '',
      successCriteria: '',
      expectedPath: '',
      targetTimeSec: 45,
    });
  };

  const saveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim() || !taskForm.scenarioPrompt.trim()) return;

    if (editingTaskId) {
      const updatedTasks = study.tasks.map((t) =>
        t.id === editingTaskId ? { ...t, ...taskForm } : t
      );
      updateField('tasks', updatedTasks);
      setEditingTaskId(null);
    } else {
      const nextNum = study.tasks.length + 1;
      const newTask: TaskScenario = {
        id: `t-${Date.now()}`,
        code: `T${nextNum}`,
        ...taskForm,
      };
      updateField('tasks', [...study.tasks, newTask]);
      setAddingTask(false);
    }
  };

  const deleteTask = (id: string) => {
    const remaining = study.tasks
      .filter((t) => t.id !== id)
      .map((t, index) => ({ ...t, code: `T${index + 1}` }));
    updateField('tasks', remaining);
  };

  const moveTask = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= study.tasks.length) return;
    const copy = [...study.tasks];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const reindexed = copy.map((t, idx) => ({ ...t, code: `T${idx + 1}` }));
    updateField('tasks', reindexed);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Test Plan & Task Scenarios
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Define research objectives, participant criteria, moderator protocol, and realistic task scenarios before conducting sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartSessionFlow}
          className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Proceed to Sessions
        </button>
      </div>

      {/* Study Brief & Protocol */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Study Configuration
            </h2>
            <span className="text-xs text-slate-500">Editable Research Brief</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Study Title
              </label>
              <input
                type="text"
                value={study.title}
                onChange={(e) => updateField('title', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Product Under Test
              </label>
              <input
                type="text"
                value={study.productName}
                onChange={(e) => updateField('productName', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Build / Version
              </label>
              <input
                type="text"
                value={study.version}
                onChange={(e) => updateField('version', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Testing Method
              </label>
              <select
                value={study.method}
                onChange={(e) => updateField('method', e.target.value as TestingMethod)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Research Objective & Core Questions
            </label>
            <textarea
              rows={2}
              value={study.objective}
              onChange={(e) => updateField('objective', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target User Profile
              </label>
              <textarea
                rows={2}
                value={study.targetUserProfile}
                onChange={(e) => updateField('targetUserProfile', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Environment & Equipment
              </label>
              <textarea
                rows={2}
                value={study.environmentSetup}
                onChange={(e) => updateField('environmentSetup', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Moderator Protocol & Consent Checklist */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Moderator Script & Protocol
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Standardized intro prevents biasing participant behavior.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Session Opening Prompt
              </label>
              <textarea
                rows={4}
                value={study.moderatorScriptIntro}
                onChange={(e) => updateField('moderatorScriptIntro', e.target.value)}
                className="w-full px-3 py-2 text-xs leading-relaxed border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <div className="text-xs font-medium text-slate-700 mb-2">
                Pre-Session Consent Checklist
              </div>
              <div className="space-y-2">
                {study.consentChecklist.map((item, idx) => {
                  const checked = !!checkedConsent[idx];
                  return (
                    <div key={idx} className="flex items-start justify-between gap-2 group">
                      <button
                        type="button"
                        onClick={() =>
                          setCheckedConsent((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="flex items-start gap-2 text-left text-xs text-slate-700 hover:text-slate-900"
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <span className={checked ? 'line-through text-slate-400' : ''}>
                          {item}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveChecklist(idx)}
                        className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-600 p-0.5"
                        aria-label="Remove checklist item"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <form onSubmit={handleAddChecklist} className="flex items-center gap-2 pt-2 border-t border-slate-100">
            <input
              type="text"
              value={newChecklistItem}
              onChange={(e) => setNewChecklistItem(e.target.value)}
              placeholder="Add protocol step..."
              className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap"
            >
              Add
            </button>
          </form>
        </div>
      </section>

      {/* Task Scenarios */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Task Scenarios ({study.tasks.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Write realistic, goal-oriented prompts without revealing exact UI button names.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddTask}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task Scenario</span>
          </button>
        </div>

        {(addingTask || editingTaskId) && (
          <form onSubmit={saveTask} className="p-6 bg-slate-50 border-b border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                {editingTaskId ? 'Edit Task Scenario' : 'New Task Scenario'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setAddingTask(false);
                  setEditingTaskId(null);
                }}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  placeholder="e.g., Filter and export Q3 tax report"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Target Time (seconds)
                </label>
                <input
                  type="number"
                  min={5}
                  max={600}
                  required
                  value={taskForm.targetTimeSec}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, targetTimeSec: parseInt(e.target.value, 10) || 30 })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Participant Scenario Prompt
              </label>
              <textarea
                rows={2}
                required
                value={taskForm.scenarioPrompt}
                onChange={(e) => setTaskForm({ ...taskForm, scenarioPrompt: e.target.value })}
                placeholder="Describe the real-world situation and goal read aloud to the participant..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Success Criteria
                </label>
                <input
                  type="text"
                  value={taskForm.successCriteria}
                  onChange={(e) => setTaskForm({ ...taskForm, successCriteria: e.target.value })}
                  placeholder="Observable condition for task completion"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Expected Happy Path
                </label>
                <input
                  type="text"
                  value={taskForm.expectedPath}
                  onChange={(e) => setTaskForm({ ...taskForm, expectedPath: e.target.value })}
                  placeholder="Step A → Step B → Step C"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{editingTaskId ? 'Update Scenario' : 'Save Scenario'}</span>
              </button>
            </div>
          </form>
        )}

        {study.tasks.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No task scenarios defined yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Add at least 3–5 core user tasks to begin recruiting and running usability sessions.
            </p>
            <button
              type="button"
              onClick={openAddTask}
              className="mt-4 px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Create First Task
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {study.tasks.map((task, idx) => (
              <div key={task.id} className="p-6 hover:bg-slate-50/50 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex items-center gap-2.5 text-xs text-slate-500 tabular-nums">
                      <span className="font-mono font-semibold text-blue-700">{task.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>Target benchmark: {formatDuration(task.targetTimeSec)}</span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {task.title}
                    </h3>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      “{task.scenarioPrompt}”
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs text-slate-600">
                      <div>
                        <span className="font-semibold text-slate-800">Success criteria: </span>
                        {task.successCriteria}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-800">Expected path: </span>
                        <span className="font-mono text-[11px]">{task.expectedPath}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveTask(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded"
                      aria-label="Move task up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveTask(idx, 1)}
                      disabled={idx === study.tasks.length - 1}
                      className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded"
                      aria-label="Move task down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditTask(task)}
                      className="p-1.5 text-slate-400 hover:text-blue-700 rounded"
                      aria-label="Edit task"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTask(task.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                      aria-label="Delete task"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
