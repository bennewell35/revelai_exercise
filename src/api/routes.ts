import { Router } from 'express';
import { journeysController } from './journeys.controller';
import { runsController } from './runs.controller';

/**
 * API routes configuration
 */
export function createRoutes(): Router {
  const router = Router();

  // Journey management routes
  router.post('/journeys', (req, res) => journeysController.createJourney(req, res));
  router.post('/journeys/:journeyId/trigger', (req, res) => journeysController.triggerJourney(req, res));

  // Journey run monitoring routes
  router.get('/journeys/runs/:runId', (req, res) => runsController.getRunStatus(req, res));

  // Health check endpoint
  router.get('/health', (req, res) => {
    res.status(200).json({ 
      status: 'healthy', 
      timestamp: new Date().toISOString(),
      service: 'revelai-journey-engine'
    });
  });

  return router;
}
