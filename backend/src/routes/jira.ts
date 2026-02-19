import { Router, Request, Response } from 'express';
import { jiraService } from '../services/jira';
import { validateJiraId } from '../utils/validators';
import { logger } from '../utils/logger';

const router = Router();

// Fetch JIRA ticket
router.post('/fetch', async (req: Request, res: Response) => {
  try {
    const { ticketId } = req.body;

    if (!ticketId) {
      return res.status(400).json({
        success: false,
        error: 'Ticket ID is required',
      });
    }

    if (!validateJiraId(ticketId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid JIRA ID format. Expected: PROJECT-123',
      });
    }

    const ticket = await jiraService.fetchTicket(ticketId.toUpperCase());
    res.json({ success: true, data: ticket });
  } catch (error) {
    logger.error('Failed to fetch ticket:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message || 'Failed to fetch ticket',
    });
  }
});

// Get recent tickets
router.get('/recent', async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 5;
    const tickets = await jiraService.getRecentTickets(limit);
    res.json({ success: true, data: tickets });
  } catch (error) {
    logger.error('Failed to get recent tickets:', error);
    res.status(500).json({ success: false, error: 'Failed to get recent tickets' });
  }
});

export default router;
