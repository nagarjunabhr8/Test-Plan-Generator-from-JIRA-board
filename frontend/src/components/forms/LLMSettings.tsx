import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
// Badge component not used in this file
import { Separator } from '@/components/ui/separator';
import { settingsApi } from '@/services/api';
import { useStore } from '@/services/store';
import { useToast } from '@/hooks/use-toast';
import { Loader2, CheckCircle, XCircle, Cloud, Server, RefreshCw } from 'lucide-react';

const GROQ_MODELS = [
  { value: 'llama3-70b-8192', label: 'Llama 3 70B' },
  { value: 'llama3-8b-8192', label: 'Llama 3 8B' },
  { value: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B' },
  { value: 'gemma-7b-it', label: 'Gemma 7B' },
];

export function LLMSettings() {
  const { toast } = useToast();
  const { setLlmProvider } = useStore();
  
  const [config, setConfig] = useState({
    provider: 'groq' as 'groq' | 'ollama',
    model: 'llama3-70b-8192',
    temperature: 0.7,
    groqApiKey: '',
    ollamaBaseUrl: 'http://localhost:11434',
  });
  
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [isLoadingOllamaModels, setIsLoadingOllamaModels] = useState(false);
  const [isTestingGroq, setIsTestingGroq] = useState(false);
  const [isTestingOllama, setIsTestingOllama] = useState(false);
  const [testResults, setTestResults] = useState<{
    groq?: { success: boolean; message: string };
    ollama?: { success: boolean; message: string };
  }>({});
  const [isSaving, setIsSaving] = useState(false);

  // Load existing settings
  useEffect(() => {
    loadSettings();
  }, []);

  // Fetch Ollama models when provider switches to ollama
  useEffect(() => {
    if (config.provider === 'ollama' && config.ollamaBaseUrl) {
      fetchOllamaModels();
    }
  }, [config.provider]);

  const loadSettings = async () => {
    try {
      const response = await settingsApi.get();
      const settings = response.data.data;
      if (settings.llm) {
        const provider = settings.llm.provider || 'groq';
        setConfig({
          provider,
          model: settings.llm.model || 'llama3-70b-8192',
          temperature: settings.llm.temperature ?? 0.7,
          groqApiKey: '', // Don't show encrypted key
          ollamaBaseUrl: settings.llm.ollamaBaseUrl || 'http://localhost:11434',
        });
        setLlmProvider(provider);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const fetchOllamaModels = async () => {
    if (!config.ollamaBaseUrl) return;
    
    setIsLoadingOllamaModels(true);
    try {
      const response = await settingsApi.testOllama(config.ollamaBaseUrl);
      const result = response.data.data;
      
      if (result.success && result.models && result.models.length > 0) {
        setOllamaModels(result.models);
        // Auto-select first model if none selected
        if (!config.model || !result.models.includes(config.model)) {
          setConfig(prev => ({ ...prev, model: result.models[0] }));
        }
      } else {
        setOllamaModels([]);
      }
    } catch (error) {
      console.error('Failed to fetch Ollama models:', error);
      setOllamaModels([]);
    } finally {
      setIsLoadingOllamaModels(false);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setConfig((prev) => ({ ...prev, [field]: value }));
    setTestResults({});
  };

  const handleProviderChange = (checked: boolean) => {
    const provider = checked ? 'ollama' : 'groq';
    handleInputChange('provider', provider);
    
    // Reset model when switching providers
    if (provider === 'groq') {
      setConfig(prev => ({ ...prev, model: GROQ_MODELS[0].value }));
    } else {
      setConfig(prev => ({ ...prev, model: '' }));
      // Models will be fetched by useEffect
    }
  };

  const handleTestGroq = async () => {
    if (!config.groqApiKey) {
      toast({
        title: 'Missing API Key',
        description: 'Please enter your Groq API key',
        variant: 'destructive',
      });
      return;
    }

    setIsTestingGroq(true);
    try {
      const response = await settingsApi.testGroq(config.groqApiKey);
      const result = response.data.data;
      setTestResults((prev) => ({ ...prev, groq: result }));
      
      if (result.success) {
        toast({ title: 'Groq connection successful', description: result.message });
      } else {
        toast({ title: 'Groq connection failed', description: result.message, variant: 'destructive' });
      }
    } catch (error: any) {
      setTestResults((prev) => ({ ...prev, groq: { success: false, message: error.message } }));
      toast({ title: 'Connection failed', description: error.message, variant: 'destructive' });
    } finally {
      setIsTestingGroq(false);
    }
  };

  const handleTestOllama = async () => {
    if (!config.ollamaBaseUrl) {
      toast({
        title: 'Missing URL',
        description: 'Please enter your Ollama base URL',
        variant: 'destructive',
      });
      return;
    }

    setIsTestingOllama(true);
    try {
      const response = await settingsApi.testOllama(config.ollamaBaseUrl);
      const result = response.data.data;
      setTestResults((prev) => ({ ...prev, ollama: result }));
      
      if (result.success && result.models) {
        setOllamaModels(result.models);
        // Auto-select first model if none selected or current not in list
        if (result.models.length > 0 && (!config.model || !result.models.includes(config.model))) {
          setConfig(prev => ({ ...prev, model: result.models[0] }));
        }
        toast({ title: 'Ollama connection successful', description: `${result.message}. Found ${result.models.length} models.` });
      } else if (result.success) {
        toast({ title: 'Ollama connection successful', description: result.message });
      } else {
        toast({ title: 'Ollama connection failed', description: result.message, variant: 'destructive' });
      }
    } catch (error: any) {
      setTestResults((prev) => ({ ...prev, ollama: { success: false, message: error.message } }));
      toast({ title: 'Connection failed', description: error.message, variant: 'destructive' });
    } finally {
      setIsTestingOllama(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await settingsApi.saveLLM(config);
      setLlmProvider(config.provider);
      toast({ title: 'Settings saved', description: 'LLM configuration has been saved' });
    } catch (error: any) {
      toast({ title: 'Failed to save', description: error.message, variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Provider Toggle */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {config.provider === 'groq' ? (
                <Cloud className="w-5 h-5 text-primary" />
              ) : (
                <Server className="w-5 h-5 text-primary" />
              )}
              <div>
                <p className="font-medium">
                  {config.provider === 'groq' ? 'Groq (Cloud)' : 'Ollama (Local)'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {config.provider === 'groq' 
                    ? 'Use Groq API for fast cloud inference'
                    : 'Use local Ollama instance'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Use Local LLM</span>
              <Switch
                checked={config.provider === 'ollama'}
                onCheckedChange={handleProviderChange}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Groq Settings */}
      {config.provider === 'groq' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="groqApiKey">Groq API Key</Label>
            <Input
              id="groqApiKey"
              type="password"
              placeholder="gsk_..."
              value={config.groqApiKey}
              onChange={(e) => handleInputChange('groqApiKey', e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Get your API key at:{' '}
              <a 
                href="https://console.groq.com/keys" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                Groq Console
              </a>
            </p>
          </div>

          <div className="space-y-2">
            <Label>Model</Label>
            <Select
              value={config.model}
              onValueChange={(value) => handleInputChange('model', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GROQ_MODELS.map((model) => (
                  <SelectItem key={model.value} value={model.value}>
                    {model.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {testResults.groq && (
            <Card className={testResults.groq.success ? 'bg-green-50' : 'bg-red-50'}>
              <CardContent className="py-4 flex items-center gap-2">
                {testResults.groq.success ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600" />
                )}
                <span className={testResults.groq.success ? 'text-green-700' : 'text-red-700'}>
                  {testResults.groq.message}
                </span>
              </CardContent>
            </Card>
          )}

          <Button
            variant="outline"
            onClick={handleTestGroq}
            disabled={isTestingGroq || !config.groqApiKey}
          >
            {isTestingGroq && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Test Groq Connection
          </Button>
        </div>
      )}

      {/* Ollama Settings */}
      {config.provider === 'ollama' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ollamaBaseUrl">Ollama Base URL</Label>
            <div className="flex gap-2">
              <Input
                id="ollamaBaseUrl"
                placeholder="http://localhost:11434"
                value={config.ollamaBaseUrl}
                onChange={(e) => handleInputChange('ollamaBaseUrl', e.target.value)}
                className="flex-1"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={fetchOllamaModels}
                disabled={isLoadingOllamaModels || !config.ollamaBaseUrl}
                title="Refresh models"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingOllamaModels ? 'animate-spin' : ''}`} />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Make sure Ollama is running locally. Run <code className="bg-muted px-1 rounded">ollama list</code> to see available models.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Model {ollamaModels.length > 0 && (
              <span className="text-muted-foreground font-normal">({ollamaModels.length} available)</span>
            )}</Label>
            <Select
              value={config.model}
              onValueChange={(value) => handleInputChange('model', value)}
              disabled={ollamaModels.length === 0 || isLoadingOllamaModels}
            >
              <SelectTrigger>
                <SelectValue placeholder={isLoadingOllamaModels ? "Loading models..." : "Select a model"} />
              </SelectTrigger>
              <SelectContent>
                {ollamaModels.length > 0 ? (
                  ollamaModels.map((model) => (
                    <SelectItem key={model} value={model}>
                      {model}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="__none__" disabled>
                    {isLoadingOllamaModels ? "Loading..." : "No models found - click Test Connection"}
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
            {ollamaModels.length === 0 && !isLoadingOllamaModels && (
              <p className="text-xs text-muted-foreground">
                Click "Test Ollama Connection" to fetch available models
              </p>
            )}
          </div>

          {testResults.ollama && (
            <Card className={testResults.ollama.success ? 'bg-green-50' : 'bg-red-50'}>
              <CardContent className="py-4 flex items-center gap-2">
                {testResults.ollama.success ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600" />
                )}
                <span className={testResults.ollama.success ? 'text-green-700' : 'text-red-700'}>
                  {testResults.ollama.message}
                </span>
              </CardContent>
            </Card>
          )}

          <Button
            variant="outline"
            onClick={handleTestOllama}
            disabled={isTestingOllama || !config.ollamaBaseUrl}
          >
            {isTestingOllama && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Test Ollama Connection
          </Button>
        </div>
      )}

      <Separator />

      {/* Temperature Slider */}
      <div className="space-y-3">
        <div className="flex justify-between">
          <Label>Temperature: {config.temperature}</Label>
          <span className="text-sm text-muted-foreground">
            {config.temperature < 0.3 ? 'Focused' : config.temperature > 0.7 ? 'Creative' : 'Balanced'}
          </span>
        </div>
        <Slider
          value={[config.temperature]}
          onValueChange={([value]) => handleInputChange('temperature', value)}
          min={0}
          max={1}
          step={0.1}
        />
        <p className="text-xs text-muted-foreground">
          Lower values produce more focused output, higher values more creative
        </p>
      </div>

      <Separator />

      {/* Save Button */}
      <Button onClick={handleSave} disabled={isSaving}>
        {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
        Save Settings
      </Button>
    </div>
  );
}
