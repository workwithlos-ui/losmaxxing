import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  Calendar, 
  CheckCircle2, 
  Circle, 
  Terminal, 
  ShieldCheck, 
  Zap, 
  User, 
  Plus, 
  Loader2, 
  Sparkles, 
  FileText, 
  ArrowRight,
  TrendingUp,
  Award,
  AlertCircle,
  Megaphone
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase';
import { AgentKernel, KernelEvent, Command, Approval } from '../lib/kernel';
import { AccountabilityAgent, Habit, HabitEvent, StreakProjection, ExecutionScore } from '../lib/accountability';
import { ChiefOfStaffAgent, MorningBrief, DailyReview } from '../lib/chiefOfStaff';
import ContentEngine from './ContentEngine';

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'briefs' | 'content' | 'kernel'>('dashboard');
  
  // State
  const [habit, setHabit] = useState<Habit | null>(null);
  const [events, setEvents] = useState<HabitEvent[]>([]);
  const [projection, setProjection] = useState<StreakProjection | null>(null);
  const [score, setScore] = useState<ExecutionScore | null>(null);
  const [brief, setBrief] = useState<MorningBrief | null>(null);
  const [kernelEvents, setKernelEvents] = useState<KernelEvent[]>([]);
  const [commands, setCommands] = useState<Command[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [streakStats, setStreakStreakStats] = useState({
    currentStreak: 0,
    longestStreak: 0,
    totalCompleted: 0,
    daysRemaining: 90,
    percentComplete: 0
  });

  // Check-in state
  const [checkInNotes, setCheckInNotes] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);

  // Review state
  const [reviewText, setReviewText] = useState('');
  const [winOfTheDay, setWinOfTheDay] = useState('');
  const [lessonLearned, setLessonLearned] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // AI Generation state
  const [generatingBrief, setGeneratingBrief] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    loadAllData();
    
    // Subscribe to realtime updates for events & commands to show instantaneous agent logs
    const eventSubscription = supabase
      .channel('public:events')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'events' }, payload => {
        setKernelEvents(prev => [payload.new as KernelEvent, ...prev.slice(0, 49)]);
      })
      .subscribe();

    const commandSubscription = supabase
      .channel('public:commands')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'commands' }, () => {
        loadKernelLogs();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(eventSubscription);
      supabase.removeChannel(commandSubscription);
    };
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    try {
      // 1. Load Habit & Events
      const h = await AccountabilityAgent.getHabit();
      setHabit(h);
      
      const evs = await AccountabilityAgent.getHabitEvents();
      setEvents(evs);

      if (h) {
        const stats = AccountabilityAgent.calculateStreak(evs, h.start_date, h.target_days);
        setStreakStreakStats(stats);
      }

      // 2. Load Projections & Scores
      const proj = await AccountabilityAgent.getStreakProjection();
      setProjection(proj);

      const todayScore = await AccountabilityAgent.calculateDailyExecutionScore(todayStr);
      setScore(todayScore);

      // 3. Load Morning Brief
      const b = await ChiefOfStaffAgent.getMorningBrief(todayStr);
      setBrief(b);

      // 4. Load Kernel logs
      await loadKernelLogs();

    } catch (err) {
      console.error('Error loading dashboard data:', err);
      toast.error('Failed to load real-time agent state');
    } finally {
      setLoading(false);
    }
  };

  const loadKernelLogs = async () => {
    const evs = await AgentKernel.getEvents(30);
    setKernelEvents(evs);

    const cmds = await AgentKernel.getCommands(30);
    setCommands(cmds);

    const apps = await AgentKernel.getPendingApprovals();
    setApprovals(apps);
  };

  const handleCheckIn = async (status: 'completed' | 'missed' | 'excused') => {
    if (!habit) return;
    setCheckingIn(true);
    try {
      await AccountabilityAgent.checkIn(habit.id, todayStr, status, checkInNotes);
      toast.success(`Check-in logged successfully as ${status}`);
      setCheckInNotes('');
      await loadAllData();
    } catch (err) {
      console.error('Check-in error:', err);
      toast.error('Failed to register check-in');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleTogglePriority = async (priorityId: string) => {
    try {
      const updatedBrief = await ChiefOfStaffAgent.togglePriority(todayStr, priorityId);
      if (updatedBrief) {
        setBrief(updatedBrief);
        toast.success('Priority status updated');
        // Refresh score
        const todayScore = await AccountabilityAgent.calculateDailyExecutionScore(todayStr);
        setScore(todayScore);
      }
    } catch (err) {
      console.error('Toggle priority error:', err);
      toast.error('Failed to update priority');
    }
  };

  const handleGenerateBrief = async () => {
    setGeneratingBrief(true);
    try {
      const b = await ChiefOfStaffAgent.generateMorningBrief(todayStr);
      setBrief(b);
      toast.success('Morning Brief generated by Chief of Staff Agent');
      await loadKernelLogs();
    } catch (err) {
      console.error('Brief generation error:', err);
      toast.error('Failed to generate morning brief');
    } finally {
      setGeneratingBrief(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await ChiefOfStaffAgent.submitDailyReview(todayStr, reviewText, winOfTheDay, lessonLearned);
      toast.success('Evening Review submitted successfully');
      setReviewText('');
      setWinOfTheDay('');
      setLessonLearned('');
      await loadAllData();
    } catch (err) {
      console.error('Review submission error:', err);
      toast.error('Failed to submit evening review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleResolveApproval = async (approvalId: string, status: 'approved' | 'rejected') => {
    try {
      await AgentKernel.resolveApproval(approvalId, status);
      toast.success(`Action successfully ${status}`);
      await loadKernelLogs();
    } catch (err) {
      console.error('Approval resolution error:', err);
      toast.error('Failed to resolve approval action');
    }
  };

  // Helper to render Github-style streak calendar grid
  const renderStreakGrid = () => {
    if (!habit) return null;
    const startDate = new Date(habit.start_date);
    const gridSquares = [];
    const eventMap = new Map<string, string>();
    events.forEach(e => eventMap.set(e.event_date, e.status));

    // Render exactly 90 days commitment
    for (let i = 0; i < 90; i++) {
      const curr = new Date(startDate);
      curr.setDate(startDate.getDate() + i);
      const dateStr = curr.toISOString().split('T')[0];
      const status = eventMap.get(dateStr);
      const isFuture = curr > new Date();

      let bgClass = 'bg-white/5 border border-white/5';
      let title = `Day ${i + 1} (${dateStr}): Not logged`;

      if (isFuture) {
        bgClass = 'bg-white/2 border border-dashed border-white/5';
        title = `Day ${i + 1} (${dateStr}): Future Day`;
      } else if (status === 'completed') {
        bgClass = 'bg-primary border border-primary/20 shadow-[0_0_10px_rgba(212,255,0,0.15)]';
        title = `Day ${i + 1} (${dateStr}): Alcohol-Free (Success)`;
      } else if (status === 'missed') {
        bgClass = 'bg-red-500/20 border border-red-500/30';
        title = `Day ${i + 1} (${dateStr}): Slip-up`;
      } else if (status === 'excused') {
        bgClass = 'bg-amber-500/20 border border-amber-500/30';
        title = `Day ${i + 1} (${dateStr}): Excused Day`;
      } else {
        const isToday = dateStr === todayStr;
        if (isToday) {
          bgClass = 'bg-white/10 border border-primary/50 animate-pulse';
          title = `Day ${i + 1} (${dateStr}): Today (Awaiting Check-in)`;
        }
      }

      gridSquares.push(
        <div 
          key={i} 
          className={`w-6 h-6 rounded-[4px] transition-all duration-200 hover:scale-110 ${bgClass}`}
          title={title}
        />
      );
    }

    return (
      <div className="grid grid-cols-10 gap-2 max-w-fit">
        {gridSquares}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-sm font-mono text-muted-foreground tracking-widest uppercase">Initializing Agent Kernel...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
      
      {/* 1. Tactical Left Sidebar */}
      <aside className="w-full lg:w-64 border-b lg:border-b-0 lg:border-r border-border bg-sidebar p-6 flex flex-col justify-between">
        <div>
          {/* Brand Header */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shadow-[0_0_15px_rgba(212,255,0,0.25)]">
              <Zap className="h-5 w-5 text-background" />
            </div>
            <div>
              <h1 className="font-bold tracking-tight text-lg">LosMaxxing</h1>
              <p className="text-[10px] font-mono text-primary uppercase tracking-widest">Agent OS v1.0</p>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="space-y-1.5">
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-160 ${
                activeTab === 'dashboard' 
                  ? 'bg-white/5 text-primary shadow-[inset_1px_1px_0px_rgba(255,255,255,0.05)]' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/2'
              }`}
            >
              <Flame className="h-4 w-4" />
              <span>Command Center</span>
            </button>
            <button 
              onClick={() => setActiveTab('briefs')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-160 ${
                activeTab === 'briefs' 
                  ? 'bg-white/5 text-primary shadow-[inset_1px_1px_0px_rgba(255,255,255,0.05)]' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/2'
              }`}
            >
              <FileText className="h-4 w-4" />
              <span>Chief of Staff</span>
            </button>
            <button 
              onClick={() => setActiveTab('content')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-160 ${
                activeTab === 'content' 
                  ? 'bg-white/5 text-primary shadow-[inset_1px_1px_0px_rgba(255,255,255,0.05)]' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/2'
              }`}
            >
              <Megaphone className="h-4 w-4" />
              <span>Content Engine</span>
            </button>
            <button 
              onClick={() => setActiveTab('kernel')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-160 ${
                activeTab === 'kernel' 
                  ? 'bg-white/5 text-primary shadow-[inset_1px_1px_0px_rgba(255,255,255,0.05)]' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/2'
              }`}
            >
              <Terminal className="h-4 w-4" />
              <span>Kernel Console</span>
              {commands.filter(c => c.status === 'pending').length > 0 && (
                <span className="ml-auto w-2 h-2 rounded-full bg-primary animate-ping" />
              )}
            </button>
          </nav>
        </div>

        {/* User Context Footer */}
        <div className="pt-6 border-t border-border mt-6 lg:mt-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
              <User className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-xs font-semibold">King / Los Silva</p>
              <p className="text-[10px] font-mono text-muted-foreground">90-Day Protocol Active</p>
            </div>
          </div>
        </div>
      </aside>

      {/* 2. Main Workspace */}
      <main className="flex-1 p-6 lg:p-10 overflow-y-auto max-w-7xl">
        
        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            
            {/* Header Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              
              {/* Streak Count Card */}
              <div className="bg-card border border-border p-6 rounded-xl relative overflow-hidden group hover:border-primary/20 transition-all duration-300">
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                  <Flame className="h-24 w-24 text-primary" />
                </div>
                <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-1">Current Streak</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold tracking-tight text-primary font-mono">
                    {streakStats.currentStreak}
                  </span>
                  <span className="text-xs text-muted-foreground font-mono">/ 90 Days</span>
                </div>
                <div className="mt-4 flex items-center gap-2 text-[11px] text-muted-foreground font-mono">
                  <TrendingUp className="h-3 w-3 text-primary" />
                  <span>Longest Streak: {streakStats.longestStreak} days</span>
                </div>
              </div>

              {/* Days Remaining Card */}
              <div className="bg-card border border-border p-6 rounded-xl relative overflow-hidden group hover:border-primary/20 transition-all duration-300">
                <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-1">Days Remaining</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold tracking-tight font-mono">
                    {streakStats.daysRemaining}
                  </span>
                  <span className="text-xs text-muted-foreground font-mono">Days Left</span>
                </div>
                <div className="mt-4 w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-primary h-full rounded-full transition-all duration-500" 
                    style={{ width: `${streakStats.percentComplete}%` }}
                  />
                </div>
              </div>

              {/* Daily Execution Score Card */}
              <div className="bg-card border border-border p-6 rounded-xl relative overflow-hidden group hover:border-primary/20 transition-all duration-300">
                <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-1">Execution Score</p>
                <div className="flex items-baseline gap-2">
                  <span className={`text-4xl font-extrabold tracking-tight font-mono ${
                    score && score.score >= 90 ? 'text-primary' : score && score.score >= 60 ? 'text-amber-500' : 'text-red-500'
                  }`}>
                    {score ? score.score : 100}
                  </span>
                  <span className="text-xs text-muted-foreground font-mono">/ 100</span>
                </div>
                <p className="text-[10px] text-muted-foreground mt-4 font-mono truncate">
                  {score ? score.analysis : 'Optimal execution baseline active.'}
                </p>
              </div>

              {/* Active Agents Status */}
              <div className="bg-card border border-border p-6 rounded-xl relative overflow-hidden group hover:border-primary/20 transition-all duration-300">
                <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-3">Agent Kernel Status</p>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">Accountability Agent</span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                      <span className="text-[10px] font-mono text-primary uppercase">Active</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">Chief of Staff Agent</span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                      <span className="text-[10px] font-mono text-primary uppercase">Active</span>
                    </span>
                  </div>
                </div>
              </div>

            </div>

            {/* Core Section Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Middle Column: Tracker & Priorities (8 Cols) */}
              <div className="lg:col-span-8 space-y-8">
                
                {/* 1. 90-Day Alcohol-Free Tracker */}
                <section className="bg-card border border-border rounded-xl p-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Flame className="h-5 w-5 text-primary" />
                      <h2 className="font-semibold text-base">90-Day No Alcohol Streak Tracker</h2>
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">Start Date: {habit ? habit.start_date : '2026-05-30'}</span>
                  </div>

                  <div className="flex flex-col md:flex-row gap-8 items-start md:items-center">
                    {/* Github Calendar Grid */}
                    <div className="flex-1">
                      <p className="text-xs font-mono text-muted-foreground mb-3">Streak Grid Timeline</p>
                      {renderStreakGrid()}
                      <div className="mt-4 flex gap-4 text-[10px] font-mono text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <div className="w-3 h-3 rounded-[2px] bg-primary" />
                          <span>Success</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-3 h-3 rounded-[2px] bg-red-500/20 border border-red-500/30" />
                          <span>Slip-up</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-3 h-3 rounded-[2px] bg-white/10" />
                          <span>Pending</span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Action Check-in Panel */}
                    <div className="w-full md:w-64 bg-white/2 border border-border p-4 rounded-lg space-y-4">
                      <h3 className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Register Check-in</h3>
                      
                      <div className="space-y-2">
                        <input 
                          type="text" 
                          placeholder="Optional check-in notes..." 
                          value={checkInNotes}
                          onChange={e => setCheckInNotes(e.target.value)}
                          className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-xs focus:outline-none transition-all font-mono"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <button 
                            onClick={() => handleCheckIn('completed')}
                            disabled={checkingIn}
                            className="bg-primary hover:bg-primary/90 text-background text-xs font-bold py-2 rounded transition-all duration-160 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1"
                          >
                            {checkingIn ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                            <span>Complete</span>
                          </button>
                          <button 
                            onClick={() => handleCheckIn('missed')}
                            disabled={checkingIn}
                            className="bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/20 text-xs font-bold py-2 rounded transition-all duration-160 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1"
                          >
                            <span>Slip-up</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 2. Today's Priorities */}
                <section className="bg-card border border-border rounded-xl p-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-5 w-5 text-primary" />
                      <h2 className="font-semibold text-base">Chief of Staff: Today's Priorities</h2>
                    </div>
                    {brief && (
                      <span className="text-xs font-mono text-muted-foreground">Priority Score Metric active</span>
                    )}
                  </div>

                  {brief ? (
                    <div className="space-y-3">
                      {brief.priorities.map((priority, idx) => (
                        <div 
                          key={priority.id}
                          onClick={() => handleTogglePriority(priority.id)}
                          className={`flex items-center justify-between p-4 rounded-lg border transition-all duration-160 cursor-pointer ${
                            priority.completed 
                              ? 'bg-primary/5 border-primary/20 text-muted-foreground' 
                              : 'bg-white/2 border-white/5 hover:border-white/10'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            {priority.completed ? (
                              <CheckCircle2 className="h-5 w-5 text-primary" />
                            ) : (
                              <Circle className="h-5 w-5 text-muted-foreground" />
                            )}
                            <span className={`text-sm ${priority.completed ? 'line-through' : ''}`}>
                              {priority.text}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono bg-white/5 px-2 py-0.5 rounded text-muted-foreground">
                              Priority: {idx + 1}
                            </span>
                            <span className="text-[10px] font-mono text-primary">
                              Score: {priority.score}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10 bg-white/2 border border-dashed border-white/5 rounded-lg space-y-4">
                      <Sparkles className="h-8 w-8 text-primary/40 mx-auto animate-pulse" />
                      <div className="space-y-1">
                        <p className="text-sm font-medium">No Morning Brief Active</p>
                        <p className="text-xs text-muted-foreground">Trigger Chief of Staff Agent to analyze and set today's priorities.</p>
                      </div>
                      <button 
                        onClick={handleGenerateBrief}
                        disabled={generatingBrief}
                        className="bg-primary text-background font-bold text-xs px-4 py-2 rounded hover:bg-primary/90 transition-all duration-160 active:scale-95 disabled:opacity-50 inline-flex items-center gap-1.5"
                      >
                        {generatingBrief ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                        <span>Generate Morning Brief</span>
                      </button>
                    </div>
                  )}
                </section>

              </div>

              {/* Right Column: Morning Brief & Approvals (4 Cols) */}
              <div className="lg:col-span-4 space-y-8">
                
                {/* 1. Morning Brief Insight */}
                <section className="bg-card border border-border rounded-xl p-6 space-y-4 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-5">
                    <Sparkles className="h-16 w-16 text-primary" />
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold text-base">Morning Brief</h2>
                  </div>
                  
                  {brief ? (
                    <div className="space-y-4">
                      <p className="text-xs text-muted-foreground leading-relaxed font-mono whitespace-pre-line">
                        {brief.brief_text}
                      </p>
                      <div className="border-t border-border pt-4">
                        <h4 className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-2">Today's Schedule Block</h4>
                        <div className="space-y-2">
                          {brief.schedule.map((item, i) => (
                            <div key={i} className="flex items-start gap-2.5 text-xs">
                              <span className="font-mono text-primary shrink-0">{item.time}</span>
                              <span className="text-muted-foreground">{item.event}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground font-mono">
                      Awaiting daily initialization. Click "Generate Morning Brief" to sync.
                    </p>
                  )}
                </section>

                {/* 2. Approvals Queue */}
                <section className="bg-card border border-border rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="h-5 w-5 text-primary" />
                      <h2 className="font-semibold text-base">Approvals Queue</h2>
                    </div>
                    {approvals.length > 0 && (
                      <span className="bg-primary/10 text-primary text-[10px] font-mono px-2 py-0.5 rounded-full animate-pulse">
                        {approvals.length} Action
                      </span>
                    )}
                  </div>

                  {approvals.length > 0 ? (
                    <div className="space-y-3">
                      {approvals.map(app => (
                        <div key={app.id} className="bg-white/2 border border-white/5 p-4 rounded-lg space-y-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="text-xs font-semibold">{app.description}</p>
                              <p className="text-[10px] font-mono text-muted-foreground mt-0.5">Risk Level: {app.risk_level}</p>
                            </div>
                            <span className="text-[10px] font-mono bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded uppercase">
                              Awaiting King
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button 
                              onClick={() => handleResolveApproval(app.id, 'approved')}
                              className="bg-primary hover:bg-primary/90 text-background text-xs font-bold py-1.5 rounded transition-all duration-160 active:scale-95"
                            >
                              Approve
                            </button>
                            <button 
                              onClick={() => handleResolveApproval(app.id, 'rejected')}
                              className="bg-white/5 hover:bg-white/10 text-xs font-bold py-1.5 rounded transition-all duration-160 active:scale-95"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 bg-white/2 border border-dashed border-white/5 rounded-lg">
                      <ShieldCheck className="h-6 w-6 text-muted-foreground/40 mx-auto mb-2" />
                      <p className="text-xs text-muted-foreground">All agent actions are currently authorized and compliant.</p>
                    </div>
                  )}
                </section>

              </div>

            </div>

          </div>
        )}

        {activeTab === 'briefs' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Chief of Staff Workspace</h2>
                <p className="text-sm text-muted-foreground">Access historical briefs and trigger daily reviews.</p>
              </div>
              <button 
                onClick={handleGenerateBrief}
                disabled={generatingBrief}
                className="bg-primary text-background font-bold text-xs px-4 py-2 rounded hover:bg-primary/90 transition-all duration-160 active:scale-95 disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {generatingBrief ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>Generate Morning Brief</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Left 2 Cols: Daily Review Form */}
              <div className="lg:col-span-2 space-y-6">
                <section className="bg-card border border-border rounded-xl p-6 space-y-6">
                  <div className="flex items-center gap-2.5">
                    <Calendar className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-base">Submit Evening Review</h3>
                  </div>

                  <form onSubmit={handleSubmitReview} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">How did execution go today?</label>
                      <textarea 
                        rows={4}
                        required
                        placeholder="Detail your execution, focus levels, and any deviations from protocol..."
                        value={reviewText}
                        onChange={e => setReviewText(e.target.value)}
                        className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded p-3 text-sm focus:outline-none transition-all font-mono"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Win of the Day</label>
                        <input 
                          type="text"
                          required
                          placeholder="Your single biggest win..."
                          value={winOfTheDay}
                          onChange={e => setWinOfTheDay(e.target.value)}
                          className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-sm focus:outline-none transition-all font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Lesson Learned</label>
                        <input 
                          type="text"
                          required
                          placeholder="What did you optimize or learn?"
                          value={lessonLearned}
                          onChange={e => setLessonLearned(e.target.value)}
                          className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-sm focus:outline-none transition-all font-mono"
                        />
                      </div>
                    </div>

                    <button 
                      type="submit"
                      disabled={submittingReview}
                      className="bg-primary hover:bg-primary/90 text-background text-xs font-bold px-6 py-2.5 rounded transition-all duration-160 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
                    >
                      {submittingReview && <Loader2 className="h-3 w-3 animate-spin" />}
                      <span>Submit Evening Review</span>
                    </button>
                  </form>
                </section>
              </div>

              {/* Right Col: Projections & Stats */}
              <div className="space-y-6">
                <section className="bg-card border border-border rounded-xl p-6 space-y-4">
                  <div className="flex items-center gap-2.5">
                    <Award className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-base">Streak Projection</h3>
                  </div>
                  
                  {projection ? (
                    <div className="space-y-4">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs text-muted-foreground">Confidence Score</span>
                        <span className="text-lg font-bold font-mono text-primary">{projection.confidence_score}%</span>
                      </div>
                      <div className="space-y-1">
                        <span className="text-xs text-muted-foreground">Projected Completion Date</span>
                        <p className="text-sm font-semibold font-mono">{projection.projected_completion_date}</p>
                      </div>
                      <div className="bg-white/2 border border-white/5 p-3 rounded text-xs text-muted-foreground font-mono leading-relaxed">
                        {projection.analysis}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground font-mono">No projections calculated yet.</p>
                  )}
                </section>
              </div>

            </div>
          </div>
        )}

        {activeTab === 'content' && (
          <ContentEngine />
        )}

        {activeTab === 'kernel' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Agent Kernel Console</h2>
              <p className="text-sm text-muted-foreground">Real-time audit trail of event-sourced agent communications and triggers.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Left Column: Events Log */}
              <section className="bg-card border border-border rounded-xl p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  <Terminal className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-base">Kernel Events Log</h3>
                </div>

                <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 font-mono text-xs">
                  {kernelEvents.map(event => (
                    <div key={event.id} className="p-3 bg-white/2 border border-white/5 rounded hover:border-white/10 transition-all">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-primary font-bold">{event.event_type}</span>
                        <span className="text-[10px] text-muted-foreground">{new Date(event.occurred_at).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-muted-foreground">Producer: {event.producer}</p>
                      <pre className="mt-1.5 p-2 bg-black/40 rounded text-[10px] overflow-x-auto text-muted-foreground">
                        {JSON.stringify(event.payload, null, 2)}
                      </pre>
                    </div>
                  ))}
                </div>
              </section>

              {/* Right Column: Commands Log */}
              <section className="bg-card border border-border rounded-xl p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  <Terminal className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-base">Kernel Commands Log</h3>
                </div>

                <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 font-mono text-xs">
                  {commands.map(cmd => (
                    <div key={cmd.id} className="p-3 bg-white/2 border border-white/5 rounded hover:border-white/10 transition-all">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-foreground">{cmd.command_type}</span>
                        <span className={`text-[10px] uppercase px-1.5 py-0.5 rounded font-bold ${
                          cmd.status === 'executed' ? 'bg-primary/10 text-primary' : cmd.status === 'pending' ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'
                        }`}>
                          {cmd.status}
                        </span>
                      </div>
                      <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                        <span>From: {cmd.sender}</span>
                        <span>To: {cmd.receiver}</span>
                      </div>
                      <pre className="mt-1.5 p-2 bg-black/40 rounded text-[10px] overflow-x-auto text-muted-foreground">
                        {JSON.stringify(cmd.payload, null, 2)}
                      </pre>
                    </div>
                  ))}
                </div>
              </section>

            </div>
          </div>
        )}

      </main>

    </div>
  );
}
