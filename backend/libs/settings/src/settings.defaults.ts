/**
 * @file    settings.defaults.ts
 * @module  SettingsModule
 *
 * @description
 * Default setting values. In plain words: the helpdesk placeholders, the idle and warning times and the landing order, so no setting is ever empty.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-26
 *
 * @story          US-LGN01-000, US-LGN01-004
 * @subtask        ST-LGN01-000-BE-02
 * @lld            LLD-EPIC-LGN-01 v0.5 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-01/LLD-EPIC-LGN-01-Sign-in-v0.5.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-01/pseudo-code/libs/settings/src/settings.defaults.ts
 * @lld-synced     v0.5
 * @status         built
 */

export const SETTING_DEFAULTS = {
  'helpdesk.phone': '+91 00000 00000',
  'helpdesk.email': 'helpdesk@ipl.example',
  'helpdesk.hours': 'Mon-Sat, 9:00-18:00',
  'helpdesk.placeholder': 'true',
  'session.idleSeconds': '1800',
  'session.warnSeconds': '300',
  'signin.limitPerAddress': '10',
  'signin.limitPerCode': '5',
  'signin.windowSeconds': '60',
  'password.minLength': '8',
  'password.historyCount': '3',
  'password.resetMinutes': '30',
  'password.resetGapSeconds': '60',
  'password.resetLimitPerCode': '3',
  'password.resetLimitPerAddress': '10',
  'password.resetWindowSeconds': '900',
  // SC-A07-07 (decision L-16, B-14): true, false or auto; auto = on in development and test, off in production until IPL confirms
  'password.denyCommon': 'auto',
  // SC-A09-04 (decision L-19): days that the application logs are kept in the central log store; the audit log stays in the database
  'logs.retentionDays': '365',
  // B-08 (security numbers): every value is a setting (environment SETTING_<NAME>, or the Admin settings screen later). The defaults are Deepmindz's best judgement and common practice; Saurabh changes them.
  'limit.search.perUser': '120',
  'limit.search.windowSeconds': '60',
  'limit.upload.perUser': '20',
  'limit.upload.windowSeconds': '60',
  'upload.maxFileMb': '10',
  'alarm.refusals.threshold': '20',
  'alarm.refusals.windowMinutes': '10',
  'alarm.owner': 'IPL IT security contact (to be named)',
  'landing.order': 'ADMINISTRATOR,FINANCE,INITIATOR,PROCESSOR,AUDITOR,REPORT_VIEWER',
} as const;
