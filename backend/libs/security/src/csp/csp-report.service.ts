/**
 * @file    csp-report.service.ts
 * @module  Security
 *
 * @description
 * Keeps the three fields of a page-policy note. In plain words: reads blocked address, page address and the rule that was broken, cuts the query and the fragment of the addresses, writes one log line and returns; it never throws.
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
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/security/src/csp/csp-report.service.ts
 * @lld-synced     v0.13
 * @owasp A05 AC-SEC-PLT-58  (SC-A05-01)
 * @status         built
 */
import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { LogValueEncoder } from '@libs/common';

/** Injection token of the function that writes the log line (the application log by default; a test gives its own). */
export const CSP_LINE_WRITER = 'CSP_LINE_WRITER';

const MAX_FIELD = 200;
// eslint-disable-next-line no-control-regex -- control characters are exactly what is removed here
const CONTROL = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g;

type Fields = { blockedUri: string; documentUri: string; violatedDirective: string };

/** First string among the candidate keys of an object, or an empty string. */
const pick = (o: Record<string, unknown>, keys: string[]): string => {
  for (const k of keys) if (typeof o[k] === 'string') return o[k] as string;
  return '';
};

@Injectable()
export class CspReportService {
  private readonly logger = new Logger('csp-report');
  private readonly write: (line: string) => void;

  constructor(@Optional() @Inject(CSP_LINE_WRITER) write?: (line: string) => void) {
    this.write = write ?? ((line: string) => this.logger.log(line));
  }

  /**
   * keep.
   *
   * In plain words: finds the three fields in the note (the report-uri shape or the report-to list), cleans them and writes one log line.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-018
   * @subtask   ST-SEC01-018-BE-01
   * @ac        AC-US-SEC01-018-01, AC-US-SEC01-018-05
   * @lld       LLD-EPIC-SEC-01 v0.13 §6.23
   * @owasp A05 AC-SEC-PLT-58  (SC-A05-01)
   * @status    built
   *
   * @param raw The parsed body of the note (any value; a wrong shape is not kept)
   * @returns True when a line was written, false when the note held no known field
   */
  keep(raw: unknown): boolean {
    try {
      const fields = this.read(raw);
      if (!fields) return false;
      const line = { at: new Date().toISOString(), blockedUri: this.clean(fields.blockedUri), documentUri: this.clean(fields.documentUri), violatedDirective: this.clean(fields.violatedDirective, false) };
      this.write('csp-report ' + JSON.stringify(LogValueEncoder.encode(line)));
      return true;
    } catch {
      return false; // a note never makes the API fail
    }
  }

  /** The three fields of either shape, or null when none is there. */
  private read(raw: unknown): Fields | null {
    const first = Array.isArray(raw)
      ? (raw.find((x) => x && typeof x === 'object' && (x as { body?: unknown }).body && typeof (x as { body?: unknown }).body === 'object') as { body: Record<string, unknown> } | undefined)?.body
      : (raw as Record<string, unknown> | null | undefined)?.['csp-report'];
    if (!first || typeof first !== 'object') return null;
    const o = first as Record<string, unknown>;
    const fields = {
      blockedUri: pick(o, ['blocked-uri', 'blockedURL', 'blockedUri']),
      documentUri: pick(o, ['document-uri', 'documentURL', 'documentUri']),
      violatedDirective: pick(o, ['violated-directive', 'effectiveDirective', 'effective-directive', 'violatedDirective']),
    };
    return fields.blockedUri || fields.documentUri || fields.violatedDirective ? fields : null;
  }

  /** Cuts the query and the fragment of an address, removes control characters and limits the length. */
  private clean(value: string, isAddress = true): string {
    let v = value.replace(CONTROL, ' ');
    if (isAddress) v = v.split(/[?#]/)[0];
    return v.trim().slice(0, MAX_FIELD);
  }
}
