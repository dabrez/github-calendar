import dotenv from 'dotenv';
import { Config } from './types';

dotenv.config();

export function getConfig(): Config {
  const requiredEnvVars = ['GITHUB_TOKEN', 'GITHUB_USERNAME', 'CALENDAR_REPO'];

  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      throw new Error(`Missing required environment variable: ${envVar}`);
    }
  }

  return {
    github: {
      token: process.env.GITHUB_TOKEN!,
      username: process.env.GITHUB_USERNAME!,
      calendarRepo: process.env.CALENDAR_REPO!,
    },
    calendar: {
      includeCompleted: process.env.INCLUDE_COMPLETED_EVENTS === 'true',
      defaultDuration: parseInt(process.env.DEFAULT_EVENT_DURATION_HOURS || '1', 10),
      viewDays: parseInt(process.env.CALENDAR_VIEW_DAYS || '7', 10),
    },
  };
}
