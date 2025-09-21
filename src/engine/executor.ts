import { v4 as uuidv4 } from 'uuid';
import { 
  Journey, 
  JourneyNode, 
  JourneyRun, 
  PatientContext, 
  ActionNode, 
  DelayNode, 
  ConditionalNode,
  ConditionOperator 
} from './models';
import { db } from '../db/memory';

/**
 * Core journey execution engine
 * Handles orchestration of patient journeys with async processing
 */
export class JourneyExecutor {
  private activeTimeouts: Map<string, NodeJS.Timeout> = new Map();

  /**
   * Start a new journey execution for a patient
   */
  async startJourney(journeyId: string, patientContext: PatientContext): Promise<string> {
    const journey = await db.getJourney(journeyId);
    if (!journey) {
      throw new Error(`Journey with ID ${journeyId} not found`);
    }

    const runId = uuidv4();
    const run: JourneyRun = {
      runId,
      journeyId,
      patientContext,
      status: 'in_progress',
      currentNodeId: journey.start_node_id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db.saveRun(run);
    
    // Start processing asynchronously
    this.processNextNode(runId).catch(error => {
      console.error(`Error processing journey run ${runId}:`, error);
      this.markRunAsFailed(runId, error.message);
    });

    return runId;
  }

  /**
   * Process the next node in the journey
   */
  private async processNextNode(runId: string): Promise<void> {
    const run = await db.getRun(runId);
    if (!run || run.status !== 'in_progress') {
      return;
    }

    if (!run.currentNodeId) {
      // Journey completed
      await this.completeRun(runId);
      return;
    }

    const journey = await db.getJourney(run.journeyId);
    if (!journey) {
      throw new Error(`Journey ${run.journeyId} not found`);
    }

    const currentNode = journey.nodes.find(node => node.id === run.currentNodeId);
    if (!currentNode) {
      throw new Error(`Node ${run.currentNodeId} not found in journey ${journey.id}`);
    }

    await this.executeNode(runId, currentNode, run.patientContext);
  }

  /**
   * Execute a specific node based on its type
   */
  private async executeNode(runId: string, node: JourneyNode, patientContext: PatientContext): Promise<void> {
    console.log(`[Run ${runId}] Executing node ${node.id} (${node.type})`);

    switch (node.type) {
      case 'MESSAGE':
        await this.executeMessageNode(runId, node as ActionNode);
        break;
      case 'DELAY':
        await this.executeDelayNode(runId, node as DelayNode);
        break;
      case 'CONDITIONAL':
        await this.executeConditionalNode(runId, node as ConditionalNode, patientContext);
        break;
      default:
        throw new Error(`Unknown node type: ${(node as any).type}`);
    }
  }

  /**
   * Execute a MESSAGE node - stub implementation with console.log
   */
  private async executeMessageNode(runId: string, node: ActionNode): Promise<void> {
    const run = await db.getRun(runId);
    if (!run) return;

    // Stub: In production, this would send actual messages via SMS/email/push
    console.log(`Sending message to patient ${run.patientContext.id}: ${node.message}`);
    
    // Move to next node
    await this.moveToNextNode(runId, node.next_node_id);
  }

  /**
   * Execute a DELAY node - implements async waiting
   */
  private async executeDelayNode(runId: string, node: DelayNode): Promise<void> {
    console.log(`[Run ${runId}] Waiting ${node.duration_seconds} seconds...`);
    
    // Clear any existing timeout for this run
    const existingTimeout = this.activeTimeouts.get(runId);
    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }

    // Set new timeout
    const timeout = setTimeout(async () => {
      this.activeTimeouts.delete(runId);
      try {
        await this.moveToNextNode(runId, node.next_node_id);
      } catch (error) {
        console.error(`Error after delay for run ${runId}:`, error);
        await this.markRunAsFailed(runId, (error as Error).message);
      }
    }, node.duration_seconds * 1000);

    this.activeTimeouts.set(runId, timeout);
  }

  /**
   * Execute a CONDITIONAL node - evaluates patient data and branches
   */
  private async executeConditionalNode(runId: string, node: ConditionalNode, patientContext: PatientContext): Promise<void> {
    const conditionResult = this.evaluateCondition(node.condition, patientContext);
    console.log(`[Run ${runId}] Condition "${node.condition.field} ${node.condition.operator} ${node.condition.value}" evaluated to: ${conditionResult}`);
    
    const nextNodeId = conditionResult ? node.on_true_next_node_id : node.on_false_next_node_id;
    await this.moveToNextNode(runId, nextNodeId);
  }

  /**
   * Evaluate a condition against patient context
   */
  private evaluateCondition(condition: { field: string; operator: string; value: any }, patientContext: PatientContext): boolean {
    const fieldValue = this.getFieldValue(condition.field, patientContext);
    const operator = condition.operator as ConditionOperator;
    const expectedValue = condition.value;

    switch (operator) {
      case '>':
      case 'gt':
        return fieldValue > expectedValue;
      case '<':
      case 'lt':
        return fieldValue < expectedValue;
      case '>=':
      case 'gte':
        return fieldValue >= expectedValue;
      case '<=':
      case 'lte':
        return fieldValue <= expectedValue;
      case '=':
      case 'eq':
        return fieldValue === expectedValue;
      case '!=':
      case 'ne':
        return fieldValue !== expectedValue;
      default:
        throw new Error(`Unsupported operator: ${operator}`);
    }
  }

  /**
   * Extract field value from patient context using dot notation
   */
  private getFieldValue(field: string, patientContext: PatientContext): any {
    // Handle simple field access (e.g., 'age', 'language', 'condition')
    // In production, this could support nested field access like 'patient.demographics.age'
    const fieldParts = field.split('.');
    let value: any = patientContext;
    
    for (const part of fieldParts) {
      if (value && typeof value === 'object' && part in value) {
        value = value[part];
      } else {
        throw new Error(`Field '${field}' not found in patient context`);
      }
    }
    
    return value;
  }

  /**
   * Move to the next node in the journey
   */
  private async moveToNextNode(runId: string, nextNodeId: string | null): Promise<void> {
    await db.updateRun(runId, {
      currentNodeId: nextNodeId,
    });

    // Continue processing
    await this.processNextNode(runId);
  }

  /**
   * Mark a journey run as completed
   */
  private async completeRun(runId: string): Promise<void> {
    console.log(`[Run ${runId}] Journey completed successfully`);
    await db.updateRun(runId, {
      status: 'completed',
      currentNodeId: null,
      completedAt: new Date(),
    });
  }

  /**
   * Mark a journey run as failed
   */
  private async markRunAsFailed(runId: string, errorMessage: string): Promise<void> {
    console.error(`[Run ${runId}] Journey failed: ${errorMessage}`);
    await db.updateRun(runId, {
      status: 'failed',
      completedAt: new Date(),
    });

    // Clear any active timeouts
    const timeout = this.activeTimeouts.get(runId);
    if (timeout) {
      clearTimeout(timeout);
      this.activeTimeouts.delete(runId);
    }
  }

  /**
   * Cancel a running journey (useful for cleanup/testing)
   */
  async cancelRun(runId: string): Promise<void> {
    const timeout = this.activeTimeouts.get(runId);
    if (timeout) {
      clearTimeout(timeout);
      this.activeTimeouts.delete(runId);
    }

    await db.updateRun(runId, {
      status: 'failed',
      completedAt: new Date(),
    });
  }

  /**
   * Get status of a journey run
   */
  async getRunStatus(runId: string): Promise<JourneyRun | null> {
    return await db.getRun(runId);
  }
}

// Singleton instance
export const journeyExecutor = new JourneyExecutor();
