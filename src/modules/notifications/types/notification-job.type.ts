import {
    OUTAGE_REMINDER_JOB,
    SCHEDULE_CHANGED_JOB,
} from '../notifications.constants.js';

export type NotificationJob =
    | {
          type: typeof OUTAGE_REMINDER_JOB;
          userId: string;
          queue: string;
          date: string;
          outageStart: string;
          notifyBefore: 30 | 60 | 120;
      }
    | {
          type: typeof SCHEDULE_CHANGED_JOB;
          userId: string;
          queue: string;
          date: string;
      };
