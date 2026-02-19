import { Router, Request, Response } from 'express';
import { jiraService } from '../services/jira';
import { llmService } from '../services/llm';
import { pdfService } from '../services/pdf';
import { settingsService } from '../services/settings';
import { generationRequestSchema } from '../utils/validators';
import { logger } from '../utils/logger';

const router = Router();

// Generate test plan
router.post('/generate', async (req: Request, res: Response) => {
  try {
    // Validate request
    const validation = generationRequestSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid request',
        details: validation.error.errors,
      });
    }

    const { ticketId, templateId, provider } = validation.data;

    // Fetch JIRA ticket
    logger.info(`Generating test plan for ticket: ${ticketId}`);
    const ticket = await jiraService.fetchTicket(ticketId);

    // Get template
    let template;
    if (templateId) {
      template = await pdfService.getTemplate(templateId);
      if (!template) {
        return res.status(404).json({
          success: false,
          error: 'Template not found',
        });
      }
    } else {
      // Use default template
      template = await pdfService.getDefaultTemplate();
    }

    // Get LLM config
    const llmConfig = await settingsService.getLLMConfig();
    
    // Override provider if specified from UI
    if (provider) {
      llmConfig.provider = provider;
    }

    // Validate LLM configuration before attempting generation
    if (llmConfig.provider === 'groq') {
      if (!llmConfig.groqApiKey) {
        return res.status(400).json({
          success: false,
          error: 'Groq API key not configured. Please go to Settings > LLM Providers to configure your API key.',
        });
      }
    } else if (llmConfig.provider === 'ollama') {
      // Quick health check for Ollama
      let ollamaModels: string[] = [];
      try {
        const ollamaTest = await llmService.testOllamaConnection(llmConfig.ollamaBaseUrl);
        if (!ollamaTest.success) {
          return res.status(400).json({
            success: false,
            error: `Ollama connection failed: ${ollamaTest.message}. Please make sure Ollama is running (run 'ollama serve') and the base URL is correct.`,
          });
        }
        ollamaModels = ollamaTest.models || [];
      } catch (error: any) {
        return res.status(400).json({
          success: false,
          error: `Cannot connect to Ollama at ${llmConfig.ollamaBaseUrl}. Please make sure Ollama is installed and running. Run 'ollama serve' to start the server.`,
        });
      }

      // Validate that the model exists
      if (!llmConfig.model) {
        return res.status(400).json({
          success: false,
          error: 'No Ollama model selected. Please go to Settings > LLM Providers and select a model.',
        });
      }

      // Check if the selected model exists in Ollama
      if (!ollamaModels.includes(llmConfig.model)) {
        // Try to find a similar model or suggest available models
        const availableModels = ollamaModels.slice(0, 5).join(', ');
        return res.status(400).json({
          success: false,
          error: `Model '${llmConfig.model}' not found in Ollama. Available models: ${availableModels}${ollamaModels.length > 5 ? '...' : ''}. Please go to Settings > LLM Providers and select a valid model.`,
        });
      }
    }

    // Generate test plan
    logger.info(`Starting test plan generation with ${llmConfig.provider}, model: ${llmConfig.model}`);
    const llmResponse = await llmService.generateTestPlan(ticket, template, llmConfig);

    // Construct response
    const testPlan = {
      format: 'markdown',
      sections: parseTestPlanToSections(llmResponse.content),
      metadata: {
        generatedAt: new Date().toISOString(),
        jiraTicketId: ticketId,
        templateUsed: template.name,
        llmProvider: llmConfig.provider,
        model: llmConfig.model,
      },
    };

    logger.info(`Test plan generated for ${ticketId}`);
    res.json({ success: true, data: testPlan });
  } catch (error) {
    logger.error('Failed to generate test plan:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message || 'Failed to generate test plan',
    });
  }
});

// Parse test plan content into sections
function parseTestPlanToSections(content: string): Array<{ title: string; content: string; testScenarios?: string[] }> {
  const sections: Array<{ title: string; content: string; testScenarios?: string[] }> = [];
  const lines = content.split('\n');
  
  let currentSection: { title: string; content: string[]; testScenarios: string[] } | null = null;
  let inTestScenario = false;

  for (const line of lines) {
    // Check for section header (## or ###)
    const headerMatch = line.match(/^#{2,3}\s+(.+)$/);
    
    if (headerMatch) {
      // Save previous section
      if (currentSection) {
        sections.push({
          title: currentSection.title,
          content: currentSection.content.join('\n').trim(),
          testScenarios: currentSection.testScenarios.length > 0 ? currentSection.testScenarios : undefined,
        });
      }
      
      // Start new section
      currentSection = {
        title: headerMatch[1],
        content: [],
        testScenarios: [],
      };
      inTestScenario = false;
    } else if (currentSection) {
      // Check for test scenario (bullet points starting with - or *)
      if (line.match(/^\s*[-*]\s+test/i)) {
        inTestScenario = true;
        currentSection.testScenarios.push(line.trim().replace(/^\s*[-*]\s+/, ''));
      } else if (line.match(/^\s*[-*]\s+/) && inTestScenario) {
        currentSection.testScenarios.push(line.trim().replace(/^\s*[-*]\s+/, ''));
      } else {
        inTestScenario = false;
        currentSection.content.push(line);
      }
    }
  }

  // Save last section
  if (currentSection) {
    sections.push({
      title: currentSection.title,
      content: currentSection.content.join('\n').trim(),
      testScenarios: currentSection.testScenarios.length > 0 ? currentSection.testScenarios : undefined,
    });
  }

  // If no sections found, create one with all content
  if (sections.length === 0) {
    sections.push({
      title: 'Test Plan',
      content: content,
    });
  }

  return sections;
}

// Export test plan to different formats
router.post('/export', async (req: Request, res: Response) => {
  try {
    const { content, format } = req.body;
    
    if (!content || !format) {
      return res.status(400).json({
        success: false,
        error: 'Content and format are required',
      });
    }

    if (format === 'markdown') {
      res.setHeader('Content-Type', 'text/markdown');
      res.setHeader('Content-Disposition', 'attachment; filename="test-plan.md"');
      res.send(content);
    } else if (format === 'text') {
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', 'attachment; filename="test-plan.txt"');
      res.send(content);
    } else {
      res.status(400).json({
        success: false,
        error: 'Unsupported format. Use: markdown, text',
      });
    }
  } catch (error) {
    logger.error('Failed to export test plan:', error);
    res.status(500).json({ success: false, error: 'Failed to export test plan' });
  }
});

export default router;
