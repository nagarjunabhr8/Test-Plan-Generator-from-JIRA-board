import { create } from 'zustand';

interface JiraTicket {
  ticketId: string;
  summary: string;
  description: string;
  acceptanceCriteria?: string;
  priority: string;
  status: string;
  assignee?: string;
  labels: string[];
}

interface Template {
  id: string;
  name: string;
  structure: string;
  createdAt: string;
  updatedAt: string;
}

interface TestPlanSection {
  title: string;
  content: string;
  testScenarios?: string[];
}

interface TestPlan {
  format: string;
  sections: TestPlanSection[];
  metadata: {
    generatedAt: string;
    jiraTicketId: string;
    templateUsed: string;
    llmProvider: string;
    model: string;
  };
}

interface AppState {
  currentTicket: JiraTicket | null;
  setCurrentTicket: (ticket: JiraTicket | null) => void;
  currentTestPlan: TestPlan | null;
  setCurrentTestPlan: (testPlan: TestPlan | null) => void;
  templates: Template[];
  setTemplates: (templates: Template[]) => void;
  currentTemplate: Template | null;
  setCurrentTemplate: (template: Template | null) => void;
  jiraConnected: boolean;
  setJiraConnected: (connected: boolean) => void;
  llmProvider: 'groq' | 'ollama';
  setLlmProvider: (provider: 'groq' | 'ollama') => void;
  isGenerating: boolean;
  setIsGenerating: (isGenerating: boolean) => void;
  generationProgress: number;
  setGenerationProgress: (progress: number) => void;
  recentTickets: Array<{ ticketId: string; summary: string; fetchedAt: string }>;
  setRecentTickets: (tickets: Array<{ ticketId: string; summary: string; fetchedAt: string }>) => void;
}

export const useStore = create<AppState>((set) => ({
  currentTicket: null,
  setCurrentTicket: (ticket) => set({ currentTicket: ticket }),
  currentTestPlan: null,
  setCurrentTestPlan: (testPlan) => set({ currentTestPlan: testPlan }),
  templates: [],
  setTemplates: (templates) => set({ templates }),
  currentTemplate: null,
  setCurrentTemplate: (template) => set({ currentTemplate: template }),
  jiraConnected: false,
  setJiraConnected: (connected) => set({ jiraConnected: connected }),
  llmProvider: 'groq',
  setLlmProvider: (provider) => set({ llmProvider: provider }),
  isGenerating: false,
  setIsGenerating: (isGenerating) => set({ isGenerating }),
  generationProgress: 0,
  setGenerationProgress: (progress) => set({ generationProgress: progress }),
  recentTickets: [],
  setRecentTickets: (tickets) => set({ recentTickets: tickets }),
}));
