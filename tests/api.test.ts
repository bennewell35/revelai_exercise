import request from 'supertest';
import App from '../src/index';
import { db } from '../src/db/memory';
import { Journey, PatientContext } from '../src/engine/models';

describe('API Endpoints', () => {
  let app: App;
  let server: any;

  beforeAll(() => {
    app = new App();
    server = app.app;
  });

  beforeEach(async () => {
    await db.clearAll();
  });

  afterEach(async () => {
    await db.clearAll();
  });

  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(server)
        .get('/api/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'healthy');
      expect(response.body).toHaveProperty('service', 'revelai-journey-engine');
    });
  });

  describe('POST /api/journeys', () => {
    it('should create a new journey successfully', async () => {
      const journeyData = {
        name: 'Test Journey',
        start_node_id: 'node-1',
        nodes: [
          {
            id: 'node-1',
            type: 'MESSAGE',
            message: 'Welcome message',
            next_node_id: null
          }
        ]
      };

      const response = await request(server)
        .post('/api/journeys')
        .send(journeyData)
        .expect(201);

      expect(response.body).toHaveProperty('journeyId');
      expect(typeof response.body.journeyId).toBe('string');
    });

    it('should validate required fields', async () => {
      const invalidJourney = {
        name: 'Test Journey'
        // Missing start_node_id and nodes
      };

      const response = await request(server)
        .post('/api/journeys')
        .send(invalidJourney)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Missing required fields');
    });

    it('should validate start_node_id exists in nodes', async () => {
      const invalidJourney = {
        name: 'Test Journey',
        start_node_id: 'non-existent-node',
        nodes: [
          {
            id: 'node-1',
            type: 'MESSAGE',
            message: 'Welcome message',
            next_node_id: null
          }
        ]
      };

      const response = await request(server)
        .post('/api/journeys')
        .send(invalidJourney)
        .expect(400);

      expect(response.body.error).toContain('start_node_id');
      expect(response.body.error).toContain('not found in nodes');
    });

    it('should validate node structure', async () => {
      const invalidJourney = {
        name: 'Test Journey',
        start_node_id: 'node-1',
        nodes: [
          {
            id: 'node-1',
            type: 'MESSAGE'
            // Missing message field
          }
        ]
      };

      const response = await request(server)
        .post('/api/journeys')
        .send(invalidJourney)
        .expect(400);

      expect(response.body.error).toContain('must have a message field');
    });
  });

  describe('POST /api/journeys/:journeyId/trigger', () => {
    let journeyId: string;

    beforeEach(async () => {
      // Create a test journey
      const journeyData = {
        name: 'Test Journey',
        start_node_id: 'node-1',
        nodes: [
          {
            id: 'node-1',
            type: 'MESSAGE',
            message: 'Welcome to your journey!',
            next_node_id: 'node-2'
          },
          {
            id: 'node-2',
            type: 'DELAY',
            duration_seconds: 1,
            next_node_id: 'node-3'
          },
          {
            id: 'node-3',
            type: 'MESSAGE',
            message: 'Journey completed!',
            next_node_id: null
          }
        ]
      };

      const response = await request(server)
        .post('/api/journeys')
        .send(journeyData);

      journeyId = response.body.journeyId;
    });

    it('should trigger a journey successfully', async () => {
      const patientContext: PatientContext = {
        id: 'patient-123',
        age: 65,
        language: 'en',
        condition: 'hip_replacement'
      };

      const response = await request(server)
        .post(`/api/journeys/${journeyId}/trigger`)
        .send(patientContext)
        .expect(202);

      expect(response.body).toHaveProperty('runId');
      expect(typeof response.body.runId).toBe('string');
      expect(response.headers).toHaveProperty('location');
      expect(response.headers.location).toContain('/journeys/runs/');
    });

    it('should validate patient context fields', async () => {
      const invalidPatient = {
        id: 'patient-123',
        age: 65
        // Missing language and condition
      };

      const response = await request(server)
        .post(`/api/journeys/${journeyId}/trigger`)
        .send(invalidPatient)
        .expect(400);

      expect(response.body.error).toContain('Missing required patient context fields');
    });

    it('should validate language values', async () => {
      const invalidPatient = {
        id: 'patient-123',
        age: 65,
        language: 'fr', // Invalid language
        condition: 'hip_replacement'
      };

      const response = await request(server)
        .post(`/api/journeys/${journeyId}/trigger`)
        .send(invalidPatient)
        .expect(400);

      expect(response.body.error).toContain('Invalid language');
    });

    it('should validate condition values', async () => {
      const invalidPatient = {
        id: 'patient-123',
        age: 65,
        language: 'en',
        condition: 'heart_surgery' // Invalid condition
      };

      const response = await request(server)
        .post(`/api/journeys/${journeyId}/trigger`)
        .send(invalidPatient)
        .expect(400);

      expect(response.body.error).toContain('Invalid condition');
    });

    it('should return 404 for non-existent journey', async () => {
      const patientContext: PatientContext = {
        id: 'patient-123',
        age: 65,
        language: 'en',
        condition: 'hip_replacement'
      };

      const response = await request(server)
        .post('/api/journeys/non-existent-id/trigger')
        .send(patientContext)
        .expect(404);

      expect(response.body.error).toContain('Journey with ID non-existent-id not found');
    });
  });

  describe('GET /api/journeys/runs/:runId', () => {
    let runId: string;

    beforeEach(async () => {
      // Create and trigger a journey
      const journeyData = {
        name: 'Test Journey',
        start_node_id: 'node-1',
        nodes: [
          {
            id: 'node-1',
            type: 'MESSAGE',
            message: 'Welcome!',
            next_node_id: null
          }
        ]
      };

      const journeyResponse = await request(server)
        .post('/api/journeys')
        .send(journeyData);

      const patientContext: PatientContext = {
        id: 'patient-123',
        age: 65,
        language: 'en',
        condition: 'hip_replacement'
      };

      const triggerResponse = await request(server)
        .post(`/api/journeys/${journeyResponse.body.journeyId}/trigger`)
        .send(patientContext);

      runId = triggerResponse.body.runId;
    });

    it('should return run status successfully', async () => {
      const response = await request(server)
        .get(`/api/journeys/runs/${runId}`)
        .expect(200);

      expect(response.body).toHaveProperty('runId', runId);
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('patientContext');
      expect(response.body).toHaveProperty('createdAt');
      expect(response.body).toHaveProperty('updatedAt');
      expect(['in_progress', 'completed', 'failed']).toContain(response.body.status);
    });

    it('should return 404 for non-existent run', async () => {
      const response = await request(server)
        .get('/api/journeys/runs/non-existent-run-id')
        .expect(404);

      expect(response.body.error).toContain('Journey run with ID non-existent-run-id not found');
    });
  });

  describe('Integration Test - Complete Journey Flow', () => {
    it('should execute a complete journey with conditional branching', async () => {
      // Create a complex journey
      const journeyData = {
        name: 'Age-based Care Journey',
        start_node_id: 'welcome',
        nodes: [
          {
            id: 'welcome',
            type: 'MESSAGE',
            message: 'Welcome to your personalized care journey!',
            next_node_id: 'age-check'
          },
          {
            id: 'age-check',
            type: 'CONDITIONAL',
            condition: {
              field: 'age',
              operator: '>=',
              value: 65
            },
            on_true_next_node_id: 'senior-care',
            on_false_next_node_id: 'standard-care'
          },
          {
            id: 'senior-care',
            type: 'MESSAGE',
            message: 'You qualify for our senior care program.',
            next_node_id: 'completion'
          },
          {
            id: 'standard-care',
            type: 'MESSAGE',
            message: 'Here are your standard care instructions.',
            next_node_id: 'completion'
          },
          {
            id: 'completion',
            type: 'MESSAGE',
            message: 'Thank you for choosing our care program!',
            next_node_id: null
          }
        ]
      };

      // Create journey
      const journeyResponse = await request(server)
        .post('/api/journeys')
        .send(journeyData)
        .expect(201);

      const journeyId = journeyResponse.body.journeyId;

      // Trigger journey for senior patient
      const seniorPatient: PatientContext = {
        id: 'senior-patient-123',
        age: 75,
        language: 'en',
        condition: 'hip_replacement'
      };

      const triggerResponse = await request(server)
        .post(`/api/journeys/${journeyId}/trigger`)
        .send(seniorPatient)
        .expect(202);

      const runId = triggerResponse.body.runId;

      // Wait for journey to complete
      await new Promise(resolve => setTimeout(resolve, 200));

      // Check final status
      const statusResponse = await request(server)
        .get(`/api/journeys/runs/${runId}`)
        .expect(200);

      expect(statusResponse.body.status).toBe('completed');
      expect(statusResponse.body.currentNodeId).toBeNull();
      expect(statusResponse.body.completedAt).toBeTruthy();
    });
  });
});
