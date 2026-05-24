export type WorkflowAgentStatus = 'success' | 'warning' | 'pending' | 'idle';

export interface WorkflowAgent {
  name: string;
  status: WorkflowAgentStatus;
  executionTime: string;
  tokens: number;
  model: string;
}
