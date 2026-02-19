// JIRA Types
export interface JiraTicket {
  ticketId: string;
  summary: string;
  description: string;
  acceptanceCriteria?: string;
  priority: 'High' | 'Medium' | 'Low' | string;
  status: string;
  assignee?: string;
  labels: string[];
  attachments?: JiraAttachment[];
}

export interface JiraAttachment {
  id: string;
  filename: string;
  size: number;
  contentType: string;
}

export interface JiraConfig {
  baseUrl: string;
  email: string;
  apiToken: string;
}

// LLM Types
export interface LLMConfig {
  provider: 'groq' | 'ollama';
  model: string;
  temperature: number;
  groqApiKey?: string;
  ollamaBaseUrl: string;
}

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMResponse {
  content: string;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

// Template Types
export interface Template {
  id: string;
  name: string;
  structure: string;
  createdAt: string;
  updatedAt: string;
}

export interface TestPlanSection {
  title: string;
  content: string;
  testScenarios?: string[];
}

export interface TestPlan {
  format: 'markdown';
  sections: TestPlanSection[];
  metadata: {
    generatedAt: string;
    jiraTicketId: string;
    templateUsed: string;
    llmProvider: string;
    model: string;
  };
}

// Settings Types
export interface AppSettings {
  jira: JiraConfig | null;
  llm: LLMConfig;
  defaultTemplateId?: string;
}

// API Response Types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Recent Ticket
export interface RecentTicket {
  ticketId: string;
  summary: string;
  fetchedAt: string;
}

// Generation Request
export interface GenerationRequest {
  ticketId: string;
  templateId?: string;
  provider?: 'groq' | 'ollama';
}
