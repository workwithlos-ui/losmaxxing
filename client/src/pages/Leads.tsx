import React, { useState, useEffect } from 'react';
import { 
  Megaphone, 
  Plus, 
  Loader2, 
  Sparkles, 
  TrendingUp, 
  Users, 
  Target, 
  FileText, 
  Award, 
  ArrowRight, 
  Copy, 
  Check, 
  Mail, 
  Briefcase,
  AlertCircle,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { LeadMagnetAgent, LeadMagnet, Lead } from '../lib/remainingAgents';
import { ContentEngineAgent, ContentArtifact } from '../lib/contentEngine';

export default function Leads() {
  const [loading, setLoading] = useState(true);
  const [leadMagnets, setLeadMagnets] = useState<LeadMagnet[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [contentArtifacts, setContentArtifacts] = useState<ContentArtifact[]>([]);

  // Form states
  const [showMagnetModal, setShowMagnetModal] = useState(false);
  const [selectedArtifactId, setSelectedArtifactId] = useState('');
  const [magnetTitle, setMagnetTitle] = useState('');
  const [magnetType, setMagnetType] = useState<'checklist' | 'guide' | 'blueprint' | 'template'>('checklist');
  const [submittingMagnet, setSubmittingMagnet] = useState(false);

  // Capture Lead states
  const [showLeadModal, setShowMagnetLeadModal] = useState(false);
  const [targetMagnetId, setTargetMagnetId] = useState('');
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadCompany, setLeadCompany] = useState('');
  const [submittingLead, setSubmittingLead] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const magnets = await LeadMagnetAgent.getLeadMagnets();
      setLeadMagnets(magnets);

      const lds = await LeadMagnetAgent.getLeads();
      setLeads(lds);

      const artifacts = await ContentEngineAgent.getAllArtifacts();
      setContentArtifacts(artifacts.filter(a => a.status === 'approved' || a.status === 'published'));
    } catch (err) {
      console.error(err);
      toast.error('Failed to sync Lead Magnet Agent data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMagnet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedArtifactId || !magnetTitle) return;
    setSubmittingMagnet(true);
    try {
      await LeadMagnetAgent.generateLeadMagnet(selectedArtifactId, magnetTitle, magnetType);
      toast.success('Lead Magnet Proposal generated and registered in Supabase!');
      setShowMagnetModal(false);
      setMagnetTitle('');
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate Lead Magnet');
    } finally {
      setSubmittingMagnet(false);
    }
  };

  const handleCaptureLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetMagnetId || !leadName || !leadEmail) return;
    setSubmittingLead(true);
    try {
      await LeadMagnetAgent.captureLead(targetMagnetId, leadName, leadEmail, leadCompany);
      toast.success('Lead successfully captured and scored!');
      setShowMagnetLeadModal(false);
      setLeadName('');
      setLeadEmail('');
      setLeadCompany('');
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to register inbound lead');
    } finally {
      setSubmittingLead(false);
    }
  };

  // Helper to score color
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-primary bg-primary/10 border-primary/20';
    if (score >= 50) return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
    return 'text-muted-foreground bg-white/5 border-white/5';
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
          <h2 className="text-2xl font-bold tracking-tight">Lead Generation Agent</h2>
          <p className="text-sm text-muted-foreground">Monitor high-performing content, deploy lead magnets, and capture scored inbound interest.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setShowMagnetModal(true)}
            className="bg-primary hover:bg-primary/90 text-background text-xs font-bold px-4 py-2 rounded transition-all duration-160 flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>New Lead Magnet</span>
          </button>
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Active Lead Magnets & Form Simulator (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Content Performance Analysis Card */}
          <div className="bg-card border border-border rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-base">Content Performance Signals</h3>
            </div>
            <p className="text-xs text-muted-foreground font-mono leading-relaxed">
              The Lead Magnet Agent automatically scans your approved or published social posts to suggest premium opt-in assets based on engagement resonance.
            </p>

            <div className="space-y-3">
              {contentArtifacts.length > 0 ? (
                contentArtifacts.map(art => (
                  <div key={art.id} className="p-4 bg-white/2 border border-white/5 rounded-lg flex items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono bg-primary/10 text-primary px-1.5 py-0.5 rounded font-bold uppercase">
                          {art.platform}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">Quality Score: {art.quality_score}%</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-mono truncate max-w-md">"{art.draft_text}"</p>
                    </div>
                    <button 
                      onClick={() => {
                        setSelectedArtifactId(art.id);
                        setMagnetTitle(`Ultimate Blueprint: ${art.draft_text.split('\n')[0].replace(/[^\w\s]/g, '').slice(0, 35)}`);
                        setShowMagnetModal(true);
                      }}
                      className="shrink-0 bg-white/5 hover:bg-white/10 text-[10px] font-mono font-bold px-3 py-1.5 rounded transition-all flex items-center gap-1"
                    >
                      <span>Suggest Magnet</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 bg-white/2 border border-dashed border-white/5 rounded-lg text-xs text-muted-foreground font-mono">
                  No approved or published content artifacts found to scan.
                </div>
              )}
            </div>
          </div>

          {/* Deployed Lead Magnets */}
          <div className="bg-card border border-border rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Target className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-base">Deployed Lead Magnets</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {leadMagnets.length > 0 ? (
                leadMagnets.map(magnet => (
                  <div key={magnet.id} className="p-4 bg-white/2 border border-white/5 rounded-lg flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-mono bg-primary/10 text-primary px-1.5 py-0.5 rounded uppercase font-bold">
                          {magnet.lead_magnet_type}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">Active</span>
                      </div>
                      <h4 className="font-bold text-sm leading-tight text-foreground">{magnet.title}</h4>
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{magnet.description}</p>
                    </div>
                    
                    <button 
                      onClick={() => {
                        setTargetMagnetId(magnet.id);
                        setShowMagnetLeadModal(true);
                      }}
                      className="w-full bg-primary text-background font-bold text-[10px] font-mono py-2 rounded hover:bg-primary/90 transition-all flex items-center justify-center gap-1"
                    >
                      <span>Simulate Landing Opt-in</span>
                    </button>
                  </div>
                ))
              ) : (
                <div className="col-span-2 text-center py-10 bg-white/2 border border-dashed border-white/5 rounded-lg text-xs text-muted-foreground font-mono">
                  No deployed lead magnets found. Click "New Lead Magnet" to propose one.
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Column: Inbound Leads Pipeline (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          <div className="bg-card border border-border rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Users className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-base">Inbound Lead Pipeline</h3>
            </div>
            <p className="text-xs text-muted-foreground font-mono leading-relaxed">
              Leads are automatically qualified, scored, and routed for outreach. Scores &gt;= 80 trigger instant follow-up copy drafting.
            </p>

            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
              {leads.length > 0 ? (
                leads.map(lead => (
                  <div key={lead.id} className="p-4 bg-white/2 border border-white/5 rounded-lg space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <h4 className="font-bold text-sm text-foreground">{lead.name}</h4>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Mail className="h-3 w-3" />
                          <span>{lead.email}</span>
                        </div>
                        {lead.company && (
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Briefcase className="h-3 w-3" />
                            <span>{lead.company}</span>
                          </div>
                        )}
                      </div>

                      <div className={`text-xs font-bold font-mono px-2.5 py-1 rounded-full border ${getScoreColor(lead.score)}`}>
                        Score: {lead.score}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono border-t border-white/5 pt-2.5 text-muted-foreground">
                      <span>Source: {(lead as any).lead_magnets?.title || 'Direct Form'}</span>
                      <span className="uppercase font-bold text-primary">{lead.status}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 bg-white/2 border border-dashed border-white/5 rounded-lg text-xs text-muted-foreground font-mono">
                  Awaiting your first simulated landing page opt-in.
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

      {/* MODAL 1: PROPOSE LEAD MAGNET */}
      {showMagnetModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-160">
          <div className="bg-card border border-border rounded-xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                <span>Propose Lead Magnet</span>
              </h3>
              <button onClick={() => setShowMagnetModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMagnet} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Select Source Content</label>
                <select 
                  required
                  value={selectedArtifactId}
                  onChange={(e) => setSelectedArtifactId(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 rounded p-2.5 text-xs focus:outline-none focus:border-primary/30 text-foreground font-mono"
                >
                  <option value="" className="bg-background text-muted-foreground">-- Choose Source --</option>
                  {contentArtifacts.map(art => (
                    <option key={art.id} value={art.id} className="bg-background text-foreground">
                      [{art.platform.toUpperCase()}] {art.draft_text.slice(0, 45)}...
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Lead Magnet Title</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. 90-Day Event Sourced Architecture Blueprint"
                  value={magnetTitle}
                  onChange={(e) => setMagnetTitle(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-xs focus:outline-none font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Asset Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['checklist', 'guide', 'blueprint', 'template'] as const).map(type => (
                    <button 
                      key={type}
                      type="button"
                      onClick={() => setMagnetType(type)}
                      className={`py-1.5 rounded text-[10px] font-mono font-bold uppercase border transition-all ${
                        magnetType === type 
                          ? 'bg-primary/10 text-primary border-primary/30' 
                          : 'bg-white/2 border-white/5 text-muted-foreground'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <button 
                type="submit"
                disabled={submittingMagnet || !selectedArtifactId || !magnetTitle}
                className="w-full bg-primary text-background font-bold text-xs py-2.5 rounded hover:bg-primary/90 transition-all flex items-center justify-center gap-1.5"
              >
                {submittingMagnet ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span>Propose Premium Asset</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: SIMULATE LANDING PAGE OPT-IN */}
      {showLeadModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-160">
          <div className="bg-card border border-border rounded-xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <span>Simulate Landing Page Opt-in</span>
              </h3>
              <button onClick={() => setShowMagnetLeadModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCaptureLead} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Select Target Lead Magnet</label>
                <select 
                  required
                  value={targetMagnetId}
                  onChange={(e) => setTargetMagnetId(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 rounded p-2.5 text-xs focus:outline-none focus:border-primary/30 text-foreground font-mono"
                >
                  <option value="" className="bg-background text-muted-foreground">-- Choose Magnet --</option>
                  {leadMagnets.map(mag => (
                    <option key={mag.id} value={mag.id} className="bg-background text-foreground">
                      {mag.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Full Name</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-xs focus:outline-none font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Email Address</label>
                <input 
                  type="email"
                  required
                  placeholder="e.g. john@agencycorp.com"
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-xs focus:outline-none font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Company Name (Optional)</label>
                <input 
                  type="text"
                  placeholder="e.g. Alpha Systems Inc"
                  value={leadCompany}
                  onChange={(e) => setLeadCompany(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-xs focus:outline-none font-mono"
                />
              </div>

              <button 
                type="submit"
                disabled={submittingLead || !targetMagnetId || !leadName || !leadEmail}
                className="w-full bg-primary text-background font-bold text-xs py-2.5 rounded hover:bg-primary/90 transition-all flex items-center justify-center gap-1.5"
              >
                {submittingLead ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                <span>Simulate Inbound Conversion</span>
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
