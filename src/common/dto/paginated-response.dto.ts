import { ApiResponse } from './api-response.dto';

export class PaginationMeta {
  nextCursor: string | null;
  hasMore: boolean;
  limit: number;
}

export class PaginatedResponse<T> extends ApiResponse<T[]> {
  readonly pagination: PaginationMeta;

  constructor(data: T[], nextCursor: string | null, limit: number) {
    super(data);
    this.pagination = {
      nextCursor,
      hasMore: nextCursor !== null,
      limit,
    };
  }
}
