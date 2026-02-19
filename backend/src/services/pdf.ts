import pdfParse from 'pdf-parse';
import { v4 as uuidv4 } from 'uuid';
import { Template } from '../types';
import { getDatabase } from '../utils/database';
import { logger } from '../utils/logger';

export class PdfService {
  // Extract text from PDF buffer
  async extractText(buffer: Buffer): Promise<string> {
    try {
      const data = await pdfParse(buffer);
      return data.text;
    } catch (error) {
      logger.error('Failed to parse PDF:', error);
      throw new Error(`PDF parsing failed: ${(error as Error).message}`);
    }
  }

  // Parse template structure from PDF text
  parseTemplateStructure(text: string): string {
    // Clean up the text
    const lines = text.split('\n').map(line => line.trim()).filter(line => line);
    
    // Extract sections based on common test plan patterns
    const sections: string[] = [];
    let currentSection: string[] = [];
    
    for (const line of lines) {
      // Check if line is a header (all caps, numbered, or ends with colon)
      const isHeader = /^[\d.]+\s+[A-Z]/.test(line) || 
                       /^[A-Z][A-Z\s]{3,}$/.test(line) ||
                       /:$/.test(line);
      
      if (isHeader && currentSection.length > 0) {
        sections.push(currentSection.join('\n'));
        currentSection = [line];
      } else {
        currentSection.push(line);
      }
    }
    
    if (currentSection.length > 0) {
      sections.push(currentSection.join('\n'));
    }
    
    return sections.join('\n\n---\n\n');
  }

  // Save template to database
  async saveTemplate(name: string, structure: string): Promise<Template> {
    try {
      const db = getDatabase();
      const template: Template = {
        id: uuidv4(),
        name,
        structure,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await new Promise<void>((resolve, reject) => {
        db.run(
          `INSERT INTO templates (id, name, structure, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?)`,
          [template.id, template.name, template.structure, template.createdAt, template.updatedAt],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      logger.info(`Template saved: ${template.id}`);
      return template;
    } catch (error) {
      logger.error('Failed to save template:', error);
      throw error;
    }
  }

  // Get all templates
  async getTemplates(): Promise<Template[]> {
    try {
      const db = getDatabase();
      const rows = await new Promise<any[]>((resolve, reject) => {
        db.all(
          `SELECT id, name, structure, created_at as createdAt, updated_at as updatedAt
           FROM templates
           ORDER BY created_at DESC`,
          [],
          (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
          }
        );
      });
      return rows;
    } catch (error) {
      logger.error('Failed to get templates:', error);
      return [];
    }
  }

  // Get template by ID
  async getTemplate(id: string): Promise<Template | null> {
    try {
      const db = getDatabase();
      const row = await new Promise<any>((resolve, reject) => {
        db.get(
          `SELECT id, name, structure, created_at as createdAt, updated_at as updatedAt
           FROM templates WHERE id = ?`,
          [id],
          (err, row) => {
            if (err) reject(err);
            else resolve(row);
          }
        );
      });
      return row || null;
    } catch (error) {
      logger.error('Failed to get template:', error);
      return null;
    }
  }

  // Delete template
  async deleteTemplate(id: string): Promise<void> {
    try {
      const db = getDatabase();
      await new Promise<void>((resolve, reject) => {
        db.run(
          'DELETE FROM templates WHERE id = ?',
          [id],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
      logger.info(`Template deleted: ${id}`);
    } catch (error) {
      logger.error('Failed to delete template:', error);
      throw error;
    }
  }

  // Get or create default template
  async getDefaultTemplate(): Promise<Template> {
    const templates = await this.getTemplates();
    if (templates.length > 0) {
      return templates[0];
    }

    // Create default template if none exists
    const defaultStructure = `# Test Plan

## 1. Overview
[Overview of the feature/test scope]

## 2. Test Objectives
- Objective 1
- Objective 2

## 3. Test Scope
### In Scope
- Feature functionality
- User workflows

### Out of Scope
- Performance testing
- Security testing

## 4. Test Cases
### Test Case 1: [Title]
- **Preconditions:** [Setup required]
- **Steps:**
  1. Step one
  2. Step two
- **Expected Result:** [Expected outcome]
- **Priority:** High/Medium/Low

## 5. Test Data Requirements
- Test data needs

## 6. Environment Requirements
- Browser/Platform details

## 7. Risks and Mitigation
| Risk | Mitigation |
|------|------------|
| Risk 1 | Mitigation 1 |

## 8. Approval
- QA Lead: _______________
- Date: _______________`;

    return this.saveTemplate('Default Test Plan', defaultStructure);
  }
}

export const pdfService = new PdfService();
