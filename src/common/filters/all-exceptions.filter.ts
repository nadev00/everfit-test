import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let details: any = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'object' && res !== null) {
        const obj = res as any;
        message = obj.message || exception.message;
        details = obj.details;
        if (Array.isArray(message)) {
          details = message.map((m: string) => ({ message: m }));
          message = 'Validation failed';
        }
      } else {
        message = String(res);
      }
    }

    response.status(status).json({
      statusCode: status,
      error: HttpStatus[status]?.replace(/_/g, ' ') || 'Error',
      message,
      details,
      timestamp: new Date().toISOString(),
    });
  }
}
