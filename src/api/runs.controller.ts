import { Request, Response } from 'express';
import { journeyExecutor } from '../engine/executor';

/**
 * Controller for journey run monitoring endpoints
 */
export class RunsController {
  /**
   * GET /journeys/runs/:runId
   * Monitors the status of a specific journey run
   */
  async getRunStatus(req: Request, res: Response): Promise<void> {
    try {
      const { runId } = req.params;

      if (!runId) {
        res.status(400).json({
          error: 'runId parameter is required'
        });
        return;
      }

      const run = await journeyExecutor.getRunStatus(runId);
      
      if (!run) {
        res.status(404).json({
          error: `Journey run with ID ${runId} not found`
        });
        return;
      }

      // Return the run status as specified in requirements
      res.status(200).json({
        runId: run.runId,
        status: run.status,
        currentNodeId: run.currentNodeId,
        patientContext: run.patientContext,
        createdAt: run.createdAt,
        updatedAt: run.updatedAt,
        completedAt: run.completedAt
      });
    } catch (error) {
      console.error('Error getting run status:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: (error as Error).message 
      });
    }
  }
}

export const runsController = new RunsController();
