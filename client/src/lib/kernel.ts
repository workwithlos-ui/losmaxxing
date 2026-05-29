import { supabase } from './supabase';

export interface AgentRun {
  id: string;
  agent_name: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  started_at: string;
  completed_at?: string;
  error_message?: string;
  inputs: Record<string, any>;
  outputs: Record<string, any>;
  created_at: string;
}

export interface Command {
  id: string;
  sender: string;
  receiver: string;
  command_type: string;
  payload: Record<string, any>;
  status: 'pending' | 'approved' | 'rejected' | 'executed' | 'failed';
  requires_approval: boolean;
  approved_by?: string;
  approved_at?: string;
  created_at: string;
  updated_at: string;
}

export interface KernelEvent {
  id: string;
  event_type: string;
  producer: string;
  payload: Record<string, any>;
  occurred_at: string;
  created_at: string;
}

export interface Approval {
  id: string;
  command_id?: string;
  risk_level: 'low' | 'medium' | 'high';
  description: string;
  status: 'pending' | 'approved' | 'rejected';
  expires_at?: string;
  created_at: string;
  resolved_at?: string;
  command?: Command;
}

export const AgentKernel = {
  // 1. EVENT SYSTEM
  async fireEvent(eventType: string, producer: string, payload: Record<string, any> = {}): Promise<KernelEvent> {
    const { data, error } = await supabase
      .from('events')
      .insert({
        event_type: eventType,
        producer,
        payload,
        occurred_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error('Error firing event:', error);
      throw error;
    }

    // Trigger local listeners or handlers based on event
    await this.routeEvent(data);

    return data as KernelEvent;
  },

  async getEvents(limit = 50): Promise<KernelEvent[]> {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('occurred_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error getting events:', error);
      return [];
    }
    return data as KernelEvent[];
  },

  // 2. COMMAND SYSTEM
  async submitCommand(
    sender: string,
    receiver: string,
    commandType: string,
    payload: Record<string, any> = {},
    requiresApproval = false
  ): Promise<Command> {
    const { data: command, error: cmdError } = await supabase
      .from('commands')
      .insert({
        sender,
        receiver,
        command_type: commandType,
        payload,
        status: requiresApproval ? 'pending' : 'approved',
        requires_approval: requiresApproval,
      })
      .select()
      .single();

    if (cmdError) {
      console.error('Error submitting command:', cmdError);
      throw cmdError;
    }

    if (requiresApproval) {
      // Create corresponding approval request
      const { error: appError } = await supabase
        .from('approvals')
        .insert({
          command_id: command.id,
          risk_level: payload.risk_level || 'low',
          description: payload.description || `Execute command: ${commandType}`,
          status: 'pending',
        });

      if (appError) {
        console.error('Error creating approval for command:', appError);
      }
    } else {
      // Execute command immediately
      await this.executeCommand(command);
    }

    return command as Command;
  },

  async getCommands(limit = 50): Promise<Command[]> {
    const { data, error } = await supabase
      .from('commands')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error getting commands:', error);
      return [];
    }
    return data as Command[];
  },

  // 3. APPROVAL SYSTEM
  async getPendingApprovals(): Promise<Approval[]> {
    const { data, error } = await supabase
      .from('approvals')
      .select('*, command:commands(*)')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error getting pending approvals:', error);
      return [];
    }
    return data as Approval[];
  },

  async resolveApproval(approvalId: string, status: 'approved' | 'rejected', resolver = 'King'): Promise<void> {
    const resolvedAt = new Date().toISOString();
    
    // Update approval record
    const { data: approval, error: appError } = await supabase
      .from('approvals')
      .update({
        status,
        resolved_at: resolvedAt,
      })
      .eq('id', approvalId)
      .select('*, command:commands(*)')
      .single();

    if (appError) {
      console.error('Error resolving approval:', appError);
      throw appError;
    }

    if (approval.command_id && approval.command) {
      // Update command status
      const { data: command, error: cmdError } = await supabase
        .from('commands')
        .update({
          status: status === 'approved' ? 'approved' : 'rejected',
          approved_by: resolver,
          approved_at: resolvedAt,
          updated_at: resolvedAt,
        })
        .eq('id', approval.command_id)
        .select()
        .single();

      if (cmdError) {
        console.error('Error updating command status:', cmdError);
        throw cmdError;
      }

      if (status === 'approved') {
        // Execute the approved command
        await this.executeCommand(command);
      }
    }
  },

  // 4. AGENT RUNS OBSERVABILITY
  async startAgentRun(agentName: string, inputs: Record<string, any> = {}): Promise<string> {
    const { data, error } = await supabase
      .from('agent_runs')
      .insert({
        agent_name: agentName,
        status: 'running',
        inputs,
      })
      .select('id')
      .single();

    if (error) {
      console.error('Error starting agent run:', error);
      throw error;
    }
    return data.id;
  },

  async completeAgentRun(runId: string, outputs: Record<string, any> = {}): Promise<void> {
    const { error } = await supabase
      .from('agent_runs')
      .update({
        status: 'completed',
        outputs,
        completed_at: new Date().toISOString(),
      })
      .eq('id', runId);

    if (error) {
      console.error('Error completing agent run:', error);
    }
  },

  async failAgentRun(runId: string, errorMessage: string): Promise<void> {
    const { error } = await supabase
      .from('agent_runs')
      .update({
        status: 'failed',
        error_message: errorMessage,
        completed_at: new Date().toISOString(),
      })
      .eq('id', runId);

    if (error) {
      console.error('Error failing agent run:', error);
    }
  },

  async getAgentRuns(limit = 50): Promise<AgentRun[]> {
    const { data, error } = await supabase
      .from('agent_runs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error getting agent runs:', error);
      return [];
    }
    return data as AgentRun[];
  },

  // 5. INTERNAL EVENT ROUTING & COMMAND EXECUTION (The Kernel Loop)
  async routeEvent(event: KernelEvent): Promise<void> {
    console.log(`[Agent Kernel] Routing event: ${event.event_type}`, event.payload);
    
    // We can run asynchronous side effects here depending on the event type
    if (event.event_type === 'user.day_started.v1') {
      // Trigger Chief of Staff to generate morning brief
      await this.submitCommand('kernel', 'chief_of_staff', 'generate_morning_brief', {
        date: event.payload.date || new Date().toISOString().split('T')[0]
      });
    } else if (event.event_type === 'accountability.commitment_slipping.v1') {
      // Chief of Staff notices the slip and triggers priority recovery plan
      await this.submitCommand('accountability_agent', 'chief_of_staff', 'adjust_priorities_for_slip', {
        date: event.payload.date,
        reason: event.payload.reason
      });
    }
  },

  async executeCommand(command: Command): Promise<void> {
    console.log(`[Agent Kernel] Executing command: ${command.command_type} for ${command.receiver}`);
    
    const runId = await this.startAgentRun(command.receiver, command.payload);

    try {
      let outputs: Record<string, any> = {};

      if (command.receiver === 'chief_of_staff') {
        if (command.command_type === 'generate_morning_brief') {
          // Trigger morning brief generation
          const response = await fetch('/api/chief-of-staff/morning-brief', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(command.payload),
          });
          if (response.ok) {
            outputs = await response.json();
          } else {
            throw new Error(`Failed to generate morning brief: ${response.statusText}`);
          }
        }
      }

      await this.completeAgentRun(runId, outputs);
      
      // Update command status
      await supabase
        .from('commands')
        .update({ status: 'executed', updated_at: new Date().toISOString() })
        .eq('id', command.id);

    } catch (err: any) {
      console.error('Error executing command:', err);
      await this.failAgentRun(runId, err.message || 'Unknown error');
      
      await supabase
        .from('commands')
        .update({ status: 'failed', updated_at: new Date().toISOString() })
        .eq('id', command.id);
    }
  }
};
