import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  Activity, 
  Sparkles, 
  LayoutDashboard, 
  ShieldCheck, 
  ListTodo, 
  Volume2, 
  Target, 
  TrendingUp, 
  Briefcase, 
  MessageSquare, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Loader2,
  ChevronRight,
  LogOut,
  Sliders,
  Play,
  Moon,
  Compass
} from 'lucide-react';
import { toast } from 'sonner';

// Page components
import Accountability from './Accountability';
import ContentEngine from './ContentEngine';
import Leads from './Leads';
import Intelligence from './Intelligence';
import Business from './Business';

// Modals
import EveningPlanModal from '../components/EveningPlanModal';

// Core APIs
import { AccountabilityAgentUIBridge } from '../lib/accountabilityBridge';
import { ChiefOfStaffUIBridge } from '../lib/chiefOfStaffBridge';
import { ChiefOfStaffAgent, MorningBrief } from '../lib/chiefOfStaff';
import { AgentKernel, Command } from '../lib/kernel';
import { EveningPlannerAgent, DailyPlan } from '../lib/eveningPlanner';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'streak' | 'content' | 'leads' | 'intelligence' | 'business'>('dashboard');
  const [loading, setLoading] = useState(true);
  
  // Dashboard consolidated metrics
  const [streakDays, setStreakDays] = useState(0);
  const [executionScore, setExecutionScore] = useState(0);
  const [brief, setBrief] = useState<MorningBrief | null>(null);
  const [priorities, setPriorities] = useState<any[]>([]);
  const [kernelLogs, setKernelLogs] = useState<Command[]>([]);
  const [tomorrowPlan, setTomorrowPlan] = useState<DailyPlan | null>(null);

  // Modal control
  const [showEveningModal, setShowEveningModal] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const streak = await AccountabilityAgentUIBridge.getCurrentStreak();
      setStreakDays(streak);

      const score = await AccountabilityAgentUIBridge.getLatestExecutionScore();
      setExecutionScore(score);

      const todayStr = new Date().toISOString().split('T')[0];
      const currentBrief = await ChiefOfStaffUIBridge.getBriefForDate(todayStr);
      setBrief(currentBrief);

      const currentPriorities = await ChiefOfStaffUIBridge.getPrioritiesForDate(todayStr);
      setPriorities(currentPriorities);

      const logs = await AgentKernel.getCommands(4);
      setKernelLogs(logs);

      // Check if tomorrow's plan is already generated
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = tomorrow.toISOString().split('T')[0];
      const plan = await EveningPlannerAgent.getPlanForDate(tomorrowStr);
      setTomorrowPlan(plan);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePriority = async (id: string, currentVal: boolean) => {
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      await ChiefOfStaffUIBridge.togglePriority(todayStr, id, !currentVal);
      toast.success('Priority status updated!');
      await loadDashboardData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update priority');
    }
  };

  // Helper to render the active tab view
  const renderTabContent = () => {
    switch (activeTab) {
      case 'streak':
        return <Accountability />;
      case 'content':
        return <ContentEngine />;
      case 'leads':
        return <Leads />;
      case 'intelligence':
        return <Intelligence />;
      case 'business':
        return <Business />;
      default:
        return renderDashboard();
    }
  };

  // Main Dashboard Landing View
  const renderDashboard = () => {
    // Determine if it's evening hours (e.g. after 5 PM) to show Evening Plan prompt more prominently
    const currentHour = new Date().getHours();
    const isEvening = currentHour >= 17 || currentHour < 5;

    return (
      <div className="space-y-8 animate-in fade-in duration-300">
        
        {/* Top Header Row */}
        <div className="border-b border-border pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Command Center</h2>
            <p className="text-sm text-muted-foreground">Welcome back, King. Your 90-day alcohol-free protocol is active and monitored.</p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowEveningModal(true)}
              className={`text-xs font-bold px-4 py-2 rounded transition-all duration-160 flex items-center gap-1.5 ${
                isEvening 
                  ? 'bg-primary text-background hover:bg-primary/90 shadow-lg shadow-primary/10 animate-pulse' 
                  : 'bg-white/5 hover:bg-white/10 text-foreground border border-border'
              }`}
            >
              <Moon className="h-4 w-4" />
              <span>{tomorrowPlan ? 'Update Tomorrow\'s Plan' : 'Plan Tomorrow'}</span>
            </button>
            <div className="flex items-center gap-3 font-mono text-[10px] bg-white/5 border border-border px-3 py-1.5 rounded text-primary font-bold uppercase">
              <ShieldCheck className="h-4 w-4 animate-pulse" />
              <span>Autonomous Kernel: Operational</span>
            </div>
          </div>
        </div>

        {/* High-Impact Stat Widgets */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Streak Tracker */}
          <div 
            onClick={() => setActiveTab('streak')}
            className="bg-card border border-border p-6 rounded-xl hover:border-primary/30 transition-all duration-200 cursor-pointer relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Flame className="h-20 w-24 text-primary" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest block">No Alcohol Streak</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-4xl font-extrabold tracking-tight text-foreground">{streakDays}</span>
                <span className="text-xs font-mono text-muted-foreground">/ 90 days</span>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1 text-[10px] font-mono text-primary font-bold uppercase">
              <span>Enter Streak Ledger</span>
              <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>

          {/* Execution Score */}
          <div className="bg-card border border-border p-6 rounded-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <Activity className="h-20 w-24 text-primary" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest block">Today's Execution Score</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-4xl font-extrabold tracking-tight text-primary">{executionScore}</span>
                <span className="text-xs font-mono text-muted-foreground">/ 100</span>
              </div>
            </div>
            <div className="mt-4 text-[10px] font-mono text-muted-foreground uppercase">
              Real-time score weighting active
            </div>
          </div>

          {/* Active Campaign / Platform Leads */}
          <div 
            onClick={() => setActiveTab('leads')}
            className="bg-card border border-border p-6 rounded-xl hover:border-primary/30 transition-all duration-200 cursor-pointer relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Target className="h-20 w-24 text-primary" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest block">Active Funnel Campaign</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-4xl font-extrabold tracking-tight text-foreground">Active</span>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1 text-[10px] font-mono text-primary font-bold uppercase">
              <span>View Lead Magnets</span>
              <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>

        </div>

        {/* Dashboard split content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Morning Brief & Priorities (8 Cols) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Morning Brief Box */}
            <div className="bg-card border border-border rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-sm">Chief of Staff Morning Brief</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-mono bg-primary/10 text-primary px-1.5 py-0.5 rounded font-bold uppercase">
                    Wired to Evening Plan
                  </span>
                </div>
              </div>

              {brief ? (
                <div className="space-y-4">
                  <p className="text-xs text-muted-foreground font-mono leading-relaxed bg-black/20 p-4 rounded-lg border border-white/2 whitespace-pre-line">
                    {brief.brief_text}
                  </p>
                </div>
              ) : (
                <div className="text-center py-8 bg-white/2 border border-dashed border-white/5 rounded-lg text-xs text-muted-foreground font-mono">
                  No Morning Brief cached. Use Evening Planning to generate your tomorrow morning layout.
                </div>
              )}
            </div>

            {/* Today's Priorities Checklist */}
            <div className="bg-card border border-border rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <ListTodo className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-sm">Today's Focus Metrics</h3>
              </div>

              <div className="space-y-3">
                {priorities.length > 0 ? (
                  priorities.map(prio => (
                    <div 
                      key={prio.id}
                      onClick={() => handleTogglePriority(prio.id, prio.completed)}
                      className={`p-4 rounded-lg border cursor-pointer flex items-center justify-between gap-4 transition-all ${
                        prio.completed 
                          ? 'bg-primary/5 border-primary/20 opacity-60' 
                          : 'bg-white/2 border-white/5 hover:border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`h-4 w-4 rounded border flex items-center justify-center ${
                          prio.completed ? 'bg-primary border-primary text-background' : 'border-muted-foreground'
                        }`}>
                          {prio.completed && <CheckCircle2 className="h-3 w-3" />}
                        </div>
                        <span className={`text-xs font-mono ${prio.completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                          {prio.text}
                        </span>
                      </div>

                      <div className="text-[10px] font-mono text-primary font-bold bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                        Score: {prio.score}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 bg-white/2 border border-dashed border-white/5 rounded-lg text-xs text-muted-foreground font-mono">
                    No active focus items. Use Evening Planning to establish tomorrow's priorities.
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Right Column: Kernel Command logs (4 Cols) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-card border border-border rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-sm">Kernel Stream</h3>
              </div>
              <p className="text-[11px] text-muted-foreground font-mono leading-relaxed">
                Real-time execution telemetry of background agents coordinating actions.
              </p>

              <div className="space-y-2.5">
                {kernelLogs.map(log => (
                  <div key={log.id} className="p-3 bg-white/2 border border-white/5 rounded-lg space-y-1.5 font-mono text-[10px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-foreground font-bold truncate">{log.command_type}</span>
                      <span className={`px-1.5 py-0.5 rounded font-bold uppercase text-[8px] ${
                        log.status === 'executed' 
                          ? 'bg-emerald-500/10 text-emerald-400' 
                          : 'bg-blue-500/10 text-blue-400 animate-pulse'
                      }`}>
                        {log.status}
                      </span>
                    </div>
                    <div className="text-muted-foreground flex justify-between">
                      <span>Sender: {log.sender}</span>
                      <span>Receiver: {log.receiver}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>

      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      
      {/* Sidebar Navigation */}
      <aside className="w-64 border-r border-border bg-card shrink-0 hidden md:flex flex-col justify-between p-6">
        <div className="space-y-8">
          
          {/* Logo Branding */}
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 bg-primary rounded flex items-center justify-center text-background font-black text-sm tracking-tighter">
              LM
            </div>
            <div>
              <h1 className="font-bold text-sm tracking-tight leading-none text-foreground">LOSMAXXING</h1>
              <span className="text-[10px] font-mono text-muted-foreground">AGENT KERNEL v1.0</span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1.5">
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded text-xs font-bold font-mono uppercase tracking-wider transition-all duration-160 ${
                activeTab === 'dashboard' 
                  ? 'bg-primary text-background' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Dashboard</span>
            </button>

            <button 
              onClick={() => setActiveTab('streak')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded text-xs font-bold font-mono uppercase tracking-wider transition-all duration-160 ${
                activeTab === 'streak' 
                  ? 'bg-primary text-background' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
              }`}
            >
              <Flame className="h-4 w-4" />
              <span>Streak Ledger</span>
            </button>

            <button 
              onClick={() => setActiveTab('content')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded text-xs font-bold font-mono uppercase tracking-wider transition-all duration-160 ${
                activeTab === 'content' 
                  ? 'bg-primary text-background' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
              }`}
            >
              <Volume2 className="h-4 w-4" />
              <span>Content Engine</span>
            </button>

            <button 
              onClick={() => setActiveTab('leads')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded text-xs font-bold font-mono uppercase tracking-wider transition-all duration-160 ${
                activeTab === 'leads' 
                  ? 'bg-primary text-background' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
              }`}
            >
              <Target className="h-4 w-4" />
              <span>Lead Magnet</span>
            </button>

            <button 
              onClick={() => setActiveTab('intelligence')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded text-xs font-bold font-mono uppercase tracking-wider transition-all duration-160 ${
                activeTab === 'intelligence' 
                  ? 'bg-primary text-background' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
              }`}
            >
              <TrendingUp className="h-4 w-4" />
              <span>Intelligence</span>
            </button>

            <button 
              onClick={() => setActiveTab('business')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded text-xs font-bold font-mono uppercase tracking-wider transition-all duration-160 ${
                activeTab === 'business' 
                  ? 'bg-primary text-background' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
              }`}
            >
              <Briefcase className="h-4 w-4" />
              <span>Business Operator</span>
            </button>
          </nav>

        </div>

        {/* Footer info */}
        <div className="space-y-4 pt-6 border-t border-white/5 font-mono text-[10px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            <span>King / Los Silva</span>
          </div>
          <p className="leading-normal">Protocol active. All systems locked.</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 flex flex-col">
        
        {/* Mobile Header Nav */}
        <header className="md:hidden border-b border-border bg-card p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 bg-primary rounded flex items-center justify-center text-background font-black text-xs">
              LM
            </div>
            <span className="font-bold text-xs font-mono uppercase tracking-wider">LosMaxxing</span>
          </div>
          
          <select 
            value={activeTab} 
            onChange={(e) => setActiveTab(e.target.value as any)}
            className="bg-white/5 border border-border rounded px-2.5 py-1 text-xs font-mono focus:outline-none"
          >
            <option value="dashboard">Dashboard</option>
            <option value="streak">Streak Ledger</option>
            <option value="content">Content Engine</option>
            <option value="leads">Lead Magnet</option>
            <option value="intelligence">Intelligence</option>
            <option value="business">Business Operator</option>
          </select>
        </header>

        {/* Dynamic Inner View Wrapper */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 max-w-6xl w-full mx-auto">
          {renderTabContent()}
        </div>

      </main>

      {/* Evening Plan Modal */}
      <EveningPlanModal 
        isOpen={showEveningModal}
        onClose={() => setShowEveningModal(false)}
        onPlanGenerated={loadDashboardData}
      />

    </div>
  );
}
