import { Router, Request, Response } from 'express';
import { settingsService } from '../services/settings';
import { jiraService } from '../services/jira';
import { llmService } from '../services/llm';
import { jiraConfigSchema, llmConfigSchema } from '../utils/validators';
import { logger } from '../utils/logger';

const router = Router();

// Get all settings
router.get('/', async (req: Request, res: Response) => {
  try {
    const settings = await settingsService.getSettings();
    // Don't return API keys in response
    const safeSettings = {
      ...settings,
      jira: settings.jira ? {
        baseUrl: settings.jira.baseUrl,
        email: settings.jira.email,
        apiToken: settings.jira.apiToken ? '••••••••' : '',
      } : null,
      llm: {
        ...settings.llm,
        groqApiKey: settings.llm.groqApiKey ? '••••••••' : '',
      },
    };
    res.json({ success: true, data: safeSettings });
  } catch (error) {
    logger.error('Failed to get settings:', error);
    res.status(500).json({ success: false, error: 'Failed to get settings' });
  }
});

// Save JIRA settings
router.post('/jira', async (req: Request, res: Response) => {
  try {
    const validation = jiraConfigSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid JIRA configuration',
        details: validation.error.errors,
      });
    }

    await settingsService.saveJiraConfig(validation.data);
    res.json({ success: true, message: 'JIRA settings saved' });
  } catch (error) {
    logger.error('Failed to save JIRA settings:', error);
    res.status(500).json({ success: false, error: 'Failed to save JIRA settings' });
  }
});

// Test JIRA connection
router.post('/jira/test', async (req: Request, res: Response) => {
  try {
    const validation = jiraConfigSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid JIRA configuration',
        details: validation.error.errors,
      });
    }

    const result = await jiraService.testConnection(validation.data);
    res.json({ success: true, data: result });
  } catch (error) {
    logger.error('Failed to test JIRA connection:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to test JIRA connection',
    });
  }
});

// Get JIRA connection status
router.get('/jira/status', async (req: Request, res: Response) => {
  try {
    const config = await settingsService.getJiraConfig();
    if (!config) {
      return res.json({
        success: true,
        data: { connected: false, message: 'Not configured' },
      });
    }

    const result = await jiraService.testConnection(config);
    res.json({
      success: true,
      data: {
        connected: result.success,
        message: result.message,
      },
    });
  } catch (error) {
    logger.error('Failed to get JIRA status:', error);
    res.json({
      success: true,
      data: { connected: false, message: 'Connection error' },
    });
  }
});

// Save LLM settings
router.post('/llm', async (req: Request, res: Response) => {
  try {
    const validation = llmConfigSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid LLM configuration',
        details: validation.error.errors,
      });
    }

    await settingsService.saveLLMConfig(validation.data);
    res.json({ success: true, message: 'LLM settings saved' });
  } catch (error) {
    logger.error('Failed to save LLM settings:', error);
    res.status(500).json({ success: false, error: 'Failed to save LLM settings' });
  }
});

// Test Groq connection
router.post('/llm/test-groq', async (req: Request, res: Response) => {
  try {
    const { apiKey } = req.body;
    if (!apiKey) {
      return res.status(400).json({
        success: false,
        error: 'API key is required',
      });
    }

    const result = await llmService.testGroqConnection(apiKey);
    res.json({ success: true, data: result });
  } catch (error) {
    logger.error('Failed to test Groq connection:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to test Groq connection',
    });
  }
});

// Test Ollama connection
router.post('/llm/test-ollama', async (req: Request, res: Response) => {
  try {
    const { baseUrl } = req.body;
    if (!baseUrl) {
      return res.status(400).json({
        success: false,
        error: 'Base URL is required',
      });
    }

    const result = await llmService.testOllamaConnection(baseUrl);
    res.json({ success: true, data: result });
  } catch (error) {
    logger.error('Failed to test Ollama connection:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to test Ollama connection',
    });
  }
});

// Get Ollama models
router.get('/llm/models', async (req: Request, res: Response) => {
  try {
    const config = await settingsService.getLLMConfig();
    const models = await llmService.getOllamaModels(config.ollamaBaseUrl);
    res.json({ success: true, data: models });
  } catch (error) {
    logger.error('Failed to get Ollama models:', error);
    res.status(500).json({ success: false, error: 'Failed to get models' });
  }
});

// Set default template
router.post('/default-template', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.body;
    if (!templateId) {
      return res.status(400).json({
        success: false,
        error: 'Template ID is required',
      });
    }

    await settingsService.setDefaultTemplate(templateId);
    res.json({ success: true, message: 'Default template updated' });
  } catch (error) {
    logger.error('Failed to set default template:', error);
    res.status(500).json({ success: false, error: 'Failed to set default template' });
  }
});

export default router;
