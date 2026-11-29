/**
 * @file    rate-limited.decorator.ts
 * @module  SecurityModule
 *
 * @description
 * The mark of a route that is counted. In plain words: `@RateLimited('search')` or `@RateLimited('upload')` on a route makes the rate-limit guard count its calls with the limit and window of that kind (settings limit.<kind>.perUser and limit.<kind>.windowSeconds).
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-002
 * @subtask        ST-SEC01-002-BE-04
 * @lld            LLD-EPIC-SEC-01 v0.3 §6
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @status         built
 */

import { SetMetadata } from '@nestjs/common';

/** The key of the mark. */
export const RATE_LIMITED_KEY = 'ams:rate-limited';

/** The kinds of counted route; each has its own settings. */
export type RateLimitKind = 'search' | 'upload';

/** Marks a route as counted (decision B-08: the numbers are settings). */
export const RateLimited = (kind: RateLimitKind) => SetMetadata(RATE_LIMITED_KEY, kind);
