/**
 * @file    global-exception.filter.ts
 * @module  CommonModule
 *
 * @description
 * Turns every failure into the standard failure body. In plain words: a typed exception keeps its code and status; anything unknown becomes a 500 with no detail in the body and the stack in the log.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-25
 *
 * @epic    EPIC-ADM-01
 * @subtask ST-ADM01-000-BE-04
 */

import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { AppException } from '../errors/app.exception';
import type { FailureBody } from '../response/api-response';

const CODE_BY_STATUS: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'VALIDATION_FAILED',
};

/**
 * Global exception filter.
 *
 * In plain words: whatever goes wrong, the caller gets `{ error: { code, message, fields } }`.
 *
 * @rtm
 *   epics:     EPIC-ADM-01
 *   stories:   every back-end story
 *   workflows: none
 *   frd:       none
 *   contracts: none
 *   lld:       LLD-EPIC-ADM-01 v0.5 section 6.0
 */
/** The text shown for an error that is not an application error, in production (decision L-04): standard, never the framework's own words. */
const STANDARD_TEXT: Record<number, string> = {
  400: 'The request could not be understood.',
  401: 'Sign in to continue',
  403: 'You do not have permission to do this.',
  404: 'Not found.',
  405: 'This method is not allowed.',
  409: 'The request conflicts with the current state.',
  413: 'The request is too large.',
  415: 'This kind of content is not accepted.',
  422: 'One or more fields are not valid',
  429: 'Too many requests. Please wait a moment and try again.',
};

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  constructor(@Optional() private readonly config?: ConfigService) {}

  /**
   * Handle one failure.
   *
   * In plain words: picks the status and the body, logs unknown errors with their stack.
   *
   * @param exception What was thrown
   * @param host The request context
   * @returns Nothing (writes the response)
   * @dependencies Logger.error
   */
  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();
      const obj = typeof raw === 'string' ? { message: raw } : (raw as Record<string, unknown>);
      // AC-SEC-PLT-23: outside the application's own errors, production shows the standard text of the status and no details
      if (this.config?.get<string>('APP_ENV') === 'prod' && !(exception instanceof AppException)) {
        res.status(status).json({ error: { code: CODE_BY_STATUS[status] ?? 'ERROR', message: STANDARD_TEXT[status] ?? 'Something went wrong. Please try again.', fields: [] } } satisfies FailureBody);
        return;
      }
      const body: FailureBody = {
        error: {
          code: (obj.code as string) ?? CODE_BY_STATUS[status] ?? 'ERROR',
          message: Array.isArray(obj.message) ? obj.message.join('; ') : ((obj.message as string) ?? exception.message),
          fields: (obj.fields as FailureBody['error']['fields']) ?? [],
          ...(obj.details ? { details: obj.details as Record<string, unknown> } : {}),
        },
      };
      res.status(status).json(body);
      return;
    }
    this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    const body: FailureBody = {
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.', fields: [] },
    };
    res.status(500).json(body);
  }
}
