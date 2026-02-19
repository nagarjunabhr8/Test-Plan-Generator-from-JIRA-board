import axios, { AxiosInstance } from 'axios';
import type { AxiosError } from 'axios';
import { JiraTicket, JiraConfig, RecentTicket } from '../types';
import { logger } from '../utils/logger';
import { getDatabase } from '../utils/database';
import { settingsService } from './settings';

export class JiraService {
  private client: AxiosInstance | null = null;

  // Normalize base URL by removing trailing slash
  private normalizeBaseUrl(url: string): string {
    return url.replace(/\/$/, '');
  }

  // Initialize JIRA client with config
  async initialize(): Promise<boolean> {
    try {
      const config = await settingsService.getJiraConfig();
      if (!config) {
        logger.warn('JIRA config not found');
        return false;
      }

      const baseUrl = this.normalizeBaseUrl(config.baseUrl);

      this.client = axios.create({
        baseURL: `${baseUrl}/rest/api/3`,
        auth: {
          username: config.email,
          password: config.apiToken,
        },
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      });

      return true;
    } catch (error) {
      logger.error('Failed to initialize JIRA client:', error);
      return false;
    }
  }

  // Test JIRA connection
  async testConnection(config: JiraConfig): Promise<{ success: boolean; message: string }> {
    try {
      const baseUrl = this.normalizeBaseUrl(config.baseUrl);
      const testClient = axios.create({
        baseURL: `${baseUrl}/rest/api/3`,
        auth: {
          username: config.email,
          password: config.apiToken,
        },
        timeout: 5000,
      });

      const response = await testClient.get('/myself');
      
      if (response.status === 200) {
        return { success: true, message: `Connected as ${response.data.displayName}` };
      }
      
      return { success: false, message: 'Connection failed' };
    } catch (error) {
      const axiosError = error as AxiosError;
      logger.error('JIRA connection test failed:', (axiosError as Error).message);
      
      if (axiosError.response?.status === 401) {
        return { success: false, message: 'Invalid credentials' };
      }
      if (axiosError.response?.status === 404) {
        return { success: false, message: 'Invalid JIRA base URL' };
      }
      
      return { success: false, message: `Connection error: ${axiosError.message}` };
    }
  }

  // Fetch JIRA ticket with retry logic
  async fetchTicket(ticketId: string): Promise<JiraTicket> {
    if (!this.client) {
      const initialized = await this.initialize();
      if (!initialized) {
        throw new Error('JIRA client not initialized. Please configure JIRA settings first.');
      }
    }

    const maxRetries = 3;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        logger.info(`Fetching JIRA ticket ${ticketId}, attempt ${attempt}`);
        
        const response = await this.client!.get(`/issue/${ticketId}`, {
          params: {
            fields: 'summary,description,priority,status,assignee,labels,attachment',
          },
        });

        const data = response.data;
        const fields = data.fields;

        // Parse acceptance criteria from description
        const acceptanceCriteria = this.parseAcceptanceCriteria(fields.description);

        const ticket: JiraTicket = {
          ticketId: data.key,
          summary: fields.summary || '',
          description: this.extractTextFromADF(fields.description),
          acceptanceCriteria,
          priority: fields.priority?.name || 'Medium',
          status: fields.status?.name || 'Unknown',
          assignee: fields.assignee?.displayName,
          labels: fields.labels || [],
          attachments: fields.attachment?.map((att: any) => ({
            id: att.id,
            filename: att.filename,
            size: att.size,
            contentType: att.mimeType,
          })),
        };

        // Save to recent tickets
        await this.saveRecentTicket(ticket);

        logger.info(`Successfully fetched ticket ${ticketId}`);
        return ticket;
      } catch (error) {
        lastError = error as Error;
        const axiosError = error as AxiosError;
        
        if ((axiosError as any).response?.status === 404) {
          throw new Error(`Ticket ${ticketId} not found`);
        }
        
        if (attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 1000; // Exponential backoff
          logger.warn(`Attempt ${attempt} failed, retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw new Error(`Failed to fetch ticket after ${maxRetries} attempts: ${lastError?.message}`);
  }

  // Parse acceptance criteria from description
  private parseAcceptanceCriteria(description: any): string | undefined {
    if (!description) return undefined;
    
    const text = this.extractTextFromADF(description);
    const lines = text.split('\n');
    const acceptanceSection: string[] = [];
    let inAcceptanceSection = false;

    for (const line of lines) {
      const lowerLine = line.toLowerCase();
      if (lowerLine.includes('acceptance criteria') || lowerLine.includes('acceptance:')) {
        inAcceptanceSection = true;
        continue;
      }
      if (inAcceptanceSection) {
        if (line.trim() === '' || lowerLine.includes('notes') || lowerLine.includes('technical')) {
          break;
        }
        acceptanceSection.push(line.trim());
      }
    }

    return acceptanceSection.length > 0 ? acceptanceSection.join('\n') : undefined;
  }

  // Extract text from Atlassian Document Format (ADF)
  private extractTextFromADF(content: any): string {
    if (!content) return '';
    
    if (typeof content === 'string') return content;
    
    let text = '';
    
    if (content.content) {
      for (const node of content.content) {
        text += this.extractTextFromADF(node) + '\n';
      }
    }
    
    if (content.text) {
      text += content.text;
    }
    
    return text.trim();
  }

  // Save recent ticket to database
  private async saveRecentTicket(ticket: JiraTicket): Promise<void> {
    try {
      const db = getDatabase();
      await new Promise<void>((resolve, reject) => {
        db.run(
          `INSERT OR REPLACE INTO recent_tickets (ticket_id, summary, fetched_at)
           VALUES (?, ?, CURRENT_TIMESTAMP)`,
          [ticket.ticketId, ticket.summary],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    } catch (error) {
      logger.error('Failed to save recent ticket:', error);
    }
  }

  // Get recent tickets
  async getRecentTickets(limit: number = 5): Promise<RecentTicket[]> {
    try {
      const db = getDatabase();
      const rows = await new Promise<RecentTicket[]>((resolve, reject) => {
        db.all(
          `SELECT ticket_id as ticketId, summary, fetched_at as fetchedAt
           FROM recent_tickets
           ORDER BY fetched_at DESC
           LIMIT ?`,
          [limit],
          (err, rows) => {
            if (err) reject(err);
            else resolve(rows as RecentTicket[]);
          }
        );
      });
      return rows;
    } catch (error) {
      logger.error('Failed to get recent tickets:', error);
      return [];
    }
  }
}

export const jiraService = new JiraService();
