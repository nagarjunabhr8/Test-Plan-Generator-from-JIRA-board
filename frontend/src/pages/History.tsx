import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useStore } from '@/services/store';
import { jiraApi } from '@/services/api';
import { formatDate } from '@/lib/utils';
import { Clock, Ticket, ArrowRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function History() {
  const { toast } = useToast();
  const { recentTickets, setRecentTickets, setCurrentTicket } = useStore();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadRecentTickets();
  }, []);

  const loadRecentTickets = async () => {
    try {
      setIsLoading(true);
      const response = await jiraApi.getRecent();
      setRecentTickets(response.data.data || []);
    } catch (error) {
      console.error('Failed to load recent tickets:', error);
      toast({
        title: 'Failed to load history',
        description: 'Could not fetch recent tickets',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleTicketClick = async (ticketId: string) => {
    try {
      const response = await jiraApi.fetchTicket(ticketId);
      setCurrentTicket(response.data.data);
      toast({
        title: 'Ticket loaded',
        description: `${ticketId} has been loaded. Go to Generate tab to create a test plan.`,
      });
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
        <h1 className="text-3xl font-bold">History</h1>
        <p className="text-muted-foreground mt-1">
          View and re-fetch recently accessed JIRA tickets
        </p>
      </div>

      {/* Recent Tickets */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Recent Tickets
          </CardTitle>
          <CardDescription>
            Your last 5 fetched tickets
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
          ) : recentTickets.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Ticket className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No recent tickets found</p>
              <p className="text-sm mt-1">
                Fetch a ticket from the Generate page to see it here
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentTickets.map((ticket) => (
                <div
                  key={ticket.ticketId}
                  className="flex items-center justify-between p-4 rounded-lg border hover:bg-accent/50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono">
                        {ticket.ticketId}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {formatDate(ticket.fetchedAt)}
                      </span>
                    </div>
                    <p className="mt-1 font-medium truncate">
                      {ticket.summary}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleTicketClick(ticket.ticketId)}
                    className="ml-4"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
