import express from 'express';
import cors from 'cors';
import { createRoutes } from './api/routes';

/**
 * RevelAi Journey Engine - Main Application
 */
class App {
  public app: express.Application;
  private port: number;

  constructor() {
    this.app = express();
    this.port = parseInt(process.env.PORT || '3000', 10);
    this.initializeMiddleware();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddleware(): void {
    // Enable CORS for all routes
    this.app.use(cors());
    
    // Parse JSON bodies
    this.app.use(express.json({ limit: '10mb' }));
    
    // Parse URL-encoded bodies
    this.app.use(express.urlencoded({ extended: true }));
    
    // Request logging middleware
    this.app.use((req, res, next) => {
      console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
      next();
    });
  }

  private initializeRoutes(): void {
    // API routes
    this.app.use('/api', createRoutes());
    
    // Root endpoint
    this.app.get('/', (req, res) => {
      res.json({
        service: 'RevelAi Journey Engine',
        version: '1.0.0',
        status: 'running',
        endpoints: {
          health: '/api/health',
          createJourney: 'POST /api/journeys',
          triggerJourney: 'POST /api/journeys/:journeyId/trigger',
          getRunStatus: 'GET /api/journeys/runs/:runId'
        }
      });
    });
  }

  private initializeErrorHandling(): void {
    // 404 handler
    this.app.use('*', (req, res) => {
      res.status(404).json({
        error: 'Endpoint not found',
        path: req.originalUrl,
        method: req.method
      });
    });

    // Global error handler
    this.app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
      console.error('Unhandled error:', error);
      res.status(500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
      });
    });
  }

  public listen(): void {
    this.app.listen(this.port, () => {
      console.log(`🚀 RevelAi Journey Engine is running on port ${this.port}`);
      console.log(`📋 API Documentation: http://localhost:${this.port}/`);
      console.log(`💚 Health Check: http://localhost:${this.port}/api/health`);
    });
  }
}

// Start the application
if (require.main === module) {
  const app = new App();
  app.listen();
}

export default App;
