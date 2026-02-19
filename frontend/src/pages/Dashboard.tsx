import { useState, useEffect } from 'react';
import { TicketInput } from '@/components/jira-display/TicketInput';
import { TicketDisplay } from '@/components/jira-display/TicketDisplay';
import { GenerationPanel } from '@/components/forms/GenerationPanel';
import { TestPlanOutput } from '@/components/jira-display/TestPlanOutput';
import { RecentTickets } from '@/components/jira-display/RecentTickets';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStore } from '@/services/store';
import { jiraApi, templatesApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';

export default function Dashboard() {
  const { toast } = useToast();
  const {
    currentTicket,
    currentTestPlan,
    setCurrentTicket,
    templates,
    setTemplates,
    currentTemplate,
    setCurrentTemplate,
    setRecentTickets,
  } = useStore();

  const [isLoadingTemplates, setIsLoadingTemplates] = useState(true);

  // Load templates on mount
  useEffect(() => {
    loadTemplates();
    loadRecentTickets();
  }, []);

  const loadTemplates = async () => {
    try {
      const response = await templatesApi.getAll();
      const templateList = response.data.data || [];
      setTemplates(templateList);
      
      // Set default template
      if (templateList.length > 0 && !currentTemplate) {
        setCurrentTemplate(templateList[0]);
      }
    } catch (error) {
      console.error('Failed to load templates:', error);
    } finally {
      setIsLoadingTemplates(false);
    }
  };

  const loadRecentTickets = async () => {
    try {
      const response = await jiraApi.getRecent();
      setRecentTickets(response.data.data || []);
    } catch (error) {
      console.error('Failed to load recent tickets:', error);
    }
  };

  const handleTicketFetched = (ticket: any) => {
    setCurrentTicket(ticket);
    toast({
      title: 'Ticket fetched successfully',
      description: `${ticket.ticketId}: ${ticket.summary.slice(0, 50)}...`,
    });
  };

  const handleRecentTicketClick = async (ticketId: string) => {
    try {
      const response = await jiraApi.fetchTicket(ticketId);
      handleTicketFetched(response.data.data);
    } catch (error: any) {
      toast({
        title: 'Failed to fetch ticket',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Generate Test Plan</h1>
        <p className="text-muted-foreground mt-1">
          Fetch a JIRA ticket and generate a comprehensive test plan using AI
        </p>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Left Column - Input & Ticket */}
        <div className="col-span-12 lg:col-span-5 space-y-6">
          {/* Recent Tickets */}
          <RecentTickets onTicketClick={handleRecentTicketClick} />

          {/* Ticket Input */}
          <Card>
            <CardHeader>
              <CardTitle>Step 1: Fetch Ticket</CardTitle>
            </CardHeader>
            <CardContent>
              <TicketInput onTicketFetched={handleTicketFetched} />
            </CardContent>
          </Card>

          {/* Ticket Display */}
          {currentTicket && (
            <TicketDisplay ticket={currentTicket} />
          )}
        </div>

        {/* Right Column - Generation & Output */}
        <div className="col-span-12 lg:col-span-7 space-y-6">
          {/* Generation Panel */}
          <GenerationPanel 
            templates={templates}
            currentTemplate={currentTemplate}
            onTemplateChange={setCurrentTemplate}
            isLoadingTemplates={isLoadingTemplates}
          />

          {/* Test Plan Output */}
          {currentTestPlan && (
            <TestPlanOutput testPlan={currentTestPlan} />
          )}
        </div>
      </div>
    </div>
  );
}
