/**
 * Environment setup for API e2e tests. Runs as a jest `setupFiles` entry
 * before any test module (and therefore before the DataSource and config
 * schemas read `process.env`) is imported.
 */
import { mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const storageRoot = mkdtempSync(join(tmpdir(), 'fabaccess-e2e-storage-'));
const pluginDir = mkdtempSync(join(tmpdir(), 'fabaccess-e2e-plugins-'));

process.env.NODE_ENV = process.env.NODE_ENV ?? 'test';
process.env.LOG_LEVELS = process.env.LOG_LEVELS ?? 'error';
process.env.PORT = process.env.PORT ?? '3999';
process.env.AUTH_SESSION_SECRET = process.env.AUTH_SESSION_SECRET ?? 'e2e-test-session-secret';
process.env.AUTH_JWT_SECRET = process.env.AUTH_JWT_SECRET ?? 'e2e-test-jwt-secret';
process.env.AUTH_JWT_ORIGIN = process.env.AUTH_JWT_ORIGIN ?? 'ENV';
process.env.VITE_ATTRACCESS_URL = process.env.VITE_ATTRACCESS_URL ?? 'http://localhost:4200';
// Note: the app config uses z.coerce.boolean(), which treats ANY non-empty
// string (including 'false') as true. Use empty strings for boolean-off.
process.env.DISABLE_PLUGINS = process.env.DISABLE_PLUGINS ?? 'true';
process.env.RESTART_BY_EXIT = process.env.RESTART_BY_EXIT ?? '';
process.env.SSL_GENERATE_SELF_SIGNED_CERTIFICATES = process.env.SSL_GENERATE_SELF_SIGNED_CERTIFICATES ?? '';
process.env.STORAGE_ROOT = process.env.STORAGE_ROOT ?? storageRoot;
process.env.PLUGIN_DIR = process.env.PLUGIN_DIR ?? pluginDir;

// Mailpit-compatible dummy SMTP settings (Mailpit listens on localhost:1025)
process.env.SMTP_SERVICE = process.env.SMTP_SERVICE ?? 'SMTP';
process.env.SMTP_HOST = process.env.SMTP_HOST ?? 'localhost';
process.env.SMTP_PORT = process.env.SMTP_PORT ?? '1025';
process.env.SMTP_FROM = process.env.SMTP_FROM ?? 'e2e-test@fabaccess.local';
