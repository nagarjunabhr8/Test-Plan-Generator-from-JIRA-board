import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { templatesApi } from '@/services/api';
import { useStore } from '@/services/store';
import { useToast } from '@/hooks/use-toast';
import { 
  FileText, 
  Trash2, 
  Loader2, 
  FileUp
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface TemplateManagerProps {
  onTemplatesChange?: () => void;
}

export function TemplateManager({ onTemplatesChange }: TemplateManagerProps) {
  const { toast } = useToast();
  const { templates, setTemplates, currentTemplate, setCurrentTemplate } = useStore();
  
  const [isUploading, setIsUploading] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      await handleFileUpload(file);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await handleFileUpload(file);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (file.type !== 'application/pdf') {
      toast({
        title: 'Invalid file type',
        description: 'Please upload a PDF file',
        variant: 'destructive',
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Maximum file size is 5MB',
        variant: 'destructive',
      });
      return;
    }

    const name = templateName.trim() || file.name.replace('.pdf', '');
    
    setIsUploading(true);
    try {
      const response = await templatesApi.upload(file, name);
      const newTemplate = response.data.data;
      setTemplates([newTemplate, ...templates]);
      setCurrentTemplate(newTemplate);
      setTemplateName('');
      
      toast({
        title: 'Template uploaded',
        description: `${name} has been uploaded successfully`,
      });
      
      onTemplatesChange?.();
    } catch (error: any) {
      toast({
        title: 'Upload failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    try {
      await templatesApi.delete(id);
      const updatedTemplates = templates.filter((t) => t.id !== id);
      setTemplates(updatedTemplates);
      
      if (currentTemplate?.id === id) {
        setCurrentTemplate(updatedTemplates[0] || null);
      }
      
      toast({
        title: 'Template deleted',
        description: 'The template has been removed',
      });
      
      onTemplatesChange?.();
    } catch (error: any) {
      toast({
        title: 'Delete failed',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload Area */}
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="templateName">Template Name</Label>
              <Input
                id="templateName"
                placeholder="e.g., Standard Test Plan"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
              />
            </div>

            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`
                border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
                ${dragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-muted-foreground/50'}
              `}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                onChange={handleFileSelect}
                className="hidden"
              />
              
              {isUploading ? (
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">Uploading...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <FileUp className="w-8 h-8 text-muted-foreground" />
                  <p className="font-medium">
                    Drop your PDF template here or click to browse
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Maximum file size: 5MB
                  </p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Template List */}
      <div className="space-y-3">
        <h3 className="font-medium">Available Templates ({templates.length})</h3>
        
        {templates.length === 0 ? (
          <Card className="bg-muted/50">
            <CardContent className="py-8 text-center text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No templates uploaded yet</p>
              <p className="text-sm mt-1">
                Upload a PDF template to get started
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {templates.map((template) => (
              <Card
                key={template.id}
                className={`
                  cursor-pointer transition-colors
                  ${currentTemplate?.id === template.id ? 'border-primary' : ''}
                `}
                onClick={() => setCurrentTemplate(template)}
              >
                <CardContent className="py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-muted-foreground" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{template.name}</span>
                          {currentTemplate?.id === template.id && (
                            <Badge variant="secondary" className="text-xs">
                              Active
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Updated {formatDate(template.updatedAt)}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteTemplate(template.id);
                      }}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Current Template Preview */}
      {currentTemplate && (
        <Card>
          <CardContent className="p-6">
            <h3 className="font-medium mb-3">Current Template Preview</h3>
            <Textarea
              value={currentTemplate.structure}
              readOnly
              className="font-mono text-sm min-h-[300px]"
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
