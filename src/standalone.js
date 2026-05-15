const key = "momentum.productivity.standalone.v1";
const themeKey = "momentum.theme.dark";
const defaultCategories = ["Water", "Workout", "AI", "System Design", "Python", "Work", "Completion Tasks", "Sleep"];
const priorities = ["Low", "Medium", "High"];
const moods = ["calm", "focused", "energized", "tired", "stressed"];
const dailyChecklistTemplates = [
  { templateId: "daily-workout", title: "Workout", category: "Workout", priority: "Medium", durationMinutes: 35 },
  { templateId: "daily-python", title: "Python practice", category: "Python", priority: "High", durationMinutes: 45 },
  { templateId: "daily-ai", title: "AI learning block", category: "AI", priority: "High", durationMinutes: 45 },
  { templateId: "daily-system-design", title: "System design practice", category: "System Design", priority: "Medium", durationMinutes: 30 },
  { templateId: "daily-cooking", title: "Cooking or meal prep", category: "Completion Tasks", priority: "Medium", durationMinutes: 40 },
  { templateId: "daily-reading", title: "Reading", category: "Completion Tasks", priority: "Low", durationMinutes: 20 },
  { templateId: "daily-sleep", title: "Sleep before 10:30", category: "Sleep", priority: "High", durationMinutes: 10 },
];
const defaultRoutines = [
  { id: "routine-wake", label: "Wake up", time: "7:00", durationMinutes: 15, category: "Sleep", recurring: true, completions: [], notes: {} },
  { id: "routine-morning-workout", label: "Home workout / stretch / walk", time: "7:15-7:35", durationMinutes: 20, category: "Workout", recurring: true, completions: [], notes: {} },
  { id: "routine-get-ready", label: "Bath + get ready", time: "7:35-8:05", durationMinutes: 30, category: "Completion Tasks", recurring: true, completions: [], notes: {} },
  { id: "routine-breakfast", label: "Breakfast", time: "8:05-8:25", durationMinutes: 20, category: "Completion Tasks", recurring: true, completions: [], notes: {} },
  { id: "routine-python-sprint", label: "Python sprint", time: "8:25-8:50", durationMinutes: 25, category: "Python", recurring: true, completions: [], notes: {} },
  { id: "routine-work", label: "Work", time: "9:00-5:00", durationMinutes: 480, category: "Work", recurring: true, completions: [], notes: {} },
  { id: "routine-relax", label: "Relax / reset", time: "5:30-6:00", durationMinutes: 30, category: "Completion Tasks", recurring: true, completions: [], notes: {} },
  { id: "routine-evening-workout", label: "Gym / workout / walk", time: "6:00-7:00", durationMinutes: 60, category: "Workout", recurring: true, completions: [], notes: {} },
  { id: "routine-evening-bath", label: "Bath", time: "7:00-7:30", durationMinutes: 30, category: "Completion Tasks", recurring: true, completions: [], notes: {} },
  { id: "routine-dinner", label: "Cook + dinner", time: "7:30-8:15", durationMinutes: 45, category: "Completion Tasks", recurring: true, completions: [], notes: {} },
  { id: "routine-deep-learning", label: "Deep learning / project", time: "8:15-9:30", durationMinutes: 75, category: "AI", recurring: true, completions: [], notes: {} },
  { id: "routine-wind-down", label: "Wind down", time: "9:30-10:00", durationMinutes: 30, category: "Completion Tasks", recurring: true, completions: [], notes: {} },
  { id: "routine-sleep", label: "Sleep", time: "10:30", durationMinutes: 480, category: "Sleep", recurring: true, completions: [], notes: {} },
];
const demoTaskIds = new Set(["task-1", "task-2", "task-3", "task-4", "task-5"]);
const demoHabitIds = new Set(["habit-1", "habit-2", "habit-3", "habit-4", "habit-5", "habit-6"]);

const todayKey = () => new Date().toISOString().slice(0, 10);
const dateKey = (date) => date.toISOString().slice(0, 10);
const dateFromKey = (day) => new Date(`${day}T12:00:00`);
const daysAgo = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return dateKey(date);
};
const daysBefore = (day, count) => {
  const date = dateFromKey(day);
  date.setDate(date.getDate() - count);
  return dateKey(date);
};
const shiftMonth = (day, offset) => {
  const date = dateFromKey(day);
  date.setDate(1);
  date.setMonth(date.getMonth() + offset);
  return dateKey(date);
};
const uid = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const categoryClass = (category) => category.replace(/\s+/g, "-");

const completionRate = (tasks) => (tasks.length ? Math.round((tasks.filter((task) => task.completed).length / tasks.length) * 100) : 0);
const tasksForDate = (tasks, day) => tasks.filter((task) => task.date === day).sort((a, b) => a.order - b.order);
const formatDuration = (minutes) => {
  if (minutes < 60) return `${minutes} mins`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} hr ${rest} mins` : `${hours} hr`;
};
const dailyTemplateTasksForDate = (tasks, day) =>
  tasksForDate(tasks, day).filter((task) => dailyChecklistTemplates.some((template) => template.templateId === task.templateId));
const dailyTemplateCompletion = (tasks, day) => dailyTemplateTasksForDate(tasks, day).filter((task) => task.completed).length;
const templateStreak = (tasks, templateId, endDay) => {
  let streak = 0;
  for (let index = 0; index < 365; index += 1) {
    const day = daysBefore(endDay, index);
    const task = tasks.find((item) => item.date === day && item.templateId === templateId);
    if (!task?.completed) break;
    streak += 1;
  }
  return streak;
};
const templateDone = (templateId, day = state.selectedDate) =>
  state.tasks.some((task) => task.date === day && task.templateId === templateId && task.completed);
const routineDone = (routine, day = state.selectedDate) => (routine.completions || []).includes(day);
const routineStreak = (routine, endDay) => {
  let streak = 0;
  for (let index = 0; index < 365; index += 1) {
    const day = daysBefore(endDay, index);
    if (!routineDone(routine, day)) break;
    streak += 1;
  }
  return streak;
};
const routineCompletion = (routines, day) => routines.filter((routine) => routineDone(routine, day)).length;
const waterGoalForState = (data = state) => data.healthSettings?.waterGoalMl || 2000;
const waterAmountForDate = (day, data = state) => (data.waterLogs || []).find((item) => item.date === day)?.amountMl || 0;
const healthLogForDate = (day, data = state) =>
  (data.healthLogs || []).find((item) => item.date === day) || { date: day, weight: "", workoutDone: false };
const waterStreak = (endDay) => {
  let streak = 0;
  for (let index = 0; index < 365; index += 1) {
    const day = daysBefore(endDay, index);
    if (waterAmountForDate(day) < waterGoalForState()) break;
    streak += 1;
  }
  return streak;
};
const healthWorkoutStreak = (endDay) => {
  let streak = 0;
  for (let index = 0; index < 365; index += 1) {
    if (!healthLogForDate(daysBefore(endDay, index)).workoutDone) break;
    streak += 1;
  }
  return streak;
};
const learningLogForDate = (day, data = state) =>
  (data.learningLogs || []).find((item) => item.date === day) || { date: day, python: "", systemDesign: "", ai: "", notes: "" };
const learningFieldStreak = (field, endDay) => {
  let streak = 0;
  for (let index = 0; index < 365; index += 1) {
    if (!String(learningLogForDate(daysBefore(endDay, index))[field] || "").trim()) break;
    streak += 1;
  }
  return streak;
};

const initialState = {
  selectedDate: todayKey(),
  categories: defaultCategories,
  tasks: [],
  habits: [
    { id: "habit-1", title: "Workout", icon: "A", targetPerWeek: 5, completions: [] },
    { id: "habit-2", title: "Python practice", icon: "C", targetPerWeek: 6, completions: [] },
    { id: "habit-3", title: "Sleep before 10:30", icon: "M", targetPerWeek: 5, completions: [] },
    { id: "habit-4", title: "Drink water", icon: "D", targetPerWeek: 7, completions: [] },
    { id: "habit-5", title: "Reading", icon: "B", targetPerWeek: 5, completions: [] },
    { id: "habit-6", title: "Meditation", icon: "S", targetPerWeek: 4, completions: [] },
  ],
  routines: defaultRoutines,
  journals: [{ date: todayKey(), text: "Set one clear win for the day, then protect the focus block.", mood: "focused" }],
  learningLogs: [],
  waterLogs: [],
  healthLogs: [],
  healthSettings: { waterGoalMl: 2000 },
  pomodoroSeconds: 25 * 60,
};

let state = loadState();
let active = "dashboard";
let pomodoroRunning = false;
let pomodoroTimer = null;
let confettiArmed = false;
let journalCaretState = null;
let journalSaveTimer = null;
let waterReminderEnabled = false;
let waterReminderTimer = null;
let waterAudioContext = null;

function loadState() {
  try {
    return normalizeState(JSON.parse(localStorage.getItem(key)) || initialState);
  } catch {
    return normalizeState(initialState);
  }
}

function normalizeState(data) {
  const categories = data.categoryV3 ? data.categories || defaultCategories : defaultCategories;
  const selectedDate = data.selectedDate || todayKey();
  const previousRoutines = data.routines || [];
  const routines = data.timelineV3
    ? previousRoutines.map((routine) => ({ ...routine, completions: routine.completions || [], notes: routine.notes || {} }))
    : defaultRoutines.map((routine) => {
        const oldRoutine = previousRoutines.find((item) => item.id === routine.id || item.label?.toLowerCase() === routine.label.toLowerCase());
        return {
          ...routine,
          completions: oldRoutine?.completions || [],
          notes: oldRoutine?.notes || {},
        };
      });
  const mapCategory = (category) =>
    ({
      Fitness: "Workout",
      "AI Learning": "AI",
      Cooking: "Completion Tasks",
      "Personal Growth": "Completion Tasks",
      Routine: "Completion Tasks",
    })[category] || category;
  const base = {
    ...initialState,
    ...data,
    selectedDate,
    categories,
    categoryV3: true,
    routines: routines.map((routine) => ({ ...routine, category: mapCategory(routine.category) })),
    tasks: (data.tasks || initialState.tasks).map((task) => ({ ...task, category: mapCategory(task.category) })),
    timelineV2: true,
    timelineV3: true,
    learningLogs: data.learningLogs || [],
    waterLogs: data.waterLogs || [],
    healthLogs: data.healthLogs || [],
    healthSettings: { waterGoalMl: data.healthSettings?.waterGoalMl || 2000 },
  };
  const cleaned = base.cleanedDemoData
    ? base
    : {
        ...base,
        cleanedDemoData: true,
        tasks: (base.tasks || []).filter((task) => !demoTaskIds.has(task.id)),
        habits: (base.habits || initialState.habits).map((habit) =>
          demoHabitIds.has(habit.id) ? { ...habit, completions: [] } : habit,
        ),
      };
  return ensureDailyTasksForDate(cleaned, selectedDate);
}

function ensureDailyTasksForDate(data, day) {
  const existingForDay = tasksForDate(data.tasks || [], day);
  const nextTasks = [...(data.tasks || [])];
  dailyChecklistTemplates.forEach((template, index) => {
    const alreadyExists = existingForDay.some(
      (task) => task.templateId === template.templateId || task.title.toLowerCase() === template.title.toLowerCase(),
    );
    if (!alreadyExists) {
      nextTasks.push({
        id: `${template.templateId}-${day}`,
        templateId: template.templateId,
        title: template.title,
        category: template.category,
        priority: template.priority,
        durationMinutes: template.durationMinutes,
        completed: false,
        date: day,
        order: existingForDay.length + index + 1,
      });
    }
  });
  return { ...data, tasks: nextTasks };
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
  const habitToday = routineCompletion(state.routines, state.selectedDate);
  const habitScore = Math.round((habitToday / state.routines.length) * 100);
  const score = Math.round(progress * 0.62 + habitScore * 0.38);
  const topStreak = Math.max(...state.routines.map((routine) => routineStreak(routine, state.selectedDate)), 0);
  const selectedIsToday = state.selectedDate === todayKey();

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
          ${metricCard("Timeline done", `${habitToday}/${state.routines.length}`)}
          ${metricCard("Score", `${score}/100`)}
        </div>
      </div>
      <div class="panel section">
        <div class="section-head">
          <div><h3 class="section-title">Streaks</h3><p class="muted">Health and skill set streaks tracked separately.</p></div>
          <span class="chip">${selectedIsToday ? "Today" : formatDate(state.selectedDate, { month: "short", day: "numeric" })}</span>
        </div>
        <div class="streak-group">
          <h4>Health streaks</h4>
          ${progressLine("Water goal", `${waterStreak(state.selectedDate)} days`, Math.min(waterStreak(state.selectedDate) * 10, 100))}
          ${progressLine("Workout", `${healthWorkoutStreak(state.selectedDate)} days`, Math.min(healthWorkoutStreak(state.selectedDate) * 10, 100))}
        </div>
        <div class="streak-group">
          <h4>Skill set streaks</h4>
          ${progressLine("Python", `${learningFieldStreak("python", state.selectedDate)} days`, Math.min(learningFieldStreak("python", state.selectedDate) * 10, 100))}
          ${progressLine("System design", `${learningFieldStreak("systemDesign", state.selectedDate)} days`, Math.min(learningFieldStreak("systemDesign", state.selectedDate) * 10, 100))}
          ${progressLine("AI", `${learningFieldStreak("ai", state.selectedDate)} days`, Math.min(learningFieldStreak("ai", state.selectedDate) * 10, 100))}
        </div>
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

function renderTasks(dayTasks) {
  return `
    <section id="tasks" class="panel section">
      <div class="section-head">
        <div><h3 class="section-title">Daily Task Checklist</h3><p class="muted">Add, edit, complete, delete, and drag to reorder.</p></div>
        <span class="chip">${dayTasks.filter((task) => task.completed).length} complete</span>
      </div>
      <form id="task-form" class="task-form">
        <input class="field" name="title" placeholder="Add a focused task" required>
        <select class="select" name="category">${state.categories.map((category) => `<option>${escapeHtml(category)}</option>`).join("")}</select>
        <select class="select" name="priority">${priorities.map((priority) => `<option>${priority}</option>`).join("")}</select>
        <input class="field" type="number" min="1" step="any" name="duration" value="30" aria-label="Estimated duration in minutes">
        <button class="primary" type="submit">Add</button>
      </form>
      <form id="category-form" class="category-form">
        <span class="category-label">Categories</span>
        <input class="field" name="categoryName" placeholder="Add a new category">
        <button class="secondary" type="submit">Add category</button>
        <div class="category-chips">
          ${state.categories.map((category) => `
            <span class="category-pill">
              ${escapeHtml(category)}
              <button type="button" data-remove-category="${escapeHtml(category)}" title="Remove ${escapeHtml(category)}">×</button>
            </span>
          `).join("")}
        </div>
      </form>
      <div class="task-list">
        ${dayTasks.map((task, index) => `
          <article class="task-card" draggable="true" data-task="${task.id}">
            <span class="task-number">${index + 1}</span>
            <button class="check ${task.completed ? "done" : ""}" data-toggle-task="${task.id}">✓</button>
            <div>
              <div class="task-title ${task.completed ? "done" : ""}" contenteditable="true" data-edit-title="${task.id}">${escapeHtml(task.title)}</div>
              <div class="tag-row">
                <span class="cat ${categoryClass(task.category)}">${task.category}</span>
                <span class="chip">${task.priority}</span>
                <span class="chip">${formatDuration(task.durationMinutes)}</span>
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

function renderCalendar() {
  return `
    <section id="calendar" class="calendar-wrap">
      <div class="panel section">
        <div class="section-head">
          <div class="calendar-title-row">
            <button class="icon-button" type="button" data-month-shift="-1" aria-label="Previous month" title="Previous month">‹</button>
            <h3 class="section-title">${formatDate(state.selectedDate, { month: "long", year: "numeric" })}</h3>
            <button class="icon-button" type="button" data-month-shift="1" aria-label="Next month" title="Next month">›</button>
          </div>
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
            <div class="routine-card ${routineDone(routine) ? "done" : ""}">
              <button class="check routine-check ${routineDone(routine) ? "done" : ""}" data-toggle-routine="${routine.id}" title="Mark ${escapeHtml(routine.label)} done">✓</button>
              <div>
                <div class="routine-edit-row">
                  <input class="routine-time-input" data-routine-field="${routine.id}:time" value="${escapeHtml(routine.time)}" aria-label="Routine time">
                  <input class="routine-label-input" data-routine-field="${routine.id}:label" value="${escapeHtml(routine.label)}" aria-label="Routine description">
                </div>
                <div class="tag-row">
                  <span class="chip">${formatDuration(routine.durationMinutes)}</span>
                  ${routine.category !== "Routine" ? `<span class="cat ${categoryClass(routine.category)}">${routine.category}</span>` : ""}
                </div>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    </section>
  `;
}

function renderAssistant(dayTasks) {
  const missed = state.routines.filter((routine) => !routineDone(routine)).map((routine) => routine.label);
  const highOpen = dayTasks.filter((task) => task.priority === "High" && !task.completed);
  const strongest = state.routines.reduce((best, routine) =>
    routineStreak(routine, state.selectedDate) > routineStreak(best, state.selectedDate) ? routine : best,
  state.routines[0]);
  const strongestStreak = routineStreak(strongest, state.selectedDate);
  const insights = [
    ["Daily summary", missed.length ? `Missed habits: ${missed.slice(0, 3).join(", ")}. Pick the smallest version of one before bed.` : "All habits are checked today. Keep the evening light and protect the streak."],
    ["Focus recommendation", highOpen.length ? `Start with "${highOpen[0].title}" while attention is highest.` : "Your high-priority lane is clear. Use the next block for learning depth."],
    ["Weekly insight", `${strongest.title} is carrying the week with a ${strongestStreak}-day streak.`],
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

function renderLearningLog() {
  const log = state.learningLogs.find((item) => item.date === state.selectedDate) || {
    date: state.selectedDate,
    python: "",
    systemDesign: "",
    ai: "",
    notes: "",
  };

  return `
    <section id="skill-development" class="panel section">
      <div class="section-head">
        <div>
          <h3 class="section-title">Skill Set Development</h3>
          <p class="muted">Track concepts learned for ${formatDate(state.selectedDate)}.</p>
        </div>
        <span class="chip">Concepts</span>
      </div>
      <div class="learning-grid">
        <label class="learning-card">
          <span>Python concepts</span>
          <textarea data-learning-field="python" placeholder="Lists, dictionaries, OOP, decorators...">${escapeHtml(log.python)}</textarea>
        </label>
        <label class="learning-card">
          <span>System design concepts</span>
          <textarea data-learning-field="systemDesign" placeholder="Caching, load balancers, queues, sharding...">${escapeHtml(log.systemDesign)}</textarea>
        </label>
        <label class="learning-card">
          <span>AI concepts</span>
          <textarea data-learning-field="ai" placeholder="Transformers, embeddings, RAG, agents...">${escapeHtml(log.ai)}</textarea>
        </label>
        <label class="learning-card">
          <span>Review notes</span>
          <textarea data-learning-field="notes" placeholder="What clicked? What needs revision tomorrow?">${escapeHtml(log.notes)}</textarea>
        </label>
      </div>
    </section>
  `;
}

function renderHealth() {
  const waterGoalMl = waterGoalForState();
  const waterLog = state.waterLogs.find((item) => item.date === state.selectedDate) || { date: state.selectedDate, amountMl: 0 };
  const healthLog = healthLogForDate(state.selectedDate);
  const waterPercent = Math.min(100, Math.round((waterLog.amountMl / waterGoalMl) * 100));
  const remainingMl = Math.max(0, waterGoalMl - waterLog.amountMl);

  return `
    <section id="health-section" class="panel section">
      <div class="section-head">
        <div>
          <h3 class="section-title">Health</h3>
          <p class="muted">Water, energy, and recovery for ${formatDate(state.selectedDate)}.</p>
        </div>
        <span class="chip">${(waterLog.amountMl / 1000).toFixed(2)}L / ${(waterGoalMl / 1000).toFixed(1)}L</span>
      </div>
      <div class="health-grid">
        <div class="water-card">
          <div class="water-glass" aria-label="Water glass filled ${waterPercent}%">
            <div class="water-fill" style="height:${waterPercent}%"></div>
            <div class="water-shine"></div>
          </div>
          <div class="water-info">
            <h4>Water Tracker</h4>
            <p class="muted">${remainingMl === 0 ? "Goal reached. Nice hydration." : `${remainingMl} ml left to reach ${(waterGoalMl / 1000).toFixed(1)} liters.`}</p>
            <div class="water-progress">
              <div style="width:${waterPercent}%"></div>
            </div>
            <label class="mini-field">
              <span>Daily water goal (ml)</span>
              <input class="field" type="number" min="1" step="any" data-water-goal value="${waterGoalMl}">
            </label>
            <form id="water-form" class="water-form">
              <input class="field" type="number" min="1" step="any" name="waterAmount" value="250" aria-label="Water amount in ml">
              <button class="primary" type="submit">Add ml</button>
              <button class="secondary" type="button" data-water-reset>Reset</button>
            </form>
            <div class="water-actions">
              <button class="secondary" type="button" data-water-quick="250">+250 ml</button>
              <button class="secondary" type="button" data-water-quick="500">+500 ml</button>
              <button class="secondary" type="button" data-water-reminder>${waterReminderEnabled ? "Reminder on" : "Enable hourly sound"}</button>
            </div>
            <p class="muted water-note">Reminder sound plays hourly while this app is open during daytime.</p>
          </div>
        </div>
        <div class="fitness-card">
          <div>
            <h4>Physical Health</h4>
            <p class="muted">Track workout consistency and current weight.</p>
          </div>
          <button class="health-check ${healthLog.workoutDone ? "done" : ""}" type="button" data-health-workout>
            ${healthLog.workoutDone ? "Workout done" : "Mark workout done"}
          </button>
          <label class="mini-field">
            <span>Weight</span>
            <input class="field" type="number" min="1" step="any" data-weight value="${escapeHtml(healthLog.weight)}" placeholder="kg or lb">
          </label>
          <div class="streak-mini">
            <span>Workout streak</span>
            <b>${healthWorkoutStreak(state.selectedDate)} days</b>
          </div>
        </div>
        <div class="fitness-card">
          <div>
            <h4>Mental Health</h4>
            <p class="muted">Use the daily timeline reset/wind-down rows plus journal mood to support recovery.</p>
          </div>
          <div class="streak-mini">
            <span>Water streak</span>
            <b>${waterStreak(state.selectedDate)} days</b>
          </div>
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
            ["calendar", "Calendar"],
            ["assistant", "Assistant"],
            ["health-section", "Health"],
            ["skill-development", "Skills"],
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
        ${renderTasks(dayTasks)}
        ${renderCalendar()}
        ${renderAssistant(dayTasks)}
        ${renderHealth()}
        ${renderLearningLog()}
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

  document.getElementById("selected-date").addEventListener("change", (event) =>
    setState((current) => ensureDailyTasksForDate({ ...current, selectedDate: event.target.value }, event.target.value)),
  );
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
  document.getElementById("category-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    const categoryName = String(form.get("categoryName")).trim();
    if (!categoryName) return;
    setState((current) => {
      const exists = current.categories.some((category) => category.toLowerCase() === categoryName.toLowerCase());
      return exists ? current : { ...current, categories: [...current.categories, categoryName] };
    });
  });
  document.querySelectorAll("[data-remove-category]").forEach((button) => {
    button.addEventListener("click", () => removeCategory(button.dataset.removeCategory));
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

  document.querySelectorAll("[data-select-date]").forEach((button) => {
    button.addEventListener("click", () =>
      setState((current) => ensureDailyTasksForDate({ ...current, selectedDate: button.dataset.selectDate }, button.dataset.selectDate)),
    );
  });
  document.querySelectorAll("[data-month-shift]").forEach((button) => {
    button.addEventListener("click", () => {
      const nextDate = shiftMonth(state.selectedDate, Number(button.dataset.monthShift));
      setState((current) => ensureDailyTasksForDate({ ...current, selectedDate: nextDate }, nextDate));
    });
  });
  document.querySelectorAll("[data-toggle-routine]").forEach((button) => {
    button.addEventListener("click", () => toggleRoutine(button.dataset.toggleRoutine));
  });
  document.querySelectorAll("[data-routine-field]").forEach((input) => {
    input.addEventListener("input", () => {
      const [id, field] = input.dataset.routineField.split(":");
      updateRoutineField(id, field, input.value);
    });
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
  document.querySelectorAll("[data-learning-field]").forEach((field) => {
    field.addEventListener("input", () => updateLearningLog(field.dataset.learningField, field.value));
  });
  document.getElementById("water-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    addWater(Number(form.get("waterAmount")));
  });
  document.querySelectorAll("[data-water-quick]").forEach((button) => {
    button.addEventListener("click", () => addWater(Number(button.dataset.waterQuick)));
  });
  document.querySelector("[data-water-reset]")?.addEventListener("click", resetWater);
  document.querySelector("[data-water-reminder]")?.addEventListener("click", toggleWaterReminder);
  document.querySelector("[data-water-goal]")?.addEventListener("input", (event) => updateWaterGoal(Number(event.target.value)));
  document.querySelector("[data-health-workout]")?.addEventListener("click", toggleHealthWorkout);
  document.querySelector("[data-weight]")?.addEventListener("input", (event) => updateWeight(event.target.value));
}

function updateTask(id, updater) {
  setState((current) => ({ ...current, tasks: current.tasks.map((task) => (task.id === id ? updater(task) : task)) }));
}

function removeCategory(categoryName) {
  if (!categoryName || state.categories.length <= 1) return;
  const fallbackCategory = state.categories.find((category) => category !== categoryName) || "Completion Tasks";
  setState((current) => ({
    ...current,
    categories: current.categories.filter((category) => category !== categoryName),
    tasks: current.tasks.map((task) => (task.category === categoryName ? { ...task, category: fallbackCategory } : task)),
    routines: current.routines.map((routine) => (routine.category === categoryName ? { ...routine, category: fallbackCategory } : routine)),
  }));
}

function toggleRoutine(id) {
  setState((current) => ({
    ...current,
    routines: current.routines.map((routine) => {
      if (routine.id !== id) return routine;
      const completions = routine.completions || [];
      const exists = completions.includes(current.selectedDate);
      return {
        ...routine,
        completions: exists ? completions.filter((day) => day !== current.selectedDate) : [current.selectedDate, ...completions],
      };
    }),
  }));
}

function updateRoutineField(id, field, value) {
  state = {
    ...state,
    routines: state.routines.map((routine) =>
      routine.id === id
        ? {
            ...routine,
            [field]: value,
          }
        : routine,
    ),
  };
  save();
}

function updateLearningLog(field, value) {
  const existing = state.learningLogs.find((item) => item.date === state.selectedDate) || {
    date: state.selectedDate,
    python: "",
    systemDesign: "",
    ai: "",
    notes: "",
  };
  const next = { ...existing, [field]: value };
  state = {
    ...state,
    learningLogs: [...state.learningLogs.filter((item) => item.date !== state.selectedDate), next],
  };
  save();
}

function addWater(amountMl) {
  if (!Number.isFinite(amountMl) || amountMl <= 0) return;
  const existing = state.waterLogs.find((item) => item.date === state.selectedDate) || { date: state.selectedDate, amountMl: 0 };
  const next = { ...existing, amountMl: Math.max(0, existing.amountMl + amountMl) };
  setState((current) => ({
    ...current,
    waterLogs: [...current.waterLogs.filter((item) => item.date !== current.selectedDate), next],
  }));
}

function resetWater() {
  setState((current) => ({
    ...current,
    waterLogs: [...current.waterLogs.filter((item) => item.date !== current.selectedDate), { date: current.selectedDate, amountMl: 0 }],
  }));
}

function updateWaterGoal(goalMl) {
  if (!Number.isFinite(goalMl) || goalMl <= 0) return;
  state = {
    ...state,
    healthSettings: { ...(state.healthSettings || {}), waterGoalMl: goalMl },
  };
  save();
}

function updateHealthLog(patch) {
  const existing = healthLogForDate(state.selectedDate);
  const next = { ...existing, ...patch };
  state = {
    ...state,
    healthLogs: [...state.healthLogs.filter((item) => item.date !== state.selectedDate), next],
  };
  save();
  render();
}

function toggleHealthWorkout() {
  const existing = healthLogForDate(state.selectedDate);
  updateHealthLog({ workoutDone: !existing.workoutDone });
}

function updateWeight(weight) {
  const existing = healthLogForDate(state.selectedDate);
  state = {
    ...state,
    healthLogs: [...state.healthLogs.filter((item) => item.date !== state.selectedDate), { ...existing, weight }],
  };
  save();
}

function toggleWaterReminder() {
  waterReminderEnabled = !waterReminderEnabled;
  window.clearTimeout(waterReminderTimer);
  waterReminderTimer = null;
  if (waterReminderEnabled) {
    playWaterChime();
    scheduleWaterReminder();
  }
  render();
}

function scheduleWaterReminder() {
  if (!waterReminderEnabled) return;
  const now = new Date();
  const nextHour = new Date(now);
  nextHour.setHours(now.getHours() + 1, 0, 0, 0);
  waterReminderTimer = window.setTimeout(() => {
    const hour = new Date().getHours();
    if (hour >= 7 && hour <= 22) playWaterChime();
    scheduleWaterReminder();
  }, nextHour.getTime() - now.getTime());
}

function playWaterChime() {
  waterAudioContext = waterAudioContext || new AudioContext();
  const oscillator = waterAudioContext.createOscillator();
  const gain = waterAudioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(740, waterAudioContext.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(980, waterAudioContext.currentTime + 0.18);
  gain.gain.setValueAtTime(0.0001, waterAudioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.18, waterAudioContext.currentTime + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, waterAudioContext.currentTime + 0.42);
  oscillator.connect(gain);
  gain.connect(waterAudioContext.destination);
  oscillator.start();
  oscillator.stop(waterAudioContext.currentTime + 0.45);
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
