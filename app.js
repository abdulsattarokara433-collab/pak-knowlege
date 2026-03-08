// Global Variables aur Utilities
const storeKey = "schoolAppDataV3";
const el = (s) => document.querySelector(s);
const els = (s) => Array.from(document.querySelectorAll(s));
const nowISO = () => new Date().toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 10);

// 1. App Startup par Data Load karna
let data = load();

function load() {
    const raw = localStorage.getItem(storeKey);
    let d = { students: [], attendance: {}, tests: [], scores: {}, diary: {}, diaryNotes: {} };
    if (raw) {
        try {
            d = { ...d, ...JSON.parse(raw) };
        } catch (e) {
            console.error("Data load failed:", e);
        }
    }
    // Note: Yahan se data delete karne wala function (pruneData) nikal diya gaya hai.
    return d;
}

// 2. Data Save karne ka function
function save() {
    localStorage.setItem(storeKey, JSON.stringify(data));
    updateDashboard();
}

// 3. UI update aur Event Listeners
function renderAll() {
    renderStudents();
    renderAttendance();
    renderTests();
    renderReports();
    renderDiary();
    updateDashboard();
}

// App khulne par sab kuch render karein
window.addEventListener("DOMContentLoaded", () => {
    renderAll();
    el("#att-date").value = nowISO();
    el("#t-date").value = nowISO();
    el("#diary-date").value = nowISO();
    el("#rep-date").value = nowISO();
});

// --- STUDENTS MANAGEMENT ---
function upsertStudent(st) {
    const i = data.students.findIndex(x => x.id === st.id);
    if (i >= 0) {
        data.students[i] = st;
    } else {
        data.students.push(st);
    }
    save();
    renderAll();
}

function removeStudent(id) {
    if (confirm("Kya aap waqai is student ko delete karna chahte hain?")) {
        data.students = data.students.filter(s => s.id !== id);
        save();
        renderAll();
    }
}

function renderStudents() {
    const list = el("#students-list");
    if(!list) return;
    list.innerHTML = "";
    if (!data.students.length) {
        list.innerHTML = '<div style="padding:20px;text-align:center;color:#666">Koi record nahi mila.</div>';
        return;
    }
    data.students.forEach(s => {
        const r = document.createElement("div");
        r.className = "table-row";
        r.innerHTML = `<div>${s.roll}</div><div style="font-weight:700">${s.name}</div><div>${s.className || "-"}</div><div>${s.parent || "-"}</div><div style="display:flex;gap:5px"><button class="btn" style="padding:5px 10px;font-size:10px" data-edit="${s.id}">EDIT</button><button class="btn danger" style="padding:5px 10px;font-size:10px" data-del="${s.id}">X</button></div>`;
        list.append(r);
    });
    list.querySelectorAll("[data-del]").forEach(b => b.addEventListener("click", () => removeStudent(b.dataset.del)));
    list.querySelectorAll("[data-edit]").forEach(b => b.addEventListener("click", () => editStudent(b.dataset.edit)));
}

function editStudent(id) {
    const s = data.students.find(x => x.id === id);
    if (!s) return;
    el("#st-id").value = s.id;
    el("#st-name").value = s.name;
    el("#st-roll").value = s.roll;
    el("#st-class").value = s.className;
    el("#st-parent").value = s.parent;
    el("#st-phone").value = s.phone;
    el("#st-phone2").value = s.phone2 || "";
    el("#st-email").value = s.email;
    document.querySelector('[data-view=students]').click();
    el("#st-name").focus();
}

el("#student-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const st = {
        id: el("#st-id").value || uid(),
        name: el("#st-name").value,
        roll: el("#st-roll").value,
        className: el("#st-class").value,
        parent: el("#st-parent").value,
        phone: el("#st-phone").value,
        phone2: el("#st-phone2").value,
        email: el("#st-email").value
    };
    upsertStudent(st);
    e.target.reset();
    el("#st-id").value = "";
    toast("Data Save Ho Gaya!");
});

// --- ATTENDANCE ---
function renderAttendance() {
    const date = el("#att-date").value;
    const list = el("#attendance-list");
    if(!list) return;
    list.innerHTML = "";
    const day = data.attendance[date] || {};
    data.students.forEach(s => {
        const p = day[s.id];
        const r = document.createElement("div");
        r.className = "table-row";
        r.innerHTML = `<div>${s.roll}</div><div>${s.name}</div><div><span class="status-badge ${p ? "present" : "absent"}">${p ? "PRESENT" : "ABSENT"}</span></div><div><button class="btn ${p ? "danger" : "primary"}" style="padding:5px 10px;font-size:10px" data-st="${s.id}">${p ? "ABSENT" : "PRESENT"}</button></div>`;
        list.append(r);
    });
    list.querySelectorAll("[data-st]").forEach(b => {
        b.addEventListener("click", () => {
            data.attendance[date] = data.attendance[date] || {};
            data.attendance[date][b.dataset.st] = !day[b.dataset.st];
            save();
            renderAttendance();
        });
    });
}

el("#att-date").addEventListener("change", renderAttendance);

el("#att-mark-all").addEventListener("click", () => {
    const d = el("#att-date").value;
    data.attendance[d] = data.attendance[d] || {};
    data.students.forEach(s => data.attendance[d][s.id] = true);
    save();
    renderAttendance();
    toast("Sab ko Present mark kar diya!");
});

// --- TESTS & SCORES ---
function renderTests() {
    const list = el("#tests-list");
    if(!list) return;
    list.innerHTML = "";
    data.tests.forEach(t => {
        const r = document.createElement("div");
        r.className = "table-row";
        r.innerHTML = `<div>${t.date}</div><div>${t.name}<br><small>${t.subject}</small></div><div>${t.max}</div><div><button class="btn" data-op="${t.id}">SCORES</button></div>`;
        list.append(r);
    });
    list.querySelectorAll("[data-op]").forEach(b => b.addEventListener("click", () => openScores(b.dataset.op)));
}

el("#test-form").addEventListener("submit", (e) => {
    e.preventDefault();
    data.tests.push({
        id: uid(),
        name: el("#t-name").value,
        subject: el("#t-subject").value,
        date: el("#t-date").value,
        max: el("#t-max").value
    });
    save();
    renderTests();
    e.target.reset();
    el("#t-date").value = nowISO();
    toast("Test Add Ho Gaya!");
});

function openScores(tid) {
    const t = data.tests.find(x => x.id === tid);
    const box = el("#scores-box");
    box.style.display = "block";
    box.innerHTML = `<h3>${t.name} Scores</h3><div id="score-rows"></div>`;
    const w = box.querySelector("#score-rows");
    data.students.forEach(s => {
        const sc = data.scores[tid]?.[s.id] ?? "";
        const r = document.createElement("div");
        r.className = "table-row";
        r.innerHTML = `<div>${s.name}</div><input type="number" value="${sc}" data-s="${s.id}" style="width:60px"><button class="btn primary" data-sv="${s.id}">✓</button>`;
        w.append(r);
    });
    box.querySelectorAll("[data-sv]").forEach(b => b.addEventListener("click", () => {
        const v = box.querySelector(`[data-s="${b.dataset.sv}"]`).value;
        data.scores[tid] = data.scores[tid] || {};
        data.scores[tid][b.dataset.sv] = v;
        save();
        toast("Score Saved!");
    }));
}

// --- DIARY & REPORTS ---
function renderDiary() {
    const date = el("#diary-date").value;
    el("#diary-general").value = data.diary[date] || "";
    const list = el("#diary-list");
    if(!list) return;
    list.innerHTML = "";
    const nMap = data.diaryNotes[date] || {};
    data.students.forEach(s => {
        const r = document.createElement("div");
        r.className = "table-row";
        r.innerHTML = `<div>${s.name}</div><input class="diary-note" data-id="${s.id}" value="${nMap[s.id] || ""}" placeholder="Note...">`;
        list.append(r);
    });
}

el("#diary-date").addEventListener("change", renderDiary);

el("#diary-save").addEventListener("click", () => {
    const d = el("#diary-date").value;
    data.diary[d] = el("#diary-general").value;
    data.diaryNotes[d] = {};
    els(".diary-note").forEach(i => {
        if (i.value.trim()) data.diaryNotes[d][i.dataset.id] = i.value.trim();
    });
    save();
    toast("Diary Save Ho Gayi!");
});

function renderReports() {
    const list = el("#reports-list");
    const date = el("#rep-date").value;
    if(!list) return;
    list.innerHTML = "";
    data.students.forEach(s => {
        const r = document.createElement("div");
        r.className = "table-row";
        r.innerHTML = `<div>${s.name}</div><div>${s.parent}</div><button class="btn primary" onclick="sendWA('${s.id}', '${date}')">SEND</button>`;
        list.append(r);
    });
}

el("#rep-date").addEventListener("change", renderReports);

function sendWA(sid, date) {
    const s = data.students.find(x => x.id === sid);
    const att = (data.attendance[date] || {})[sid] ? "Present" : "Absent";
    const msg = `*School Report*\nStudent: ${s.name}\nDate: ${date}\nAttendance: ${att}`;
    const url = `https://wa.me/${s.phone}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
}

// --- NAVIGATION & UI ---
els(".nav-btn").forEach(b => b.addEventListener("click", () => {
    els(".nav-btn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    els(".view-section").forEach(v => v.style.display = "none");
    el("#view-" + b.dataset.view).style.display = "block";
}));

function toast(m) {
    const t = el("#toast");
    if(t) {
        t.textContent = m;
        t.classList.add("show");
        setTimeout(() => t.classList.remove("show"), 3000);
    } else { alert(m); }
}

function updateDashboard() {
    if (el("#total-students")) el("#total-students").textContent = data.students.length;
}