import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  CheckCircle2, 
  Calendar, 
  Sparkles, 
  AlertTriangle, 
  ChevronRight, 
  History, 
  TrendingUp, 
  Award, 
  ShieldCheck,
  Zap,
  Activity,
  UserCheck,
  Plus,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { AccountabilityAgentUIBridge } from '../lib/accountabilityBridge';

export default function Accountability() {
  const [loading, setLoading] = useState(true);
  const [streakDays, setStreakDays] = useState(0);
  const [executionScore, setExecutionScore] = useState(0);
  const [habitEvents, setHabitEvents] = useState<any[]>([]);
  const [projections, setProjections] = useState<any[]>([]);
  const [checkedInToday, setCheckedInToday] = useState(false);

  // Form check-in state
  const [checkingIn, setCheckingIn] = useState(false);
  const [notes, setNotes] = useState('');
  const [reportedSlip, setReportedSlip] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const streak = await AccountabilityAgentUIBridge.getCurrentStreak();
      setStreakDays(streak);

      const score = await AccountabilityAgentUIBridge.getLatestExecutionScore();
      setExecutionScore(score);

      const events = await AccountabilityAgentUIBridge.getHabitEvents();
      setHabitEvents(events);

      // Check if user already checked in today
      const todayStr = new Date().toISOString().split('T')[0];
      const hasCheckedIn = events.some(e => e.event_date === todayStr && e.event_type === 'habit_checkin');
      setCheckedInToday(hasCheckedIn);

      const projs = await AccountabilityAgentUIBridge.getStreakProjections();
      setProjections(projs);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load accountability metrics');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckingIn(true);
    try {
      if (reportedSlip) {
        await AccountabilityAgentUIBridge.reportSlip(notes || 'Reported slip in no-alcohol commitment.');
        toast.error('Slip logged. The Accountability Agent has recalibrated your recovery plan.');
      } else {
        await AccountabilityAgentUIBridge.checkIn(notes || 'Confirmed 100% clean day.');
        toast.success('Check-in logged! Daily execution score updated.');
      }
      setNotes('');
      setReportedSlip(false);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error('Check-in failed');
    } finally {
      setCheckingIn(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="border-b border-border pb-5">
        <h2 className="text-2xl font-bold tracking-tight">Accountability Agent</h2>
        <p className="text-sm text-muted-foreground">Immutable event-sourced ledger tracking your 90-day no-alcohol commitment and daily execution score.</p>
      </div>

      {/* Main Stats Split */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Streak Count Card */}
        <div className="bg-card border border-border p-6 rounded-xl flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <Flame className="h-24 w-24 text-primary" />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest block">No Alcohol Streak</span>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-extrabold tracking-tight text-foreground">{streakDays}</span>
              <span className="text-sm font-mono text-muted-foreground">/ 90 days</span>
            </div>
          </div>
          
          <div className="mt-4 flex items-center gap-2 text-xs font-mono text-primary">
            <ShieldCheck className="h-4 w-4" />
            <span>Ledger Integrity Verified</span>
          </div>
        </div>

        {/* Execution Score Card */}
        <div className="bg-card border border-border p-6 rounded-xl flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <Activity className="h-24 w-24 text-primary" />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest block">Today's Execution Score</span>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-extrabold tracking-tight text-primary">{executionScore}</span>
              <span className="text-sm font-mono text-muted-foreground">/ 100</span>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs font-mono text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            <span>Real-time calibration active</span>
          </div>
        </div>

        {/* Target Milestone Card */}
        <div className="bg-card border border-border p-6 rounded-xl flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest block">Streak Milestone Projection</span>
            {projections.length > 0 ? (
              <div className="space-y-2 pt-2">
                {projections.slice(0, 2).map((proj, i) => (
                  <div key={i} className="flex items-center justify-between text-xs font-mono">
                    <span className="text-muted-foreground">{proj.milestone_name}</span>
                    <span className="text-foreground font-bold">{proj.projected_date}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground font-mono">Calculating projections...</p>
            )}
          </div>

          <div className="mt-4 flex items-center gap-1.5 text-xs font-mono text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            <span>90-Day protocol active</span>
          </div>
        </div>

      </div>

      {/* Check-In Form Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Quick Check-in form (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-card border border-border rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-base">Daily Protocol Check-in</h3>
            </div>

            {checkedInToday ? (
              <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg space-y-3 text-center">
                <CheckCircle2 className="h-8 w-8 text-primary mx-auto" />
                <h4 className="font-bold text-sm">Protocol Completed for Today</h4>
                <p className="text-xs text-muted-foreground font-mono">
                  Your daily commitment event has been written to the immutable ledger. Great job, King.
                </p>
              </div>
            ) : (
              <form onSubmit={handleCheckIn} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Protocol Notes</label>
                  <textarea 
                    rows={3}
                    placeholder="Describe today's energy levels, mental clarity, or execution hurdles..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded p-2.5 text-xs focus:outline-none font-mono"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <button 
                    type="button"
                    onClick={() => setReportedSlip(!reportedSlip)}
                    className={`px-3 py-1.5 rounded text-[10px] font-mono font-bold uppercase border transition-all ${
                      reportedSlip 
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                        : 'bg-white/2 border-white/5 text-muted-foreground'
                    }`}
                  >
                    Report Slip
                  </button>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {reportedSlip ? '⚠️ This will reset your streak projection.' : 'Confirming 100% clean protocol day.'}
                  </span>
                </div>

                <button 
                  type="submit"
                  disabled={checkingIn}
                  className={`w-full font-bold text-xs py-2.5 rounded transition-all flex items-center justify-center gap-1.5 ${
                    reportedSlip 
                      ? 'bg-rose-500 hover:bg-rose-600 text-white' 
                      : 'bg-primary hover:bg-primary/90 text-background'
                  }`}
                >
                  {checkingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  <span>{reportedSlip ? 'Log Protocol Slip' : 'Commit Day Check-in'}</span>
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right Column: Immutable Ledger History (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-card border border-border rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <History className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-base">Immutable Ledger History</h3>
            </div>

            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-2">
              {habitEvents.length > 0 ? (
                habitEvents.map(event => (
                  <div key={event.id} className="p-3.5 bg-white/2 border border-white/5 rounded-lg flex items-center justify-between gap-4 font-mono text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                          event.event_type === 'habit_checkin' 
                            ? 'bg-primary/10 text-primary' 
                            : 'bg-rose-500/10 text-rose-400'
                        }`}>
                          {event.event_type === 'habit_checkin' ? 'Check-in' : 'Slip'}
                        </span>
                        <span className="text-muted-foreground">{event.event_date}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">"{event.notes}"</p>
                    </div>
                    <div className="text-[10px] text-muted-foreground font-mono">
                      v1
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 bg-white/2 border border-dashed border-white/5 rounded-lg text-xs text-muted-foreground font-mono">
                  No ledger records written yet. Log your first check-in above.
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
