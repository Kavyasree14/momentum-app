const key = "momentum.productivity.standalone.v1";
const themeKey = "momentum.theme.dark";
const categories = ["Fitness", "Python", "AI Learning", "System Design", "Work", "Cooking", "Personal Growth"];
const priorities = ["Low", "Medium", "High"];
const moods = ["calm", "focused", "energized", "tired", "stressed"];

const todayKey = () => new Date().toISOString().slice(0, 10);
const dateKey = (date) => date.toISOString().slice(0, 10);
const daysAgo = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return dateKey(date);
};
const uid = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const categoryClass = (category) => category.replace(/\s+/g, "-");

const completionRate = (tasks) => (tasks.length ? Math.round((tasks.filter((task) => task.completed).length / tasks.length) * 100) : 0);
const tasksForDate = (tasks, day) => tasks.filter((task) => task.date === day).sort((a, b) => a.order - b.order);
const habitStreak = (habit) => {
  let streak = 0;
  for (let index = 0; index < 365; index += 1) {
    if (!habit.completions.includes(daysAgo(index))) break;
    streak += 1;
  }
  return streak;
};
const habitDone = (habit, day = state.selectedDate) => habit.completions.includes(day);

const rolling = (skipEvery) => Array.from({ length: 35 }, (_, index) => daysAgo(index)).filter((_, index) => index % skipEvery !== 0);

const initialState = {
  selectedDate: todayKey(),
  tasks: [
    { id: "task-1", title: "Python practice: list comprehensions and file IO", category: "Python", priority: "High", durationMinutes: 45, completed: false, date: todayKey(), order: 1 },
    { id: "task-2", title: "Workout: strength circuit", category: "Fitness", priority: "Medium", durationMinutes: 35, completed: true, date: todayKey(), order: 2 },
    { id: "task-3", title: "Read system design chapter on caching", category: "System Design", priority: "Medium", durationMinutes: 30, completed: false, date: todayKey(), order: 3 },
    { id: "task-4", title: "Prep dinner and tomorrow's lunch", category: "Cooking", priority: "Low", durationMinutes: 40, completed: false, date: todayKey(), order: 4 },
    { id: "task-5", title: "Weekly AI notes review", category: "AI Learning", priority: "High", durationMinutes: 50, completed: true, date: daysAgo(1), order: 1 },
  ],
  habits: [
    { id: "habit-1", title: "Workout", icon: "A", targetPerWeek: 5, completions: rolling(4) },
    { id: "habit-2", title: "Python practice", icon: "C", targetPerWeek: 6, completions: rolling(5) },
    { id: "habit-3", title: "Sleep before 10:30", icon: "M", targetPerWeek: 5, completions: rolling(3) },
    { id: "habit-4", title: "Drink water", icon: "D", targetPerWeek: 7, completions: rolling(6) },
    { id: "habit-5", title: "Reading", icon: "B", targetPerWeek: 5, completions: rolling(4) },
    { id: "habit-6", title: "Meditation", icon: "S", targetPerWeek: 4, completions: rolling(5) },
  ],
  routines: [
    { id: "routine-1", label: "Wake up", time: "06:30", durationMinutes: 20, category: "Routine", recurring: true },
    { id: "routine-2", label: "Workout", time: "07:00", durationMinutes: 45, category: "Fitness", recurring: true },
    { id: "routine-3", label: "Bath and get ready", time: "07:55", durationMinutes: 35, category: "Routine", recurring: true },
    { id: "routine-4", label: "Deep work", time: "09:00", durationMinutes: 180, category: "Work", recurring: true },
    { id: "routine-5", label: "Cooking reset", time: "17:45", durationMinutes: 45, category: "Cooking", recurring: true },
    { id: "routine-6", label: "Learning block", time: "19:00", durationMinutes: 75, category: "AI Learning", recurring: true },
    { id: "routine-7", label: "Wind down", time: "21:30", durationMinutes: 45, category: "Personal Growth", recurring: true },
    { id: "routine-8", label: "Sleep", time: "22:30", durationMinutes: 480, category: "Routine", recurring: true },
  ],
  journals: [{ date: todayKey(), text: "Set one clear win for the day, then protect the focus block.", mood: "focused" }],
  pomodoroSeconds: 25 * 60,
};

let state = loadState();
let active = "dashboard";
let pomodoroRunning = false;
let pomodoroTimer = null;
let confettiArmed = false;
let journalCaretState = null;
let journalSaveTimer = null;

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(key)) || initialState;
  } catch {
    return initialState;
  }
}

function save() {
  localStorage.setItem(key, JSON.stringify(state));
}

function setState(next) {
  state = typeof next === "function" ? next(state) : next;
  save();
  render();
}

function formatDate(day, options = { weekday: "long", month: "long", day: "numeric" }) {
  return new Intl.DateTimeFormat("en", options).format(new Date(`${day}T12:00:00`));
}

function monthGrid(day) {
  const first = new Date(`${day}T12:00:00`);
  first.setDate(1);
  const start = new Date(first);
  start.setDate(start.getDate() - start.getDay());
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

function renderRing(value) {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  return `
    <div class="ring">
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="${radius}" fill="none" stroke="rgba(148,163,184,.28)" stroke-width="10"></circle>
        <circle cx="60" cy="60" r="${radius}" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"></circle>
      </svg>
      <div class="ring-label"><b>${value}%</b><span class="muted">daily plan</span></div>
    </div>
  `;
}

function renderDashboard(dayTasks) {
  const progress = completionRate(dayTasks);
  const completed = dayTasks.filter((task) => task.completed).length;
  const habitToday = state.habits.filter((habit) => habitDone(habit)).length;
  const habitScore = Math.round((habitToday / state.habits.length) * 100);
  const score = Math.round(progress * 0.62 + habitScore * 0.38);
  const topStreak = Math.max(...state.habits.map(habitStreak), 0);

  return `
    <section id="dashboard" class="grid-2">
      <div class="panel hero">
        <div class="hero-main">
          <div>
            <p class="muted"><b>${formatDate(state.selectedDate)}</b></p>
            <h2>Good momentum starts with one clean win.</h2>
          </div>
          ${renderRing(progress)}
        </div>
        <div class="grid-4" style="margin-top:24px">
          ${metricCard("Completed", `${completed}/${dayTasks.length}`)}
          ${metricCard("Top streak", `${topStreak} days`)}
          ${metricCard("Habits today", `${habitToday}/${state.habits.length}`)}
          ${metricCard("Score", `${score}/100`)}
        </div>
      </div>
      <div class="panel section">
        <div class="section-head">
          <div><h3 class="section-title">Habit Streaks</h3><p class="muted">Live streaks</p></div>
          <span class="chip">Today</span>
        </div>
        ${state.habits.slice(0, 5).map((habit) => progressLine(habit.title, `${habitStreak(habit)} days`, Math.min(habitStreak(habit) * 10, 100))).join("")}
      </div>
    </section>
  `;
}

function metricCard(label, value) {
  return `<div class="card"><p class="muted">${label}</p><h3 style="margin:8px 0 0;font-size:28px">${value}</h3></div>`;
}

function progressLine(label, value, width) {
  return `
    <div style="margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;gap:12px;font-size:14px"><b>${escapeHtml(label)}</b><span class="muted">${value}</span></div>
      <div style="height:8px;border-radius:99px;background:rgba(148,163,184,.25);margin-top:8px"><div style="width:${width}%;height:8px;border-radius:99px;background:var(--mint)"></div></div>
    </div>
  `;
}

function renderPlanner() {
  return `
    <section class="panel section">
      <div class="section-head">
        <div><h3 class="section-title">Smart Daily Planner</h3><p class="muted">Customize the preloaded rhythm for the day.</p></div>
        <span class="chip">Recurring</span>
      </div>
      <div class="routine-grid">
        ${state.routines.map((routine) => `
          <div class="routine-card">
            <input class="field" value="${escapeHtml(routine.time)}" data-routine-time="${routine.id}" style="width:108px">
            <span class="chip" style="float:right">${routine.durationMinutes}m</span>
            <input class="field" value="${escapeHtml(routine.label)}" data-routine-label="${routine.id}" style="width:100%;margin-top:12px">
            ${routine.category !== "Routine" ? `<span class="cat ${categoryClass(routine.category)}" style="margin-top:10px">${routine.category}</span>` : ""}
          </div>
        `).join("")}
      </div>
    </section>
  `;
}

function renderTasks(dayTasks) {
  return `
    <section id="tasks" class="panel section">
      <div class="section-head">
        <div><h3 class="section-title">Daily Task Checklist</h3><p class="muted">Add, edit, complete, delete, and drag to reorder.</p></div>
        <span class="chip">${dayTasks.filter((task) => task.completed).length} complete</span>
      </div>
      <form id="task-form" class="task-form">
        <input class="field" name="title" placeholder="Add a focused task" required>
        <select class="select" name="category">${categories.map((category) => `<option>${category}</option>`).join("")}</select>
        <select class="select" name="priority">${priorities.map((priority) => `<option>${priority}</option>`).join("")}</select>
        <input class="field" type="number" min="5" step="5" name="duration" value="30">
        <button class="primary" type="submit">Add</button>
      </form>
      <div class="task-list">
        ${dayTasks.map((task) => `
          <article class="task-card" draggable="true" data-task="${task.id}">
            <button class="check ${task.completed ? "done" : ""}" data-toggle-task="${task.id}">✓</button>
            <div>
              <div class="task-title ${task.completed ? "done" : ""}" contenteditable="true" data-edit-title="${task.id}">${escapeHtml(task.title)}</div>
              <div class="tag-row">
                <span class="cat ${categoryClass(task.category)}">${task.category}</span>
                <span class="chip">${task.priority}</span>
                <span class="chip">${task.durationMinutes}m</span>
              </div>
            </div>
            <div class="task-actions">
              <button class="icon-button" data-delete-task="${task.id}" title="Delete">×</button>
            </div>
          </article>
        `).join("") || `<div class="card"><p class="muted">No tasks yet for this date.</p></div>`}
      </div>
    </section>
  `;
}

function renderHabits() {
  const heatDays = Array.from({ length: 28 }, (_, index) => daysAgo(27 - index));
  return `
    <section id="habits" class="panel section">
      <div class="section-head">
        <div><h3 class="section-title">Habit Tracker</h3><p class="muted">Weekly consistency, monthly signal.</p></div>
        <span class="chip">${state.habits.filter((habit) => habitDone(habit)).length} done today</span>
      </div>
      <div class="habit-grid">
        ${state.habits.map((habit) => `
          <button class="habit-card" data-toggle-habit="${habit.id}">
            <div class="habit-top">
              <div><b>${escapeHtml(habit.title)}</b><p class="muted">${habitStreak(habit)} day streak</p></div>
              <span class="chip">${Math.round((heatDays.filter((day) => habit.completions.includes(day)).length / heatDays.length) * 100)}%</span>
            </div>
            <div class="heatmap">
              ${heatDays.map((day) => `<span class="heat ${habit.completions.includes(day) ? "done" : ""}" title="${day}"></span>`).join("")}
            </div>
          </button>
        `).join("")}
      </div>
    </section>
  `;
}

function renderCalendar() {
  const selectedTasks = tasksForDate(state.tasks, state.selectedDate);
  return `
    <section id="calendar" class="calendar-wrap">
      <div class="panel section">
        <div class="section-head">
          <h3 class="section-title">${formatDate(state.selectedDate, { month: "long", year: "numeric" })}</h3>
          <span class="chip">Monthly view</span>
        </div>
        <div class="calendar-grid" style="margin-bottom:8px">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => `<div class="weekday">${day}</div>`).join("")}</div>
        <div class="calendar-grid">
          ${monthGrid(state.selectedDate).map((day) => {
            const keyForDay = dateKey(day);
            const dayTasks = tasksForDate(state.tasks, keyForDay);
            return `
              <button class="calendar-day ${keyForDay === state.selectedDate ? "active" : ""}" data-select-date="${keyForDay}">
                <b>${day.getDate()}</b>
                <div class="dots">${dayTasks.slice(0, 5).map((task) => `<span class="dot ${task.completed ? "done" : ""}"></span>`).join("")}</div>
              </button>
            `;
          }).join("")}
        </div>
      </div>
      <div class="panel section">
        <div class="section-head"><div><h3 class="section-title">Daily Timeline</h3><p class="muted">${formatDate(state.selectedDate)}</p></div></div>
        <div class="timeline">
          ${state.routines.map((routine) => `
            <div class="routine-card">
              <b>${routine.time}</b><span class="chip" style="float:right">${routine.durationMinutes}m</span>
              <p>${escapeHtml(routine.label)}</p>
              ${routine.category !== "Routine" ? `<span class="cat ${categoryClass(routine.category)}">${routine.category}</span>` : ""}
            </div>
          `).join("")}
        </div>
        <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
        <h4>Completed tasks</h4>
        ${selectedTasks.filter((task) => task.completed).map((task) => `<p class="muted">✓ ${escapeHtml(task.title)}</p>`).join("") || `<p class="muted">Nothing completed on this date yet.</p>`}
      </div>
    </section>
  `;
}

function renderAssistant(dayTasks) {
  const missed = state.habits.filter((habit) => !habitDone(habit)).map((habit) => habit.title);
  const highOpen = dayTasks.filter((task) => task.priority === "High" && !task.completed);
  const strongest = state.habits.reduce((best, habit) => (habitStreak(habit) > habitStreak(best) ? habit : best), state.habits[0]);
  const insights = [
    ["Daily summary", missed.length ? `Missed habits: ${missed.slice(0, 3).join(", ")}. Pick the smallest version of one before bed.` : "All habits are checked today. Keep the evening light and protect the streak."],
    ["Focus recommendation", highOpen.length ? `Start with "${highOpen[0].title}" while attention is highest.` : "Your high-priority lane is clear. Use the next block for learning depth."],
    ["Weekly insight", `${strongest.title} is carrying the week with a ${habitStreak(strongest)}-day streak.`],
    ["Motivation", `Today's task completion is ${completionRate(dayTasks)}%. A ten-minute reset can turn pending into progress.`],
  ];
  return `
    <section id="assistant" class="panel section">
      <div class="section-head">
        <div><h3 class="section-title">AI Productivity Assistant</h3><p class="muted">Mock intelligence now, backend-ready later.</p></div>
        <span class="chip">Mock AI</span>
      </div>
      <div class="insight-grid">
        ${insights.map(([title, body]) => `<div class="card"><b>${title}</b><p class="muted">${escapeHtml(body)}</p></div>`).join("")}
      </div>
    </section>
  `;
}

function renderAnalytics() {
  const week = Array.from({ length: 7 }, (_, index) => daysAgo(6 - index));
  const learningHours = state.tasks
    .filter((task) => task.completed && ["Python", "AI Learning", "System Design"].includes(task.category))
    .reduce((sum, task) => sum + task.durationMinutes, 0) / 60;
  const workout = state.habits.find((habit) => habit.title.toLowerCase().includes("workout"));
  return `
    <section id="analytics" class="panel section">
      <div class="section-head"><div><h3 class="section-title">Analytics Dashboard</h3><p class="muted">Consistency, learning, and recovery signals.</p></div></div>
      <div class="metric-grid">
        ${metricCard("Weekly consistency", `${Math.round(week.reduce((sum, day) => sum + completionRate(tasksForDate(state.tasks, day)), 0) / 7)}%`)}
        ${metricCard("Total streaks", `${state.habits.reduce((sum, habit) => sum + habitStreak(habit), 0)}`)}
        ${metricCard("Learning hours", `${learningHours.toFixed(1)}h`)}
        ${metricCard("Workout frequency", `${workout ? workout.completions.filter((day) => week.includes(day)).length : 0}/7`)}
      </div>
      <div class="grid-2" style="margin-top:16px">
        <div class="card">
          <b>Productivity trend</b>
          <div class="chart">
            ${week.map((day) => {
              const value = completionRate(tasksForDate(state.tasks, day));
              return `<div class="bar-wrap"><div class="bar" style="height:${Math.max(value, 8)}%"></div><small class="muted">${day.slice(5)}</small></div>`;
            }).join("")}
          </div>
        </div>
        <div class="card">
          <b>Category completion</b>
          ${categories.map((category) => {
            const value = completionRate(state.tasks.filter((task) => task.category === category));
            return progressLine(category, `${value}%`, value);
          }).join("")}
        </div>
      </div>
    </section>
  `;
}

function renderPomodoro() {
  const minutes = String(Math.floor(state.pomodoroSeconds / 60)).padStart(2, "0");
  const seconds = String(state.pomodoroSeconds % 60).padStart(2, "0");
  return `
    <section id="pomodoro" class="panel section">
      <div class="section-head">
        <div><h3 class="section-title">Pomodoro Timer</h3><p class="muted">A quiet 25-minute focus sprint.</p></div>
        <div id="pomodoro-display" style="font-size:56px;font-weight:800;font-variant-numeric:tabular-nums">${minutes}:${seconds}</div>
      </div>
      <button class="primary" data-pomodoro-toggle>${pomodoroRunning ? "Pause" : "Start"}</button>
      <button class="secondary" data-pomodoro-reset>Reset</button>
    </section>
  `;
}

function renderJournal() {
  const entry = state.journals.find((item) => item.date === state.selectedDate) || { date: state.selectedDate, text: "", mood: "calm" };
  return `
    <section id="journal-section" class="grid-2">
      <div class="panel section">
        <div class="section-head"><h3 class="section-title">Daily Journal</h3><span class="chip">${entry.mood}</span></div>
        <textarea class="journal" id="journal" placeholder="Capture wins, blockers, gratitude, or one sentence you want to remember.">${escapeHtml(entry.text)}</textarea>
      </div>
      <div class="panel section">
        <h3 class="section-title">Mood & Data</h3>
        <div class="mood-grid" style="margin-top:16px">
          ${moods.map((mood) => `<button class="mood-button ${entry.mood === mood ? "active" : ""}" data-mood="${mood}">${mood}</button>`).join("")}
        </div>
        <div style="display:flex;gap:8px;margin-top:16px">
          <button class="primary" data-export style="flex:1">Export</button>
          <label class="secondary" style="display:grid;place-items:center;flex:1">Import<input id="import-file" type="file" accept="application/json" hidden></label>
        </div>
      </div>
    </section>
  `;
}

function render() {
  const focusedJournal = document.activeElement?.id === "journal" ? document.getElementById("journal") : null;
  const journalFocusState = focusedJournal
    ? {
        value: focusedJournal.value,
        selectionStart: journalCaretState?.selectionStart ?? focusedJournal.selectionStart ?? focusedJournal.value.length,
        selectionEnd: journalCaretState?.selectionEnd ?? focusedJournal.selectionEnd ?? focusedJournal.value.length,
      }
    : null;

  document.body.classList.toggle("dark", localStorage.getItem(themeKey) === "true");
  const dayTasks = tasksForDate(state.tasks, state.selectedDate);
  const allDone = dayTasks.length > 0 && completionRate(dayTasks) === 100;
  if (allDone && !confettiArmed) {
    confettiArmed = true;
    showConfetti();
  }
  if (!allDone) confettiArmed = false;

  document.getElementById("app").innerHTML = `
    <div class="shell">
      <aside class="sidebar panel">
        <div class="brand"><div class="brand-mark">M</div><div><h1>Momentum</h1><p>Plan. Learn. Repeat.</p></div></div>
        <nav class="nav">
          ${[
            ["dashboard", "Dashboard"],
            ["tasks", "Tasks"],
            ["habits", "Habits"],
            ["calendar", "Calendar"],
            ["assistant", "Assistant"],
            ["analytics", "Analytics"],
            ["pomodoro", "Pomodoro"],
            ["journal-section", "Journal"],
          ].map(([id, label]) => `<button class="${active === id ? "active" : ""}" data-nav="${id}"><b>${label[0]}</b><span>${label}</span></button>`).join("")}
        </nav>
        <div class="theme-row"><button class="icon-button" data-theme title="Toggle theme">Theme</button></div>
      </aside>
      <main class="content stack">
        <header class="topbar">
          <div><p class="muted"><b>Momentum OS</b></p><h1>A calmer command center for the day.</h1></div>
          <input class="date-input" type="date" value="${state.selectedDate}" id="selected-date">
        </header>
        ${renderDashboard(dayTasks)}
        ${renderPlanner()}
        ${renderTasks(dayTasks)}
        ${renderHabits()}
        ${renderCalendar()}
        ${renderAssistant(dayTasks)}
        ${renderAnalytics()}
        ${renderPomodoro()}
        ${renderJournal()}
      </main>
      <button class="fab" data-fab title="Add task">+</button>
    </div>
  `;
  bindEvents();

  if (journalFocusState) {
    const nextJournal = document.getElementById("journal");
    if (nextJournal) {
      nextJournal.value = journalFocusState.value;
      nextJournal.focus({ preventScroll: true });
      nextJournal.setSelectionRange(journalFocusState.selectionStart, journalFocusState.selectionEnd);
    }
  }
}

function bindEvents() {
  document.querySelectorAll("[data-nav]").forEach((button) => {
    button.addEventListener("click", () => {
      active = button.dataset.nav;
      document.getElementById(active)?.scrollIntoView({ behavior: "smooth", block: "start" });
      render();
    });
  });

  document.querySelector("[data-theme]").addEventListener("click", () => {
    localStorage.setItem(themeKey, String(localStorage.getItem(themeKey) !== "true"));
    render();
  });

  document.getElementById("selected-date").addEventListener("change", (event) => setState((current) => ({ ...current, selectedDate: event.target.value })));
  document.querySelector("[data-fab]").addEventListener("click", () => document.getElementById("tasks").scrollIntoView({ behavior: "smooth" }));

  document.getElementById("task-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    const dayTasks = tasksForDate(state.tasks, state.selectedDate);
    setState((current) => ({
      ...current,
      tasks: [...current.tasks, {
        id: uid(),
        title: String(form.get("title")).trim(),
        category: String(form.get("category")),
        priority: String(form.get("priority")),
        durationMinutes: Number(form.get("duration")),
        completed: false,
        date: current.selectedDate,
        order: dayTasks.length + 1,
      }],
    }));
  });

  document.querySelectorAll("[data-toggle-task]").forEach((button) => {
    button.addEventListener("click", () => updateTask(button.dataset.toggleTask, (task) => ({ ...task, completed: !task.completed })));
  });
  document.querySelectorAll("[data-delete-task]").forEach((button) => {
    button.addEventListener("click", () => setState((current) => ({ ...current, tasks: current.tasks.filter((task) => task.id !== button.dataset.deleteTask) })));
  });
  document.querySelectorAll("[data-edit-title]").forEach((node) => {
    node.addEventListener("blur", () => updateTask(node.dataset.editTitle, (task) => ({ ...task, title: node.textContent.trim() || task.title })));
  });

  let dragged = null;
  document.querySelectorAll("[data-task]").forEach((card) => {
    card.addEventListener("dragstart", () => { dragged = card.dataset.task; });
    card.addEventListener("dragover", (event) => event.preventDefault());
    card.addEventListener("drop", () => reorderTasks(dragged, card.dataset.task));
  });

  document.querySelectorAll("[data-toggle-habit]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.toggleHabit;
      setState((current) => ({
        ...current,
        habits: current.habits.map((habit) => {
          if (habit.id !== id) return habit;
          const exists = habit.completions.includes(current.selectedDate);
          return { ...habit, completions: exists ? habit.completions.filter((day) => day !== current.selectedDate) : [current.selectedDate, ...habit.completions] };
        }),
      }));
    });
  });

  document.querySelectorAll("[data-select-date]").forEach((button) => {
    button.addEventListener("click", () => setState((current) => ({ ...current, selectedDate: button.dataset.selectDate })));
  });

  document.querySelectorAll("[data-routine-time]").forEach((input) => {
    input.addEventListener("change", () => updateRoutine(input.dataset.routineTime, { time: input.value }));
  });
  document.querySelectorAll("[data-routine-label]").forEach((input) => {
    input.addEventListener("change", () => updateRoutine(input.dataset.routineLabel, { label: input.value }));
  });

  document.querySelector("[data-pomodoro-toggle]").addEventListener("click", togglePomodoro);
  document.querySelector("[data-pomodoro-reset]").addEventListener("click", () => {
    pomodoroRunning = false;
    clearInterval(pomodoroTimer);
    setState((current) => ({ ...current, pomodoroSeconds: 25 * 60 }));
  });

  document.getElementById("journal").addEventListener("input", (event) => updateJournal({ text: event.target.value }, false));
  document.getElementById("journal").addEventListener("blur", () => save());
  document.getElementById("journal").addEventListener("keyup", updateJournalCaret);
  document.getElementById("journal").addEventListener("click", updateJournalCaret);
  document.getElementById("journal").addEventListener("select", updateJournalCaret);
  document.querySelectorAll("[data-mood]").forEach((button) => button.addEventListener("click", () => updateJournal({ mood: button.dataset.mood })));
  document.querySelector("[data-export]").addEventListener("click", exportData);
  document.getElementById("import-file").addEventListener("change", importData);
}

function updateTask(id, updater) {
  setState((current) => ({ ...current, tasks: current.tasks.map((task) => (task.id === id ? updater(task) : task)) }));
}

function updateRoutine(id, patch) {
  setState((current) => ({ ...current, routines: current.routines.map((routine) => (routine.id === id ? { ...routine, ...patch } : routine)) }));
}

function reorderTasks(fromId, toId) {
  if (!fromId || fromId === toId) return;
  setState((current) => {
    const dayTasks = tasksForDate(current.tasks, current.selectedDate);
    const from = dayTasks.findIndex((task) => task.id === fromId);
    const to = dayTasks.findIndex((task) => task.id === toId);
    if (from < 0 || to < 0) return current;
    const ordered = [...dayTasks];
    const [moved] = ordered.splice(from, 1);
    ordered.splice(to, 0, moved);
    const order = new Map(ordered.map((task, index) => [task.id, index + 1]));
    return { ...current, tasks: current.tasks.map((task) => (order.has(task.id) ? { ...task, order: order.get(task.id) } : task)) };
  });
}

function updateJournal(patch, shouldRender = true) {
  const journal = document.getElementById("journal");
  if (journal) {
    journalCaretState = {
      selectionStart: journal.selectionStart ?? journal.value.length,
      selectionEnd: journal.selectionEnd ?? journal.value.length,
    };
  }
  const existing = state.journals.find((item) => item.date === state.selectedDate) || { date: state.selectedDate, text: "", mood: "calm" };
  const next = { ...existing, ...patch };
  state = { ...state, journals: [...state.journals.filter((item) => item.date !== state.selectedDate), next] };
  window.clearTimeout(journalSaveTimer);
  journalSaveTimer = window.setTimeout(save, 450);
  if (shouldRender) render();
}

function updateJournalCaret(event) {
  journalCaretState = {
    selectionStart: event.target.selectionStart ?? event.target.value.length,
    selectionEnd: event.target.selectionEnd ?? event.target.value.length,
  };
}

function togglePomodoro() {
  pomodoroRunning = !pomodoroRunning;
  clearInterval(pomodoroTimer);
  if (pomodoroRunning) {
    pomodoroTimer = setInterval(() => {
      state = { ...state, pomodoroSeconds: Math.max(0, state.pomodoroSeconds - 1) };
      if (state.pomodoroSeconds === 0) {
        pomodoroRunning = false;
        clearInterval(pomodoroTimer);
      }
      save();
      if (document.activeElement?.id === "journal") {
        updatePomodoroDisplay();
      } else {
        render();
      }
    }, 1000);
  }
  render();
}

function updatePomodoroDisplay() {
  const display = document.getElementById("pomodoro-display");
  if (!display) return;
  const minutes = String(Math.floor(state.pomodoroSeconds / 60)).padStart(2, "0");
  const seconds = String(state.pomodoroSeconds % 60).padStart(2, "0");
  display.textContent = `${minutes}:${seconds}`;
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `momentum-${state.selectedDate}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      setState(JSON.parse(String(reader.result)));
    } catch {
      alert("That file could not be imported.");
    }
  };
  reader.readAsText(file);
}

function showConfetti() {
  const colors = ["#50c98b", "#ff8c74", "#7c77ff", "#f7bc57", "#38bdf8"];
  const wrap = document.createElement("div");
  wrap.className = "confetti";
  wrap.innerHTML = Array.from({ length: 46 }, (_, index) => `
    <span style="left:0;top:0;background:${colors[index % colors.length]};--x:${(index * 23) % 100}vw;--drift:${index % 2 ? -80 : 80}px;animation-delay:${(index % 12) * 0.035}s"></span>
  `).join("");
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 2200);
}

render();
