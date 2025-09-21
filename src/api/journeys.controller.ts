import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Journey, PatientContext } from '../engine/models';
import { db } from '../db/memory';
import { journeyExecutor } from '../engine/executor';

/**
 * Controller for journey management endpoints
 */
export class JourneysController {
  /**
   * POST /journeys
   * Creates and stores a new journey definition
   */
  async createJourney(req: Request, res: Response): Promise<void> {
    try {
      const journeyData = req.body as Omit<Journey, 'id'>;
      
      // Validate required fields
      if (!journeyData.name || !journeyData.start_node_id || !journeyData.nodes) {
        res.status(400).json({
          error: 'Missing required fields: name, start_node_id, nodes'
        });
        return;
      }

      // Validate that start_node_id exists in nodes
      const startNodeExists = journeyData.nodes.some(node => node.id === journeyData.start_node_id);
      if (!startNodeExists) {
        res.status(400).json({
          error: `start_node_id '${journeyData.start_node_id}' not found in nodes`
        });
        return;
      }

      // Validate node structure
      const validationError = this.validateNodes(journeyData.nodes);
      if (validationError) {
        res.status(400).json({ error: validationError });
        return;
      }

      const journeyId = uuidv4();
      const journey: Journey = {
        id: journeyId,
        ...journeyData
      };

      await db.saveJourney(journey);

      res.status(201).json({ journeyId });
    } catch (error) {
      console.error('Error creating journey:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: (error as Error).message 
      });
    }
  }

  /**
   * POST /journeys/:journeyId/trigger
   * Starts a new execution run of a specific journey for a patient
   */
  async triggerJourney(req: Request, res: Response): Promise<void> {
    try {
      const { journeyId } = req.params;
      const patientContext = req.body as PatientContext;

      // Validate journeyId parameter
      if (!journeyId) {
        res.status(400).json({
          error: 'journeyId parameter is required'
        });
        return;
      }

      // Validate patient context
      if (!patientContext.id || !patientContext.age || !patientContext.language || !patientContext.condition) {
        res.status(400).json({
          error: 'Missing required patient context fields: id, age, language, condition'
        });
        return;
      }

      // Validate language and condition values
      if (!['en', 'es'].includes(patientContext.language)) {
        res.status(400).json({
          error: 'Invalid language. Must be "en" or "es"'
        });
        return;
      }

      if (!['hip_replacement', 'knee_replacement'].includes(patientContext.condition)) {
        res.status(400).json({
          error: 'Invalid condition. Must be "hip_replacement" or "knee_replacement"'
        });
        return;
      }

      // Check if journey exists
      const journey = await db.getJourney(journeyId);
      if (!journey) {
        res.status(404).json({
          error: `Journey with ID ${journeyId} not found`
        });
        return;
      }

      // Start the journey execution
      const runId = await journeyExecutor.startJourney(journeyId, patientContext);

      // Set Location header as specified in requirements
      res.setHeader('Location', `/journeys/runs/${runId}`);
      res.status(202).json({ runId });
    } catch (error) {
      console.error('Error triggering journey:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: (error as Error).message 
      });
    }
  }

  /**
   * Validate journey nodes structure
   */
  private validateNodes(nodes: any[]): string | null {
    if (!Array.isArray(nodes) || nodes.length === 0) {
      return 'Nodes must be a non-empty array';
    }

    for (const node of nodes) {
      if (!node.id || !node.type) {
        return 'Each node must have id and type fields';
      }

      switch (node.type) {
        case 'MESSAGE':
          if (!node.message) {
            return `MESSAGE node ${node.id} must have a message field`;
          }
          break;
        case 'DELAY':
          if (typeof node.duration_seconds !== 'number' || node.duration_seconds < 0) {
            return `DELAY node ${node.id} must have a valid duration_seconds field`;
          }
          break;
        case 'CONDITIONAL':
          if (!node.condition || !node.condition.field || !node.condition.operator) {
            return `CONDITIONAL node ${node.id} must have a valid condition with field and operator`;
          }
          break;
        default:
          return `Unknown node type: ${node.type}`;
      }
    }

    return null;
  }
}

export const journeysController = new JourneysController();
