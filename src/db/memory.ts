import { Journey, JourneyRun } from '../engine/models';

/**
 * Simple in-memory database for storing journeys and runs
 * In production, this would be replaced with PostgreSQL/MongoDB
 */
export class MemoryDatabase {
  private journeys: Map<string, Journey> = new Map();
  private runs: Map<string, JourneyRun> = new Map();

  // Journey operations
  async saveJourney(journey: Journey): Promise<void> {
    this.journeys.set(journey.id, { ...journey });
  }

  async getJourney(journeyId: string): Promise<Journey | null> {
    const journey = this.journeys.get(journeyId);
    return journey ? { ...journey } : null;
  }

  async getAllJourneys(): Promise<Journey[]> {
    return Array.from(this.journeys.values()).map(j => ({ ...j }));
  }

  // Run operations
  async saveRun(run: JourneyRun): Promise<void> {
    this.runs.set(run.runId, { ...run });
  }

  async getRun(runId: string): Promise<JourneyRun | null> {
    const run = this.runs.get(runId);
    return run ? { ...run } : null;
  }

  async updateRun(runId: string, updates: Partial<JourneyRun>): Promise<void> {
    const existingRun = this.runs.get(runId);
    if (!existingRun) {
      throw new Error(`Run with ID ${runId} not found`);
    }
    
    const updatedRun = {
      ...existingRun,
      ...updates,
      updatedAt: new Date(),
    };
    
    this.runs.set(runId, updatedRun);
  }

  async getAllRuns(): Promise<JourneyRun[]> {
    return Array.from(this.runs.values()).map(r => ({ ...r }));
  }

  // Utility methods for testing
  async clearAll(): Promise<void> {
    this.journeys.clear();
    this.runs.clear();
  }

  async getRunsByJourney(journeyId: string): Promise<JourneyRun[]> {
    return Array.from(this.runs.values())
      .filter(run => run.journeyId === journeyId)
      .map(r => ({ ...r }));
  }
}

// Singleton instance
export const db = new MemoryDatabase();
