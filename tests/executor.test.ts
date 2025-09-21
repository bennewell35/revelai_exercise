import { JourneyExecutor } from '../src/engine/executor';
import { Journey, PatientContext, JourneyNode } from '../src/engine/models';
import { db } from '../src/db/memory';

describe('JourneyExecutor', () => {
  let executor: JourneyExecutor;
  
  beforeEach(async () => {
    executor = new JourneyExecutor();
    await db.clearAll();
  });

  afterEach(async () => {
    await db.clearAll();
  });

  describe('Linear Journey Execution', () => {
    it('should execute a simple linear journey with MESSAGE nodes', async () => {
      const journey: Journey = {
        id: 'journey-1',
        name: 'Simple Welcome Journey',
        start_node_id: 'node-1',
        nodes: [
          {
            id: 'node-1',
            type: 'MESSAGE',
            message: 'Welcome to your care journey!',
            next_node_id: 'node-2'
          },
          {
            id: 'node-2',
            type: 'MESSAGE',
            message: 'We will be with you every step of the way.',
            next_node_id: null
          }
        ]
      };

      const patientContext: PatientContext = {
        id: 'patient-123',
        age: 65,
        language: 'en',
        condition: 'hip_replacement'
      };

      await db.saveJourney(journey);
      const runId = await executor.startJourney(journey.id, patientContext);

      // Wait for execution to complete
      await new Promise(resolve => setTimeout(resolve, 100));

      const run = await executor.getRunStatus(runId);
      expect(run).toBeTruthy();
      expect(run!.status).toBe('completed');
      expect(run!.currentNodeId).toBeNull();
      expect(run!.completedAt).toBeTruthy();
    });
  });

  describe('Conditional Journey Execution', () => {
    it('should branch correctly based on patient age', async () => {
      const journey: Journey = {
        id: 'journey-2',
        name: 'Age-based Journey',
        start_node_id: 'condition-1',
        nodes: [
          {
            id: 'condition-1',
            type: 'CONDITIONAL',
            condition: {
              field: 'age',
              operator: '>',
              value: 60
            },
            on_true_next_node_id: 'senior-message',
            on_false_next_node_id: 'general-message'
          },
          {
            id: 'senior-message',
            type: 'MESSAGE',
            message: 'Special care instructions for seniors',
            next_node_id: null
          },
          {
            id: 'general-message',
            type: 'MESSAGE',
            message: 'General care instructions',
            next_node_id: null
          }
        ]
      };

      await db.saveJourney(journey);

      // Test senior patient (age > 60)
      const seniorPatient: PatientContext = {
        id: 'senior-patient',
        age: 75,
        language: 'en',
        condition: 'hip_replacement'
      };

      const seniorRunId = await executor.startJourney(journey.id, seniorPatient);
      await new Promise(resolve => setTimeout(resolve, 100));

      const seniorRun = await executor.getRunStatus(seniorRunId);
      expect(seniorRun!.status).toBe('completed');

      // Test younger patient (age <= 60)
      const youngPatient: PatientContext = {
        id: 'young-patient',
        age: 45,
        language: 'en',
        condition: 'knee_replacement'
      };

      const youngRunId = await executor.startJourney(journey.id, youngPatient);
      await new Promise(resolve => setTimeout(resolve, 100));

      const youngRun = await executor.getRunStatus(youngRunId);
      expect(youngRun!.status).toBe('completed');
    });

    it('should handle different condition operators', async () => {
      const journey: Journey = {
        id: 'journey-3',
        name: 'Operator Test Journey',
        start_node_id: 'condition-eq',
        nodes: [
          {
            id: 'condition-eq',
            type: 'CONDITIONAL',
            condition: {
              field: 'language',
              operator: '=',
              value: 'es'
            },
            on_true_next_node_id: 'spanish-message',
            on_false_next_node_id: 'english-message'
          },
          {
            id: 'spanish-message',
            type: 'MESSAGE',
            message: 'Mensaje en español',
            next_node_id: null
          },
          {
            id: 'english-message',
            type: 'MESSAGE',
            message: 'Message in English',
            next_node_id: null
          }
        ]
      };

      await db.saveJourney(journey);

      const spanishPatient: PatientContext = {
        id: 'spanish-patient',
        age: 50,
        language: 'es',
        condition: 'hip_replacement'
      };

      const runId = await executor.startJourney(journey.id, spanishPatient);
      await new Promise(resolve => setTimeout(resolve, 100));

      const run = await executor.getRunStatus(runId);
      expect(run!.status).toBe('completed');
    });
  });

  describe('Delay Journey Execution', () => {
    it('should handle DELAY nodes correctly', async () => {
      const journey: Journey = {
        id: 'journey-4',
        name: 'Delay Test Journey',
        start_node_id: 'message-1',
        nodes: [
          {
            id: 'message-1',
            type: 'MESSAGE',
            message: 'Starting your journey...',
            next_node_id: 'delay-1'
          },
          {
            id: 'delay-1',
            type: 'DELAY',
            duration_seconds: 1, // 1 second delay for testing
            next_node_id: 'message-2'
          },
          {
            id: 'message-2',
            type: 'MESSAGE',
            message: 'Journey completed after delay!',
            next_node_id: null
          }
        ]
      };

      const patientContext: PatientContext = {
        id: 'patient-delay',
        age: 55,
        language: 'en',
        condition: 'knee_replacement'
      };

      await db.saveJourney(journey);
      const runId = await executor.startJourney(journey.id, patientContext);

      // Check initial status
      let run = await executor.getRunStatus(runId);
      expect(run!.status).toBe('in_progress');

      // Wait for delay to complete
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Check final status
      run = await executor.getRunStatus(runId);
      expect(run!.status).toBe('completed');
      expect(run!.completedAt).toBeTruthy();
    });
  });

  describe('Error Handling', () => {
    it('should handle non-existent journey', async () => {
      const patientContext: PatientContext = {
        id: 'patient-error',
        age: 40,
        language: 'en',
        condition: 'hip_replacement'
      };

      await expect(executor.startJourney('non-existent', patientContext))
        .rejects.toThrow('Journey with ID non-existent not found');
    });

    it('should handle invalid node references', async () => {
      const journey: Journey = {
        id: 'journey-error',
        name: 'Error Journey',
        start_node_id: 'non-existent-node',
        nodes: [
          {
            id: 'valid-node',
            type: 'MESSAGE',
            message: 'This node exists',
            next_node_id: null
          }
        ]
      };

      const patientContext: PatientContext = {
        id: 'patient-error',
        age: 40,
        language: 'en',
        condition: 'hip_replacement'
      };

      await db.saveJourney(journey);
      const runId = await executor.startJourney(journey.id, patientContext);

      // Wait for error to be processed
      await new Promise(resolve => setTimeout(resolve, 100));

      const run = await executor.getRunStatus(runId);
      expect(run!.status).toBe('failed');
    });
  });
});
