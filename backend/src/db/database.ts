import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

let dbInstance: DatabaseSync | null = null;

export function initDatabase(dbPath: string): DatabaseSync {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS planner_items (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      time_block TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      is_custom INTEGER NOT NULL DEFAULT 0,
      recommendation_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS impact_logs (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      action_title TEXT NOT NULL,
      category TEXT NOT NULL,
      co2_avoided_kg REAL NOT NULL DEFAULT 0,
      energy_saved_kwh REAL NOT NULL DEFAULT 0,
      sustainable_trips_count INTEGER NOT NULL DEFAULT 0,
      reusable_swaps_count INTEGER NOT NULL DEFAULT 0,
      methodology_note TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS feedback_events (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      category TEXT NOT NULL,
      detail TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      severity TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      source TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS community_challenges (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      neighbourhood_tag TEXT NOT NULL,
      participants_count INTEGER NOT NULL,
      target_actions INTEGER NOT NULL,
      completed_actions INTEGER NOT NULL,
      joined INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS env_cache (
      cache_key TEXT PRIMARY KEY,
      payload_json TEXT NOT NULL,
      fetched_at INTEGER NOT NULL
    );
  `);

  dbInstance = db;
  return db;
}

export function getDatabase(): DatabaseSync {
  if (!dbInstance) {
    const defaultPath = process.env.DATABASE_PATH || './data/aeris.db';
    return initDatabase(defaultPath);
  }
  return dbInstance;
}
