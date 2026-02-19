import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// Badge component not used in this file
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { testPlanApi, settingsApi } from '@/services/api';
import { useStore } from '@/services/store';
import { useToast } from '@/hooks/use-toast';
import { 
  Sparkles, 
  Loader2, 
  FileText, 
  AlertCircle,
  Bot,
  Cloud,
  Server,
  RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface GenerationPanelProps {
  templates: Array<{
    id: string;
    name: string;
  }>;
  currentTemplate: {
    id: string;
    name: string;
  } | null;
  onTemplateChange: (template: any) => void;
  isLoadingTemplates: boolean;
}

export function GenerationPanel({
  templates,
  currentTemplate,
  onTemplateChange,
  isLoadingTemplates,
}: GenerationPanelProps) {
  const { toast } = useToast();
  const { 
    currentTicket, 
    llmProvider, 
    setLlmProvider,
    isGenerating, 
    setIsGenerating,
    setCurrentTestPlan,
  } = useStore();
  
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [selectedOllamaModel, setSelectedOllamaModel] = useState('');
  const [isLoadingModels, setIsLoadingModels] = useState(false);

  // Load Ollama models when provider is switched to ollama
  useEffect(() => {
    if (llmProvider === 'ollama') {
      fetchOllamaModels();
    }
  }, [llmProvider]);

  const fetchOllamaModels = async () => {
    setIsLoadingModels(true);
    try {
      const response = await settingsApi.getOllamaModels();
      const models = response.data.data || [];
      setOllamaModels(models);
      if (models.length > 0 && !selectedOllamaModel) {
        setSelectedOllamaModel(models[0]);
      }
    } catch (error: any) {
      toast({
        title: 'Failed to load Ollama models',
        description: error.message,
        variant: 'destructive',
      });
      setOllamaModels([]);
    } finally {
      setIsLoadingModels(false);
    }
  };

  const handleGenerate = async () => {
    if (!currentTicket) {
      toast({
        title: 'No ticket selected',
        description: 'Please fetch a JIRA ticket first',
        variant: 'destructive',
      });
      return;
    }

    if (!currentTemplate) {
      toast({
        title: 'No template selected',
        description: 'Please select or upload a template',
        variant: 'destructive',
      });
      return;
    }

    if (llmProvider === 'ollama' && !selectedOllamaModel) {
      toast({
        title: 'No model selected',
        description: 'Please select an Ollama model',
        variant: 'destructive',
      });
      return;
    }

    setIsGenerating(true);
    setProgress(0);
    setProgressText('Initializing...');

    // Simulate progress updates
    const progressSteps = [
      { delay: 500, text: 'Analyzing JIRA ticket...', progress: 20 },
      { delay: 1000, text: 'Parsing template structure...', progress: 40 },
      { delay: 1500, text: 'Sending to LLM...', progress: 60 },
      { delay: 2000, text: 'Generating test plan...', progress: 80 },
    ];

    const progressInterval = setInterval(() => {
      const step = progressSteps.find(s => s.delay <= Date.now() - startTime);
      if (step) {
        setProgressText(step.text);
        setProgress(step.progress);
      }
    }, 200);

    const startTime = Date.now();

    try {
      // If using Ollama, we need to temporarily save the selected model
      if (llmProvider === 'ollama' && selectedOllamaModel) {
        await settingsApi.saveLLM({
          provider: 'ollama',
          model: selectedOllamaModel,
          temperature: 0.7,
          ollamaBaseUrl: 'http://localhost:11434',
        });
      }

      const response = await testPlanApi.generate(
        currentTicket.ticketId,
        currentTemplate.id,
        llmProvider
      );
      
      setProgress(100);
      setProgressText('Complete!');
      setCurrentTestPlan(response.data.data);
      
      toast({
        title: 'Test plan generated',
        description: `Successfully generated test plan for ${currentTicket.ticketId}`,
      });
    } catch (error: any) {
      toast({
        title: 'Generation failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      clearInterval(progressInterval);
      setIsGenerating(false);
    }
  };

  const isReady = currentTicket && currentTemplate && !isGenerating && 
    (llmProvider === 'groq' || (llmProvider === 'ollama' && selectedOllamaModel));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          Step 2: Generate Test Plan
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Prerequisites Check */}
        <div className="space-y-2">
          <div className={cn(
            "flex items-center gap-2 text-sm",
            currentTicket ? "text-green-600" : "text-muted-foreground"
          )}>
            {currentTicket ? (
              <Bot className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>
              {currentTicket 
                ? `Ticket: ${currentTicket.ticketId}` 
                : 'Fetch a JIRA ticket first'}
            </span>
          </div>
          
          <div className={cn(
            "flex items-center gap-2 text-sm",
            currentTemplate ? "text-green-600" : "text-muted-foreground"
          )}>
            {currentTemplate ? (
              <FileText className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>
              {currentTemplate 
                ? `Template: ${currentTemplate.name}` 
                : 'Select or upload a template'}
            </span>
          </div>
        </div>

        {/* Template Selection */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Template</label>
          <Select
            value={currentTemplate?.id}
            onValueChange={(value) => {
              const template = templates.find((t) => t.id === value);
              if (template) onTemplateChange(template);
            }}
            disabled={isLoadingTemplates || isGenerating}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select a template" />
            </SelectTrigger>
            <SelectContent>
              {templates.map((template) => (
                <SelectItem key={template.id} value={template.id}>
                  {template.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* LLM Provider Selection */}
        <div className="space-y-2">
          <label className="text-sm font-medium">LLM Provider</label>
          <div className="flex gap-2">
            <Button
              type="button"
              variant={llmProvider === 'groq' ? 'default' : 'outline'}
              className="flex-1"
              onClick={() => setLlmProvider('groq')}
              disabled={isGenerating}
            >
              <Cloud className="w-4 h-4 mr-2" />
              Groq (Cloud)
            </Button>
            <Button
              type="button"
              variant={llmProvider === 'ollama' ? 'default' : 'outline'}
              className="flex-1"
              onClick={() => setLlmProvider('ollama')}
              disabled={isGenerating}
            >
              <Server className="w-4 h-4 mr-2" />
              Ollama (Local)
            </Button>
          </div>
        </div>

        {/* Ollama Model Selection */}
        {llmProvider === 'ollama' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Ollama Model</label>
              <Button
                variant="ghost"
                size="sm"
                onClick={fetchOllamaModels}
                disabled={isLoadingModels}
              >
                <RefreshCw className={`w-3 h-3 mr-1 ${isLoadingModels ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
            <Select
              value={selectedOllamaModel}
              onValueChange={setSelectedOllamaModel}
              disabled={isLoadingModels || isGenerating || ollamaModels.length === 0}
            >
              <SelectTrigger>
                <SelectValue placeholder={isLoadingModels ? "Loading models..." : "Select a model"} />
              </SelectTrigger>
              <SelectContent>
                {ollamaModels.map((model) => (
                  <SelectItem key={model} value={model}>
                    {model}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {ollamaModels.length === 0 && !isLoadingModels && (
              <p className="text-xs text-muted-foreground">
                Make sure Ollama is running: <code className="bg-muted px-1 rounded">ollama serve</code>
              </p>
            )}
          </div>
        )}

        {/* Progress */}
        {isGenerating && (
          <div className="space-y-2">
            <Progress value={progress} />
            <p className="text-sm text-center text-muted-foreground">
              {progressText}
            </p>
          </div>
        )}

        {/* Generate Button */}
        <Button
          onClick={handleGenerate}
          disabled={!isReady}
          className="w-full"
          size="lg"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Generate Test Plan
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
