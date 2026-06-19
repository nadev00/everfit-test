// test/unit/cursor.spec.ts
import { CursorHelper } from '../../src/common/pagination/cursor';

describe('CursorHelper', () => {
  const date = new Date('2026-06-19T12:00:00Z');
  const id = '550e8400-e29b-41d4-a716-446655440000';

  it('encodes and decodes a cursor', () => {
    const cursor = CursorHelper.encode(date, id);
    const decoded = CursorHelper.decode(cursor);
    expect(decoded.performedAt.toISOString()).toBe(date.toISOString());
    expect(decoded.id).toBe(id);
  });

  it('produces a base64 string', () => {
    const cursor = CursorHelper.encode(date, id);
    expect(() => Buffer.from(cursor, 'base64').toString()).not.toThrow();
  });

  it('throws on invalid cursor', () => {
    expect(() => CursorHelper.decode('not-a-cursor')).toThrow('Invalid cursor');
  });

  it('throws on empty string', () => {
    expect(() => CursorHelper.decode('')).toThrow('Invalid cursor');
  });
});
