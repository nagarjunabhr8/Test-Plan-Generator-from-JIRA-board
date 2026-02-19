import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { pdfService } from '../services/pdf';
import { validateFileSize, validatePdfMimeType } from '../utils/validators';
import { logger } from '../utils/logger';

const router = Router();

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: (req, file, cb) => {
    if (validatePdfMimeType(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
});

// Upload PDF template
router.post('/upload', upload.single('pdf'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded',
      });
    }

    const { name } = req.body;
    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Template name is required',
      });
    }

    // Validate file size
    if (!validateFileSize(req.file.size)) {
      return res.status(400).json({
        success: false,
        error: 'File size exceeds 5MB limit',
      });
    }

    // Extract text from PDF
    const text = await pdfService.extractText(req.file.buffer);
    
    // Parse template structure
    const structure = pdfService.parseTemplateStructure(text);
    
    // Save template
    const template = await pdfService.saveTemplate(name, structure);

    logger.info(`Template uploaded: ${template.id}`);
    res.json({
      success: true,
      data: template,
      message: 'Template uploaded successfully',
    });
  } catch (error) {
    logger.error('Failed to upload template:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message || 'Failed to upload template',
    });
  }
});

// Get all templates
router.get('/', async (req: Request, res: Response) => {
  try {
    const templates = await pdfService.getTemplates();
    res.json({ success: true, data: templates });
  } catch (error) {
    logger.error('Failed to get templates:', error);
    res.status(500).json({ success: false, error: 'Failed to get templates' });
  }
});

// Get template by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const template = await pdfService.getTemplate(id);
    
    if (!template) {
      return res.status(404).json({
        success: false,
        error: 'Template not found',
      });
    }

    res.json({ success: true, data: template });
  } catch (error) {
    logger.error('Failed to get template:', error);
    res.status(500).json({ success: false, error: 'Failed to get template' });
  }
});

// Delete template
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await pdfService.deleteTemplate(id);
    res.json({ success: true, message: 'Template deleted' });
  } catch (error) {
    logger.error('Failed to delete template:', error);
    res.status(500).json({ success: false, error: 'Failed to delete template' });
  }
});

// Get default template
router.get('/default/current', async (req: Request, res: Response) => {
  try {
    const template = await pdfService.getDefaultTemplate();
    res.json({ success: true, data: template });
  } catch (error) {
    logger.error('Failed to get default template:', error);
    res.status(500).json({ success: false, error: 'Failed to get default template' });
  }
});

export default router;
