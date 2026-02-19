import { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { validateJiraId } from '@/lib/utils';
import { jiraApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';

interface TicketInputProps {
  onTicketFetched: (ticket: any) => void;
}

export function TicketInput({ onTicketFetched }: TicketInputProps) {
  const { toast } = useToast();
  const [ticketId, setTicketId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTicketId(e.target.value.toUpperCase());
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!ticketId.trim()) {
      setError('Please enter a JIRA ticket ID');
      return;
    }

    if (!validateJiraId(ticketId)) {
      setError('Invalid format. Expected: PROJECT-123');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await jiraApi.fetchTicket(ticketId.trim());
      onTicketFetched(response.data.data);
      setTicketId('');
    } catch (err: any) {
      const message = err.message || 'Failed to fetch ticket';
      setError(message);
      toast({
        title: 'Error fetching ticket',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="ticketId">JIRA Ticket ID</Label>
        <div className="flex gap-2">
          <Input
            id="ticketId"
            placeholder="e.g., VWO-123"
            value={ticketId}
            onChange={handleInputChange}
            className="flex-1"
            disabled={isLoading}
          />
          <Button 
            type="submit" 
            disabled={isLoading}
            className="min-w-[100px]"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Search className="w-4 h-4 mr-2" />
                Fetch
              </>
            )}
          </Button>
        </div>
        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}
        <p className="text-xs text-muted-foreground">
          Format: PROJECT-123 (e.g., VWO-123, PROJ-456)
        </p>
      </div>
    </form>
  );
}
