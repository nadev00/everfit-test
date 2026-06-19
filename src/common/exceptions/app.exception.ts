import { HttpException, HttpStatus } from '@nestjs/common';

export class AppException extends HttpException {
  readonly code: string;

  constructor(code: string, message: string, status: HttpStatus) {
    super({ code, message }, status);
    this.code = code;
  }
}

export class NotFoundException extends AppException {
  constructor(code: string, message: string) {
    super(code, message, HttpStatus.NOT_FOUND);
  }
}

export class ValidationException extends AppException {
  constructor(code: string, message: string) {
    super(code, message, HttpStatus.BAD_REQUEST);
  }
}

export const AppErrors = {
  exerciseNotFound: (name: string) =>
    new NotFoundException('EXERCISE_NOT_FOUND', `Unknown exercise: '${name}'`),

  invalidUnit: (unit: string, supported: string[]) =>
    new ValidationException(
      'INVALID_UNIT',
      `Invalid unit '${unit}'. Supported: ${supported.join(', ')}`,
    ),

  invalidCursor: () =>
    new ValidationException('INVALID_CURSOR', 'Invalid cursor'),
} as const;
