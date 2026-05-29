import React, { useState } from 'react';
import { X, Sparkles, Loader2, FileText, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { EveningPlannerAgent } from '../lib/eveningPlanner';

interface EveningPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPlanGenerated: () => void;
}

export default function EveningPlanModal({ isOpen, onClose, onPlanGenerated }: EveningPlanModalProps) {
  const [rawInput, setRawInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawInput.trim()) return;

    setSubmitting(true);
    try {
      // Plan for tomorrow
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = tomorrow.toISOString().split('T')[0];

      await EveningPlannerAgent.generatePlan(rawInput, tomorrowStr);
      toast.success('Tomorrow\'s plan generated successfully! Check your Morning Brief tomorrow morning.');
      setRawInput('');
      onPlanGenerated();
      onClose();
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate tomorrow\'s plan');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-160">
      <div className="bg-card border border-border rounded-xl p-6 max-w-lg w-full space-y-4">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <h3 className="font-bold text-base">Plan Tomorrow (Evening Protocol)</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <p className="text-xs text-muted-foreground font-mono leading-relaxed">
          Brain dump everything that needs to happen tomorrow. Be messy, dump raw ideas, business priorities, or personal commitments. The Agent Kernel will structure it into 3 core priorities, map active agent support, schedule time blocks, and define fallback paths.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Brain Dump Input</label>
            <textarea 
              rows={6}
              required
              placeholder="e.g. need to record content about the new AI receptionist win, follow up on the unpaid invoice for Alex Rivera, stay sober and complete day 2 of streak, clean my inbox."
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded p-3 text-xs focus:outline-none font-mono leading-relaxed"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button 
              type="button" 
              onClick={onClose}
              className="bg-white/5 hover:bg-white/10 text-xs font-bold px-4 py-2 rounded border border-border transition-all"
            >
              Cancel
            </button>
            <button 
              type="submit"
              disabled={submitting || !rawInput.trim()}
              className="bg-primary text-background font-bold text-xs px-5 py-2 rounded hover:bg-primary/90 transition-all flex items-center gap-1.5"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              <span>Synthesize Plan</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
