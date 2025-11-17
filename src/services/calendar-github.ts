import { Octokit } from '@octokit/rest';
import { CalendarEvent, NewEvent, Config } from '../types';

/**
 * GitHub-based Calendar Service
 * Uses GitHub Issues as calendar events
 */
export class GitHubCalendarService {
  private octokit: Octokit;
  private config: Config;
  private owner: string;
  private repo: string;

  constructor(config: Config) {
    this.config = config;
    this.octokit = new Octokit({
      auth: config.github.token,
    });

    const [owner, repo] = config.github.calendarRepo.split('/');
    if (!owner || !repo) {
      throw new Error(
        `Invalid CALENDAR_REPO format: "${config.github.calendarRepo}". Expected format: "owner/repo"`
      );
    }
    this.owner = owner;
    this.repo = repo;
  }

  /**
   * Parse event metadata from issue body
   * Format:
   * <!-- calendar-event
   * date: YYYY-MM-DD
   * time: HH:MM
   * duration: hours
   * -->
   */
  private parseEventMetadata(body: string | null): {
    date?: string;
    time?: string;
    duration?: number;
  } {
    if (!body) return {};

    const metadataMatch = body.match(/<!--\s*calendar-event\s*([\s\S]*?)-->/);
    if (!metadataMatch) return {};

    const metadataStr = metadataMatch[1];
    const metadata: { date?: string; time?: string; duration?: number } = {};

    const dateMatch = metadataStr.match(/date:\s*(\S+)/);
    if (dateMatch) metadata.date = dateMatch[1];

    const timeMatch = metadataStr.match(/time:\s*(\S+)/);
    if (timeMatch) metadata.time = timeMatch[1];

    const durationMatch = metadataStr.match(/duration:\s*(\d+)/);
    if (durationMatch) metadata.duration = parseInt(durationMatch[1], 10);

    return metadata;
  }

  /**
   * Format event metadata for issue body
   */
  private formatEventMetadata(event: NewEvent): string {
    let metadata = '<!-- calendar-event\n';
    metadata += `date: ${event.date}\n`;
    if (event.time) metadata += `time: ${event.time}\n`;
    if (event.duration) metadata += `duration: ${event.duration}\n`;
    metadata += '-->\n\n';
    return metadata;
  }

  /**
   * Get all calendar events from GitHub issues
   */
  async getEvents(startDate?: Date, endDate?: Date): Promise<CalendarEvent[]> {
    try {
      const { data: issues } = await this.octokit.issues.listForRepo({
        owner: this.owner,
        repo: this.repo,
        state: this.config.calendar.includeCompleted ? 'all' : 'open',
        per_page: 100,
        labels: 'calendar-event', // optional: use label to identify calendar events
      });

      const events: CalendarEvent[] = [];

      for (const issue of issues) {
        if (issue.pull_request) continue; // Skip PRs

        const metadata = this.parseEventMetadata(issue.body || null);

        // Skip issues without date metadata
        if (!metadata.date) continue;

        const eventDate = new Date(metadata.date);

        // Filter by date range if provided
        if (startDate && eventDate < startDate) continue;
        if (endDate && eventDate > endDate) continue;

        events.push({
          id: issue.id,
          issueNumber: issue.number,
          title: issue.title,
          description: issue.body?.replace(/<!--\s*calendar-event[\s\S]*?-->/, '').trim() || '',
          date: eventDate,
          time: metadata.time,
          duration: metadata.duration || this.config.calendar.defaultDuration,
          completed: issue.state === 'closed',
          labels: issue.labels.map(l => (typeof l === 'string' ? l : l.name || '')),
          url: issue.html_url,
        });
      }

      // Sort by date
      events.sort((a, b) => a.date.getTime() - b.date.getTime());

      return events;
    } catch (error) {
      console.error('Error fetching calendar events:', error);
      throw error;
    }
  }

  /**
   * Create a new calendar event as a GitHub issue
   */
  async createEvent(event: NewEvent): Promise<CalendarEvent> {
    try {
      const body = this.formatEventMetadata(event) + (event.description || '');

      const { data: issue } = await this.octokit.issues.create({
        owner: this.owner,
        repo: this.repo,
        title: event.title,
        body,
        labels: [...(event.labels || []), 'calendar-event'],
      });

      return {
        id: issue.id,
        issueNumber: issue.number,
        title: issue.title,
        description: event.description || '',
        date: new Date(event.date),
        time: event.time,
        duration: event.duration || this.config.calendar.defaultDuration,
        completed: false,
        labels: event.labels || [],
        url: issue.html_url,
      };
    } catch (error) {
      console.error('Error creating calendar event:', error);
      throw error;
    }
  }

  /**
   * Update an existing calendar event
   */
  async updateEvent(issueNumber: number, updates: Partial<NewEvent>): Promise<void> {
    try {
      const { data: issue } = await this.octokit.issues.get({
        owner: this.owner,
        repo: this.repo,
        issue_number: issueNumber,
      });

      const currentMetadata = this.parseEventMetadata(issue.body || null);
      const newMetadata = {
        date: updates.date || currentMetadata.date || '',
        time: updates.time || currentMetadata.time,
        duration: updates.duration || currentMetadata.duration,
      };

      let body = this.formatEventMetadata(newMetadata as NewEvent);
      body += updates.description || issue.body?.replace(/<!--\s*calendar-event[\s\S]*?-->/, '').trim() || '';

      await this.octokit.issues.update({
        owner: this.owner,
        repo: this.repo,
        issue_number: issueNumber,
        title: updates.title || issue.title,
        body,
        labels: updates.labels || issue.labels.map(l => (typeof l === 'string' ? l : l.name || '')),
      });
    } catch (error) {
      console.error('Error updating calendar event:', error);
      throw error;
    }
  }

  /**
   * Mark event as complete (close the issue)
   */
  async completeEvent(issueNumber: number): Promise<void> {
    try {
      await this.octokit.issues.update({
        owner: this.owner,
        repo: this.repo,
        issue_number: issueNumber,
        state: 'closed',
      });
    } catch (error) {
      console.error('Error completing calendar event:', error);
      throw error;
    }
  }

  /**
   * Delete event (close and add 'deleted' label)
   */
  async deleteEvent(issueNumber: number): Promise<void> {
    try {
      await this.octokit.issues.update({
        owner: this.owner,
        repo: this.repo,
        issue_number: issueNumber,
        state: 'closed',
        labels: ['deleted'],
      });
    } catch (error) {
      console.error('Error deleting calendar event:', error);
      throw error;
    }
  }

  /**
   * Verify that the calendar repository exists and is accessible
   */
  async verifyRepository(): Promise<boolean> {
    try {
      await this.octokit.repos.get({
        owner: this.owner,
        repo: this.repo,
      });
      return true;
    } catch (error: any) {
      if (error.status === 404) {
        return false;
      }
      throw error;
    }
  }

  /**
   * Create the calendar repository if it doesn't exist
   */
  async createRepository(): Promise<void> {
    try {
      await this.octokit.repos.createForAuthenticatedUser({
        name: this.repo,
        description: 'Personal calendar managed via GitHub issues',
        private: true,
        auto_init: true,
      });

      // Add calendar-event label
      await this.octokit.issues.createLabel({
        owner: this.owner,
        repo: this.repo,
        name: 'calendar-event',
        color: '0E8A16',
        description: 'Calendar event issue',
      });

      console.log(`Created repository: ${this.owner}/${this.repo}`);
    } catch (error) {
      console.error('Error creating repository:', error);
      throw error;
    }
  }
}
