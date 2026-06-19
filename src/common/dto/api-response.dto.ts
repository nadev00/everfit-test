export class ApiResponse<T> {
  readonly success: boolean = true;
  readonly data: T;
  readonly message?: string;

  constructor(data: T, message?: string) {
    this.data = data;
    if (message) this.message = message;
  }

  static ok<T>(data: T, message?: string): ApiResponse<T> {
    return new ApiResponse(data, message);
  }
}
