/**
 * @file    csp-report.controller.ts
 * @module  AmsApis
 *
 * @description
 * The public route for the page-policy notes of the browsers. In plain words: it takes the note, refuses a big, broken or too frequent one with a plain status, hands the rest to the service and answers 204; the API never fails because of a note.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-018
 * @subtask        ST-SEC01-018-BE-01
 * @lld            LLD-EPIC-SEC-01 v0.13 §6.23
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.13.md
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/apps/ams-apis/src/controllers/csp-report.controller.ts
 * @lld-synced     v0.13
 * @owasp A05 AC-SEC-PLT-58  (SC-A05-01)
 * @status         built
 */
import { Controller, HttpCode, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { AppException } from '@libs/common';
import { Public } from '@libs/core';
import { CspReportService, RateLimiterService } from '@libs/security';

const MAX_BYTES = 8 * 1024;
const LIMIT_PER_MINUTE = 30;

@Public()
@Controller('csp-report')
export class CspReportController {
  constructor(
    private readonly notes: CspReportService,
    private readonly limiter: RateLimiterService,
  ) {}

  /**
   * receive.
   *
   * In plain words: no sign-in is needed (browsers cannot send one). A body over 8 KB is answered 413, more than 30 notes a minute from one address 429, text that is not JSON or a note without a known field 400; everything else is kept and answered 204.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-018
   * @subtask   ST-SEC01-018-BE-01
   * @ac        AC-US-SEC01-018-01, AC-US-SEC01-018-02
   * @lld       LLD-EPIC-SEC-01 v0.13 §6.23
   * @owasp A05 AC-SEC-PLT-58  (SC-A05-01)
   * @status    built
   *
   * @param req The request (the body may or may not have been read by the framework)
   */
  @Post()
  @HttpCode(204)
  async receive(@Req() req: Request): Promise<void> {
    if (Number(req.headers['content-length'] ?? 0) > MAX_BYTES) throw new AppException(413, 'PAYLOAD_TOO_LARGE', 'The note is too large');
    const hit = await this.limiter.hit('csp:' + (req.ip ?? 'unknown'), LIMIT_PER_MINUTE, 60);
    if (!hit.allowed) throw new AppException(429, 'RATE_LIMITED', 'Too many notes', [], { retryAfterSeconds: hit.retryAfterSeconds });
    const body = await this.bodyOf(req);
    if (!this.notes.keep(body)) throw new AppException(400, 'VALIDATION_FAILED', 'The note holds no known field');
  }

  /** The parsed body when the framework read it (plain JSON), otherwise the stream is read here up to the limit. */
  private async bodyOf(req: Request): Promise<unknown> {
    if (req.body && typeof req.body === 'object' && Object.keys(req.body as object).length > 0) return req.body;
    let size = 0;
    const chunks: Buffer[] = [];
    for await (const chunk of req as AsyncIterable<Buffer>) {
      size += chunk.length;
      if (size > MAX_BYTES) throw new AppException(413, 'PAYLOAD_TOO_LARGE', 'The note is too large');
      chunks.push(chunk);
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      throw new AppException(400, 'VALIDATION_FAILED', 'The note is not JSON');
    }
  }
}
