import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  Plus, 
  Loader2, 
  Briefcase, 
  TrendingUp, 
  FileText, 
  Mail, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Sparkles,
  X,
  Copy,
  Check
} from 'lucide-react';
import { toast } from 'sonner';
import { BusinessOperatorAgent, Invoice, Opportunity } from '../lib/remainingAgents';

export default function Business() {
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);

  // Form states
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [invoiceStatus, setInvoiceStatus] = useState<'draft' | 'sent' | 'paid' | 'overdue'>('sent');
  const [submittingInvoice, setSubmittingInvoice] = useState(false);

  const [showOppModal, setShowOppModal] = useState(false);
  const [oppClientName, setOppClientName] = useState('');
  const [oppValue, setOppValue] = useState('');
  const [oppStage, setOppStage] = useState<'lead' | 'proposal' | 'negotiation' | 'won' | 'lost'>('lead');
  const [oppNotes, setOppNotes] = useState('');
  const [submittingOpp, setSubmittingOpp] = useState(false);

  const [copiedInvoiceId, setCopiedInvoiceId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const invs = await BusinessOperatorAgent.getInvoices();
      setInvoices(invs);

      const opps = await BusinessOperatorAgent.getOpportunities();
      setOpportunities(opps);
    } catch (err) {
      console.error(err);
      toast.error('Failed to sync Business Operator Agent data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !clientEmail || !amount || !dueDate) return;
    setSubmittingInvoice(true);
    try {
      await BusinessOperatorAgent.syncInvoice(clientName, clientEmail, parseFloat(amount), dueDate, invoiceStatus);
      toast.success('Stripe Invoice synced successfully!');
      setShowInvoiceModal(false);
      setClientName('');
      setClientEmail('');
      setAmount('');
      setDueDate('');
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to sync Stripe invoice');
    } finally {
      setSubmittingInvoice(false);
    }
  };

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppClientName || !oppValue) return;
    setSubmittingOpp(true);
    try {
      await BusinessOperatorAgent.addOpportunity(oppClientName, parseFloat(oppValue), oppStage, oppNotes);
      toast.success('CRM Opportunity registered successfully!');
      setShowOppModal(false);
      setOppClientName('');
      setOppValue('');
      setOppNotes('');
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to register opportunity');
    } finally {
      setSubmittingOpp(false);
    }
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedInvoiceId(id);
    toast.success('Follow-up email copy copied to clipboard!');
    setTimeout(() => setCopiedInvoiceId(null), 2000);
  };

  // Helper for invoice badge
  const getInvoiceStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <span className="flex items-center gap-1 text-[9px] font-mono bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full font-bold uppercase"><CheckCircle2 className="h-3 w-3" /> Paid</span>;
      case 'overdue':
        return <span className="flex items-center gap-1 text-[9px] font-mono bg-rose-500/10 text-rose-400 px-2 py-0.5 rounded-full font-bold uppercase"><AlertCircle className="h-3 w-3 animate-pulse" /> Overdue</span>;
      case 'sent':
        return <span className="flex items-center gap-1 text-[9px] font-mono bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full font-bold uppercase"><Clock className="h-3 w-3" /> Sent</span>;
      default:
        return <span className="flex items-center gap-1 text-[9px] font-mono bg-white/5 text-muted-foreground px-2 py-0.5 rounded-full font-bold uppercase">Draft</span>;
    }
  };

  // Helper for pipeline value
  const getTotalPipelineValue = () => {
    return opportunities
      .filter(o => o.stage !== 'lost')
      .reduce((sum, o) => sum + Number(o.value), 0);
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
          <h2 className="text-2xl font-bold tracking-tight">Business Operator Agent</h2>
          <p className="text-sm text-muted-foreground">Monitor Stripe billing, track invoice collections, and manage high-value pipeline opportunities.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setShowOppModal(true)}
            className="bg-white/5 hover:bg-white/10 text-xs font-bold px-4 py-2 rounded border border-border transition-all flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>New Opportunity</span>
          </button>
          <button 
            onClick={() => setShowInvoiceModal(true)}
            className="bg-primary hover:bg-primary/90 text-background text-xs font-bold px-4 py-2 rounded transition-all duration-160 flex items-center gap-1.5"
          >
            <DollarSign className="h-4 w-4" />
            <span>Sync Stripe Invoice</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card border border-border p-5 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest block">Total Pipeline</span>
            <span className="text-2xl font-bold tracking-tight">${getTotalPipelineValue().toLocaleString()}</span>
          </div>
          <div className="p-3 bg-primary/10 rounded-lg text-primary">
            <Briefcase className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-card border border-border p-5 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest block">Overdue Collections</span>
            <span className="text-2xl font-bold tracking-tight text-rose-400">
              ${invoices.filter(i => i.status === 'overdue').reduce((sum, i) => sum + Number(i.amount), 0).toLocaleString()}
            </span>
          </div>
          <div className="p-3 bg-rose-500/10 rounded-lg text-rose-400">
            <AlertCircle className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-card border border-border p-5 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest block">Settled Receivables</span>
            <span className="text-2xl font-bold tracking-tight text-emerald-400">
              ${invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + Number(i.amount), 0).toLocaleString()}
            </span>
          </div>
          <div className="p-3 bg-emerald-500/10 rounded-lg text-emerald-400">
            <CheckCircle2 className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Main Grid split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Stripe Invoices (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-card border border-border rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <DollarSign className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-base">Stripe Invoice Registry</h3>
            </div>

            <div className="space-y-3">
              {invoices.length > 0 ? (
                invoices.map(invoice => (
                  <div key={invoice.id} className="p-4 bg-white/2 border border-white/5 rounded-lg space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-foreground">{invoice.client_name}</h4>
                          <span className="text-[10px] font-mono text-muted-foreground">({invoice.client_email})</span>
                        </div>
                        <p className="text-xs text-muted-foreground font-mono">
                          Due Date: {invoice.due_date} | Amount: <span className="text-foreground font-bold">${Number(invoice.amount).toLocaleString()}</span>
                        </p>
                      </div>
                      <div>
                        {getInvoiceStatusBadge(invoice.status)}
                      </div>
                    </div>

                    {/* Follow up copy block if overdue */}
                    {invoice.status === 'overdue' && invoice.follow_up_draft && (
                      <div className="p-3 bg-rose-500/5 border border-rose-500/10 rounded space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-mono text-rose-400 flex items-center gap-1">
                            <Sparkles className="h-3 w-3 animate-pulse" />
                            <span>Payment Follow-up Draft</span>
                          </span>
                          <button 
                            onClick={() => handleCopyText(invoice.id, invoice.follow_up_draft!)}
                            className="p-1 bg-white/5 hover:bg-white/10 rounded transition-all text-muted-foreground hover:text-foreground"
                          >
                            {copiedInvoiceId === invoice.id ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                        <p className="text-[10px] font-mono text-muted-foreground whitespace-pre-line leading-relaxed">
                          {invoice.follow_up_draft}
                        </p>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-12 bg-white/2 border border-dashed border-white/5 rounded-lg text-xs text-muted-foreground font-mono">
                  No invoice records found. Use "Sync Stripe Invoice" to simulate a billing cycle.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: CRM Opportunities (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-card border border-border rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Briefcase className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-base">Pipeline CRM</h3>
            </div>

            <div className="space-y-3">
              {opportunities.length > 0 ? (
                opportunities.map(opp => (
                  <div key={opp.id} className="p-4 bg-white/2 border border-white/5 rounded-lg flex items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <h4 className="font-bold text-sm text-foreground truncate">{opp.client_name}</h4>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                        <span className="font-bold text-primary">${Number(opp.value).toLocaleString()}</span>
                        <span>•</span>
                        <span className="uppercase text-[10px]">{opp.stage}</span>
                      </div>
                    </div>

                    <div className="shrink-0 text-[10px] font-mono font-bold bg-primary/10 text-primary px-2.5 py-1 rounded border border-primary/20 uppercase">
                      {opp.status}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 bg-white/2 border border-dashed border-white/5 rounded-lg text-xs text-muted-foreground font-mono">
                  No active sales opportunities registered.
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* MODAL 1: SYNC STRIPE INVOICE */}
      {showInvoiceModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-160">
          <div className="bg-card border border-border rounded-xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-bold text-base flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-primary" />
                <span>Sync Stripe Invoice</span>
              </h3>
              <button onClick={() => setShowInvoiceModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Client Name</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. Alex Rivera"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-xs focus:outline-none font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Client Email</label>
                <input 
                  type="email"
                  required
                  placeholder="e.g. alex@riveramedia.co"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-xs focus:outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Amount ($)</label>
                  <input 
                    type="number"
                    required
                    placeholder="e.g. 15000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-xs focus:outline-none font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Due Date</label>
                  <input 
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-xs focus:outline-none font-mono text-foreground"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Billing Status</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['draft', 'sent', 'paid', 'overdue'] as const).map(status => (
                    <button 
                      key={status}
                      type="button"
                      onClick={() => setInvoiceStatus(status)}
                      className={`py-1.5 rounded text-[10px] font-mono font-bold uppercase border transition-all ${
                        invoiceStatus === status 
                          ? 'bg-primary/10 text-primary border-primary/30' 
                          : 'bg-white/2 border-white/5 text-muted-foreground'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <button 
                type="submit"
                disabled={submittingInvoice || !clientName || !clientEmail || !amount || !dueDate}
                className="w-full bg-primary text-background font-bold text-xs py-2.5 rounded hover:bg-primary/90 transition-all flex items-center justify-center gap-1.5"
              >
                {submittingInvoice ? <Loader2 className="h-4 w-4 animate-spin" /> : <DollarSign className="h-4 w-4" />}
                <span>Sync Stripe Billing Ledger</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CRM OPPORTUNITY */}
      {showOppModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-160">
          <div className="bg-card border border-border rounded-xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-primary" />
                <span>New CRM Opportunity</span>
              </h3>
              <button onClick={() => setShowOppModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOpportunity} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Opportunity / Account Name</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. Apex Tech Group"
                  value={oppClientName}
                  onChange={(e) => setOppClientName(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-xs focus:outline-none font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Estimated Value ($)</label>
                <input 
                  type="number"
                  required
                  placeholder="e.g. 50000"
                  value={oppValue}
                  onChange={(e) => setOppValue(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-xs focus:outline-none font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Pipeline Stage</label>
                <div className="grid grid-cols-5 gap-1.5">
                  {(['lead', 'proposal', 'negotiation', 'won', 'lost'] as const).map(stage => (
                    <button 
                      key={stage}
                      type="button"
                      onClick={() => setOppStage(stage)}
                      className={`py-1.5 rounded text-[8px] font-mono font-bold uppercase border transition-all ${
                        oppStage === stage 
                          ? 'bg-primary/10 text-primary border-primary/30' 
                          : 'bg-white/2 border-white/5 text-muted-foreground'
                      }`}
                    >
                      {stage}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Strategic Notes</label>
                <textarea 
                  rows={3}
                  placeholder="Enter custom requirements, tech stack details, or client pain points."
                  value={oppNotes}
                  onChange={(e) => setOppNotes(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded p-2.5 text-xs focus:outline-none font-mono"
                />
              </div>

              <button 
                type="submit"
                disabled={submittingOpp || !oppClientName || !oppValue}
                className="w-full bg-primary text-background font-bold text-xs py-2.5 rounded hover:bg-primary/90 transition-all flex items-center justify-center gap-1.5"
              >
                {submittingOpp ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                <span>Register Pipeline Asset</span>
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
