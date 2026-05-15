# Momentum

Momentum is a modern, dependency-free productivity web app for planning the day, tracking habits, reviewing consistency, and keeping a lightweight journal.

## Features

- Daily dashboard with progress, streaks, and productivity score
- Task checklist with categories, priority, duration, editing, deletion, completion, and drag reorder
- Habit tracker with streaks and heatmap-style history
- Monthly calendar and daily timeline
- Smart daily planner with editable routine blocks
- Mock AI productivity assistant with focus suggestions and weekly insights
- Analytics dashboard for trends, category completion, learning hours, and workout frequency
- Pomodoro timer
- Daily journal and mood tracker
- Export/import data as JSON
- Dark/light mode
- Local storage persistence
- Mobile responsive layout

## Run Locally

This project does not require npm or external packages.

Open `index.html` directly in a browser, or serve the folder with any static server:

```bash
python3 -m http.server 4173
```

Then visit:

```text
http://127.0.0.1:4173/
```

## Project Structure

```text
.
├── index.html
└── src
    ├── standalone.css
    └── standalone.js
```

## Data

Momentum stores app data in the browser using `localStorage`. Use the app's Export and Import controls to move data between browsers or devices.
