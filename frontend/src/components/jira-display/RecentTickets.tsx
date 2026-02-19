import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/services/store';
import { ArrowRight, History } from 'lucide-react';

interface RecentTicketsProps {
  onTicketClick?: (ticketId: string) => void;
}

export function RecentTickets({ onTicketClick }: RecentTicketsProps) {
  const { recentTickets } = useStore();

  if (recentTickets.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <History className="w-4 h-4" />
          Recent Tickets
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {recentTickets.slice(0, 3).map((ticket) => (
            <button
              key={ticket.ticketId}
              onClick={() => onTicketClick?.(ticket.ticketId)}
              className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-accent text-left transition-colors"
            >
              <Badge variant="outline" className="font-mono shrink-0">
                {ticket.ticketId}
              </Badge>
              <span className="flex-1 text-sm truncate">{ticket.summary}</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
