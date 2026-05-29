import { supabase } from './supabase';
import { AgentKernel } from './kernel';

export interface Habit {
  id: string;
  name: string;
  description?: string;
  target_days: number;
  start_date: string;
  status: 'active' | 'completed' | 'broken';
  created_at: string;
}

export interface HabitEvent {
  id: string;
  habit_id: string;
  event_date: string;
  status: 'completed' | 'missed' | 'excused';
  notes?: string;
  created_at: string;
}

export interface StreakProjection {
  id: string;
  habit_id: string;
  projected_completion_date: string;
  confidence_score: number;
  analysis?: string;
  created_at: string;
}

export interface ExecutionScore {
  id: string;
  date: string;
  score: number;
  metrics: {
    habit_score: number;
    priority_score: number;
    overall_score: number;
  };
  analysis?: string;
  created_at: string;
}

export const AccountabilityAgent = {
  // 1. STREAK TRACKING (Event-Sourced, not mutable counter)
  async getHabit(habitId = '90a090a0-90a0-90a0-90a0-90a090a090a0'): Promise<Habit | null> {
    const { data, error } = await supabase
      .from('habits')
      .select('*')
      .eq('id', habitId)
      .single();

    if (error) {
      console.error('Error getting habit:', error);
      return null;
    }
    return data as Habit;
  },

  async getHabitEvents(habitId = '90a090a0-90a0-90a0-90a0-90a090a090a0'): Promise<HabitEvent[]> {
    const { data, error } = await supabase
      .from('habit_events')
      .select('*')
      .eq('habit_id', habitId)
      .order('event_date', { ascending: true });

    if (error) {
      console.error('Error getting habit events:', error);
      return [];
    }
    return data as HabitEvent[];
  },

  async checkIn(habitId: string, dateStr: string, status: 'completed' | 'missed' | 'excused', notes?: string): Promise<HabitEvent> {
    const { data, error } = await supabase
      .from('habit_events')
      .upsert({
        habit_id: habitId,
        event_date: dateStr,
        status,
        notes,
      }, { onConflict: 'habit_id,event_date' })
      .select()
      .single();

    if (error) {
      console.error('Error logging habit check-in:', error);
      throw error;
    }

    // Fire Event to Kernel
    await AgentKernel.fireEvent(
      status === 'completed' ? 'accountability.habit_completed.v1' : 'accountability.habit_missed.v1',
      'accountability_agent',
      { habit_id: habitId, date: dateStr, notes }
    );

    // If missed, check if streak is slipping and fire warning
    if (status === 'missed') {
      await AgentKernel.fireEvent(
        'accountability.commitment_slipping.v1',
        'accountability_agent',
        { habit_id: habitId, date: dateStr, reason: notes || 'No notes provided' }
      );
    }

    // Re-calculate Daily Execution Score
    await this.calculateDailyExecutionScore(dateStr);

    return data as HabitEvent;
  },

  // Calculate streak details based on events history
  calculateStreak(events: HabitEvent[], startDateStr: string, targetDays = 90) {
    const start = new Date(startDateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const eventMap = new Map<string, 'completed' | 'missed' | 'excused'>();
    events.forEach(e => {
      eventMap.set(e.event_date, e.status);
    });

    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    let totalCompleted = 0;

    // We iterate from start_date to today
    const curr = new Date(start);
    while (curr <= today) {
      const dateStr = curr.toISOString().split('T')[0];
      const status = eventMap.get(dateStr);

      if (status === 'completed' || status === 'excused') {
        if (status === 'completed') {
          totalCompleted++;
        }
        tempStreak++;
        if (tempStreak > longestStreak) {
          longestStreak = tempStreak;
        }
      } else if (status === 'missed') {
        tempStreak = 0; // Streak breaks
      } else {
        // No check-in logged yet
        // If it's before today, it defaults to a missed day or we don't break the streak if it's today
        const isToday = dateStr === today.toISOString().split('T')[0];
        if (!isToday) {
          tempStreak = 0; // Missed day breaks the streak
        }
      }
      curr.setDate(curr.getDate() + 1);
    }

    // Current streak calculation (counting backwards from today)
    const backCurr = new Date(today);
    let isStreakActive = true;
    while (backCurr >= start && isStreakActive) {
      const dateStr = backCurr.toISOString().split('T')[0];
      const status = eventMap.get(dateStr);

      if (status === 'completed' || status === 'excused') {
        currentStreak++;
      } else if (status === 'missed') {
        isStreakActive = false;
      } else {
        const isToday = dateStr === today.toISOString().split('T')[0];
        if (!isToday) {
          isStreakActive = false;
        }
      }
      backCurr.setDate(backCurr.getDate() - 1);
    }

    const daysRemaining = Math.max(0, targetDays - currentStreak);
    const percentComplete = Math.min(100, Math.round((currentStreak / targetDays) * 100));

    return {
      currentStreak,
      longestStreak,
      totalCompleted,
      daysRemaining,
      percentComplete,
    };
  },

  // 2. DAILY EXECUTION SCORE
  async calculateDailyExecutionScore(dateStr: string): Promise<ExecutionScore> {
    // 1. Check habit completion for today
    const habitEvents = await this.getHabitEvents();
    const todayEvent = habitEvents.find(e => e.event_date === dateStr);
    
    let habitScore = 0;
    if (todayEvent) {
      if (todayEvent.status === 'completed') habitScore = 100;
      else if (todayEvent.status === 'excused') habitScore = 100;
    }

    // 2. Fetch completed priorities for today (from daily_reviews or local priorities check-ins)
    const { data: reviews } = await supabase
      .from('daily_reviews')
      .select('*')
      .eq('date', dateStr)
      .single();

    let priorityScore = 0;
    if (reviews && reviews.completed_priorities) {
      const priorities = reviews.completed_priorities;
      const total = priorities.length;
      const completed = priorities.filter((p: any) => p.completed).length;
      priorityScore = total > 0 ? Math.round((completed / total) * 100) : 100;
    } else {
      // Default to 100 if no review has been completed yet
      priorityScore = 100;
    }

    // Weighted execution score: 60% Habits, 40% Priorities
    const overallScore = Math.round((habitScore * 0.6) + (priorityScore * 0.4));

    const metrics = {
      habit_score: habitScore,
      priority_score: priorityScore,
      overall_score: overallScore,
    };

    const analysis = overallScore >= 90 
      ? 'Elite performance today. King is fully aligned with the 90-day protocol.' 
      : overallScore >= 60 
      ? 'Decent effort, but there is room for optimization. Keep the promises.' 
      : 'Critical execution deficit. The Accountability Agent advises immediate reset and alignment.';

    const { data: scoreData, error } = await supabase
      .from('execution_scores')
      .upsert({
        date: dateStr,
        score: overallScore,
        metrics,
        analysis,
      }, { onConflict: 'date' })
      .select()
      .single();

    if (error) {
      console.error('Error upserting execution score:', error);
    }

    return scoreData as ExecutionScore;
  },

  async getExecutionScores(limit = 30): Promise<ExecutionScore[]> {
    const { data, error } = await supabase
      .from('execution_scores')
      .select('*')
      .order('date', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error getting execution scores:', error);
      return [];
    }
    return data as ExecutionScore[];
  },

  // 3. STREAK PROJECTIONS
  async getStreakProjection(habitId = '90a090a0-90a0-90a0-90a0-90a090a090a0'): Promise<StreakProjection | null> {
    const { data, error } = await supabase
      .from('streak_projections')
      .select('*')
      .eq('habit_id', habitId)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error || data.length === 0) {
      // Generate a fallback default projection if none exists
      const habit = await this.getHabit(habitId);
      if (!habit) return null;

      const startDate = new Date(habit.start_date);
      const projectedCompletion = new Date(startDate);
      projectedCompletion.setDate(projectedCompletion.getDate() + habit.target_days);

      return {
        id: 'default-projection',
        habit_id: habitId,
        projected_completion_date: projectedCompletion.toISOString().split('T')[0],
        confidence_score: 95.00,
        analysis: 'King is starting the 90-day streak with extreme clarity and support from the Autonomous Agent OS.',
        created_at: new Date().toISOString(),
      };
    }

    return data[0] as StreakProjection;
  }
};
