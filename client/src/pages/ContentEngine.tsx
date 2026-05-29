import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Mic, 
  Square, 
  Send, 
  Check, 
  X, 
  Calendar as CalendarIcon, 
  FileText, 
  Plus, 
  Loader2, 
  Copy, 
  Twitter, 
  Linkedin, 
  Instagram, 
  TrendingUp, 
  Edit3, 
  Trash2, 
  AlertTriangle,
  Award,
  Flame,
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import { toast } from 'sonner';
import { ContentEngineAgent, RawInput, IdeaCard, ContentArtifact } from '../lib/contentEngine';

export default function ContentEngine() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'capture' | 'ideas' | 'calendar'>('capture');
  
  // Data State
  const [rawInputs, setRawInputs] = useState<RawInput[]>([]);
  const [ideas, setIdeas] = useState<IdeaCard[]>([]);
  const [artifacts, setArtifacts] = useState<ContentArtifact[]>([]);
  const [selectedIdea, setSelectedIdea] = useState<IdeaCard | null>(null);
  const [selectedIdeaArtifacts, setSelectedIdeaArtifacts] = useState<ContentArtifact[]>([]);

  // Text Capture State
  const [textInput, setTextInput] = useState('');
  const [capturingText, setCapturingText] = useState(false);

  // Audio Capture State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [processingVoice, setProcessingVoice] = useState(false);
  
  // Draft Editing State
  const [editingArtifactId, setEditingArtifactId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  // Audio Recorder Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadAllContentData();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const loadAllContentData = async () => {
    setLoading(true);
    try {
      const inputs = await ContentEngineAgent.getRawInputs();
      setRawInputs(inputs);

      const ideaCards = await ContentEngineAgent.getIdeaCards();
      setIdeas(ideaCards);

      const allArts = await ContentEngineAgent.getAllArtifacts();
      setArtifacts(allArts);

      if (ideaCards.length > 0 && !selectedIdea) {
        setSelectedIdea(ideaCards[0]);
        const arts = await ContentEngineAgent.getArtifactsForIdea(ideaCards[0].id);
        setSelectedIdeaArtifacts(arts);
      } else if (selectedIdea) {
        const arts = await ContentEngineAgent.getArtifactsForIdea(selectedIdea.id);
        setSelectedIdeaArtifacts(arts);
      }
    } catch (err) {
      console.error('Error loading content data:', err);
      toast.error('Failed to sync content engine state');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectIdea = async (idea: IdeaCard) => {
    setSelectedIdea(idea);
    try {
      const arts = await ContentEngineAgent.getArtifactsForIdea(idea.id);
      setSelectedIdeaArtifacts(arts);
    } catch (err) {
      toast.error('Failed to load drafts for this idea');
    }
  };

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    setCapturingText(true);
    try {
      await ContentEngineAgent.captureTextInput(textInput);
      toast.success('Rough input captured. Content Engine has extracted an Idea Card and platform drafts!');
      setTextInput('');
      await loadAllContentData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to process text input');
    } finally {
      setCapturingText(false);
    }
  };

  // Voice Recording Handlers
  const startRecording = async () => {
    audioChunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        setProcessingVoice(true);
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        
        // Convert blob to base64 for processing
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = reader.result as string;
          try {
            await ContentEngineAgent.processVoiceMemo(base64Audio);
            toast.success('Voice memo transcribed and processed successfully!');
            await loadAllContentData();
          } catch (err) {
            console.error(err);
            toast.error('Failed to process voice memo');
          } finally {
            setProcessingVoice(false);
          }
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);
      
      timerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);

    } catch (err) {
      console.error(err);
      toast.error('Microphone access denied or unavailable');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      // Stop all tracks to release mic
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Copy to Clipboard
  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Draft copied to clipboard!');
  };

  // Approve / Reject
  const handleUpdateStatus = async (id: string, status: 'draft' | 'approved' | 'published') => {
    try {
      await ContentEngineAgent.updateArtifactStatus(id, status);
      toast.success(`Draft marked as ${status}`);
      await loadAllContentData();
    } catch (err) {
      toast.error('Failed to update draft status');
    }
  };

  // Edit Drafts
  const startEditing = (artifact: ContentArtifact) => {
    setEditingArtifactId(artifact.id);
    setEditText(artifact.draft_text);
  };

  const saveEdit = async (id: string) => {
    try {
      await ContentEngineAgent.editArtifactText(id, editText);
      toast.success('Draft updated successfully');
      setEditingArtifactId(null);
      await loadAllContentData();
    } catch (err) {
      toast.error('Failed to update draft');
    }
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'linkedin':
        return <Linkedin className="h-4 w-4 text-[#0A66C2]" />;
      case 'twitter_tweet':
      case 'twitter_thread':
        return <Twitter className="h-4 w-4 text-white" />;
      case 'instagram':
        return <Instagram className="h-4 w-4 text-[#E1306C]" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getPlatformLabel = (platform: string) => {
    switch (platform) {
      case 'linkedin': return 'LinkedIn';
      case 'twitter_tweet': return 'X Post';
      case 'twitter_thread': return 'X Thread';
      case 'instagram': return 'Instagram';
      default: return platform;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Sub-header Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Content Engine Agent</h2>
          <p className="text-sm text-muted-foreground">Capture raw voice and ideas, extract concepts, and generate platform-optimized drafts.</p>
        </div>
        <div className="flex bg-white/2 border border-border p-1 rounded-lg self-start">
          <button 
            onClick={() => setActiveTab('capture')}
            className={`px-4 py-1.5 rounded-md text-xs font-medium transition-all duration-160 ${
              activeTab === 'capture' ? 'bg-white/5 text-primary' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Capture Input
          </button>
          <button 
            onClick={() => setActiveTab('ideas')}
            className={`px-4 py-1.5 rounded-md text-xs font-medium transition-all duration-160 ${
              activeTab === 'ideas' ? 'bg-white/5 text-primary' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Idea Workspace
          </button>
          <button 
            onClick={() => setActiveTab('calendar')}
            className={`px-4 py-1.5 rounded-md text-xs font-medium transition-all duration-160 ${
              activeTab === 'calendar' ? 'bg-white/5 text-primary' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Content Calendar
          </button>
        </div>
      </div>

      {/* 1. CAPTURE INPUT TAB */}
      {activeTab === 'capture' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Voice & Text Input */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Voice Capture Card */}
            <div className="bg-card border border-border rounded-xl p-6 space-y-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5">
                <Mic className="h-20 w-24 text-primary" />
              </div>
              <div className="flex items-center gap-2.5">
                <Mic className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-base">Voice Memo Input</h3>
              </div>
              <p className="text-xs text-muted-foreground font-mono leading-relaxed">
                Speak your thoughts, raw client wins, or observations. The Content Engine transcribes via Whisper and auto-generates platform drafts.
              </p>

              <div className="flex flex-col items-center justify-center py-10 bg-black/20 border border-white/5 rounded-lg space-y-4">
                {isRecording ? (
                  <div className="flex flex-col items-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-red-500/20 border border-red-500 flex items-center justify-center animate-pulse">
                      <Square className="h-6 w-6 text-red-500 fill-red-500" onClick={stopRecording} />
                    </div>
                    <span className="text-sm font-mono text-red-400">{formatDuration(recordingDuration)} Recording...</span>
                  </div>
                ) : processingVoice ? (
                  <div className="flex flex-col items-center space-y-4">
                    <Loader2 className="h-10 w-10 animate-spin text-primary" />
                    <span className="text-xs font-mono text-primary uppercase tracking-widest">Whisper Transcribing...</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center space-y-4">
                    <div 
                      onClick={startRecording}
                      className="w-16 h-16 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center hover:bg-primary/20 hover:border-primary/50 transition-all cursor-pointer group"
                    >
                      <Mic className="h-6 w-6 text-primary group-hover:scale-110 transition-transform" />
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">Click to start voice capture</span>
                  </div>
                )}
              </div>
            </div>

            {/* Text Capture Card */}
            <div className="bg-card border border-border rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <FileText className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-base">Paste Raw Text</h3>
              </div>
              <form onSubmit={handleTextSubmit} className="space-y-4">
                <textarea 
                  rows={6}
                  required
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Paste rough notes, transcript fragments, thoughts, or client success metrics..."
                  className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded p-4 text-sm focus:outline-none transition-all font-mono leading-relaxed"
                />
                <button 
                  type="submit"
                  disabled={capturingText || !textInput.trim()}
                  className="bg-primary hover:bg-primary/90 text-background text-xs font-bold px-6 py-2.5 rounded transition-all duration-160 active:scale-95 disabled:opacity-50 flex items-center gap-1.5 ml-auto"
                >
                  {capturingText ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  <span>Process Notes</span>
                </button>
              </form>
            </div>

          </div>

          {/* Right Column: Capture History Feed */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-card border border-border rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <TrendingUp className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-base">Raw Capture History</h3>
              </div>
              
              <div className="space-y-3 max-h-[450px] overflow-y-auto pr-2 font-mono text-xs">
                {rawInputs.length > 0 ? (
                  rawInputs.map(input => (
                    <div key={input.id} className="p-4 bg-white/2 border border-white/5 rounded space-y-2">
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                        <span className="uppercase tracking-widest text-primary font-bold">{input.input_type} Input</span>
                        <span>{new Date(input.created_at).toLocaleDateString()}</span>
                      </div>
                      <p className="text-muted-foreground leading-relaxed truncate-3-lines">
                        "{input.content}"
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 bg-white/2 border border-dashed border-white/5 rounded-lg text-muted-foreground">
                    Awaiting your first raw voice or text capture.
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* 2. IDEA WORKSPACE TAB */}
      {activeTab === 'ideas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Idea Cards List (4 Cols) */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-2">Extracted Idea Cards</h3>
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
              {ideas.length > 0 ? (
                ideas.map(idea => (
                  <div 
                    key={idea.id}
                    onClick={() => handleSelectIdea(idea)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all duration-160 ${
                      selectedIdea?.id === idea.id 
                        ? 'bg-primary/5 border-primary/30 shadow-[0_0_15px_rgba(212,255,0,0.05)]' 
                        : 'bg-card border-border hover:border-white/10'
                    }`}
                  >
                    <h4 className="font-semibold text-sm text-foreground line-clamp-2 mb-2">{idea.thesis}</h4>
                    <p className="text-xs text-muted-foreground line-clamp-1 mb-3">Angle: {idea.angle}</p>
                    <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                      <span>Audience: {idea.audience}</span>
                      <span>{new Date(idea.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 bg-white/2 border border-dashed border-white/5 rounded-lg text-xs text-muted-foreground font-mono">
                  No active idea cards found. Capture raw input to start.
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Platform Drafts Generator (8 Cols) */}
          <div className="lg:col-span-8 space-y-6">
            {selectedIdea ? (
              <div className="space-y-6">
                
                {/* Selected Idea Details */}
                <div className="bg-card border border-border p-6 rounded-xl space-y-4 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-5">
                    <Sparkles className="h-16 w-16 text-primary" />
                  </div>
                  <span className="text-[10px] font-mono bg-primary/10 text-primary px-2.5 py-0.5 rounded-full uppercase tracking-widest font-bold">
                    Core Thesis Extraction
                  </span>
                  <h3 className="text-lg font-bold tracking-tight text-foreground">{selectedIdea.thesis}</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs font-mono">
                    <div className="bg-white/2 border border-white/5 p-3 rounded">
                      <span className="text-muted-foreground block mb-1 uppercase tracking-wider text-[10px]">Target Audience</span>
                      <span className="text-foreground font-medium">{selectedIdea.audience}</span>
                    </div>
                    <div className="bg-white/2 border border-white/5 p-3 rounded">
                      <span className="text-muted-foreground block mb-1 uppercase tracking-wider text-[10px]">Tactical Angle</span>
                      <span className="text-foreground font-medium">{selectedIdea.angle}</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider block">Extracted Proof Points</span>
                    <ul className="space-y-1.5 text-xs text-muted-foreground list-disc pl-4">
                      {selectedIdea.proof_points.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Platform Drafts List */}
                <div className="space-y-4">
                  <h3 className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Generated Platform Drafts</h3>
                  
                  <div className="space-y-4">
                    {selectedIdeaArtifacts.map(art => (
                      <div key={art.id} className="bg-card border border-border rounded-xl overflow-hidden">
                        
                        {/* Draft Card Header */}
                        <div className="flex items-center justify-between p-4 border-b border-border bg-white/2">
                          <div className="flex items-center gap-2.5">
                            {getPlatformIcon(art.platform)}
                            <span className="text-xs font-semibold">{getPlatformLabel(art.platform)}</span>
                          </div>
                          
                          <div className="flex items-center gap-4">
                            {/* Quality Score Indicator */}
                            <div className="flex items-center gap-1.5" title="Quality Score breakdown available">
                              <span className="text-[10px] font-mono text-muted-foreground">Score:</span>
                              <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${
                                art.quality_score >= 90 ? 'bg-primary/10 text-primary' : 'bg-amber-500/10 text-amber-400'
                              }`}>
                                {art.quality_score}%
                              </span>
                            </div>

                            <span className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded font-bold ${
                              art.status === 'approved' ? 'bg-primary/10 text-primary' : art.status === 'published' ? 'bg-blue-500/10 text-blue-400' : 'bg-white/5 text-muted-foreground'
                            }`}>
                              {art.status}
                            </span>
                          </div>
                        </div>

                        {/* Draft Card Body */}
                        <div className="p-6 space-y-4">
                          {editingArtifactId === art.id ? (
                            <textarea 
                              rows={8}
                              value={editText}
                              onChange={(e) => setEditText(e.target.value)}
                              className="w-full bg-white/5 border border-white/5 focus:border-primary/30 rounded p-3 text-sm focus:outline-none transition-all font-mono leading-relaxed"
                            />
                          ) : (
                            <p className="text-xs text-muted-foreground font-mono leading-relaxed whitespace-pre-line bg-black/20 p-4 rounded-lg border border-white/2">
                              {art.draft_text}
                            </p>
                          )}

                          {/* Score Breakdown Panel */}
                          {art.score_breakdown && (
                            <div className="bg-white/2 border border-white/5 p-3 rounded-lg text-[10px] font-mono text-muted-foreground space-y-2">
                              <div className="flex flex-wrap gap-x-4 gap-y-1">
                                <span>Voice: {art.score_breakdown.voice_match}%</span>
                                <span>Specificity: {art.score_breakdown.specificity}%</span>
                                <span>Novelty: {art.score_breakdown.novelty}%</span>
                                <span>Platform Fit: {art.score_breakdown.platform_fit}%</span>
                                <span>Clarity: {art.score_breakdown.clarity}%</span>
                              </div>
                              {art.score_breakdown.reasoning && (
                                <p className="text-white/50 italic">Reasoning: {art.score_breakdown.reasoning}</p>
                              )}
                            </div>
                          )}

                          {/* Draft Card Actions */}
                          <div className="flex items-center justify-between border-t border-border pt-4">
                            <div className="flex gap-2">
                              <button 
                                onClick={() => handleCopyToClipboard(art.draft_text)}
                                className="bg-white/5 hover:bg-white/10 text-xs font-bold px-3 py-1.5 rounded transition-all flex items-center gap-1"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy</span>
                              </button>

                              {editingArtifactId === art.id ? (
                                <button 
                                  onClick={() => saveEdit(art.id)}
                                  className="bg-primary text-background text-xs font-bold px-3 py-1.5 rounded transition-all"
                                >
                                  Save
                                </button>
                              ) : (
                                <button 
                                  onClick={() => startEditing(art)}
                                  className="bg-white/5 hover:bg-white/10 text-xs font-bold px-3 py-1.5 rounded transition-all flex items-center gap-1"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  <span>Edit</span>
                                </button>
                              )}
                            </div>

                            <div className="flex gap-2">
                              {art.status !== 'approved' && (
                                <button 
                                  onClick={() => handleUpdateStatus(art.id, 'approved')}
                                  className="bg-primary hover:bg-primary/90 text-background text-xs font-bold px-4 py-1.5 rounded transition-all flex items-center gap-1"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>Approve</span>
                                </button>
                              )}
                              {art.status === 'approved' && (
                                <button 
                                  onClick={() => handleUpdateStatus(art.id, 'published')}
                                  className="bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 border border-blue-500/20 text-xs font-bold px-4 py-1.5 rounded transition-all flex items-center gap-1"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                  <span>Mark Published</span>
                                </button>
                              )}
                            </div>
                          </div>

                        </div>

                      </div>
                    ))}
                  </div>
                </div>

              </div>
            ) : (
              <div className="text-center py-20 bg-card border border-border rounded-xl space-y-4">
                <Sparkles className="h-8 w-8 text-primary/40 mx-auto animate-pulse" />
                <p className="text-sm font-medium">Select an Idea Card</p>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  Choose an extracted idea from the left panel to review and approve platform-optimized drafts.
                </p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* 3. CONTENT CALENDAR TAB */}
      {activeTab === 'calendar' && (
        <div className="bg-card border border-border rounded-xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <CalendarIcon className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-base">Content Calendar Queue</h3>
            </div>
            <span className="text-xs font-mono text-muted-foreground">
              Total Scheduled/Approved: {artifacts.filter(a => a.status === 'approved').length}
            </span>
          </div>

          <div className="space-y-4">
            {artifacts.length > 0 ? (
              <div className="divide-y divide-border">
                {artifacts.map(art => (
                  <div key={art.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="p-2 bg-white/2 border border-white/5 rounded-lg mt-1 shrink-0">
                        {getPlatformIcon(art.platform)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold">{getPlatformLabel(art.platform)}</span>
                          <span className={`text-[9px] uppercase font-mono px-1.5 py-0.5 rounded ${
                            art.status === 'approved' ? 'bg-primary/10 text-primary' : art.status === 'published' ? 'bg-blue-500/10 text-blue-400' : 'bg-white/5 text-muted-foreground'
                          }`}>
                            {art.status}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground font-mono mt-1.5 line-clamp-2 max-w-2xl">
                          {art.draft_text}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end md:self-center">
                      <button 
                        onClick={() => handleCopyToClipboard(art.draft_text)}
                        className="p-1.5 bg-white/2 hover:bg-white/5 rounded border border-white/5"
                        title="Copy text"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {art.status !== 'published' && (
                        <button 
                          onClick={() => handleUpdateStatus(art.id, 'published')}
                          className="bg-primary/10 hover:bg-primary/20 text-primary text-[10px] font-mono font-bold px-3 py-1.5 rounded"
                        >
                          Publish
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20 bg-white/2 border border-dashed border-white/5 rounded-lg text-xs text-muted-foreground font-mono">
                No artifacts found in the content calendar queue.
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
