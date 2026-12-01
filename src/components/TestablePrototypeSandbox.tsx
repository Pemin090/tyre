import React, { useState } from 'react';
import {
  Download,
  MoreVertical,
  Printer,
  AlertTriangle,
  CheckCircle2,
  Receipt,
  Plane,
  Car,
} from 'lucide-react';

interface TestablePrototypeSandboxProps {
  activeTaskCode: string;
  onRecordError: (reason: string) => void;
  onTaskGoalReached: (message: string) => void;
}

type ProtoTab = 'new' | 'drafts' | 'claims';

export const TestablePrototypeSandbox: React.FC<TestablePrototypeSandboxProps> = ({
  activeTaskCode,
  onRecordError,
  onTaskGoalReached,
}) => {
  const [protoTab, setProtoTab] = useState<ProtoTab>('new');

  // T1 state
  const [expenseType, setExpenseType] = useState<'general' | 'mileage' | 'perdiem'>('general');
  const [dollarAmount, setDollarAmount] = useState('');
  const [miles, setMiles] = useState('');
  const [mileageSubmitted, setMileageSubmitted] = useState(false);

  // T2 state
  const [draftOpen, setDraftOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [splitMode, setSplitMode] = useState(false);
  const [lodgingVal, setLodgingVal] = useState('310');
  const [mealsVal, setMealsVal] = useState('0');
  const [splitError, setSplitError] = useState('');
  const [splitSaved, setSplitSaved] = useState(false);

  // T3 & T4 state
  const [statusFilter, setStatusFilter] = useState<'all' | 'action' | 'approved'>('all');
  const [quarterFilter, setQuarterFilter] = useState<'all' | 'q3' | 'q4'>('all');
  const [flightOpen, setFlightOpen] = useState(false);
  const [confirmCode, setConfirmCode] = useState('');
  const [flightResolved, setFlightResolved] = useState(false);
  const [exportFeedback, setExportFeedback] = useState('');

  const handleDollarFocusInMileage = () => {
    if (expenseType === 'mileage') {
      onRecordError('T1 Friction: Typed in Dollar Amount field instead of Distance (miles) input');
    }
  };

  const handleMileageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (expenseType !== 'mileage') {
      onRecordError('T1 Error: Attempted to submit as General Travel instead of Mileage');
      return;
    }
    const m = parseFloat(miles);
    if (isNaN(m) || m <= 0) {
      onRecordError('T1 Error: Submitted without valid mileage distance');
      return;
    }
    setMileageSubmitted(true);
    if (Math.round(m) === 42) {
      onTaskGoalReached('T1 Goal Reached: Mileage claim for 42 mi ($28.14) submitted.');
    } else {
      onTaskGoalReached(`T1 Submitted (${m} mi). Verify against 42-mile scenario criteria.`);
    }
  };

  const handleSaveSplit = () => {
    const l = parseFloat(lodgingVal) || 0;
    const m = parseFloat(mealsVal) || 0;
    if (Math.abs(l + m - 310) > 0.01) {
      // Intentional UX flaw from study: doesn't display remaining balance!
      setSplitError('Error: Line item amounts do not match total.');
      onRecordError('T2 Error: Split total mismatch (no remaining delta indicator)');
      return;
    }
    setSplitError('');
    setSplitSaved(true);
    setSplitMode(false);
    onTaskGoalReached('T2 Goal Reached: Marriott $310 split into Lodging ($240) + Meals ($70).');
  };

  const handleResubmitFlight = (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmCode.trim().length < 4) {
      onRecordError('T3 Error: Submitted empty or invalid airline confirmation code');
      return;
    }
    setFlightResolved(true);
    onTaskGoalReached('T3 Goal Reached: Flight #EXP-409 updated and resubmitted.');
  };

  const handlePrintClick = () => {
    if (activeTaskCode === 'T4') {
      onRecordError('T4 Friction: Clicked "Print Summary" instead of icon-only Export CSV control');
      setExportFeedback('Opened browser print preview (PDF only, not CSV).');
    }
  };

  const handleExportCsvClick = () => {
    if (statusFilter !== 'approved' || quarterFilter !== 'q3') {
      onRecordError('T4 Error: Exported CSV before filtering by Approved + Q3');
      setExportFeedback('Exported unfiltered claims list (includes Pending/Q4 items).');
      return;
    }
    setExportFeedback('Downloaded kinetix_q3_approved_expenses.csv (14 rows).');
    onTaskGoalReached('T4 Goal Reached: Exported Q3 Approved CSV.');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
      <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-sm font-semibold whitespace-nowrap">Kinetix Pay</span>
          <span className="text-xs text-slate-400 truncate">Interactive Prototype Sandbox</span>
        </div>
        <div className="flex items-center gap-1 bg-slate-800 p-0.5 rounded-md shrink-0">
          <button
            type="button"
            onClick={() => setProtoTab('new')}
            className={`px-2.5 py-1 text-xs rounded transition-colors whitespace-nowrap ${
              protoTab === 'new' ? 'bg-blue-600 text-white font-medium' : 'text-slate-300 hover:text-white'
            }`}
          >
            New Expense
          </button>
          <button
            type="button"
            onClick={() => setProtoTab('drafts')}
            className={`px-2.5 py-1 text-xs rounded transition-colors whitespace-nowrap ${
              protoTab === 'drafts' ? 'bg-blue-600 text-white font-medium' : 'text-slate-300 hover:text-white'
            }`}
          >
            Drafts (1)
          </button>
          <button
            type="button"
            onClick={() => setProtoTab('claims')}
            className={`px-2.5 py-1 text-xs rounded transition-colors whitespace-nowrap ${
              protoTab === 'claims' ? 'bg-blue-600 text-white font-medium' : 'text-slate-300 hover:text-white'
            }`}
          >
            My Claims
          </button>
        </div>
      </div>

      <div className="p-5 bg-slate-50/70 min-h-[360px]">
        {protoTab === 'new' && (
          <form onSubmit={handleMileageSubmit} className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-semibold text-slate-900">Create Reimbursement Claim</h4>
              <span className="text-xs text-slate-500">Policy FY26</span>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Expense Type</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'general', label: 'General Travel', icon: Receipt },
                    { id: 'perdiem', label: 'Per Diem', icon: Plane },
                    { id: 'mileage', label: 'Mileage', icon: Car },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setExpenseType(item.id);
                        setMileageSubmitted(false);
                      }}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs rounded-md border transition-colors whitespace-nowrap ${
                        expenseType === item.id
                          ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Amount ($)
                </label>
                <input
                  type="text"
                  value={expenseType === 'mileage' && miles ? (parseFloat(miles) * 0.67).toFixed(2) : dollarAmount}
                  onFocus={handleDollarFocusInMileage}
                  onChange={(e) => setDollarAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  defaultValue="2026-11-18"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            {expenseType === 'mileage' && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                <label className="block text-xs font-medium text-slate-700">
                  Trip Distance (Miles)
                </label>
                <input
                  type="number"
                  value={miles}
                  onChange={(e) => setMiles(e.target.value)}
                  placeholder="Enter distance in miles"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                {miles && (
                  <p className="text-xs text-slate-600 tabular-nums">
                    Calculated at $0.67/mi: ${((parseFloat(miles) || 0) * 0.67).toFixed(2)}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              {mileageSubmitted ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Claim submitted for manager approval
                </span>
              ) : (
                <span className="text-xs text-slate-500">Approver: Direct Manager</span>
              )}
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                Submit Claim
              </button>
            </div>
          </form>
        )}

        {protoTab === 'drafts' && (
          <div className="space-y-3">
            {!draftOpen ? (
              <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900">Marriott Downtown Austin</div>
                  <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    Draft · Nov 14, 2026 · $310.00 Total
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDraftOpen(true)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap"
                >
                  Open Draft
                </button>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">Marriott Downtown Austin</h4>
                    <p className="text-xs text-slate-500 tabular-nums">Receipt Total: $310.00</p>
                  </div>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setMenuOpen((v) => !v)}
                      className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-md"
                      aria-label="More receipt actions"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                    {menuOpen && (
                      <div className="absolute right-0 mt-1 w-44 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-20">
                        <button
                          type="button"
                          onClick={() => {
                            setSplitMode(true);
                            setMenuOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                        >
                          Split Line Items
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onRecordError('T2 Friction: Clicked Duplicate Draft inside overflow menu');
                          }}
                          className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                        >
                          Duplicate Draft
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {!splitMode ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Primary Category</label>
                      <select className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                        <option>Lodging ($310.00)</option>
                        <option>Meals & Entertainment</option>
                      </select>
                    </div>
                    {splitSaved && (
                      <div className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        Saved split: Lodging $240.00 + Room Service Meals $70.00
                      </div>
                    )}
                    <div className="flex justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setDraftOpen(false)}
                        className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                      >
                        Back to Drafts
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!splitSaved) {
                            onRecordError('T2 Error: Saved single-category draft without splitting meals');
                          }
                        }}
                        className="px-4 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700"
                      >
                        Save Draft
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Lodging ($)</label>
                        <input
                          type="number"
                          value={lodgingVal}
                          onChange={(e) => setLodgingVal(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Room Service Meals ($)</label>
                        <input
                          type="number"
                          value={mealsVal}
                          onChange={(e) => setMealsVal(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md tabular-nums"
                        />
                      </div>
                    </div>
                    {splitError && (
                      <div className="text-xs text-red-700 font-medium flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{splitError}</span>
                      </div>
                    )}
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setSplitMode(false)}
                        className="px-3 py-1.5 text-xs text-slate-600 border border-slate-200 rounded-md"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveSplit}
                        className="px-4 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700"
                      >
                        Apply Split
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {protoTab === 'claims' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <select
                  aria-label="Filter claim status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | 'action' | 'approved')}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-slate-700"
                >
                  <option value="all">All Statuses</option>
                  <option value="action">Action Needed</option>
                  <option value="approved">Approved</option>
                </select>
                <select
                  aria-label="Filter quarter"
                  value={quarterFilter}
                  onChange={(e) => setQuarterFilter(e.target.value as 'all' | 'q3' | 'q4')}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-slate-700"
                >
                  <option value="all">All Quarters</option>
                  <option value="q3">Q3 2026</option>
                  <option value="q4">Q4 2026</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintClick}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Summary</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCsvClick}
                  aria-label="Download"
                  className="p-2 text-slate-700 border border-slate-200 rounded-md hover:bg-slate-100"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>

            {exportFeedback && (
              <div className="px-3 py-2 bg-white border border-slate-200 rounded-md text-xs text-slate-700">
                {exportFeedback}
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {(statusFilter === 'all' || statusFilter === 'action') && (quarterFilter === 'all' || quarterFilter === 'q4') && (
                <div className="p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        #EXP-409 · SFO Client Flight
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        Oct 12, 2026 · $482.50 ·{' '}
                        <span className={flightResolved ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                          {flightResolved ? 'Resubmitted' : 'Action Needed'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFlightOpen((v) => !v)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap"
                    >
                      {flightOpen ? 'Hide' : 'Inspect'}
                    </button>
                  </div>
                  {flightOpen && (
                    <form onSubmit={handleResubmitFlight} className="mt-3 pt-3 border-t border-slate-100 space-y-2.5">
                      <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-2.5">
                        Finance Reviewer Note: Please attach the 6-character airline booking confirmation code so audit can match your itinerary.
                      </p>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={confirmCode}
                          onChange={(e) => setConfirmCode(e.target.value)}
                          placeholder="Confirmation code (e.g. DL8842)"
                          className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-md"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 whitespace-nowrap"
                        >
                          Resubmit
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {(statusFilter === 'all' || statusFilter === 'approved') && (quarterFilter === 'all' || quarterFilter === 'q3') && (
                <div className="p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      #EXP-318 · Q3 Cloud Summit Registration
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      Aug 22, 2026 (Q3) · $650.00 · <span className="text-emerald-700 font-medium">Approved</span>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 tabular-nums">14 Q3 items</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
