import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import dayjs from '../lib/dayjs';
import { AppException } from '../exceptions/app.exception';

interface ErrorResponseBody {
  statusCode: number;
  error: string;
  message: string;
  timestamp: string;
  code?: string;
  details?: Array<{ message: string }>;
}

interface HttpExceptionResponse {
  message?: string | string[];
  details?: Array<{ message: string }>;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let code: string | undefined;
    let details: Array<{ message: string }> | undefined;

    if (exception instanceof AppException) {
      status = exception.getStatus();
      code = exception.code;
      const res = exception.getResponse() as HttpExceptionResponse;
      message =
        (typeof res.message === 'string' && res.message) || exception.message;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'object' && res !== null) {
        const obj = res as HttpExceptionResponse;
        if (Array.isArray(obj.message)) {
          details = obj.message.map((m: string) => ({ message: m }));
          message = 'Validation failed';
        } else {
          message = obj.message || exception.message;
        }
        if (obj.details) details = obj.details;
      } else {
        message = String(res);
      }
    }

    const body: ErrorResponseBody = {
      statusCode: status,
      error: HttpStatus[status]?.replace(/_/g, ' ') || 'Error',
      message,
      timestamp: dayjs().toISOString(),
    };
    if (code) body.code = code;
    if (details) body.details = details;

    response.status(status).json(body);
  }
}
