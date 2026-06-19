// src/common/pagination/cursor.ts
export class CursorHelper {
  static encode(performedAt: Date, id: string): string {
    const payload = JSON.stringify({
      p: performedAt.toISOString(),
      i: id,
    });
    return Buffer.from(payload).toString('base64url');
  }

  static decode(cursor: string): { performedAt: Date; id: string } {
    try {
      const payload = JSON.parse(
        Buffer.from(cursor, 'base64url').toString(),
      );
      if (!payload.p || !payload.i) throw new Error();
      return {
        performedAt: new Date(payload.p),
        id: payload.i,
      };
    } catch {
      throw new Error('Invalid cursor');
    }
  }
}
