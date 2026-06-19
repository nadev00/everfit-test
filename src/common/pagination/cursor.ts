import dayjs from '../lib/dayjs';
import { AppErrors } from '../exceptions/app.exception';

interface CursorPayload {
  p: string;
  i: string;
}

export class CursorHelper {
  static encode(performedAt: Date, id: string): string {
    const payload = JSON.stringify({
      p: dayjs(performedAt).toISOString(),
      i: id,
    });
    return Buffer.from(payload).toString('base64url');
  }

  static decode(cursor: string): { performedAt: Date; id: string } {
    try {
      const payload = JSON.parse(
        Buffer.from(cursor, 'base64url').toString(),
      ) as CursorPayload;
      if (!payload.p || !payload.i) throw AppErrors.invalidCursor();
      return {
        performedAt: dayjs(payload.p).toDate(),
        id: payload.i,
      };
    } catch (e) {
      if (e instanceof Error && e.message === 'Invalid cursor') throw e;
      throw AppErrors.invalidCursor();
    }
  }
}
