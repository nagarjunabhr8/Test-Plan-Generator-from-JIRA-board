import { z } from 'zod';

// JIRA ID validation: PROJECT-123 format
export const jiraIdSchema = z.string().regex(
  /^[A-Z][A-Z0-9]*-\d+$/,
  'Invalid JIRA ID format. Expected: PROJECT-123'
);

// URL validation
export const urlSchema = z.string().url('Invalid URL format');

// JIRA Configuration validation
export const jiraConfigSchema = z.object({
  baseUrl: z.string().url('Invalid JIRA base URL'),
  email: z.string().email('Invalid email format'),
  apiToken: z.string().min(1, 'API token is required'),
});

// LLM Configuration validation
export const llmConfigSchema = z.object({
  provider: z.enum(['groq', 'ollama']),
  model: z.string().min(1, 'Model name is required'),
  temperature: z.number().min(0).max(1),
  groqApiKey: z.string().optional(),
  ollamaBaseUrl: z.string().url('Invalid Ollama base URL'),
});

// Template upload validation
export const templateUploadSchema = z.object({
  name: z.string().min(1, 'Template name is required').max(100),
});

// Generation request validation
export const generationRequestSchema = z.object({
  ticketId: jiraIdSchema,
  templateId: z.string().optional(),
  provider: z.enum(['groq', 'ollama']).optional(),
});

// Validate JIRA ID
export function validateJiraId(ticketId: string): boolean {
  try {
    jiraIdSchema.parse(ticketId);
    return true;
  } catch {
    return false;
  }
}

// Validate file size (max 5MB)
export function validateFileSize(size: number): boolean {
  const MAX_SIZE = 5 * 1024 * 1024; // 5MB
  return size <= MAX_SIZE;
}

// Validate MIME type for PDF
export function validatePdfMimeType(mimeType: string): boolean {
  return mimeType === 'application/pdf';
}
