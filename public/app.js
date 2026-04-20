const API = "http://localhost:5000";

let currentUser = null;
let subjects = [];
let activities = [];
let activityTypes = [];
let calendarDate = new Date();

const $ = (id) => document.getElementById(id);

function showMessage(elementId, message, isError = false) {
  const el = $(elementId);
  if (!el) return;
  el.textContent = message;
  el.style.color = isError ? "#d32f2f" : "#2e7d32";
}

function clearMessage(elementId) {
  const el = $(elementId);
  if (!el) return;
  el.textContent = "";
}

async function fetchJSON(url, options = {}) {
  const response = await fetch(url, options);

  let data;
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    data = { message: await response.text() };
  }

  if (!response.ok) {
    throw new Error(data.error || data.message || "Ocurrió un error");
  }

  return data;
}

function saveSession(user) {
  localStorage.setItem("studytrack_user", JSON.stringify(user));
}

function loadSession() {
  const raw = localStorage.getItem("studytrack_user");
  return raw ? JSON.parse(raw) : null;
}

function clearSession() {
  localStorage.removeItem("studytrack_user");
}

function formatDate(dateString) {
  if (!dateString) return "Sin fecha";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleString("es-CO", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function formatDateShort(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString("es-CO", {
    day: "numeric",
    month: "short"
  });
}

function getInputDateTimeValue(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

function subjectScheduleLabel(schedule) {
  if (!schedule) return "Sin horario";
  return formatDate(schedule);
}

function getSubjectName(subjectId) {
  const subject = subjects.find((s) => Number(s.idsubject) === Number(subjectId));
  return subject ? subject.name : "Sin materia";
}

function getSubjectColor(subjectId) {
  const subject = subjects.find((s) => Number(s.idsubject) === Number(subjectId));
  return subject?.color || "#4a6cf7";
}

function getTypeName(activity) {
  if (activity.type_name) return activity.type_name;

  const type = activityTypes.find((t) => Number(t.idtype) === Number(activity.type_idtype));
  return type ? type.name : "Sin tipo";
}

function getActivityStatus(activity) {
  const dueDate = new Date(activity.date);
  const now = new Date();

  if (Number.isNaN(dueDate.getTime())) return "Pendiente";
  return dueDate < now ? "Atrasada" : "Pendiente";
}

function closeAllModals() {
  $("subjectModal")?.classList.add("hidden");
  $("activityModal")?.classList.add("hidden");
  clearMessage("subjectMessage");
  clearMessage("activityMessage");
}

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showAuthView(showRegister = false) {
  $("authView")?.classList.remove("hidden");
  $("appView")?.classList.add("hidden");

  if (showRegister) {
    $("loginSection")?.classList.add("hidden");
    $("registerSection")?.classList.remove("hidden");
  } else {
    $("registerSection")?.classList.add("hidden");
    $("loginSection")?.classList.remove("hidden");
  }
}

function showAppView() {
  $("authView")?.classList.add("hidden");
  $("appView")?.classList.remove("hidden");
}

async function handleRegister(event) {
  event.preventDefault();
  clearMessage("registerMessage");

  const name = $("registerName")?.value.trim();
  const email = $("registerEmail")?.value.trim();
  const password = $("registerPassword")?.value.trim();
  const password2 = $("registerPassword2")?.value.trim();

  if (!name || !email || !password || !password2) {
    showMessage("registerMessage", "Completa todos los campos.", true);
    return;
  }

  if (password !== password2) {
    showMessage("registerMessage", "Las contraseñas no coinciden.", true);
    return;
  }

  try {
   const data = await fetchJSON(`${API}/user/register`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({ name, email, password })
});

showMessage(
  "registerMessage",
  renderObjectAsText("Cuenta registrada correctamente", data)
);

    setTimeout(() => {
      showAuthView(false);
      if ($("loginEmail")) $("loginEmail").value = email;
    }, 1000);
  } catch (error) {
    showMessage("registerMessage", error.message, true);
  }
}

async function handleLogin(event) {
  event.preventDefault();
  clearMessage("loginMessage");

  const email = $("loginEmail")?.value.trim();
  const password = $("loginPassword")?.value.trim();

  if (!email || !password) {
    showMessage("loginMessage", "Ingresa correo y contraseña.", true);
    return;
  }

  try {
    const data = await fetchJSON(`${API}/user/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    currentUser = data.user;
    saveSession(currentUser);

    if ($("welcomeTitle")) {
      $("welcomeTitle").textContent = `Hola ${currentUser.name}`;
    }

    showAppView();
    await initializeApp();
  } catch (error) {
    console.error("LOGIN ERROR:", error);
    showMessage("loginMessage", error.message, true);
  }
}

function logout() {
  currentUser = null;
  clearSession();
  $("loginForm")?.reset();
  $("registerForm")?.reset();
  showAuthView(false);
}

// navegacion
function switchView(viewId) {
  document.querySelectorAll(".content-view").forEach((section) => {
    section.classList.add("hidden");
  });

  document.querySelectorAll(".nav-link").forEach((btn) => {
    btn.classList.remove("active");
  });

  $(viewId)?.classList.remove("hidden");

  document.querySelectorAll(".nav-link").forEach((btn) => {
    if (btn.dataset.view === viewId) {
      btn.classList.add("active");
    }
  });
}

//materias
async function loadSubjects() {
  subjects = await fetchJSON(`${API}/subject`);
  renderSubjects();
  fillSubjectSelects();
}

function renderSubjects() {
  const container = $("subjectsList");
  if (!container) return;

  container.innerHTML = "";

  if (!subjects.length) {
    container.innerHTML = `
      <div class="panel empty-state">
        No hay materias registradas.
      </div>
    `;
    return;
  }

  subjects.forEach((subject) => {
    const template = $("subjectCardTemplate").content.cloneNode(true);

    template.querySelector(".subject-color-bar").style.background = subject.color || "#4a6cf7";
    template.querySelector(".subject-card-title").textContent = subject.name;
    template.querySelector(".subject-card-schedule").textContent = subjectScheduleLabel(subject.schedule);

    const editBtn = template.querySelector(".edit-subject-btn");
    if (editBtn) {
      editBtn.addEventListener("click", () => openSubjectModal(subject));
    }

    const deleteBtn = template.querySelector(".delete-subject-btn");
    if (deleteBtn) {
      deleteBtn.addEventListener("click", () => deleteSubject(subject.idsubject));
    }

    container.appendChild(template);
  });
}

function fillSubjectSelects() {
  const activitySubject = $("activitySubject");
  const subjectFilter = $("subjectFilter");

  if (activitySubject) {
    const currentValue = activitySubject.value;
    activitySubject.innerHTML = `<option value="">Selecciona una materia</option>`;

    subjects.forEach((subject) => {
      const option = document.createElement("option");
      option.value = subject.idsubject;
      option.textContent = subject.name;
      activitySubject.appendChild(option);
    });

    activitySubject.value = currentValue;
  }

  if (subjectFilter) {
    const currentValue = subjectFilter.value;
    subjectFilter.innerHTML = `<option value="all">Todas</option>`;

    subjects.forEach((subject) => {
      const option = document.createElement("option");
      option.value = subject.idsubject;
      option.textContent = subject.name;
      subjectFilter.appendChild(option);
    });

    subjectFilter.value = currentValue || "all";
  }
}

function openSubjectModal(subject = null) {
  clearMessage("subjectMessage");
  $("subjectModal")?.classList.remove("hidden");

  if (subject) {
    $("subjectModalTitle").textContent = "Editar materia";
    $("subjectId").value = subject.idsubject;
    $("subjectName").value = subject.name || "";
    $("subjectSchedule").value = getInputDateTimeValue(subject.schedule);

    const radio = document.querySelector(`input[name="subjectColor"][value="${subject.color}"]`);
    if (radio) {
      radio.checked = true;
    }
  } else {
    $("subjectModalTitle").textContent = "Nueva materia";
    $("subjectForm")?.reset();
    $("subjectId").value = "";

    const defaultColor = document.querySelector('input[name="subjectColor"][value="#90e37a"]');
    if (defaultColor) {
      defaultColor.checked = true;
    }
  }
}

async function handleSubjectSubmit(event) {
  event.preventDefault();
  clearMessage("subjectMessage");

  const id = $("subjectId").value.trim();
  const name = $("subjectName").value.trim();
  const schedule = $("subjectSchedule").value;
  const color = document.querySelector('input[name="subjectColor"]:checked')?.value || "#90e37a";

  if (!name) {
    showMessage("subjectMessage", "El nombre de la materia es obligatorio.", true);
    return;
  }

  if (!schedule) {
    showMessage("subjectMessage", "Debes elegir una fecha y hora para el horario.", true);
    return;
  }

  try {
    if (id) {
  const data = await fetchJSON(`${API}/subject/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ name, schedule, color })
  });

  showMessage(
    "subjectMessage",
    renderObjectAsText("Materia actualizada correctamente", data)
  );
} else {
  const data = await fetchJSON(`${API}/subject`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ name, schedule, color })
  });

  showMessage(
    "subjectMessage",
    renderObjectAsText("Materia creada correctamente", data)
  );
}

    await loadSubjects();
    await loadAllActivities();
    updateDashboard();
    renderCalendar();

    setTimeout(() => {
      $("subjectModal")?.classList.add("hidden");
      $("subjectForm")?.reset();
      $("subjectId").value = "";
    }, 1000);
  } catch (error) {
    showMessage("subjectMessage", error.message, true);
  }
}

async function deleteSubject(id) {
  const confirmed = confirm("¿Seguro que quieres eliminar esta materia?");
  if (!confirmed) return;

  try {
    await fetchJSON(`${API}/subject/${id}`, {
      method: "DELETE"
    });

    await loadSubjects();
    await loadAllActivities();
    updateDashboard();
    renderCalendar();
  } catch (error) {
    alert(error.message);
  }
}
//tipos de actividad
async function loadActivityTypes() {
  activityTypes = await fetchJSON(`${API}/activity/types`);
  fillActivityTypes();
}

function fillActivityTypes() {
  const select = $("activityType");
  if (!select) return;

  const currentValue = select.value;
  select.innerHTML = `<option value="">Selecciona un tipo</option>`;

  activityTypes.forEach((type) => {
    const option = document.createElement("option");
    option.value = type.idtype;
    option.textContent = type.name;
    select.appendChild(option);
  });

  select.value = currentValue;
}

// actividades
async function loadAllActivities() {
  const collected = [];

  for (const subject of subjects) {
    try {
      const rows = await fetchJSON(`${API}/activity/subject/${subject.idsubject}`);
      rows.forEach((row) => {
        collected.push({
          ...row,
          subject_name: subject.name,
          subject_color: subject.color
        });
      });
    } catch (error) {
      console.error("Error cargando actividades:", error.message);
    }
  }

  activities = collected.sort((a, b) => new Date(a.date) - new Date(b.date));
  renderActivities();
}

function renderActivities() {
  const tbody = $("activitiesTableBody");
  if (!tbody) return;

  tbody.innerHTML = "";

  let filtered = [...activities];
  const statusFilter = $("activityFilter")?.value || "all";
  const subjectFilter = $("subjectFilter")?.value || "all";

  if (statusFilter !== "all") {
    filtered = filtered.filter((activity) => {
      const status = getActivityStatus(activity).toLowerCase();
      if (statusFilter === "pending") return status === "pendiente";
      if (statusFilter === "late") return status === "atrasada";
      return true;
    });
  }

  if (subjectFilter !== "all") {
    filtered = filtered.filter(
      (activity) => Number(activity.subject_idsubject) === Number(subjectFilter)
    );
  }

  if (!filtered.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding:20px;">
          No hay actividades para mostrar.
        </td>
      </tr>
    `;
    return;
  }

  filtered.forEach((activity) => {
    const template = $("activityRowTemplate").content.cloneNode(true);
    const row = template.querySelector("tr");

    const status = getActivityStatus(activity);
    template.querySelector(".activity-status").textContent = status;
    template.querySelector(".activity-name").textContent = activity.activitycol;
    template.querySelector(".activity-subject").textContent = activity.subject_name || getSubjectName(activity.subject_idsubject);
    template.querySelector(".activity-date").textContent = formatDate(activity.date);
    template.querySelector(".activity-type").textContent = getTypeName(activity);
    template.querySelector(".activity-percent").textContent = `${activity.percent ?? 0}%`;

    if (status === "Atrasada") {
      row.classList.add("late-row");
    }

    const completeBtn = template.querySelector(".complete-activity-btn");

    const editBtn = template.querySelector(".edit-activity-btn");
    if (editBtn) {
      editBtn.addEventListener("click", () => openActivityModal(activity));
    }

    const deleteBtn = template.querySelector(".delete-activity-btn");
    if (deleteBtn) {
      deleteBtn.addEventListener("click", () => deleteActivity(activity.idactivity));
    }

    tbody.appendChild(template);
  });
}

function openActivityModal(activity = null) {
  clearMessage("activityMessage");
  $("activityModal")?.classList.remove("hidden");

  if (activity) {
    $("activityModalTitle").textContent = "Editar actividad";
    $("activityId").value = activity.idactivity;
    $("activityName").value = activity.activitycol || "";
    $("activitySubject").value = activity.subject_idsubject || "";
    $("activityType").value = activity.type_idtype || "";
    $("activityDate").value = getInputDateTimeValue(activity.date);
    $("activityPercent").value = activity.percent ?? "";
  } else {
    $("activityModalTitle").textContent = "Nueva actividad";
    $("activityForm")?.reset();
    $("activityId").value = "";
  }
}

async function handleActivitySubmit(event) {
  event.preventDefault();
  clearMessage("activityMessage");

  const id = $("activityId").value.trim();
  const activitycol = $("activityName").value.trim();
  const subject_idsubject = $("activitySubject").value;
  const type_idtype = $("activityType").value;
  const date = $("activityDate").value;
  const percent = $("activityPercent").value ? Number($("activityPercent").value) : 0;

  if (!activitycol || !subject_idsubject || !type_idtype || !date) {
    showMessage("activityMessage", "Completa todos los campos obligatorios.", true);
    return;
  }

  try {
    if (id) {
  const data = await fetchJSON(`${API}/activity/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      activitycol,
      subject_idsubject,
      type_idtype,
      date,
      percent
    })
  });

  showMessage(
    "activityMessage",
    renderObjectAsText("Actividad actualizada correctamente", data)
  );
} else {
  const data = await fetchJSON(`${API}/activity`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      activitycol,
      subject_idsubject,
      type_idtype,
      date,
      percent
    })
  });

  showMessage(
    "activityMessage",
    renderObjectAsText("Actividad creada correctamente", data)
  );
}

    await loadAllActivities();
    updateDashboard();
    renderCalendar();

    setTimeout(() => {
      $("activityModal")?.classList.add("hidden");
      $("activityForm")?.reset();
      $("activityId").value = "";
    }, 1000);
  } catch (error) {
    showMessage("activityMessage", error.message, true);
  }
}

async function deleteActivity(id) {
  const confirmed = confirm("¿Seguro que quieres eliminar esta actividad?");
  if (!confirmed) return;

  try {
    await fetchJSON(`${API}/activity/${id}`, {
      method: "DELETE"
    });

    await loadAllActivities();
    updateDashboard();
    renderCalendar();
  } catch (error) {
    alert(error.message);
  }
}

// dashboard
function updateDashboard() {
  if ($("totalSubjects")) $("totalSubjects").textContent = subjects.length;

  const pending = activities.filter((a) => getActivityStatus(a) === "Pendiente").length;
  const late = activities.filter((a) => getActivityStatus(a) === "Atrasada").length;

  if ($("totalPending")) $("totalPending").textContent = pending;
  if ($("totalLate")) $("totalLate").textContent = late;
  if ($("totalDone")) $("totalDone").textContent = "N/A";

  renderLateActivities();
  renderUpcomingActivities();
  renderMonthSummary();
}

function renderLateActivities() {
  const container = $("lateActivitiesList");
  if (!container) return;

  const lateActivities = activities.filter((a) => getActivityStatus(a) === "Atrasada");

  if (!lateActivities.length) {
    container.innerHTML = "No hay actividades atrasadas.";
    container.classList.add("empty-state");
    return;
  }

  container.classList.remove("empty-state");
  container.innerHTML = lateActivities
    .slice(0, 5)
    .map((activity) => {
      return `
        <div class="mini-item danger-item">
          <strong>${escapeHtml(activity.activitycol)}</strong>
          <span>${escapeHtml(getSubjectName(activity.subject_idsubject))} · ${escapeHtml(formatDateShort(activity.date))}</span>
        </div>
      `;
    })
    .join("");
}

function renderUpcomingActivities() {
  const container = $("upcomingActivitiesList");
  if (!container) return;

  const upcoming = activities
    .filter((a) => getActivityStatus(a) === "Pendiente")
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 5);

  if (!upcoming.length) {
    container.innerHTML = "No hay entregas próximas.";
    container.classList.add("empty-state");
    return;
  }

  container.classList.remove("empty-state");
  container.innerHTML = upcoming
    .map((activity) => {
      return `
        <div class="mini-item">
          <strong>${escapeHtml(activity.activitycol)}</strong>
          <span>${escapeHtml(getSubjectName(activity.subject_idsubject))} · ${escapeHtml(formatDateShort(activity.date))}</span>
        </div>
      `;
    })
    .join("");
}

function renderMonthSummary() {
  const currentMonthText = $("currentMonthText");
  const monthPendingText = $("monthPendingText");

  if (!currentMonthText || !monthPendingText) return;

  const now = new Date();
  const monthLabel = now.toLocaleString("es-CO", {
    month: "long",
    year: "numeric"
  });

  currentMonthText.textContent = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);

  const monthPending = activities.filter((activity) => {
    const date = new Date(activity.date);
    return (
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear() &&
      getActivityStatus(activity) === "Pendiente"
    );
  });

  monthPendingText.textContent = `Tienes ${monthPending.length} actividades pendientes para este mes.`;
}

// ============================
// CALENDAR
// ============================
function renderCalendar() {
  const grid = $("calendarGrid");
  const title = $("calendarMonthTitle");

  if (!grid || !title) return;

  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();

  title.textContent = calendarDate.toLocaleString("es-CO", {
    month: "long",
    year: "numeric"
  });

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startDay = firstDay.getDay();
  const totalDays = lastDay.getDate();

  grid.innerHTML = "";

  for (let i = 0; i < startDay; i++) {
    const empty = document.createElement("div");
    empty.className = "calendar-cell empty";
    grid.appendChild(empty);
  }

  for (let day = 1; day <= totalDays; day++) {
    const cellDate = new Date(year, month, day);

    const cell = document.createElement("div");
    cell.className = "calendar-cell";

    const number = document.createElement("div");
    number.className = "calendar-day-number";
    number.textContent = day;

    const items = document.createElement("div");
    items.className = "calendar-items";

    const dayActivities = activities.filter((activity) => {
      const date = new Date(activity.date);
      return (
        date.getDate() === cellDate.getDate() &&
        date.getMonth() === cellDate.getMonth() &&
        date.getFullYear() === cellDate.getFullYear()
      );
    });

    dayActivities.forEach((activity) => {
      const pill = document.createElement("div");
      pill.className = "calendar-pill";
      pill.style.background = getSubjectColor(activity.subject_idsubject);
      pill.textContent = activity.activitycol;
      pill.title = `${activity.activitycol} - ${getSubjectName(activity.subject_idsubject)}`;
      items.appendChild(pill);
    });

    cell.appendChild(number);
    cell.appendChild(items);
    grid.appendChild(cell);
  }
}
function renderObjectAsText(title, data) {
  let text = title;

  if (data && typeof data === "object") {
    Object.entries(data).forEach(([key, value]) => {
      if (value && typeof value === "object" && !Array.isArray(value)) {
        Object.entries(value).forEach(([subKey, subValue]) => {
          text += `\n${subKey}: ${subValue}`;
        });
      } else {
        text += `\n${key}: ${value}`;
      }
    });
  }

  return text;
}

function showMessage(elementId, message, isError = false) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = message;
  el.style.color = isError ? "#d32f2f" : "#2e7d32";
  el.style.whiteSpace = "pre-line";
}
// ============================
// APP INIT
// ============================
async function initializeApp() {
  await loadSubjects();
  await loadActivityTypes();
  await loadAllActivities();
  updateDashboard();
  renderCalendar();
  switchView("dashboardView");
}

function bindEvents() {
  $("goRegisterBtn")?.addEventListener("click", () => showAuthView(true));
  $("goLoginBtn")?.addEventListener("click", () => showAuthView(false));

  $("registerForm")?.addEventListener("submit", handleRegister);
  $("loginForm")?.addEventListener("submit", handleLogin);
  $("logoutBtn")?.addEventListener("click", logout);

  document.querySelectorAll(".nav-link").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  document.querySelectorAll("[data-view-btn]").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.viewBtn));
  });

  $("openSubjectModalBtn")?.addEventListener("click", () => openSubjectModal());
  $("cancelSubjectModalBtn")?.addEventListener("click", closeAllModals);
  $("subjectForm")?.addEventListener("submit", handleSubjectSubmit);

  $("openActivityModalBtn")?.addEventListener("click", () => openActivityModal());
  $("cancelActivityModalBtn")?.addEventListener("click", closeAllModals);
  $("activityForm")?.addEventListener("submit", handleActivitySubmit);

  $("activityFilter")?.addEventListener("change", renderActivities);
  $("subjectFilter")?.addEventListener("change", renderActivities);

  $("prevMonthBtn")?.addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() - 1);
    renderCalendar();
  });

  $("nextMonthBtn")?.addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() + 1);
    renderCalendar();
  });

  $("subjectModal")?.addEventListener("click", (e) => {
    if (e.target.id === "subjectModal") closeAllModals();
  });

  $("activityModal")?.addEventListener("click", (e) => {
    if (e.target.id === "activityModal") closeAllModals();
  });
}

async function init() {
  bindEvents();

  const savedUser = loadSession();
  if (savedUser) {
    currentUser = savedUser;

    if ($("welcomeTitle")) {
      $("welcomeTitle").textContent = `Hola ${currentUser.name}`;
    }

    showAppView();

    try {
      await initializeApp();
    } catch (error) {
      console.error(error);
      alert("No se pudo cargar la información inicial.");
    }
  } else {
    showAuthView(false);
  }
}

document.addEventListener("DOMContentLoaded", init);