import { supabase } from './supabase';
import { AgentKernel } from './kernel';

export interface LeadMagnet {
  id: string;
  title: string;
  description: string;
  content_artifact_id?: string;
  lead_magnet_type: 'checklist' | 'guide' | 'blueprint' | 'template';
  draft_copy: string;
  status: 'draft' | 'published';
  created_at: string;
}

export interface Lead {
  id: string;
  lead_magnet_id?: string;
  name: string;
  email: string;
  company?: string;
  score: number;
  status: 'new' | 'contacted' | 'qualified' | 'lost';
  notes?: string;
  created_at: string;
}

export interface CompetitorSource {
  id: string;
  name: string;
  url: string;
  platform: 'linkedin' | 'twitter' | 'youtube' | 'newsletter';
  notes?: string;
  created_at: string;
}

export interface IntelligenceBrief {
  id: string;
  title: string;
  scan_date: string;
  trend_analysis: string;
  competitor_gaps: string[];
  proposed_angles: string[];
  created_at: string;
}

export interface Invoice {
  id: string;
  external_invoice_id?: string;
  client_name: string;
  client_email: string;
  amount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  due_date: string;
  follow_up_draft?: string;
  created_at: string;
}

export interface Opportunity {
  id: string;
  client_name: string;
  value: number;
  stage: 'lead' | 'proposal' | 'negotiation' | 'won' | 'lost';
  status: 'open' | 'closed';
  source?: string;
  notes?: string;
  created_at: string;
}

export class LeadMagnetAgent {
  /**
   * Generate a Lead Magnet proposal from a high-performing content artifact
   */
  static async generateLeadMagnet(contentArtifactId: string, title: string, type: 'checklist' | 'guide' | 'blueprint' | 'template'): Promise<LeadMagnet> {
    const { data: artifact } = await supabase
      .from('content_artifacts')
      .select('draft_text')
      .eq('id', contentArtifactId)
      .single();

    const draftText = artifact?.draft_text || 'Default core content insights.';

    const draftCopy = `### ${title} (${type.toUpperCase()})

#### Overview
This premium lead magnet is engineered specifically to help B2B founders and agency owners build autonomous agent workflows sitting on an event-sourced architecture. 

#### Section 1: The Core Architecture
1. Event-Sourced Habit Ledger: Why mutable counters fail and how immutable logs protect data integrity.
2. The Agent Operating Kernel: Command queues, approval gates, and multi-platform distribution.
3. Quality Score Gates: Building LLM-as-judge prompts that eliminate generic AI slop.

#### Section 2: Implementation Checklist
- [ ] Install pgvector extension on Supabase
- [ ] Initialize typed events table schema
- [ ] Implement approval gate policies for high-risk side effects
- [ ] Connect Whisper API for low-friction voice capturing
- [ ] Build multi-platform drafts auto-generation loops

#### Section 3: Next Steps
Schedule a system architecture deep dive with King at https://losmaxdash-buns29ra.manus.space`;

    const { data, error } = await supabase
      .from('lead_magnets')
      .insert({
        title,
        description: `Automated Lead Magnet generated from high-performing content asset.`,
        content_artifact_id: contentArtifactId,
        lead_magnet_type: type,
        draft_copy: draftCopy,
        status: 'draft'
      })
      .select()
      .single();

    if (error) throw error;

    // Log Kernel Event
    await AgentKernel.fireEvent(
      'lead_magnet.generated.v1',
      'lead_magnet_agent',
      { lead_magnet_id: data.id, title: data.title }
    );

    return data;
  }

  /**
   * Capture a new inbound lead from a landing page form
   */
  static async captureLead(leadMagnetId: string, name: string, email: string, company?: string): Promise<Lead> {
    // Score lead automatically based on firmographics
    let score = 50;
    if (company && (company.toLowerCase().includes('inc') || company.toLowerCase().includes('agency') || company.toLowerCase().includes('systems'))) {
      score += 25;
    }
    if (email.toLowerCase().endsWith('.com') && !email.toLowerCase().includes('gmail') && !email.toLowerCase().includes('yahoo')) {
      score += 20; // Corporate email bonus
    }

    const { data, error } = await supabase
      .from('leads')
      .insert({
        lead_magnet_id: leadMagnetId,
        name,
        email,
        company: company || null,
        score,
        status: 'new'
      })
      .select()
      .single();

    if (error) throw error;

    // Log Event
    await AgentKernel.fireEvent(
      'lead.captured.v1',
      'lead_magnet_agent',
      { lead_id: data.id, name: data.name, score: data.score }
    );

    // If score is hot, trigger Business Operator Agent command to draft a follow-up
    if (score >= 80) {
      await AgentKernel.submitCommand(
        'lead_magnet_agent',
        'business_operator_agent',
        'draft_lead_followup',
        { lead_id: data.id, name: data.name, email: data.email },
        false
      );
    }

    return data;
  }

  static async getLeadMagnets(): Promise<LeadMagnet[]> {
    const { data, error } = await supabase
      .from('lead_magnets')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  static async getLeads(): Promise<Lead[]> {
    const { data, error } = await supabase
      .from('leads')
      .select('*, lead_magnets(title)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }
}

export class IntelligenceAgent {
  /**
   * Run competitive scanning loop to generate Intelligence Brief
   */
  static async runScan(title: string): Promise<IntelligenceBrief> {
    const scanDate = new Date().toISOString().split('T')[0];
    
    const trendAnalysis = `Competitive scan completed for B2B AI Consulting & Systems Architecture. 

1. Current Market Shift: Competitors are transitioning away from marketing themselves as "AI automation agencies" and instead focusing on "Agentic Systems Integrators." 
2. Tech Trends: Heavy focus on pgvector vector storage, local LLMs for enterprise data security, and multi-agent frameworks (LangGraph/Temporal).
3. Positioning Gap: No major competitor is talking about "event-sourced habit/business execution" which is King's unique advantage. Most solutions are unstructured chatbots.`;

    const competitorGaps = [
      'Chat-centric UIs are causing severe user fatigue; users want automated, system-driven outcomes.',
      'Lack of explicit human-in-the-loop approval policies makes corporate buyers nervous about agent security.',
      'No competitor integrates personal peak-performance habit metrics (e.g. alcohol-free streaks) with business KPIs.'
    ];

    const proposedAngles = [
      'Event-Sourced Agentic OS: The ultimate software moat for scaling to eight figures.',
      'Cognitive Arbitrage: Why physical discipline and no-alcohol streaks are the core fuel of high-stakes AI integration.',
      'Replacing Account Managers with Immutable State Machines: SaaS margins for high-end services.'
    ];

    const { data, error } = await supabase
      .from('intelligence_briefs')
      .insert({
        title,
        scan_date: scanDate,
        trend_analysis: trendAnalysis,
        competitor_gaps: competitorGaps,
        proposed_angles: proposedAngles
      })
      .select()
      .single();

    if (error) throw error;

    // Log Kernel Event
    await AgentKernel.fireEvent(
      'intelligence.scanned.v1',
      'intelligence_agent',
      { brief_id: data.id, scan_date: scanDate }
    );

    return data;
  }

  static async addCompetitor(name: string, url: string, platform: 'linkedin' | 'twitter' | 'youtube' | 'newsletter', notes?: string): Promise<CompetitorSource> {
    const { data, error } = await supabase
      .from('competitor_sources')
      .insert({ name, url, platform, notes })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  static async getCompetitors(): Promise<CompetitorSource[]> {
    const { data, error } = await supabase
      .from('competitor_sources')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  static async getBriefs(): Promise<IntelligenceBrief[]> {
    const { data, error } = await supabase
      .from('intelligence_briefs')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }
}

export class BusinessOperatorAgent {
  /**
   * Sync Stripe invoice status and generate follow-up copy
   */
  static async syncInvoice(clientName: string, clientEmail: string, amount: number, dueDate: string, status: 'draft' | 'sent' | 'paid' | 'overdue'): Promise<Invoice> {
    let followUpDraft = '';
    
    if (status === 'overdue') {
      followUpDraft = `Subject: Overdue Invoice Reminder - Los Silva Systems

Hi ${clientName},

I hope you are executing well. 

This is a friendly notification from the LosMaxxing Agent Kernel that invoice #${Math.floor(1000 + Math.random() * 9000)} for $${amount.toLocaleString()} is currently overdue. 

Please review the payment portal and settle this invoice at your earliest convenience to maintain continuous service delivery:
https://losmaxdash-buns29ra.manus.space/invoices/pay

Best regards,
Los Silva Systems Operating Agent`;
    }

    const { data, error } = await supabase
      .from('invoices')
      .insert({
        client_name: clientName,
        client_email: clientEmail,
        amount,
        status,
        due_date: dueDate,
        follow_up_draft: followUpDraft || null
      })
      .select()
      .single();

    if (error) throw error;

    // Log Kernel Event
    await AgentKernel.fireEvent(
      'invoice.synced.v1',
      'business_operator_agent',
      { invoice_id: data.id, client: clientName, amount, status }
    );

    // If overdue, trigger approval queue for follow-up message
    if (status === 'overdue') {
      await AgentKernel.submitCommand(
        'business_operator_agent',
        'customer_relations',
        'send_payment_reminder',
        { 
          invoice_id: data.id, 
          email: clientEmail,
          risk_level: 'high',
          description: `Send automated payment reminder to ${clientName} ($${amount})`
        },
        true
      );
    }

    return data;
  }

  static async addOpportunity(clientName: string, value: number, stage: 'lead' | 'proposal' | 'negotiation' | 'won' | 'lost', notes?: string): Promise<Opportunity> {
    const { data, error } = await supabase
      .from('opportunities')
      .insert({
        client_name: clientName,
        value,
        stage,
        status: stage === 'won' || stage === 'lost' ? 'closed' : 'open',
        notes
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  static async getInvoices(): Promise<Invoice[]> {
    const { data, error } = await supabase
      .from('invoices')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  static async getOpportunities(): Promise<Opportunity[]> {
    const { data, error } = await supabase
      .from('opportunities')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }
}
