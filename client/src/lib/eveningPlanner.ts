import { supabase } from './supabase';
import { AgentKernel } from './kernel';
import { AccountabilityAgentUIBridge } from './accountabilityBridge';

export interface PlanPriority {
  id: string;
  text: string;
  time_block: string;
  next_action: string;
  fallback: string;
  supporting_agents: {
    name: string;
    action: string;
  }[];
}

export interface DailyPlan {
  id: string;
  date: string;
  raw_input: string;
  priorities: PlanPriority[];
  created_at: string;
}

export const EveningPlannerAgent = {
  async getPlanForDate(dateStr: string): Promise<DailyPlan | null> {
    const { data, error } = await supabase
      .from('daily_plans')
      .select('*')
      .eq('date', dateStr)
      .single();

    if (error) {
      console.error('Error getting daily plan:', error);
      return null;
    }
    return data as DailyPlan;
  },

  async generatePlan(rawInput: string, targetDateStr: string): Promise<DailyPlan> {
    // Process the messy brain dump into 3 structured priorities with specific agent mappings.
    // We will parse the text and map actions to Content Engine, Business Operator, Intelligence, Lead Magnet, and Accountability.
    
    const lines = rawInput.split('\n').filter(l => l.trim().length > 0);
    const parsedPriorities: PlanPriority[] = [];

    // Analyze raw input to find key matches
    const hasContentMatch = rawInput.toLowerCase().match(/(content|post|video|record|script|linkedin|tweet|thread|write|memo)/i);
    const hasBusinessMatch = rawInput.toLowerCase().match(/(invoice|stripe|unpaid|pay|client|collection|money|dollar|deal|sales)/i);
    const hasStreakMatch = rawInput.toLowerCase().match(/(alcohol|streak|habit|drink|sober|clean)/i);
    const hasLeadMatch = rawInput.toLowerCase().match(/(lead|funnel|optin|landing|magnet|performance)/i);
    const hasIntelMatch = rawInput.toLowerCase().match(/(competitor|trend|market|scan|intelligence|gap)/i);

    // Let's build 3 high-impact priorities based on the input
    let count = 1;

    if (hasContentMatch || lines.length > 0) {
      const matchedLine = lines.find(l => l.toLowerCase().match(/(content|post|video|record|script|linkedin|tweet|thread|write|memo)/i)) || lines[0] || 'Execute build-in-public content engine cycle';
      parsedPriorities.push({
        id: 'p-content',
        text: matchedLine.substring(0, 80),
        time_block: '08:00 AM - 09:30 AM',
        next_action: 'Record a 2-minute voice memo outlining the core business thesis.',
        fallback: 'Write a 150-word raw LinkedIn text post in the dashboard editor directly.',
        supporting_agents: [
          { name: 'Content Engine', action: 'Transcribing voice memo via Whisper and drafting platform-optimized LinkedIn and X posts.' },
          { name: 'Intelligence Agent', action: 'Scanning competitor gaps on the topic to optimize the hook angle.' }
        ]
      });
      count++;
    }

    if (hasBusinessMatch || lines.length > 1) {
      const matchedLine = lines.find(l => l.toLowerCase().match(/(invoice|stripe|unpaid|pay|client|collection|money|dollar|deal|sales)/i)) || lines[1] || 'Audit Stripe billing ledger and collect outstanding invoices';
      parsedPriorities.push({
        id: 'p-business',
        text: matchedLine.substring(0, 80),
        time_block: '11:00 AM - 12:00 PM',
        next_action: 'Open the Stripe Registry tab and identify overdue invoices.',
        fallback: 'Send a quick manual text reminder to the top client.',
        supporting_agents: [
          { name: 'Business Operator', action: 'Generating automated follow-up copy and tracking receivables status.' },
          { name: 'Chief of Staff', action: 'Scheduling a 30-minute high-priority calendar block for collections.' }
        ]
      });
      count++;
    }

    // Default 3rd priority: Streak commitment & protocol reinforcement
    const matchedLine = lines.find(l => l.toLowerCase().match(/(alcohol|streak|habit|drink|sober|clean)/i)) || lines[2] || 'Sustain 90-day alcohol-free streak integrity';
    parsedPriorities.push({
      id: 'p-accountability',
      text: matchedLine.substring(0, 80),
      time_block: '04:00 PM - 04:30 PM',
      next_action: 'Open the Accountability Ledger tab and submit today\'s clean check-in.',
      fallback: 'Self-log protocol check-in via evening review prompt.',
      supporting_agents: [
        { name: 'Accountability Agent', action: 'Logging the event-sourced commitment check-in and updating the daily execution score.' },
        { name: 'Chief of Staff', action: 'Displaying current milestone projections and sending the evening review prompt.' }
      ]
    });

    // If we have fewer than 3, backfill with default strategic priorities
    while (parsedPriorities.length < 3) {
      parsedPriorities.push({
        id: `p-extra-${parsedPriorities.length}`,
        text: 'Perform strategic pipeline CRM audit',
        time_block: '02:00 PM - 03:00 PM',
        next_action: 'Review CRM pipeline deals above $10,000.',
        fallback: 'Spend 15 minutes reviewing active LinkedIn lead magnets.',
        supporting_agents: [
          { name: 'Lead Magnet Agent', action: 'Scoring hot opportunities and displaying conversion funnels.' }
        ]
      });
    }

    // Upsert into Supabase
    const { data, error } = await supabase
      .from('daily_plans')
      .upsert({
        date: targetDateStr,
        raw_input: rawInput,
        priorities: parsedPriorities
      }, { onConflict: 'date' })
      .select()
      .single();

    if (error) {
      console.error('Error saving daily plan:', error);
      throw error;
    }

    // Now generate the corresponding Morning Brief
    await this.generateMorningBriefFromPlan(data as DailyPlan, targetDateStr);

    // Fire Kernel Event
    await AgentKernel.fireEvent('evening_planner.plan_generated.v1', 'evening_planner', { date: targetDateStr });

    return data as DailyPlan;
  },

  async generateMorningBriefFromPlan(plan: DailyPlan, dateStr: string): Promise<any> {
    const streakDays = await AccountabilityAgentUIBridge.getCurrentStreak();
    
    // Create motivational line
    const motivationalQuotes = [
      "No alcohol. No excuses. Keep the promises you made to yourself.",
      "Clear mind. Full power. Build the legacy today.",
      "Elite execution requires zero friction. Your agents have cleared the path. Execute.",
      "Discipline is the ultimate differentiator. Lock in."
    ];
    const quote = motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];

    let briefText = `Good morning, King. Welcome to Day ${streakDays + 1} of your 90-day alcohol-free protocol.\n\n`;
    briefText += `Your evening brain dump has been fully synthesized. The Agent Kernel has cleared all execution friction and mapped active support for today's top 3 priorities:\n\n`;

    plan.priorities.forEach((p, index) => {
      briefText += `Priority ${index + 1}: ${p.text}\n`;
      briefText += `• Time Block: ${p.time_block}\n`;
      briefText += `• Next Action: ${p.next_action}\n`;
      briefText += `• Supporting Agents: ${p.supporting_agents.map(a => `${a.name} (${a.action})`).join(', ')}\n`;
      briefText += `• Fallback: ${p.fallback}\n\n`;
    });

    briefText += `Motivational Directive: ${quote}`;

    // Map priorities format for morning_briefs
    const formattedPriorities = plan.priorities.map(p => ({
      id: p.id,
      text: p.text,
      score: 90,
      completed: false
    }));

    const schedule = plan.priorities.map(p => ({
      time: p.time_block.split(' - ')[0],
      event: p.text
    }));

    const { error } = await supabase
      .from('morning_briefs')
      .upsert({
        date: dateStr,
        brief_text: briefText,
        priorities: formattedPriorities,
        schedule,
        plan_id: plan.id
      }, { onConflict: 'date' });

    if (error) {
      console.error('Error generating morning brief from plan:', error);
      throw error;
    }
  }
};
