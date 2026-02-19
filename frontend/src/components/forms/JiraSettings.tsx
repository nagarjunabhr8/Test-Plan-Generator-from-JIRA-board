import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
// Badge component not used in this file
import { Separator } from '@/components/ui/separator';
import { settingsApi } from '@/services/api';
import { useStore } from '@/services/store';
import { useToast } from '@/hooks/use-toast';
import { Loader2, CheckCircle, XCircle, Link2 } from 'lucide-react';

export function JiraSettings() {
  const { toast } = useToast();
  const { setJiraConnected } = useStore();
  
  const [config, setConfig] = useState({
    baseUrl: '',
    email: '',
    apiToken: '',
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // Load existing settings
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await settingsApi.get();
      const settings = response.data.data;
      if (settings.jira) {
        setConfig({
          baseUrl: settings.jira.baseUrl || '',
          email: settings.jira.email || '',
          apiToken: '', // Don't show encrypted token
        });
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    // Normalize URL by removing trailing slash
    const normalizedValue = name === 'baseUrl' ? value.replace(/\/$/, '') : value;
    setConfig((prev) => ({ ...prev, [name]: normalizedValue }));
    setTestResult(null);
  };

  const handleTestConnection = async () => {
    if (!config.baseUrl || !config.email || !config.apiToken) {
      toast({
        title: 'Missing fields',
        description: 'Please fill in all fields',
        variant: 'destructive',
      });
      return;
    }

    setIsTesting(true);
    setTestResult(null);

    try {
      const response = await settingsApi.testJira(config);
      const result = response.data.data;
      setTestResult(result);
      
      if (result.success) {
        toast({
          title: 'Connection successful',
          description: result.message,
        });
      } else {
        toast({
          title: 'Connection failed',
          description: result.message,
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      setTestResult({ success: false, message: error.message });
      toast({
        title: 'Connection failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = async () => {
    if (!config.baseUrl || !config.email || !config.apiToken) {
      toast({
        title: 'Missing fields',
        description: 'Please fill in all fields',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);

    try {
      await settingsApi.saveJira(config);
      setJiraConnected(true);
      toast({
        title: 'Settings saved',
        description: 'JIRA configuration has been saved',
      });
      // Status updated successfully
    } catch (error: any) {
      toast({
        title: 'Failed to save',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4">
        <div className="space-y-2">
          <Label htmlFor="baseUrl">JIRA Base URL</Label>
          <Input
            id="baseUrl"
            name="baseUrl"
            placeholder="https://your-domain.atlassian.net"
            value={config.baseUrl}
            onChange={handleInputChange}
          />
          <p className="text-xs text-muted-foreground">
            Your JIRA instance URL (e.g., https://company.atlassian.net)
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="your.email@example.com"
            value={config.email}
            onChange={handleInputChange}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="apiToken">API Token</Label>
          <Input
            id="apiToken"
            name="apiToken"
            type="password"
            placeholder="••••••••"
            value={config.apiToken}
            onChange={handleInputChange}
          />
          <p className="text-xs text-muted-foreground">
            Create an API token at:{' '}
            <a 
              href="https://id.atlassian.com/manage-profile/security/api-tokens" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              Atlassian Account Settings
            </a>
          </p>
        </div>
      </div>

      {/* Test Result */}
      {testResult && (
        <Card className={testResult.success ? 'bg-green-50' : 'bg-red-50'}>
          <CardContent className="py-4">
            <div className="flex items-center gap-2">
              {testResult.success ? (
                <CheckCircle className="w-5 h-5 text-green-600" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600" />
              )}
              <span className={testResult.success ? 'text-green-700' : 'text-red-700'}>
                {testResult.message}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      <Separator />

      {/* Actions */}
      <div className="flex gap-3">
        <Button
          variant="outline"
          onClick={handleTestConnection}
          disabled={isTesting || !config.baseUrl || !config.email || !config.apiToken}
        >
          {isTesting ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Link2 className="w-4 h-4 mr-2" />
          )}
          Test Connection
        </Button>
        <Button 
          onClick={handleSave}
          disabled={isLoading || !config.baseUrl || !config.email || !config.apiToken}
        >
          {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          Save Settings
        </Button>
      </div>
    </div>
  );
}
