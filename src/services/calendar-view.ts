import { CalendarEvent } from '../types';
import chalk from 'chalk';

export class CalendarViewer {
  /**
   * Display a week view of calendar events
   */
  displayWeek(events: CalendarEvent[], startDate: Date): void {
    const days = 7;
    const dayHeaders: string[] = [];
    const dayEvents: CalendarEvent[][] = Array(days)
      .fill(null)
      .map(() => []);

    // Build headers and group events by day
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);

      const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
      const dayNum = date.getDate();
      const month = date.toLocaleDateString('en-US', { month: 'short' });

      dayHeaders.push(`${dayName} ${month} ${dayNum}`);

      // Filter events for this day
      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);

      dayEvents[i] = events.filter(event => {
        const eventDate = new Date(event.date);
        return eventDate >= dayStart && eventDate <= dayEnd;
      });
    }

    // Print calendar
    console.log();
    console.log(chalk.bold.blue('═'.repeat(100)));
    console.log(chalk.bold.cyan('  GitHub Calendar - Your Schedule'));
    console.log(chalk.bold.blue('═'.repeat(100)));
    console.log();

    // Print day headers
    const headerRow = dayHeaders.map(h => chalk.bold.white(this.pad(h, 20))).join('│');
    console.log('  ' + headerRow);
    console.log('  ' + '─'.repeat(20 * 7 + 6));

    // Find max events in any day for row height
    const maxEvents = Math.max(...dayEvents.map(d => d.length), 3);

    // Print events row by row
    for (let row = 0; row < maxEvents; row++) {
      const cells: string[] = [];

      for (let day = 0; day < days; day++) {
        const event = dayEvents[day][row];

        if (event) {
          const timeStr = event.time || '     ';
          const status = event.completed ? chalk.green('✓') : chalk.yellow('○');
          const title = this.truncate(event.title, 16);
          const cell = `${status} ${chalk.dim(timeStr)} ${title}`;
          cells.push(this.pad(cell, 20, true));
        } else {
          cells.push(this.pad('', 20));
        }
      }

      console.log('  ' + cells.join('│'));
    }

    console.log();
    console.log(chalk.dim('  Legend: ') + chalk.green('✓ Completed') + chalk.dim('  ') + chalk.yellow('○ Pending'));
    console.log();
  }

  /**
   * Display a list view of calendar events
   */
  displayList(events: CalendarEvent[]): void {
    console.log();
    console.log(chalk.bold.blue('═'.repeat(80)));
    console.log(chalk.bold.cyan('  Upcoming Events'));
    console.log(chalk.bold.blue('═'.repeat(80)));
    console.log();

    if (events.length === 0) {
      console.log(chalk.dim('  No events found. Create one with: ghcal add'));
      console.log();
      return;
    }

    let currentDate = '';

    for (const event of events) {
      const dateStr = event.date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

      // Print date header if it changed
      if (dateStr !== currentDate) {
        if (currentDate) console.log();
        console.log(chalk.bold.white(`  ${dateStr}`));
        console.log(chalk.dim('  ' + '─'.repeat(70)));
        currentDate = dateStr;
      }

      // Format event
      const status = event.completed ? chalk.green('✓') : chalk.yellow('○');
      const time = event.time ? chalk.cyan(event.time) : chalk.dim('All day');
      const duration = event.duration ? chalk.dim(`(${event.duration}h)`) : '';
      const title = event.completed ? chalk.dim.strikethrough(event.title) : chalk.white(event.title);

      console.log(`  ${status} ${time} ${duration} ${title}`);

      if (event.labels.length > 0) {
        const labels = event.labels
          .filter(l => l !== 'calendar-event')
          .map(l => chalk.bgBlue.white(` ${l} `))
          .join(' ');
        if (labels) {
          console.log(`     ${labels}`);
        }
      }

      if (event.description && event.description.length > 0) {
        const desc = this.truncate(event.description, 60);
        console.log(chalk.dim(`     ${desc}`));
      }

      console.log(chalk.dim(`     Issue #${event.issueNumber} - ${event.url}`));
    }

    console.log();
  }

  /**
   * Display event details
   */
  displayEvent(event: CalendarEvent): void {
    console.log();
    console.log(chalk.bold.blue('═'.repeat(80)));

    const status = event.completed ? chalk.green('[COMPLETED]') : chalk.yellow('[PENDING]');
    console.log(`  ${status} ${chalk.bold.white(event.title)}`);

    console.log(chalk.bold.blue('═'.repeat(80)));
    console.log();

    console.log(chalk.cyan('  Date:     ') + event.date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }));

    if (event.time) {
      console.log(chalk.cyan('  Time:     ') + event.time);
    }

    if (event.duration) {
      console.log(chalk.cyan('  Duration: ') + `${event.duration} hour(s)`);
    }

    if (event.labels.length > 0) {
      const labels = event.labels
        .filter(l => l !== 'calendar-event')
        .map(l => chalk.bgBlue.white(` ${l} `))
        .join(' ');
      if (labels) {
        console.log(chalk.cyan('  Labels:   ') + labels);
      }
    }

    console.log();

    if (event.description) {
      console.log(chalk.cyan('  Description:'));
      console.log(chalk.dim('  ─'.repeat(40)));
      console.log(
        event.description
          .split('\n')
          .map(line => '  ' + line)
          .join('\n')
      );
      console.log();
    }

    console.log(chalk.dim('  GitHub Issue: ') + chalk.blue.underline(event.url));
    console.log(chalk.dim(`  Issue #${event.issueNumber}`));
    console.log();
  }

  /**
   * Display a simple month overview
   */
  displayMonth(events: CalendarEvent[], month: Date): void {
    const year = month.getFullYear();
    const monthNum = month.getMonth();
    const monthName = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    // Get first and last day of month
    const firstDay = new Date(year, monthNum, 1);
    const lastDay = new Date(year, monthNum + 1, 0);

    // Get day of week for first day (0 = Sunday)
    const startDayOfWeek = firstDay.getDay();

    console.log();
    console.log(chalk.bold.blue('═'.repeat(60)));
    console.log(chalk.bold.cyan(`  ${monthName}`));
    console.log(chalk.bold.blue('═'.repeat(60)));
    console.log();

    // Print day headers
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    console.log('  ' + dayNames.map(d => chalk.bold.white(this.pad(d, 8))).join(' '));
    console.log('  ' + '─'.repeat(60));

    // Build calendar grid
    let currentDay = 1;
    let weekRow = '';

    // Add empty cells before first day
    for (let i = 0; i < startDayOfWeek; i++) {
      weekRow += this.pad('', 8) + ' ';
    }

    // Fill in the days
    for (let dayOfWeek = startDayOfWeek; dayOfWeek < 7 && currentDay <= lastDay.getDate(); dayOfWeek++) {
      const dayDate = new Date(year, monthNum, currentDay);
      const eventsOnDay = events.filter(e => {
        const ed = new Date(e.date);
        return ed.getDate() === currentDay && ed.getMonth() === monthNum && ed.getFullYear() === year;
      });

      let dayStr = String(currentDay).padStart(2, ' ');
      if (eventsOnDay.length > 0) {
        dayStr = chalk.cyan.bold(dayStr) + chalk.yellow('*');
      } else {
        dayStr = chalk.dim(dayStr) + ' ';
      }

      weekRow += this.pad(dayStr, 8, true) + ' ';
      currentDay++;

      // End of week, print row
      if (dayOfWeek === 6) {
        console.log('  ' + weekRow);
        weekRow = '';
      }
    }

    // Continue with rest of days
    while (currentDay <= lastDay.getDate()) {
      for (let dayOfWeek = 0; dayOfWeek < 7 && currentDay <= lastDay.getDate(); dayOfWeek++) {
        const dayDate = new Date(year, monthNum, currentDay);
        const eventsOnDay = events.filter(e => {
          const ed = new Date(e.date);
          return ed.getDate() === currentDay && ed.getMonth() === monthNum && ed.getFullYear() === year;
        });

        let dayStr = String(currentDay).padStart(2, ' ');
        if (eventsOnDay.length > 0) {
          dayStr = chalk.cyan.bold(dayStr) + chalk.yellow('*');
        } else {
          dayStr = chalk.dim(dayStr) + ' ';
        }

        weekRow += this.pad(dayStr, 8, true) + ' ';
        currentDay++;
      }

      console.log('  ' + weekRow);
      weekRow = '';
    }

    console.log();
    console.log(chalk.dim('  ') + chalk.yellow('*') + chalk.dim(' = Has events'));
    console.log();
  }

  private pad(str: string, length: number, preserveColors: boolean = false): string {
    if (preserveColors) {
      // Count visible characters (excluding ANSI codes)
      const visibleLength = str.replace(/\u001b\[[0-9;]*m/g, '').length;
      const padding = Math.max(0, length - visibleLength);
      return str + ' '.repeat(padding);
    } else {
      return str.padEnd(length, ' ');
    }
  }

  private truncate(str: string, maxLength: number): string {
    if (str.length <= maxLength) return str;
    return str.substring(0, maxLength - 3) + '...';
  }
}
