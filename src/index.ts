#!/usr/bin/env node

import { Command } from 'commander';
import inquirer from 'inquirer';
import chalk from 'chalk';
import { getConfig } from './config';
import { GitHubCalendarService } from './services/calendar-github';
import { CalendarViewer } from './services/calendar-view';
import { NewEvent } from './types';

const program = new Command();

program
  .name('ghcal')
  .description('Use GitHub Issues as your personal calendar (because you hate Microsoft Calendar)')
  .version('1.0.0');

// View calendar command
program
  .command('view')
  .description('View your calendar')
  .option('-w, --week', 'Show week view (default)')
  .option('-l, --list', 'Show list view')
  .option('-m, --month', 'Show month view')
  .option('-d, --days <number>', 'Number of days to show', '7')
  .action(async (options) => {
    try {
      const config = getConfig();
      const calendarService = new GitHubCalendarService(config);
      const viewer = new CalendarViewer();

      // Verify repo exists
      const repoExists = await calendarService.verifyRepository();
      if (!repoExists) {
        console.log(chalk.yellow('\n⚠️  Calendar repository not found!'));
        console.log(chalk.dim(`   Looking for: ${config.github.calendarRepo}\n`));

        const { createRepo } = await inquirer.prompt([
          {
            type: 'confirm',
            name: 'createRepo',
            message: 'Would you like to create it now?',
            default: true,
          },
        ]);

        if (createRepo) {
          await calendarService.createRepository();
          console.log(chalk.green('✓ Repository created!\n'));
        } else {
          console.log(chalk.dim('Please set CALENDAR_REPO in .env to an existing repository.\n'));
          process.exit(1);
        }
      }

      // Get events
      const startDate = new Date();
      startDate.setHours(0, 0, 0, 0);

      const endDate = new Date(startDate);
      if (options.month) {
        endDate.setMonth(endDate.getMonth() + 1);
      } else {
        endDate.setDate(endDate.getDate() + parseInt(options.days, 10));
      }

      const events = await calendarService.getEvents(startDate, endDate);

      // Display based on view type
      if (options.list) {
        viewer.displayList(events);
      } else if (options.month) {
        viewer.displayMonth(events, new Date());
      } else {
        viewer.displayWeek(events, startDate);
      }

      if (events.length === 0) {
        console.log(chalk.dim('  No events scheduled. Add one with: ') + chalk.cyan('ghcal add\n'));
      }
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

// Add event command
program
  .command('add')
  .description('Add a new calendar event')
  .option('-t, --title <title>', 'Event title')
  .option('-d, --date <date>', 'Event date (YYYY-MM-DD)')
  .option('--time <time>', 'Event time (HH:MM)')
  .option('--duration <hours>', 'Event duration in hours', '1')
  .option('--desc <description>', 'Event description')
  .option('--labels <labels>', 'Comma-separated labels')
  .action(async (options) => {
    try {
      const config = getConfig();
      const calendarService = new GitHubCalendarService(config);

      let eventData: NewEvent;

      if (options.title && options.date) {
        // Use command line options
        eventData = {
          title: options.title,
          date: options.date,
          time: options.time,
          duration: parseInt(options.duration, 10),
          description: options.desc,
          labels: options.labels?.split(',').map((l: string) => l.trim()),
        };
      } else {
        // Interactive prompts
        const answers = await inquirer.prompt([
          {
            type: 'input',
            name: 'title',
            message: 'Event title:',
            validate: (input) => (input.length > 0 ? true : 'Title is required'),
          },
          {
            type: 'input',
            name: 'date',
            message: 'Event date (YYYY-MM-DD):',
            default: new Date().toISOString().split('T')[0],
            validate: (input) => {
              const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
              return dateRegex.test(input) ? true : 'Please use format YYYY-MM-DD';
            },
          },
          {
            type: 'input',
            name: 'time',
            message: 'Event time (HH:MM, or leave empty for all-day):',
            validate: (input) => {
              if (!input) return true;
              const timeRegex = /^\d{2}:\d{2}$/;
              return timeRegex.test(input) ? true : 'Please use format HH:MM';
            },
          },
          {
            type: 'input',
            name: 'duration',
            message: 'Duration (hours):',
            default: '1',
          },
          {
            type: 'input',
            name: 'description',
            message: 'Description (optional):',
          },
          {
            type: 'input',
            name: 'labels',
            message: 'Labels (comma-separated, optional):',
          },
        ]);

        eventData = {
          title: answers.title,
          date: answers.date,
          time: answers.time || undefined,
          duration: parseInt(answers.duration, 10),
          description: answers.description || undefined,
          labels: answers.labels ? answers.labels.split(',').map((l: string) => l.trim()) : undefined,
        };
      }

      console.log(chalk.dim('\n📝 Creating event...'));
      const event = await calendarService.createEvent(eventData);

      console.log(chalk.green('✓ Event created successfully!\n'));
      console.log(chalk.cyan('  Title:    ') + event.title);
      console.log(chalk.cyan('  Date:     ') + event.date.toLocaleDateString());
      if (event.time) {
        console.log(chalk.cyan('  Time:     ') + event.time);
      }
      console.log(chalk.cyan('  Issue:    ') + chalk.blue.underline(event.url));
      console.log();
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

// Complete event command
program
  .command('complete <issue-number>')
  .description('Mark an event as completed')
  .action(async (issueNumber) => {
    try {
      const config = getConfig();
      const calendarService = new GitHubCalendarService(config);

      await calendarService.completeEvent(parseInt(issueNumber, 10));
      console.log(chalk.green(`\n✓ Event #${issueNumber} marked as completed!\n`));
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

// Setup command
program
  .command('setup')
  .description('Setup your GitHub calendar repository')
  .action(async () => {
    try {
      console.log(chalk.bold.cyan('\n🚀 GitHub Calendar Setup\n'));
      console.log('Let\'s get you set up to use GitHub as your personal calendar!\n');

      const answers = await inquirer.prompt([
        {
          type: 'input',
          name: 'token',
          message: 'GitHub Personal Access Token:',
          validate: (input) => (input.length > 0 ? true : 'Token is required'),
        },
        {
          type: 'input',
          name: 'username',
          message: 'Your GitHub username:',
          validate: (input) => (input.length > 0 ? true : 'Username is required'),
        },
        {
          type: 'input',
          name: 'repo',
          message: 'Calendar repository (username/repo):',
          default: (ans: any) => `${ans.username}/calendar`,
        },
      ]);

      // Create .env file
      const envContent = `# GitHub Configuration
GITHUB_TOKEN=${answers.token}
GITHUB_USERNAME=${answers.username}

# Calendar Repository
CALENDAR_REPO=${answers.repo}

# Calendar Settings
INCLUDE_COMPLETED_EVENTS=false
DEFAULT_EVENT_DURATION_HOURS=1
CALENDAR_VIEW_DAYS=7
`;

      const fs = require('fs');
      fs.writeFileSync('.env', envContent);

      console.log(chalk.green('\n✓ Configuration saved to .env\n'));
      console.log(chalk.dim('Next steps:'));
      console.log(chalk.dim('  1. Run ') + chalk.cyan('ghcal view') + chalk.dim(' to see your calendar'));
      console.log(chalk.dim('  2. Run ') + chalk.cyan('ghcal add') + chalk.dim(' to add an event\n'));
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

// Default action - show help or view calendar
if (process.argv.length === 2) {
  // No command specified, show calendar view
  program.parse(['node', 'ghcal', 'view']);
} else {
  program.parse();
}
