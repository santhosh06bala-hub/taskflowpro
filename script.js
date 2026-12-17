
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const categoryInput = document.getElementById("category");
const priorityInput = document.getElementById("priority");
const dueDateInput = document.getElementById("dueDate");

const taskList = document.getElementById("taskList");
const upcomingList = document.getElementById("upcomingList");
const emptyMessage = document.getElementById("emptyMessage");

const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const addButton = document.getElementById("addButton");

let tasks = JSON.parse(localStorage.getItem("taskflowTasks")) || [];
let currentFilter = "all";
let editingId = null;

const priorityOrder = {
    High: 1,
    Medium: 2,
    Low: 3
};

// SAVE DATA
function saveTasks() {
    localStorage.setItem("taskflowTasks", JSON.stringify(tasks));
}

// GET TODAY'S DATE
function getToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// CREATE OR UPDATE TASK
taskForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const title = taskInput.value.trim();

    if (!title) return;

    if (editingId !== null) {
        tasks = tasks.map(task => {
            if (task.id === editingId) {
                return {
                    ...task,
                    title: title,
                    category: categoryInput.value,
                    priority: priorityInput.value,
                    dueDate: dueDateInput.value
                };
            }
            return task;
        });

        editingId = null;
        addButton.textContent = "+ Create Task";

    } else {
        const newTask = {
            id: Date.now(),
            title: title,
            category: categoryInput.value,
            priority: priorityInput.value,
            dueDate: dueDateInput.value,
            completed: false,
            createdAt: Date.now()
        };

        tasks.push(newTask);
    }

    saveTasks();
    taskForm.reset();
    priorityInput.value = "Medium";
    renderTasks();
});

// FILTER TASKS
function getFilteredTasks() {
    let result = [...tasks];

    if (currentFilter === "active") {
        result = result.filter(task => !task.completed);
    }

    if (currentFilter === "completed") {
        result = result.filter(task => task.completed);
    }

    if (currentFilter === "upcoming") {
        result = result.filter(task =>
            !task.completed &&
            task.dueDate &&
            task.dueDate >= getToday()
        );
    }

    const search = searchInput.value.toLowerCase().trim();

    result = result.filter(task =>
        task.title.toLowerCase().includes(search) ||
        task.category.toLowerCase().includes(search) ||
        task.priority.toLowerCase().includes(search)
    );

    const sort = sortSelect.value;

    if (sort === "newest") {
        result.sort((a, b) => b.createdAt - a.createdAt);
    }

    if (sort === "oldest") {
        result.sort((a, b) => a.createdAt - b.createdAt);
    }

    if (sort === "priority") {
        result.sort((a, b) =>
            priorityOrder[a.priority] - priorityOrder[b.priority]
        );
    }

    if (sort === "date") {
        result.sort((a, b) =>
            (a.dueDate || "9999-12-31").localeCompare(
                b.dueDate || "9999-12-31"
            )
        );
    }

    return result;
}

// DISPLAY TASKS
function renderTasks() {
    taskList.innerHTML = "";

    const filteredTasks = getFilteredTasks();

    emptyMessage.style.display =
        filteredTasks.length === 0 ? "block" : "none";

    filteredTasks.forEach(task => {
        const card = document.createElement("div");

        card.className = "task-card";

        if (task.completed) {
            card.classList.add("done");
        }

        const info = document.createElement("div");
        info.className = "task-info";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "task-check";
        checkbox.checked = task.completed;
        checkbox.setAttribute("aria-label", "Complete task");

        checkbox.addEventListener("change", () => {
            toggleTask(task.id);
        });

        const details = document.createElement("div");
        details.className = "task-details";

        const title = document.createElement("h3");
        title.textContent = task.title;

        const metadata = document.createElement("p");

        const priority = document.createElement("span");
        priority.className = `priority ${task.priority}`;
        priority.textContent = task.priority;

        const category = document.createElement("span");
        category.className = "category";
        category.textContent = task.category;

        metadata.append(priority, category);

        if (task.dueDate) {
            const deadline = document.createElement("span");
            deadline.className = "deadline";
            deadline.textContent = "Due: " + task.dueDate;

            if (task.dueDate < getToday() && !task.completed) {
                deadline.classList.add("overdue");
                deadline.textContent += " (Overdue)";
            }

            metadata.appendChild(deadline);
        }

        details.append(title, metadata);
        info.append(checkbox, details);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => {
            editTask(task.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete";

        deleteButton.addEventListener("click", () => {
            deleteTask(task.id);
        });

        actions.append(editButton, deleteButton);
        card.append(info, actions);

        taskList.appendChild(card);
    });

    updateDashboard();
    renderUpcoming();
}

// COMPLETE TASK
function toggleTask(id) {
    tasks = tasks.map(task => {
        if (task.id === id) {
            return {
                ...task,
                completed: !task.completed
            };
        }

        return task;
    });

    saveTasks();
    renderTasks();
}

// EDIT TASK
function editTask(id) {
    const task = tasks.find(task => task.id === id);

    if (!task) return;

    taskInput.value = task.title;
    categoryInput.value = task.category;
    priorityInput.value = task.priority;
    dueDateInput.value = task.dueDate || "";

    editingId = id;
    addButton.textContent = "Update Task";

    taskInput.focus();
    taskForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

// DELETE TASK
function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    tasks = tasks.filter(task => task.id !== id);

    if (editingId === id) {
        editingId = null;
        taskForm.reset();
        addButton.textContent = "+ Create Task";
    }

    saveTasks();
    renderTasks();
}

// DASHBOARD ANALYTICS
function updateDashboard() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const active = total - completed;

    const overdue = tasks.filter(task =>
        !task.completed &&
        task.dueDate &&
        task.dueDate < getToday()
    ).length;

    const progress = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("totalCount").textContent = total;
    document.getElementById("activeCount").textContent = active;
    document.getElementById("completedCount").textContent = completed;
    document.getElementById("overdueCount").textContent = overdue;

    document.getElementById("progressText").textContent =
        progress + "%";

    document.getElementById("progressBar").style.width =
        progress + "%";
}

// UPCOMING DEADLINES
function renderUpcoming() {
    upcomingList.innerHTML = "";

    const upcoming = tasks
        .filter(task =>
            !task.completed &&
            task.dueDate &&
            task.dueDate >= getToday()
        )
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 5);

    if (upcoming.length === 0) {
        const message = document.createElement("p");
        message.textContent = "No upcoming deadlines. You're all caught up!";
        message.style.color = "var(--muted)";
        message.style.fontSize = "12px";
        message.style.marginTop = "18px";

        upcomingList.appendChild(message);
        return;
    }

    upcoming.forEach(task => {
        const item = document.createElement("div");
        item.className = "upcoming-item";

        const name = document.createElement("strong");
        name.textContent = task.title;

        const date = document.createElement("span");
        date.textContent = task.dueDate;

        item.append(name, date);
        upcomingList.appendChild(item);
    });
}

// FILTER BUTTONS
function setFilter(filter) {
    currentFilter = filter;

    document.querySelectorAll(".filter").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.filter === filter
        );
    });

    document.querySelectorAll(".nav-link").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.filter === filter
        );
    });

    renderTasks();
}

document.querySelectorAll(".filter, .nav-link").forEach(button => {
    button.addEventListener("click", () => {
        setFilter(button.dataset.filter);
    });
});

// SEARCH
searchInput.addEventListener("input", renderTasks);

// SORT
sortSelect.addEventListener("change", renderTasks);

// DARK AND LIGHT MODE
const themeButton = document.getElementById("themeButton");

if (localStorage.getItem("taskflowTheme") === "light") {
    document.body.classList.add("light");
    themeButton.textContent = "☾ Dark Mode";
}

themeButton.addEventListener("click", () => {
    document.body.classList.toggle("light");

    const isLight = document.body.classList.contains("light");

    themeButton.textContent = isLight
        ? "☾ Dark Mode"
        : "☀ Light Mode";

    localStorage.setItem(
        "taskflowTheme",
        isLight ? "light" : "dark"
    );
});

// INITIAL LOAD
renderTasks();
