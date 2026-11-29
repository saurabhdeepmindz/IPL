/**
 * @file    ux4g.ts
 * @module  Constants
 *
 * @description
 * Addresses of the UX4G design-system files. In plain words: where the shared look comes from.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-25
 *
 * @subtask ST-ADM01-000-FE-01
 */
/**
 * UX4G design system assets (https://www.ux4g.gov.in).
 * UX4G is distributed via the official CDN; bump the version here only.
 */
export const UX4G_VERSION = '2.0.8';

const UX4G_CDN = `https://cdn.ux4g.gov.in/UX4G@${UX4G_VERSION}`;

export const UX4G_ASSETS = {
  css: `${UX4G_CDN}/css/ux4g-min.css`,
  js: `${UX4G_CDN}/js/ux4g.bundle.min.js`,
} as const;

/** Subresource integrity of the pinned UX4G files (OWASP A08, found by the ZAP baseline in R23): the browser refuses a file whose content differs. Recompute with `openssl dgst -sha384 -binary <file> | openssl base64 -A` when UX4G_VERSION changes. */
export const UX4G_INTEGRITY = {
  css: 'sha384-hYIiP1Q01QY0LYAVmWnH0EeyNVK4dlss3LCfbv9jxfxZeeO9JE7Zan0RR/ACLIOd',
  js: 'sha384-Zi9K6xaxQH9x1r78kTH8vvOOaoAehCiEqUOd8zNrLjVSBo8AwSMlA1vjv1aaXD0/',
} as const;
