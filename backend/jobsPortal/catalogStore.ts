import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PortalItem, SyncRunSummary } from '../../frontend/jobsPortal/src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../data');
const ITEMS_FILE = path.join(DATA_DIR, 'synced-catalog.json');
const SUMMARY_FILE = path.join(DATA_DIR, 'sync-state.json');

const MAX_LOCAL_SYNCED_ITEMS = 200;

interface MinimalCollection {
  createIndex(keys: Record<string, 1 | -1>, options?: Record<string, unknown>): Promise<unknown>;
  find(query: Record<string, unknown>): {
    sort(spec: Record<string, 1 | -1>): {
      limit(n: number): {
        toArray(): Promise<unknown[]>;
      };
    };
  };
  bulkWrite(ops: unknown[], options?: Record<string, unknown>): Promise<unknown>;
  insertOne(doc: Record<string, unknown>): Promise<unknown>;
  findOne(query: Record<string, unknown>, options?: Record<string, unknown>): Promise<unknown>;
}

interface MinimalDb {
  collection(name: string): MinimalCollection;
}

interface MinimalMongoClient {
  connect(): Promise<unknown>;
  db(name: string): MinimalDb;
}

let mongoDb: MinimalDb | null = null;
let storeMode: 'mongodb' | 'file' = 'file';
let initPromise: Promise<'mongodb' | 'file'> | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile(filePath: string, value: unknown): void {
  try {
    ensureDataDir();
    fs.writeFileSync(filePath, JSON.stringify(value, null, 2), 'utf8');
  } catch (err) {
    console.error('[catalogStore] Failed to write local sync file:', err);
  }
}

/**
 * Dynamically connects to MongoDB when MONGODB_URI is configured on the live server.
 * Falls back cleanly to persistent local JSON storage when MONGODB_URI is absent
 * (or if the `mongodb` npm package has not been installed yet).
 */
export async function initCatalogStore(): Promise<'mongodb' | 'file'> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const uri = process.env.MONGODB_URI?.trim();
    const dbName = process.env.MONGODB_DB_NAME?.trim() || 'fillupo';

    if (uri) {
      try {
        // Dynamic runtime import keeps builds clean even before `npm i mongodb` on the live host.
        const dynamicImport = new Function('m', 'return import(m)') as (
          mod: string
        ) => Promise<{ MongoClient: new (u: string, options?: Record<string, unknown>) => MinimalMongoClient }>;
        const mongoModule = await dynamicImport('mongodb');
        const client = new mongoModule.MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
        await client.connect();
        const db = client.db(dbName);
        await db.collection('portal_items').createIndex({ slug: 1 }, { unique: true });
        await db.collection('sync_logs').createIndex({ lastSyncedAt: -1 });
        mongoDb = db;
        storeMode = 'mongodb';
        console.log(`[catalogStore] Connected to MongoDB database "${dbName}"`);
        return storeMode;
      } catch (err) {
        console.warn(
          '[catalogStore] MONGODB_URI is set but MongoDB connection failed; falling back to local file store:',
          err instanceof Error ? err.message : err
        );
      }
    }

    ensureDataDir();
    storeMode = 'file';
    return storeMode;
  })();

  return initPromise;
}

export function getStoreMode(): 'mongodb' | 'file' {
  return storeMode;
}

export async function loadSyncedItems(): Promise<PortalItem[]> {
  await initCatalogStore();

  if (storeMode === 'mongodb' && mongoDb) {
    try {
      const docs = await mongoDb
        .collection('portal_items')
        .find({ autoDiscovered: true })
        .sort({ startDate: -1 })
        .limit(MAX_LOCAL_SYNCED_ITEMS)
        .toArray();
      return docs.map((doc) => {
        const clean = { ...(doc as Record<string, unknown>) };
        delete clean._id;
        delete clean.autoDiscovered;
        delete clean.updatedAt;
        return clean as unknown as PortalItem;
      });
    } catch (err) {
      console.warn('[catalogStore] MongoDB load failed, using file fallback:', err);
    }
  }

  const parsed = readJsonFile<PortalItem[]>(ITEMS_FILE, []);
  return Array.isArray(parsed) ? parsed.slice(0, MAX_LOCAL_SYNCED_ITEMS) : [];
}

export async function saveSyncedItems(items: PortalItem[]): Promise<void> {
  await initCatalogStore();
  const capped = items.slice(0, MAX_LOCAL_SYNCED_ITEMS);

  if (storeMode === 'mongodb' && mongoDb) {
    try {
      if (capped.length > 0) {
        const now = new Date();
        const ops = capped.map((item) => ({
          updateOne: {
            filter: { slug: item.slug },
            update: {
              $set: {
                ...item,
                autoDiscovered: true,
                updatedAt: now
              }
            },
            upsert: true
          }
        }));
        await mongoDb.collection('portal_items').bulkWrite(ops, { ordered: false });
      }
      return;
    } catch (err) {
      console.warn('[catalogStore] MongoDB upsert failed, writing to local file fallback:', err);
    }
  }

  writeJsonFile(ITEMS_FILE, capped);
}

export async function loadSyncSummary(): Promise<SyncRunSummary | null> {
  await initCatalogStore();

  if (storeMode === 'mongodb' && mongoDb) {
    try {
      const doc = (await mongoDb
        .collection('sync_logs')
        .findOne({}, { sort: { lastSyncedAt: -1 } })) as Record<string, unknown> | null;
      if (doc) {
        const clean = { ...doc };
        delete clean._id;
        return clean as unknown as SyncRunSummary;
      }
      return null;
    } catch {
      // fall through to file
    }
  }

  return readJsonFile<SyncRunSummary | null>(SUMMARY_FILE, null);
}

export async function saveSyncSummary(summary: SyncRunSummary): Promise<void> {
  await initCatalogStore();

  if (storeMode === 'mongodb' && mongoDb) {
    try {
      await mongoDb.collection('sync_logs').insertOne({ ...summary });
      return;
    } catch (err) {
      console.warn('[catalogStore] MongoDB sync_logs insert failed, writing to file fallback:', err);
    }
  }

  writeJsonFile(SUMMARY_FILE, summary);
}
