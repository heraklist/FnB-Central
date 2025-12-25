import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock Tauri invoke
vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}));

import { invoke } from '@tauri-apps/api/core';
import {
  getEncryptionStatus,
  exportEncryptionKey,
  importEncryptionKey,
  verifyEncryptionKey,
  changeEncryptionKey,
  needsEncryptionMigration,
} from './tauri';

describe('Encryption API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return encryption status', async () => {
    const mockStatus = {
      is_encrypted: true,
      key_exists: true,
      database_exists: true,
      can_migrate: false,
    };
    vi.mocked(invoke).mockResolvedValue(mockStatus);
    const result = await getEncryptionStatus();
    expect(invoke).toHaveBeenCalledWith('get_encryption_status');
    expect(result).toEqual(mockStatus);
  });

  it('should export encryption key', async () => {
    const mockKey = 'a'.repeat(64);
    vi.mocked(invoke).mockResolvedValue(mockKey);
    const result = await exportEncryptionKey();
    expect(invoke).toHaveBeenCalledWith('export_encryption_key');
    expect(result).toBe(mockKey);
  });

  it('should import encryption key', async () => {
    vi.mocked(invoke).mockResolvedValue(undefined);
    const key = 'b'.repeat(64);
    await importEncryptionKey(key);
    expect(invoke).toHaveBeenCalledWith('import_encryption_key', { key });
  });

  it('should verify encryption key', async () => {
    vi.mocked(invoke).mockResolvedValue(true);
    const result = await verifyEncryptionKey('valid-key');
    expect(result).toBe(true);
  });

  it('should change encryption key', async () => {
    vi.mocked(invoke).mockResolvedValue(undefined);
    const newKey = 'c'.repeat(64);
    await changeEncryptionKey(newKey);
    expect(invoke).toHaveBeenCalledWith('change_encryption_key', { newKey });
  });

  it('should check if migration is needed', async () => {
    vi.mocked(invoke).mockResolvedValue(false);
    const result = await needsEncryptionMigration();
    expect(result).toBe(false);
  });
});
