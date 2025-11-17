export interface CalendarEvent {
  id: number;
  title: string;
  description: string;
  date: Date;
  time?: string;
  duration?: number; // in hours
  completed: boolean;
  labels: string[];
  url: string;
  issueNumber: number;
}

export interface Config {
  github: {
    token: string;
    username: string;
    calendarRepo: string; // owner/repo format
  };
  calendar: {
    includeCompleted: boolean;
    defaultDuration: number; // in hours
    viewDays: number; // how many days to show in calendar view
  };
}

export interface NewEvent {
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  duration?: number; // in hours
  labels?: string[];
}
