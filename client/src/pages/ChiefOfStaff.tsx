import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Loader2, 
  CheckCircle2, 
  ListTodo, 
  Plus, 
  Trash2, 
  UserCheck, 
  Briefcase, 
  FileText, 
  AlertCircle,
  Clock,
  ThumbsUp,
  ThumbsDown,
  ChevronRight,
  HelpCircle,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { ChiefOfStaffUIBridge } from '../lib/chiefOfStaffBridge';
import { ChiefOfStaffAgent, MorningBrief } from '../lib/chiefOfStaff';
import { AgentKernel, Command, Approval } from '../lib/kernel';

export default function ChiefOfStaff() {
  const [loading, setLoading] = useState(true);
  const [brief, setBrief] = useState<MorningBrief | null>(null);
  const [priorities, setPriorities] = useState<any[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<Approval[]>([]);
  const [kernelLogs, setKernelLogs] = useState<Command[]>([]);

  // Action states
  const [generatingBrief, setGeneratingBrief] = useState(false);
  const [submittingPriority, setSubmittingPriority] = useState(false);
  const [newPriorityText, setNewPriorityText] = useState('');
  const [showPriorityModal, setShowPriorityModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const currentBrief = await ChiefOfStaffUIBridge.getBriefForDate(todayStr);
      setBrief(currentBrief);

      const currentPriorities = await ChiefOfStaffUIBridge.getPrioritiesForDate(todayStr);
      setPriorities(currentPriorities);

      const approvals = await AgentKernel.getPendingApprovals();
      setPendingApprovals(approvals);

      const logs = await AgentKernel.getCommands(10);
      setKernelLogs(logs);
    } catch (err) {
      console.error(err);
      toast.error('Failed to sync Chief of Staff data');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateBrief = async () => {
    setGeneratingBrief(true);
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const newBrief = await ChiefOfStaffAgent.generateMorningBrief(todayStr);
      setBrief(newBrief);
      toast.success('Morning Brief generated and cached in Supabase!');
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate Morning Brief');
    } finally {
      setGeneratingBrief(false);
    }
  };

  const handleAddPriority = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPriorityText) return;
    setSubmittingPriority(true);
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      await ChiefOfStaffUIBridge.addPriority(todayStr, newPriorityText);
      toast.success('Priority registered and scored!');
      setNewPriorityText('');
      setShowPriorityModal(false);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to register priority');
    } finally {
      setSubmittingPriority(false);
    }
  };

  const handleTogglePriority = async (id: string, currentVal: boolean) => {
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      await ChiefOfStaffUIBridge.togglePriority(todayStr, id, !currentVal);
      toast.success('Priority execution updated!');
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update priority status');
    }
  };

  const handleResolveApproval = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      await AgentKernel.resolveApproval(id, decision);
      toast.success(`Action successfully ${decision}!`);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to resolve approval gate');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Sub-header Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Chief of Staff Agent</h2>
          <p className="text-sm text-muted-foreground">Manage your daily focus parameters, trigger Morning Brief analysis, and resolve pending Kernel approvals.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setShowPriorityModal(true)}
            className="bg-white/5 hover:bg-white/10 text-xs font-bold px-4 py-2 rounded border border-border transition-all flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>Add Priority</span>
          </button>
          <button 
            onClick={handleGenerateBrief}
            disabled={generatingBrief}
            className="bg-primary hover:bg-primary/90 text-background text-xs font-bold px-4 py-2 rounded transition-all duration-160 flex items-center gap-1.5"
          >
            {generatingBrief ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>Generate Brief</span>
          </button>
        </div>
      </div>

      {/* Grid Layout split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Morning Brief & Priorities (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Morning Brief Card */}
          <div className="bg-card border border-border rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-base">Daily Morning Brief</h3>
            </div>

            {brief ? (
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground font-mono leading-relaxed bg-black/20 p-4 rounded-lg border border-white/2 whitespace-pre-line">
                  {brief.brief_text}
                </p>
                <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                  <span>Generated: {brief.created_at.split('T')[0]}</span>
                  <span className="text-primary font-bold">Autopilot Engaged</span>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 bg-white/2 border border-dashed border-white/5 rounded-lg space-y-3">
                <HelpCircle className="h-8 w-8 text-muted-foreground/40 mx-auto" />
                <p className="text-xs text-muted-foreground font-mono">No morning brief generated for today yet.</p>
                <button 
                  onClick={handleGenerateBrief}
                  disabled={generatingBrief}
                  className="bg-primary text-background font-bold text-[10px] font-mono px-4 py-2 rounded hover:bg-primary/90 transition-all flex items-center gap-1 mx-auto"
                >
                  {generatingBrief ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                  <span>Generate Brief Now</span>
                </button>
              </div>
            )}
          </div>

          {/* Priorities Checklist Card */}
          <div className="bg-card border border-border rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <ListTodo className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-base">Top 3 Daily Priorities</h3>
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
                  No priorities configured for today. Click "Add Priority" to populate.
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Column: Approvals Queue & Kernel Logs (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Pending Approvals Card */}
          <div className="bg-card border border-border rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-base">Approvals Queue</h3>
            </div>
            <p className="text-xs text-muted-foreground font-mono leading-relaxed">
              High-risk autonomous operations are held in stasis until you explicitly authorize them.
            </p>

            <div className="space-y-3">
              {pendingApprovals.length > 0 ? (
                pendingApprovals.map(app => (
                  <div key={app.id} className="p-4 bg-white/2 border border-white/5 rounded-lg space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <span className="text-[9px] font-mono bg-rose-500/10 text-rose-400 px-1.5 py-0.5 rounded font-bold uppercase">
                          {app.risk_level} Risk
                        </span>
                        <h4 className="font-bold text-xs text-foreground leading-snug">{app.description}</h4>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                      <button 
                        onClick={() => handleResolveApproval(app.id, 'approved')}
                        className="flex-1 bg-primary text-background font-bold text-[10px] font-mono py-1.5 rounded hover:bg-primary/90 transition-all flex items-center justify-center gap-1"
                      >
                        <ThumbsUp className="h-3 w-3" />
                        <span>Approve</span>
                      </button>
                      <button 
                        onClick={() => handleResolveApproval(app.id, 'rejected')}
                        className="flex-1 bg-white/5 hover:bg-white/10 text-foreground font-bold text-[10px] font-mono py-1.5 rounded border border-border transition-all flex items-center justify-center gap-1"
                      >
                        <ThumbsDown className="h-3 w-3" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 bg-white/2 border border-dashed border-white/5 rounded-lg text-xs text-muted-foreground font-mono">
                  All approvals clear. No pending agent commands held.
                </div>
              )}
            </div>
          </div>

          {/* Kernel Operations Log */}
          <div className="bg-card border border-border rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Clock className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-base">Kernel Command Log</h3>
            </div>

            <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
              {kernelLogs.map(log => (
                <div key={log.id} className="p-2.5 bg-white/2 border border-white/5 rounded flex items-center justify-between gap-3 font-mono text-[10px]">
                  <div className="space-y-0.5 min-w-0">
                    <span className="text-foreground font-bold block truncate">{log.command_type}</span>
                    <span className="text-muted-foreground">{log.sender} → {log.receiver}</span>
                  </div>
                  <span className={`px-1.5 py-0.5 rounded font-bold uppercase shrink-0 ${
                    log.status === 'executed' 
                      ? 'bg-emerald-500/10 text-emerald-400' 
                      : log.status === 'pending' 
                      ? 'bg-blue-500/10 text-blue-400 animate-pulse' 
                      : 'bg-white/5 text-muted-foreground'
                  }`}>
                    {log.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* MODAL: ADD PRIORITY */}
      {showPriorityModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-160">
          <div className="bg-card border border-border rounded-xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-bold text-base flex items-center gap-2">
                <ListTodo className="h-5 w-5 text-primary" />
                <span>Add Daily Priority</span>
              </h3>
              <button onClick={() => setShowPriorityModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddPriority} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Priority Description</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. Record 3 voice memos for the content engine"
                  value={newPriorityText}
                  onChange={(e) => setNewPriorityText(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-xs focus:outline-none font-mono"
                />
              </div>

              <button 
                type="submit"
                disabled={submittingPriority || !newPriorityText}
                className="w-full bg-primary text-background font-bold text-xs py-2.5 rounded hover:bg-primary/90 transition-all flex items-center justify-center gap-1.5"
              >
                {submittingPriority ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                <span>Add & Score Priority</span>
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
