// src/common/dto/paginated-response.dto.ts
export class PaginationMeta {
  nextCursor: string | null;
  hasMore: boolean;
  limit: number;
}

export class PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;

  constructor(data: T[], nextCursor: string | null, limit: number) {
    this.data = data;
    this.pagination = {
      nextCursor,
      hasMore: nextCursor !== null,
      limit,
    };
  }
}
