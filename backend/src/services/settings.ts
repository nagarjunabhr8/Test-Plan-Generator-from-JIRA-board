import { getDatabase } from '../utils/database';
import { encryption } from '../utils/encryption';
import { logger } from '../utils/logger';
import { AppSettings, JiraConfig, LLMConfig } from '../types';

const SETTINGS_KEY = 'app_settings';

// Default settings
const defaultSettings: AppSettings = {
  jira: null,
  llm: {
    provider: 'groq',
    model: 'llama3-70b-8192',
    temperature: 0.7,
    ollamaBaseUrl: 'http://localhost:11434',
  },
};

export class SettingsService {
  // Get all settings
  async getSettings(): Promise<AppSettings> {
    try {
      const db = getDatabase();
      const row = await new Promise<{ value: string } | undefined>((resolve, reject) => {
        db.get(
          'SELECT value FROM settings WHERE key = ?',
          [SETTINGS_KEY],
          (err, row) => {
            if (err) reject(err);
            else resolve(row as { value: string } | undefined);
          }
        );
      });

      if (!row) {
        return defaultSettings;
      }

      // Decrypt and parse settings
      const decrypted = encryption.decrypt(row.value);
      return JSON.parse(decrypted) as AppSettings;
    } catch (error) {
      logger.error('Failed to get settings:', error);
      return defaultSettings;
    }
  }

  // Save settings
  async saveSettings(settings: AppSettings): Promise<void> {
    try {
      const db = getDatabase();
      const encrypted = encryption.encrypt(JSON.stringify(settings));
      
      await new Promise<void>((resolve, reject) => {
        db.run(
          `INSERT INTO settings (key, value, updated_at) 
           VALUES (?, ?, CURRENT_TIMESTAMP)
           ON CONFLICT(key) DO UPDATE SET 
           value = excluded.value, 
           updated_at = CURRENT_TIMESTAMP`,
          [SETTINGS_KEY, encrypted],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      logger.info('Settings saved successfully');
    } catch (error) {
      logger.error('Failed to save settings:', error);
      throw error;
    }
  }

  // Save JIRA configuration
  async saveJiraConfig(config: JiraConfig): Promise<void> {
    const settings = await this.getSettings();
    settings.jira = config;
    await this.saveSettings(settings);
  }

  // Get JIRA configuration
  async getJiraConfig(): Promise<JiraConfig | null> {
    const settings = await this.getSettings();
    return settings.jira;
  }

  // Save LLM configuration
  async saveLLMConfig(config: LLMConfig): Promise<void> {
    const settings = await this.getSettings();
    settings.llm = config;
    await this.saveSettings(settings);
  }

  // Get LLM configuration
  async getLLMConfig(): Promise<LLMConfig> {
    const settings = await this.getSettings();
    return settings.llm;
  }

  // Set default template
  async setDefaultTemplate(templateId: string): Promise<void> {
    const settings = await this.getSettings();
    settings.defaultTemplateId = templateId;
    await this.saveSettings(settings);
  }
}

export const settingsService = new SettingsService();
