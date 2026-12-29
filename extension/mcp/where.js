/* where the shared pool is kept, readable only by you */
import os from 'node:os'; import path from 'node:path';
export const DIR = process.env.ARC_POOL_DIR || path.join(os.homedir(), '.arc-pool'), FILE = path.join(DIR, 'pool.json'), INBOX = path.join(DIR, 'inbox'), HOST = 'com.arc.pool';
