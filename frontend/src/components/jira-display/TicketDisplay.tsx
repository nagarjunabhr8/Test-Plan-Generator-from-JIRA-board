import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { 
  Ticket, 
  User, 
  Flag, 
  Tag, 
  CheckSquare
} from 'lucide-react';

interface TicketDisplayProps {
  ticket: {
    ticketId: string;
    summary: string;
    description: string;
    acceptanceCriteria?: string;
    priority: string;
    status: string;
    assignee?: string;
    labels: string[];
  };
}

export function TicketDisplay({ ticket }: TicketDisplayProps) {
  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high':
      case 'highest':
        return 'destructive';
      case 'medium':
        return 'default';
      case 'low':
      case 'lowest':
        return 'secondary';
      default:
        return 'default';
    }
  };

  return (
    <Card className="border-l-4 border-l-primary">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Ticket className="w-4 h-4 text-primary" />
              <Badge variant="outline" className="font-mono">
                {ticket.ticketId}
              </Badge>
              <Badge variant={getPriorityColor(ticket.priority) as any}>
                <Flag className="w-3 h-3 mr-1" />
                {ticket.priority}
              </Badge>
              <Badge variant="secondary">{ticket.status}</Badge>
            </div>
            <CardTitle className="text-lg">{ticket.summary}</CardTitle>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Description */}
        <div>
          <h4 className="text-sm font-medium text-muted-foreground mb-2">
            Description
          </h4>
          <div className="text-sm bg-muted/50 p-3 rounded-md max-h-40 overflow-y-auto whitespace-pre-wrap">
            {ticket.description || 'No description provided.'}
          </div>
        </div>

        {/* Acceptance Criteria */}
        {ticket.acceptanceCriteria && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-2">
              <CheckSquare className="w-4 h-4 inline mr-1" />
              Acceptance Criteria
            </h4>
            <div className="text-sm bg-primary/5 p-3 rounded-md whitespace-pre-wrap">
              {ticket.acceptanceCriteria}
            </div>
          </div>
        )}

        <Separator />

        {/* Metadata */}
        <div className="flex flex-wrap gap-4 text-sm">
          {ticket.assignee && (
            <div className="flex items-center gap-1 text-muted-foreground">
              <User className="w-4 h-4" />
              <span>{ticket.assignee}</span>
            </div>
          )}
          
          {ticket.labels.length > 0 && (
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-muted-foreground" />
              <div className="flex gap-1">
                {ticket.labels.map((label) => (
                  <Badge key={label} variant="outline" className="text-xs">
                    {label}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
