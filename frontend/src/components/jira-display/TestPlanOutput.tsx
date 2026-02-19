import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { 
  Download, 
  Copy, 
  FileText, 
  CheckCircle,
  Bot,
  Clock
} from 'lucide-react';
import { copyToClipboard, downloadFile, formatDate } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';

interface TestPlanOutputProps {
  testPlan: {
    format: string;
    sections: Array<{
      title: string;
      content: string;
      testScenarios?: string[];
    }>;
    metadata: {
      generatedAt: string;
      jiraTicketId: string;
      templateUsed: string;
      llmProvider: string;
      model: string;
    };
  };
}

export function TestPlanOutput({ testPlan }: TestPlanOutputProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('preview');

  // Convert test plan to markdown
  const toMarkdown = (): string => {
    let markdown = `# Test Plan: ${testPlan.metadata.jiraTicketId}\n\n`;
    markdown += `**Generated:** ${formatDate(testPlan.metadata.generatedAt)}\n`;
    markdown += `**Provider:** ${testPlan.metadata.llmProvider} (${testPlan.metadata.model})\n`;
    markdown += `**Template:** ${testPlan.metadata.templateUsed}\n\n`;
    markdown += `---\n\n`;
    
    testPlan.sections.forEach((section) => {
      markdown += `## ${section.title}\n\n`;
      markdown += `${section.content}\n\n`;
      
      if (section.testScenarios && section.testScenarios.length > 0) {
        markdown += `### Test Scenarios\n\n`;
        section.testScenarios.forEach((scenario) => {
          markdown += `- ${scenario}\n`;
        });
        markdown += `\n`;
      }
    });
    
    return markdown;
  };

  const handleCopy = async () => {
    const markdown = toMarkdown();
    const success = await copyToClipboard(markdown);
    
    if (success) {
      toast({
        title: 'Copied to clipboard',
        description: 'Test plan has been copied to your clipboard',
      });
    } else {
      toast({
        title: 'Failed to copy',
        description: 'Please try again',
        variant: 'destructive',
      });
    }
  };

  const handleDownload = () => {
    const markdown = toMarkdown();
    const filename = `test-plan-${testPlan.metadata.jiraTicketId.toLowerCase()}.md`;
    downloadFile(markdown, filename, 'text/markdown');
    
    toast({
      title: 'Downloaded',
      description: `${filename} has been downloaded`,
    });
  };

  const markdown = toMarkdown();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              Generated Test Plan
            </CardTitle>
            <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
              <Badge variant="outline">{testPlan.metadata.jiraTicketId}</Badge>
              <span className="flex items-center gap-1">
                <Bot className="w-3 h-3" />
                {testPlan.metadata.llmProvider}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatDate(testPlan.metadata.generatedAt)}
              </span>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleCopy}>
              <Copy className="w-4 h-4 mr-2" />
              Copy
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownload}>
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="preview">
              <FileText className="w-4 h-4 mr-2" />
              Preview
            </TabsTrigger>
            <TabsTrigger value="raw">
              <FileText className="w-4 h-4 mr-2" />
              Raw Markdown
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="preview">
            <div className="markdown-preview bg-muted/30 p-6 rounded-lg max-h-[600px] overflow-y-auto">
              <ReactMarkdown>{markdown}</ReactMarkdown>
            </div>
          </TabsContent>
          
          <TabsContent value="raw">
            <Textarea
              value={markdown}
              readOnly
              className="font-mono text-sm min-h-[400px]"
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
