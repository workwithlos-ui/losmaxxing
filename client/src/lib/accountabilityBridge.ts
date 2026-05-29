import { supabase } from './supabase';
import { AccountabilityAgent, HabitEvent, StreakProjection } from './accountability';

export class AccountabilityAgentUIBridge {
  static async getCurrentStreak(): Promise<number> {
    const events = await AccountabilityAgent.getHabitEvents();
    const habit = await AccountabilityAgent.getHabit();
    const startDate = habit?.start_date || '2026-05-30';
    const result = AccountabilityAgent.calculateStreak(events, startDate);
    return result.currentStreak;
  }

  static async getLatestExecutionScore(): Promise<number> {
    const todayStr = new Date().toISOString().split('T')[0];
    try {
      const score = await AccountabilityAgent.calculateDailyExecutionScore(todayStr);
      return score.score;
    } catch {
      return 100; // default fallback
    }
  }

  static async getHabitEvents(): Promise<any[]> {
    const events = await AccountabilityAgent.getHabitEvents();
    // Map status completions to the generic HabitEvent UI model
    return events.map(e => ({
      id: e.id,
      event_date: e.event_date,
      event_type: e.status === 'completed' ? 'habit_checkin' : 'habit_slip',
      notes: e.notes || 'No notes provided'
    })).reverse();
  }

  static async getStreakProjections(): Promise<any[]> {
    const habit = await AccountabilityAgent.getHabit();
    const habitId = habit?.id || '90a090a0-90a0-90a0-90a0-90a090a090a0';
    const proj = await AccountabilityAgent.getStreakProjection(habitId);
    if (!proj) return [];
    
    return [
      {
        milestone_name: '90-Day Complete',
        projected_date: proj.projected_completion_date,
        analysis: proj.analysis
      },
      {
        milestone_name: '30-Day Checkpoint',
        projected_date: new Date(new Date(habit?.start_date || '2026-05-30').getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        analysis: 'Initial baseline habit integration completed.'
      }
    ];
  }

  static async checkIn(notes: string): Promise<void> {
    const habit = await AccountabilityAgent.getHabit();
    const habitId = habit?.id || '90a090a0-90a0-90a0-90a0-90a090a090a0';
    const todayStr = new Date().toISOString().split('T')[0];
    await AccountabilityAgent.checkIn(habitId, todayStr, 'completed', notes);
  }

  static async reportSlip(notes: string): Promise<void> {
    const habit = await AccountabilityAgent.getHabit();
    const habitId = habit?.id || '90a090a0-90a0-90a0-90a0-90a090a090a0';
    const todayStr = new Date().toISOString().split('T')[0];
    await AccountabilityAgent.checkIn(habitId, todayStr, 'missed', notes);
  }
}
