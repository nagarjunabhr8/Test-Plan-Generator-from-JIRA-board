import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { JiraSettings } from '@/components/forms/JiraSettings';
import { LLMSettings } from '@/components/forms/LLMSettings';
import { TemplateManager } from '@/components/forms/TemplateManager';
import { templatesApi } from '@/services/api';
import { useStore } from '@/services/store';
export default function Settings() {
  const { setTemplates, setCurrentTemplate } = useStore();
  const [activeTab, setActiveTab] = useState('jira');

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const response = await templatesApi.getAll();
      const templateList = response.data.data || [];
      setTemplates(templateList);
      
      if (templateList.length > 0) {
        setCurrentTemplate(templateList[0]);
      }
    } catch (error) {
      console.error('Failed to load templates:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Configure your JIRA integration, LLM providers, and templates
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 lg:w-[400px]">
          <TabsTrigger value="jira">JIRA</TabsTrigger>
          <TabsTrigger value="llm">LLM Providers</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
        </TabsList>

        {/* JIRA Settings */}
        <TabsContent value="jira">
          <Card>
            <CardHeader>
              <CardTitle>JIRA Configuration</CardTitle>
              <CardDescription>
                Connect to your JIRA instance to fetch tickets
              </CardDescription>
            </CardHeader>
            <CardContent>
              <JiraSettings />
            </CardContent>
          </Card>
        </TabsContent>

        {/* LLM Settings */}
        <TabsContent value="llm">
          <Card>
            <CardHeader>
              <CardTitle>LLM Provider Settings</CardTitle>
              <CardDescription>
                Configure Groq (cloud) or Ollama (local) for test plan generation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LLMSettings />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Template Settings */}
        <TabsContent value="templates">
          <Card>
            <CardHeader>
              <CardTitle>Template Management</CardTitle>
              <CardDescription>
                Upload and manage test plan templates
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TemplateManager onTemplatesChange={loadTemplates} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
