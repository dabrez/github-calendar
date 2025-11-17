# GitHub Calendar 📅

> Your personal calendar, powered by GitHub Issues. Because you hate Microsoft Calendar but still want to give all your data to Microsoft.

Use GitHub Issues as your calendar backend. Create, view, and manage calendar events right from your terminal - all stored as GitHub Issues in your own repository.

## Why?

- You hate proprietary calendar apps
- You love GitHub and want everything in one place
- You want version control for your calendar (because why not?)
- You're a developer who lives in the terminal
- Microsoft already owns GitHub, so your data is theirs anyway! 😉

## Features

- 📅 **View your calendar** in week, list, or month view
- ➕ **Add events** via interactive CLI or command-line flags
- ✅ **Mark events complete** to close the GitHub issue
- 🏷️ **Label your events** for organization
- 🔍 **All stored as GitHub Issues** - full GitHub features available
- 💻 **Works entirely from the terminal**
- 🎨 **Beautiful colored output** with chalk

## Installation

```bash
git clone <your-repo-url>
cd github-calendar
npm install
npm run build

# Optional: link globally
npm link
```

## Quick Start

### 1. Setup

Run the interactive setup:

```bash
npm start setup
```

Or manually create a `.env` file:

```bash
cp .env.example .env
```

Edit `.env` with:
- Your GitHub Personal Access Token (with `repo` scope)
- Your GitHub username
- The repository to use for calendar storage (will be created if it doesn't exist)

#### Creating a GitHub Personal Access Token:

1. Go to [GitHub Settings > Developer Settings > Personal Access Tokens](https://github.com/settings/tokens)
2. Click "Generate new token (classic)"
3. Give it a name like "GitHub Calendar"
4. Select scope: `repo` (Full control of private repositories)
5. Generate and copy the token to your `.env` file

### 2. View Your Calendar

```bash
# Week view (default)
npm start view

# Or if installed globally:
ghcal view
ghcal view --week

# List view
ghcal view --list

# Month view
ghcal view --month
```

### 3. Add an Event

```bash
# Interactive mode
ghcal add

# Or use command-line flags
ghcal add --title "Team Meeting" --date "2025-11-20" --time "14:00" --duration 2
```

### 4. Complete an Event

```bash
# Mark event as completed (closes the GitHub issue)
ghcal complete 5
```

## Usage Examples

### View Week Calendar

```bash
$ ghcal view

═══════════════════════════════════════════════════════════════════════════════════
  GitHub Calendar - Your Schedule
═══════════════════════════════════════════════════════════════════════════════════

  Sun Nov 17         │Mon Nov 18         │Tue Nov 19         │Wed Nov 20
  ───────────────────────────────────────────────────────────────────────────────
  ○ 10:00 Team Standup│○ 09:00 Code Review│                   │○ 14:00 Client Demo
  ○       Doctor Appt │○ 14:00 Sprint Plan│                   │
                      │○ 16:00 1-on-1     │                   │

  Legend: ✓ Completed  ○ Pending
```

### Add Event Interactively

```bash
$ ghcal add

? Event title: Deploy to production
? Event date (YYYY-MM-DD): 2025-11-22
? Event time (HH:MM, or leave empty for all-day): 15:00
? Duration (hours): 2
? Description (optional): Final production deployment for Q4 release
? Labels (comma-separated, optional): deployment, critical

📝 Creating event...
✓ Event created successfully!

  Title:    Deploy to production
  Date:     11/22/2025
  Time:     15:00
  Issue:    https://github.com/username/calendar/issues/12
```

### View List of Events

```bash
$ ghcal view --list

═══════════════════════════════════════════════════════════════════
  Upcoming Events
═══════════════════════════════════════════════════════════════════

  Monday, November 18, 2025
  ────────────────────────────────────────────────────────────────
  ○ 09:00 (1h) Code Review
     deployment  urgent
     Review staging environment before deployment
     Issue #10 - https://github.com/username/calendar/issues/10

  ○ 14:00 (2h) Sprint Planning
     meeting
     Q4 sprint planning session
     Issue #11 - https://github.com/username/calendar/issues/11
```

## How It Works

### Event Storage

Each calendar event is stored as a GitHub Issue with special metadata in the issue body:

```markdown
<!-- calendar-event
date: 2025-11-20
time: 14:00
duration: 2
-->

Your event description goes here.

You can use full markdown formatting, add images, checklists, etc.
```

### Event Properties

- **Title**: GitHub Issue title
- **Date/Time**: Stored in hidden HTML comment metadata
- **Duration**: Hours (default: 1)
- **Description**: Issue body (with metadata stripped for display)
- **Labels**: GitHub labels (automatically includes `calendar-event`)
- **Status**: Open issue = pending, Closed issue = completed
- **Comments**: Full GitHub commenting available!

### Benefits

Since events are GitHub Issues, you get:
- 💬 Comments and discussions on events
- 📎 File attachments
- 🔔 Notifications
- 📱 GitHub mobile app support
- 🔗 Cross-references to other issues/PRs
- 📊 Milestones for grouping events
- 👥 @mentions and assignees

## Commands

```bash
# View calendar
ghcal view                          # Week view (default)
ghcal view --list                   # List view
ghcal view --month                  # Month view
ghcal view --days 14                # Custom number of days

# Add event
ghcal add                           # Interactive mode
ghcal add -t "Title" -d "2025-11-20" --time "14:00"

# Complete event
ghcal complete <issue-number>       # Mark event as done

# Setup
ghcal setup                         # Interactive setup wizard
```

## Configuration

Edit `.env` to customize:

```env
# GitHub Configuration
GITHUB_TOKEN=ghp_your_token_here
GITHUB_USERNAME=your_username

# Calendar Repository (will be created if doesn't exist)
CALENDAR_REPO=username/calendar

# Calendar Settings
INCLUDE_COMPLETED_EVENTS=false      # Show completed events in views
DEFAULT_EVENT_DURATION_HOURS=1      # Default event duration
CALENDAR_VIEW_DAYS=7                # Days to show in week view
```

## Project Structure

```
github-calendar/
├── src/
│   ├── index.ts                      # CLI application
│   ├── config.ts                     # Configuration loader
│   ├── types.ts                      # TypeScript types
│   └── services/
│       ├── calendar-github.ts        # GitHub API integration
│       └── calendar-view.ts          # Terminal display/formatting
├── .env                              # Your configuration
├── .env.example                      # Example configuration
└── package.json
```

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build
npm run build

# Run built version
npm start
```

## Advanced Usage

### Filtering Events

Since events are GitHub Issues, you can use GitHub's powerful search:

```bash
# On GitHub.com, search your calendar repo:
label:calendar-event label:meeting
is:open label:calendar-event
label:calendar-event created:>2025-11-01
```

### Recurring Events

Create an issue template in `.github/ISSUE_TEMPLATE/weekly-meeting.md`:

```markdown
---
name: Weekly Team Meeting
about: Recurring weekly team meeting
labels: calendar-event, meeting
---

<!-- calendar-event
date: YYYY-MM-DD
time: 14:00
duration: 1
-->

Weekly team sync meeting
```

### Automation

Use GitHub Actions to:
- Auto-create recurring events
- Send reminders via notifications
- Archive old events
- Sync with other calendars

### Sharing

Want to share your calendar?
- Make your calendar repo public
- Others can subscribe to issues
- Use GitHub notifications for event reminders

## Troubleshooting

### "Repository not found"

The calendar repository doesn't exist yet. Run `ghcal view` and it will offer to create it, or create it manually on GitHub.

### "Missing environment variable"

Make sure your `.env` file exists with all required variables:
- `GITHUB_TOKEN`
- `GITHUB_USERNAME`
- `CALENDAR_REPO`

### Events not showing

Make sure:
- Issues have the `calendar-event` label
- Issues have the metadata comment in the body
- Date format is correct: `YYYY-MM-DD`

## Roadmap

- [ ] Recurring events support
- [ ] Calendar sync with external calendars (iCal export)
- [ ] GitHub Projects integration
- [ ] Time zone support
- [ ] Event reminders via GitHub notifications
- [ ] Web UI for calendar view
- [ ] Import from other calendar formats

## Contributing

PRs welcome! Some ideas:
- Better terminal UI (colors, formatting)
- More view types (agenda view, year view)
- Integration with other tools
- Export to various formats
- GitHub Projects v2 support

## License

MIT

---

**Built with spite for Microsoft Calendar and love for GitHub Issues** 💚

*P.S. Yes, Microsoft owns GitHub. Yes, this is ironic. That's the point.*
