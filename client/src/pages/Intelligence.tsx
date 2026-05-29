import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Loader2, 
  TrendingUp, 
  Target, 
  AlertTriangle, 
  Plus, 
  X, 
  Link2, 
  BookOpen, 
  ExternalLink,
  Zap,
  Globe,
  Award
} from 'lucide-react';
import { toast } from 'sonner';
import { IntelligenceAgent, IntelligenceBrief, CompetitorSource } from '../lib/remainingAgents';

export default function Intelligence() {
  const [loading, setLoading] = useState(true);
  const [briefs, setBriefs] = useState<IntelligenceBrief[]>([]);
  const [competitors, setCompetitors] = useState<CompetitorSource[]>([]);
  const [selectedBrief, setSelectedBrief] = useState<IntelligenceBrief | null>(null);

  // Form states
  const [showCompetitorModal, setShowCompetitorModal] = useState(false);
  const [compName, setCompName] = useState('');
  const [compUrl, setCompUrl] = useState('');
  const [compPlatform, setCompPlatform] = useState<'linkedin' | 'twitter' | 'youtube' | 'newsletter'>('linkedin');
  const [compNotes, setCompNotes] = useState('');
  const [submittingCompetitor, setSubmittingCompetitor] = useState(false);

  // Scanning state
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const bfs = await IntelligenceAgent.getBriefs();
      setBriefs(bfs);

      const comps = await IntelligenceAgent.getCompetitors();
      setCompetitors(comps);

      if (bfs.length > 0 && !selectedBrief) {
        setSelectedBrief(bfs[0]);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to sync Intelligence Agent data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCompetitor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!compName || !compUrl) return;
    setSubmittingCompetitor(true);
    try {
      await IntelligenceAgent.addCompetitor(compName, compUrl, compPlatform, compNotes);
      toast.success('Competitor registered successfully!');
      setShowCompetitorModal(false);
      setCompName('');
      setCompUrl('');
      setCompNotes('');
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to register competitor');
    } finally {
      setSubmittingCompetitor(false);
    }
  };

  const handleRunScan = async () => {
    setScanning(true);
    try {
      const newBrief = await IntelligenceAgent.runScan(`Market Intelligence Scan: B2B Systems Architecture`);
      toast.success('Market Intelligence scan completed successfully!');
      setSelectedBrief(newBrief);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error('Scan failed');
    } finally {
      setScanning(false);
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
          <h2 className="text-2xl font-bold tracking-tight">Intelligence Agent</h2>
          <p className="text-sm text-muted-foreground">Scan competitor positionings, identify market gaps, and propose differentiated content angles.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setShowCompetitorModal(true)}
            className="bg-white/5 hover:bg-white/10 text-xs font-bold px-4 py-2 rounded border border-border transition-all flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>Add Competitor</span>
          </button>
          <button 
            onClick={handleRunScan}
            disabled={scanning}
            className="bg-primary hover:bg-primary/90 text-background text-xs font-bold px-4 py-2 rounded transition-all duration-160 flex items-center gap-1.5"
          >
            {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
            <span>Run Market Scan</span>
          </button>
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Historical Scans List (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          <h3 className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-2">Historical Scans</h3>
          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
            {briefs.length > 0 ? (
              briefs.map(brief => (
                <div 
                  key={brief.id}
                  onClick={() => setSelectedBrief(brief)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all duration-160 ${
                    selectedBrief?.id === brief.id 
                      ? 'bg-primary/5 border-primary/30 shadow-[0_0_15px_rgba(212,255,0,0.05)]' 
                      : 'bg-card border-border hover:border-white/10'
                  }`}
                >
                  <h4 className="font-semibold text-sm text-foreground line-clamp-1 mb-2">{brief.title}</h4>
                  <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                    <span>Scan Date: {brief.scan_date}</span>
                    <span className="text-primary font-bold">Processed</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-10 bg-white/2 border border-dashed border-white/5 rounded-lg text-xs text-muted-foreground font-mono">
                No scans executed yet. Click "Run Market Scan" to trigger the intelligence loop.
              </div>
            )}
          </div>

          {/* Competitor Sources List */}
          <div className="bg-card border border-border rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Monitored Competitors</h4>
            <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1 font-mono text-xs">
              {competitors.length > 0 ? (
                competitors.map(comp => (
                  <div key={comp.id} className="p-2.5 bg-white/2 border border-white/5 rounded flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <span className="font-bold text-foreground block truncate max-w-[150px]">{comp.name}</span>
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{comp.platform}</span>
                    </div>
                    <a 
                      href={comp.url} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="p-1 hover:bg-white/5 rounded text-primary transition-all"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ))
              ) : (
                <p className="text-[10px] text-muted-foreground italic text-center py-4">No competitors registered yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Scan Analysis Details (8 Cols) */}
        <div className="lg:col-span-8 space-y-6">
          {selectedBrief ? (
            <div className="space-y-6">
              
              {/* Selected Scan Trend Analysis */}
              <div className="bg-card border border-border p-6 rounded-xl space-y-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5">
                  <Globe className="h-16 w-16 text-primary" />
                </div>
                <span className="text-[10px] font-mono bg-primary/10 text-primary px-2.5 py-0.5 rounded-full uppercase tracking-widest font-bold">
                  Trend & Positioning Analysis
                </span>
                <h3 className="text-lg font-bold tracking-tight text-foreground">{selectedBrief.title}</h3>
                
                <p className="text-xs text-muted-foreground font-mono leading-relaxed whitespace-pre-line bg-black/20 p-4 rounded-lg border border-white/2">
                  {selectedBrief.trend_analysis}
                </p>
              </div>

              {/* Gaps & Angles Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Competitor Gaps */}
                <div className="bg-card border border-border p-6 rounded-xl space-y-4">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4.5 w-4.5 text-amber-400" />
                    <h4 className="font-bold text-sm text-foreground">Identified Competitor Gaps</h4>
                  </div>
                  <ul className="space-y-3 font-mono text-xs text-muted-foreground">
                    {selectedBrief.competitor_gaps.map((gap, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-amber-400 shrink-0">⚠️</span>
                        <span>{gap}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Proposed Content Angles */}
                <div className="bg-card border border-border p-6 rounded-xl space-y-4">
                  <div className="flex items-center gap-2">
                    <Award className="h-4.5 w-4.5 text-primary" />
                    <h4 className="font-bold text-sm text-foreground">Proposed Positioning Angles</h4>
                  </div>
                  <ul className="space-y-3 font-mono text-xs text-muted-foreground">
                    {selectedBrief.proposed_angles.map((angle, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-primary shrink-0">👉</span>
                        <span>{angle}</span>
                      </li>
                    ))}
                  </ul>
                </div>

              </div>

            </div>
          ) : (
            <div className="text-center py-20 bg-card border border-border rounded-xl space-y-4">
              <Sparkles className="h-8 w-8 text-primary/40 mx-auto animate-pulse" />
              <p className="text-sm font-medium">No scan selected</p>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                Choose a market intelligence scan from the left panel to review competitor gaps and proposed angles.
              </p>
            </div>
          )}
        </div>

      </div>

      {/* MODAL: ADD COMPETITOR */}
      {showCompetitorModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-160">
          <div className="bg-card border border-border rounded-xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Link2 className="h-5 w-5 text-primary" />
                <span>Add Competitor Source</span>
              </h3>
              <button onClick={() => setShowCompetitorModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddCompetitor} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Competitor / Company Name</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. AI Integration Corp"
                  value={compName}
                  onChange={(e) => setCompName(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-xs focus:outline-none font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Platform URL</label>
                <input 
                  type="url"
                  required
                  placeholder="https://linkedin.com/in/competitor"
                  value={compUrl}
                  onChange={(e) => setCompUrl(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded px-3 py-2 text-xs focus:outline-none font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Platform</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['linkedin', 'twitter', 'youtube', 'newsletter'] as const).map(platform => (
                    <button 
                      key={platform}
                      type="button"
                      onClick={() => setCompPlatform(platform)}
                      className={`py-1.5 rounded text-[10px] font-mono font-bold uppercase border transition-all ${
                        compPlatform === platform 
                          ? 'bg-primary/10 text-primary border-primary/30' 
                          : 'bg-white/2 border-white/5 text-muted-foreground'
                      }`}
                    >
                      {platform}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Notes / Positioning</label>
                <textarea 
                  rows={3}
                  placeholder="What is their core thesis? (e.g. sells high-volume lead-gen wrappers)"
                  value={compNotes}
                  onChange={(e) => setCompNotes(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded p-2.5 text-xs focus:outline-none font-mono"
                />
              </div>

              <button 
                type="submit"
                disabled={submittingCompetitor || !compName || !compUrl}
                className="w-full bg-primary text-background font-bold text-xs py-2.5 rounded hover:bg-primary/90 transition-all flex items-center justify-center gap-1.5"
              >
                {submittingCompetitor ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                <span>Register Competitor Source</span>
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
