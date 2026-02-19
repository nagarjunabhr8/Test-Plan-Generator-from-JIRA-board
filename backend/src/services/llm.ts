import axios from 'axios';
import type { AxiosError } from 'axios';
import Groq from 'groq-sdk';
import { LLMConfig, LLMMessage, LLMResponse, JiraTicket, Template } from '../types';
import { logger } from '../utils/logger';
import { settingsService } from './settings';

export class LLMService {
  private groqClient: Groq | null = null;

  // Initialize Groq client
  private async initGroq(): Promise<Groq> {
    if (!this.groqClient) {
      const config = await settingsService.getLLMConfig();
      if (!config.groqApiKey) {
        throw new Error('Groq API key not configured');
      }
      this.groqClient = new Groq({ apiKey: config.groqApiKey });
    }
    return this.groqClient;
  }

  // Test Groq connection
  async testGroqConnection(apiKey: string): Promise<{ success: boolean; message: string; models?: string[] }> {
    try {
      const client = new Groq({ apiKey });
      const models = await client.models.list();
      
      return {
        success: true,
        message: 'Connected to Groq API',
        models: models.data?.map(m => m.id).filter((id): id is string => !!id) || [],
      };
    } catch (error) {
      logger.error('Groq connection test failed:', error);
      return {
        success: false,
        message: `Connection failed: ${(error as Error).message}`,
      };
    }
  }

  // Test Ollama connection
  async testOllamaConnection(baseUrl: string): Promise<{ success: boolean; message: string; models?: string[] }> {
    try {
      // Normalize URL - remove trailing slash
      const normalizedUrl = baseUrl.replace(/\/$/, '');
      const response = await axios.get(`${normalizedUrl}/api/tags`, { timeout: 5000 });
      
      if (response.status === 200) {
        const models = (response.data as any).models?.map((m: any) => m.name) || [];
        return {
          success: true,
          message: 'Connected to Ollama',
          models,
        };
      }
      
      return { success: false, message: 'Connection failed' };
    } catch (error) {
      logger.error('Ollama connection test failed:', error);
      return {
        success: false,
        message: `Connection failed: ${(error as Error).message}`,
      };
    }
  }

  // Get available Ollama models
  async getOllamaModels(baseUrl: string): Promise<string[]> {
    try {
      const response = await axios.get(`${baseUrl}/api/tags`, { timeout: 5000 });
      return response.data.models?.map((m: any) => m.name) || [];
    } catch (error: any) {
      logger.error('Failed to fetch Ollama models:', error);
      return [];
    }
  }

  // Generate test plan
  async generateTestPlan(
    ticket: JiraTicket,
    template: Template,
    config?: LLMConfig
  ): Promise<LLMResponse> {
    const llmConfig = config || await settingsService.getLLMConfig();
    
    // Construct system prompt
    const systemPrompt = `You are an expert QA Engineer. Generate a comprehensive test plan based on the provided JIRA ticket and template structure.

TEMPLATE STRUCTURE:
${template.structure}

INSTRUCTIONS:
1. Follow the template structure exactly
2. Map ticket details to appropriate sections
3. Add specific test scenarios based on acceptance criteria
4. Include edge cases and negative testing scenarios
5. Maintain professional QA documentation standards`;

    // Construct user prompt
    const userPrompt = `JIRA TICKET: ${ticket.ticketId}

SUMMARY: ${ticket.summary}

DESCRIPTION:
${ticket.description}

PRIORITY: ${ticket.priority}
STATUS: ${ticket.status}
${ticket.acceptanceCriteria ? `\nACCEPTANCE CRITERIA:\n${ticket.acceptanceCriteria}` : ''}
${ticket.labels.length > 0 ? `\nLABELS: ${ticket.labels.join(', ')}` : ''}

Generate a detailed test plan following the template structure provided above.`;

    const messages: LLMMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ];

    if (llmConfig.provider === 'groq') {
      return this.generateWithGroq(messages, llmConfig);
    } else {
      return this.generateWithOllama(messages, llmConfig);
    }
  }

  // Generate with Groq API
  private async generateWithGroq(messages: LLMMessage[], config: LLMConfig): Promise<LLMResponse> {
    const maxRetries = 3;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        logger.info(`Generating with Groq (attempt ${attempt}), model: ${config.model}`);
        
        const client = await this.initGroq();
        const completion = await client.chat.completions.create({
          messages: messages as any,
          model: config.model,
          temperature: config.temperature,
          max_tokens: 4096,
        });

        const content = completion.choices[0]?.message?.content || '';
        
        logger.info('Groq generation successful');
        
        return {
          content,
          model: config.model,
          usage: {
            promptTokens: completion.usage?.prompt_tokens || 0,
            completionTokens: completion.usage?.completion_tokens || 0,
            totalTokens: completion.usage?.total_tokens || 0,
          },
        };
      } catch (error) {
        lastError = error as Error;
        logger.error(`Groq attempt ${attempt} failed:`, error);
        
        if (attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw new Error(`Groq generation failed after ${maxRetries} attempts: ${lastError?.message}`);
  }

  // Generate with Ollama
  private async generateWithOllama(messages: LLMMessage[], config: LLMConfig): Promise<LLMResponse> {
    const maxRetries = 2;
    let lastError: Error | null = null;
    
    // Normalize URL - remove trailing slash
    const baseUrl = config.ollamaBaseUrl.replace(/\/$/, '');

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        logger.info(`Generating with Ollama (attempt ${attempt}), model: ${config.model}`);
        
        const response = await axios.post(
          `${baseUrl}/api/chat`,
          {
            model: config.model,
            messages: messages,
            stream: false,
            options: {
              temperature: config.temperature,
              num_predict: 2048, // Limit token generation for faster response
            },
          },
          { timeout: 60000 } // 1 minute timeout for Ollama
        );

        const content = (response.data as any).message?.content || '';
        
        logger.info('Ollama generation successful');
        
        return {
          content,
          model: config.model,
        };
      } catch (error: any) {
        lastError = error as Error;
        logger.error(`Ollama attempt ${attempt} failed:`, error.message);
        
        if (attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    // Provide more specific error messages
    if (lastError?.message?.includes('timeout')) {
      throw new Error(`Ollama generation timed out. The model may be too slow or not responding. Try using a smaller model or check if Ollama is running properly.`);
    }
    
    throw new Error(`Ollama generation failed: ${lastError?.message}`);
  }

  // Stream generation (for future enhancement)
  async *streamTestPlan(
    ticket: JiraTicket,
    template: Template,
    config?: LLMConfig
  ): AsyncGenerator<string> {
    const llmConfig = config || await settingsService.getLLMConfig();
    
    // This is a simplified version - full streaming would require more complex handling
    const response = await this.generateTestPlan(ticket, template, llmConfig);
    yield response.content;
  }
}

export const llmService = new LLMService();
