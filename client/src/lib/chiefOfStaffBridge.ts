import { supabase } from './supabase';
import { ChiefOfStaffAgent, MorningBrief } from './chiefOfStaff';
import { AgentKernel } from './kernel';

export class ChiefOfStaffUIBridge {
  static async getBriefForDate(dateStr: string): Promise<MorningBrief | null> {
    return await ChiefOfStaffAgent.getMorningBrief(dateStr);
  }

  static async getPrioritiesForDate(dateStr: string): Promise<any[]> {
    const brief = await ChiefOfStaffAgent.getMorningBrief(dateStr);
    return brief ? brief.priorities : [];
  }

  static async addPriority(dateStr: string, text: string): Promise<void> {
    const brief = await ChiefOfStaffAgent.getMorningBrief(dateStr);
    
    // Calculate a dynamic AI score for the priority
    let score = 85;
    if (text.toLowerCase().includes('client') || text.toLowerCase().includes('invoice') || text.toLowerCase().includes('revenue')) {
      score = 95;
    } else if (text.toLowerCase().includes('post') || text.toLowerCase().includes('content') || text.toLowerCase().includes('video')) {
      score = 90;
    }

    const newPriority = {
      id: 'p-' + Math.random().toString(36).substr(2, 9),
      text,
      score,
      completed: false
    };

    if (brief) {
      const updatedPriorities = [...brief.priorities, newPriority];
      await supabase
        .from('morning_briefs')
        .update({ priorities: updatedPriorities })
        .eq('id', brief.id);

      await ChiefOfStaffAgent.syncToDailyReview(dateStr, updatedPriorities);
    } else {
      // If no brief exists, create a shell brief first
      const newBrief = await ChiefOfStaffAgent.generateMorningBrief(dateStr);
      const updatedPriorities = [...newBrief.priorities, newPriority];
      await supabase
        .from('morning_briefs')
        .update({ priorities: updatedPriorities })
        .eq('id', newBrief.id);

      await ChiefOfStaffAgent.syncToDailyReview(dateStr, updatedPriorities);
    }
  }

  static async togglePriority(dateStr: string, priorityId: string, completed: boolean): Promise<void> {
    // togglePriority internally handles both true and false toggles
    await ChiefOfStaffAgent.togglePriority(dateStr, priorityId);
  }
}
