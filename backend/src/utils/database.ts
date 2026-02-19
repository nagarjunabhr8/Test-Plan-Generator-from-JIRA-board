import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';
import { logger } from './logger';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'app.db');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Database instance
let db: sqlite3.Database | null = null;

export function getDatabase(): sqlite3.Database {
  if (!db) {
    db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        logger.error('Failed to connect to database:', err);
        throw err;
      }
      logger.info('Connected to SQLite database');
    });
  }
  return db;
}

// Initialize database tables
export function initializeDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    const database = getDatabase();
    
    database.serialize(() => {
      // Settings table
      database.run(`
        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Templates table
      database.run(`
        CREATE TABLE IF NOT EXISTS templates (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          structure TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Recent tickets table
      database.run(`
        CREATE TABLE IF NOT EXISTS recent_tickets (
          ticket_id TEXT PRIMARY KEY,
          summary TEXT NOT NULL,
          fetched_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Test plan history table
      database.run(`
        CREATE TABLE IF NOT EXISTS test_plan_history (
          id TEXT PRIMARY KEY,
          ticket_id TEXT NOT NULL,
          template_id TEXT,
          provider TEXT NOT NULL,
          model TEXT NOT NULL,
          content TEXT NOT NULL,
          generated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) {
          logger.error('Failed to initialize database:', err);
          reject(err);
        } else {
          logger.info('Database initialized successfully');
          resolve();
        }
      });
    });
  });
}

// Close database connection
export function closeDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (db) {
      db.close((err) => {
        if (err) {
          logger.error('Failed to close database:', err);
          reject(err);
        } else {
          logger.info('Database connection closed');
          db = null;
          resolve();
        }
      });
    } else {
      resolve();
    }
  });
}
