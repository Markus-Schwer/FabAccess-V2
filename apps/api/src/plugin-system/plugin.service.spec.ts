import { BadRequestException } from '@nestjs/common';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { PluginService } from './plugin.service';
import { FileUpload } from '../common/types/file-upload.types';

/**
 * Minimal ZIP archive writer (STORE method, no compression) so the test
 * fixtures do not depend on an external zip library.
 */
function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    let c = (crc ^ buf[i]) & 0xff;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Buffer;
}

function makeZip(entries: ZipEntry[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const crc = crc32(entry.data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(entry.data.length, 18);
    local.writeUInt32LE(entry.data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(entry.data.length, 20);
    central.writeUInt32LE(entry.data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(offset, 42);

    localParts.push(local, nameBuf, entry.data);
    centralParts.push(central, nameBuf);
    offset += local.length + nameBuf.length + entry.data.length;
  }

  let centralSize = 0;
  for (const part of centralParts) {
    centralSize += part.length;
  }

  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

function manifestFor(name: string): Record<string, unknown> {
  return {
    name,
    version: '1.0.0',
    main: {
      frontend: { directory: 'frontend', entryPoint: 'index.mjs' },
      backend: { directory: 'backend', entryPoint: 'index.mjs' },
    },
    fabaccessVersion: { exact: '1.0.0' },
  };
}

function zipUpload(buffer: Buffer, mimetype = 'application/zip'): FileUpload {
  return {
    fieldname: 'file',
    originalname: 'plugin.zip',
    encoding: '7bit',
    mimetype,
    buffer,
    size: buffer.length,
  };
}

describe('PluginService (upload/extraction)', () => {
  let pluginDir: string;
  let service: PluginService;
  let restartAppSpy: jest.Mock;

  beforeEach(() => {
    pluginDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fabaccess-plugins-'));
    PluginService.configure({ PLUGIN_DIR: pluginDir, RESTART_BY_EXIT: false });

    service = new PluginService();
    // uploads schedule an app restart after 1s; never let that run in tests
    restartAppSpy = jest.fn();
    (service as unknown as { restartApp: jest.Mock }).restartApp = restartAppSpy;
  });

  afterEach(() => {
    fs.rmSync(pluginDir, { recursive: true, force: true });
  });

  it('rejects uploads that are not zip files', async () => {
    const upload = zipUpload(Buffer.from('not a zip'), 'text/plain');

    await expect(service.uploadPlugin(upload)).rejects.toThrow(BadRequestException);
  });

  it('extracts a valid plugin zip, validates the manifest and moves it into the plugin dir', async () => {
    const zip = makeZip([
      { name: 'plugin.json', data: Buffer.from(JSON.stringify(manifestFor('valid-plugin'))) },
      { name: 'backend/index.mjs', data: Buffer.from('export default {};') },
      { name: 'frontend/index.mjs', data: Buffer.from('export default {};') },
    ]);

    const manifest = await service.uploadPlugin(zipUpload(zip));

    expect(manifest.name).toBe('valid-plugin');
    expect(manifest.version).toBe('1.0.0');
    expect((manifest as unknown as { pluginDirectory?: string }).pluginDirectory).toBeUndefined();

    const pluginFolder = path.join(pluginDir, 'valid-plugin');
    expect(fs.existsSync(path.join(pluginFolder, 'plugin.json'))).toBe(true);
    expect(fs.existsSync(path.join(pluginFolder, 'backend', 'index.mjs'))).toBe(true);
    expect(fs.existsSync(path.join(pluginFolder, 'frontend', 'index.mjs'))).toBe(true);

    expect(PluginService.getPlugins()).toEqual([
      expect.objectContaining({ name: 'valid-plugin', pluginDirectory: 'valid-plugin' }),
    ]);
  });

  it('rejects a zip without a plugin.json manifest', async () => {
    const zip = makeZip([{ name: 'backend/index.mjs', data: Buffer.from('export default {};') }]);

    await expect(service.uploadPlugin(zipUpload(zip))).rejects.toThrow();
    // the temp extraction folder is left behind, but no plugin got installed
    expect(fs.readdirSync(pluginDir).filter((name) => name !== 'temp')).toEqual([]);
  });

  it('rejects a zip with an invalid manifest', async () => {
    const zip = makeZip([
      {
        name: 'plugin.json',
        data: Buffer.from(JSON.stringify({ name: 'broken-plugin', main: {} })),
      },
    ]);

    await expect(service.uploadPlugin(zipUpload(zip))).rejects.toThrow();
    expect(fs.readdirSync(pluginDir).filter((name) => name !== 'temp')).toEqual([]);
  });

  it('rejects a zip that tries to escape the extraction folder (zip slip)', async () => {
    const zip = makeZip([{ name: 'sub/../../evil-slip.txt', data: Buffer.from('evil payload') }]);

    await expect(service.uploadPlugin(zipUpload(zip))).rejects.toThrow();

    // nothing may be written outside the plugin dir...
    const parentDir = path.dirname(pluginDir);
    expect(fs.existsSync(path.join(parentDir, 'evil-slip.txt'))).toBe(false);
    // ...and nothing inside it either
    expect(fs.readdirSync(pluginDir)).toEqual([]);
  });

  it('rejects a second upload of the same plugin name', async () => {
    const zip = makeZip([
      { name: 'plugin.json', data: Buffer.from(JSON.stringify(manifestFor('duplicate-plugin'))) },
    ]);

    await service.uploadPlugin(zipUpload(zip));
    await expect(service.uploadPlugin(zipUpload(zip))).rejects.toThrow(BadRequestException);
  });
});
