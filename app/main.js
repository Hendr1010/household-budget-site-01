// main.js — routing and wiring for the Marlowe Ledger.
// Hash routes: #/ dashboard, #/transactions, #/budgets, #/goals, #/reports.
// Added transactions, budget edits and goal contributions are kept in
// localStorage, so the site remembers them between visits.

import { MONTHS, HISTORY, GOALS, BILLS, CATEGORIES } from "./data.js";
import { drawDonut, drawBars, drawTrend } from "./charts.js";
import {
  money, money0, categoryOf, summarize,
  renderDashboard, renderTransactions, renderBudgets, renderGoals, renderReports,
} from "./views.js";

const store = {
  load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },
  save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
  },
};

const state = {
  monthId: "2026-11",
  filter: { cat: "", q: "" },
  added: store.load("marlowe-added-v1", {}),
  budgetOverrides: store.load("marlowe-budgets-v1", {}),
  goalExtra: store.load("marlowe-goals-v1", {}),
};

function currentMonth() {
  const base = MONTHS.find((m) => m.id === state.monthId) || MONTHS[0];
  const overrides = state.budgetOverrides[base.id] || {};
  return { ...base, budgets: { ...base.budgets, ...overrides } };
}

function extraTx(monthId) {
  return state.added[monthId] || [];
}

function goalsNow() {
  return GOALS.map((g) => ({ ...g, saved: g.saved + (state.goalExtra[g.id] || 0) }));
}

function route() {
  const hash = (location.hash || "#/").replace(/^#\/?/, "");
  return ["", "transactions", "budgets", "goals", "reports"].includes(hash) ? hash || "" : "";
}

function setActiveNav(view) {
  document.querySelectorAll("nav a").forEach((a) => {
    a.classList.toggle("active", a.getAttribute("href") === "#/" + view);
  });
}

function render() {
  const view = route();
  const month = currentMonth();
  const app = document.getElementById("app");
  const extra = extraTx(month.id);
  if (view === "transactions") {
    app.innerHTML = renderTransactions(month, extra, state.filter);
    wireTransactions(month);
  } else if (view === "budgets") {
    app.innerHTML = renderBudgets(month, extra);
    wireBudgets(month);
  } else if (view === "goals") {
    app.innerHTML = renderGoals(month, extra, goalsNow());
    wireGoals();
  } else if (view === "reports") {
    app.innerHTML = renderReports(month, extra, HISTORY);
    drawTrend(document.getElementById("trend"), HISTORY.map((h) => ({
      label: h.month.split(" ")[0], spent: h.spent, saved: h.saved,
    })));
    const s = summarize(month, extra);
    drawBars(document.getElementById("catbars"), CATEGORIES.filter((c) => c.id !== "savings")
      .map((c) => ({ label: c.label, value: s.spentByCat[c.id] || 0, color: c.color }))
      .sort((a, b) => b.value - a.value));
  } else {
    app.innerHTML = renderDashboard(month, extra);
    const s = summarize(month, extra);
    drawDonut(document.getElementById("donut"), CATEGORIES.filter((c) => c.id !== "savings" && s.spentByCat[c.id] > 0)
      .map((c) => ({ label: c.label, value: s.spentByCat[c.id], color: c.color }))
      .sort((a, b) => b.value - a.value));
    const sel = document.getElementById("month-switch");
    if (sel) sel.addEventListener("change", () => { state.monthId = sel.value; render(); });
  }
  setActiveNav(view);
  document.getElementById("bills").innerHTML = BILLS.map((b) => `<li><span>${b.due} — ${b.desc}</span><strong>${money(b.amount)}</strong><em>${b.status}</em></li>`).join("");
  window.scrollTo(0, 0);
}

function refreshTxTable(month) {
  const s = summarize(month, extraTx(month.id));
  const q = (state.filter.q || "").toLowerCase();
  const list = [...s.tx]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .filter((t) => (!state.filter.cat || t.category === state.filter.cat) && (!q || t.desc.toLowerCase().includes(q)));
  const tbody = document.querySelector(".tx-table tbody");
  if (tbody) {
    tbody.innerHTML = list.map((t) => `<tr><td>${t.date}</td><td>${t.desc}</td><td><span class="chip" style="background:${categoryOf(t.category).color}">${categoryOf(t.category).label}</span></td><td class="num">${money(t.amount)}</td></tr>`).join("")
      || `<tr><td colspan="4">No transactions match.</td></tr>`;
  }
  const lede = document.querySelector(".hero .lede");
  if (lede) lede.textContent = `${list.length} of ${s.count} transactions in ${month.label} · ${money0(s.spent)} spent, ${money0(s.saved)} saved.`;
}

function wireTransactions(month) {
  const form = document.getElementById("add-form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const date = document.getElementById("f-date").value;
    const desc = document.getElementById("f-desc").value.trim();
    const cat = document.getElementById("f-cat").value;
    const amount = Number(document.getElementById("f-amount").value);
    const msg = document.getElementById("add-msg");
    if (!date || !desc || !(amount > 0)) {
      msg.textContent = "Fill in a date, a description and an amount over $0.";
      return;
    }
    const tx = { date, desc, category: cat, amount: Math.round(amount * 100) / 100 };
    state.added[month.id] = [...(state.added[month.id] || []), tx];
    store.save("marlowe-added-v1", state.added);
    msg.textContent = `Added ${desc} — ${money(tx.amount)} to ${categoryOf(cat).label}. Totals updated.`;
    form.reset();
    document.getElementById("f-date").value = "2026-11-27";
    render();
  });
  document.getElementById("filter-cat").addEventListener("change", (e) => {
    state.filter.cat = e.target.value;
    refreshTxTable(month);
  });
  document.getElementById("filter-q").addEventListener("input", (e) => {
    state.filter.q = e.target.value;
    refreshTxTable(month);
  });
}

function wireBudgets(month) {
  document.querySelectorAll(".budget-input").forEach((input) => {
    input.addEventListener("change", () => {
      const value = Math.max(0, Number(input.value) || 0);
      const cat = input.dataset.cat;
      state.budgetOverrides[month.id] = { ...(state.budgetOverrides[month.id] || {}), [cat]: value };
      store.save("marlowe-budgets-v1", state.budgetOverrides);
      render();
    });
  });
}

function wireGoals() {
  document.querySelectorAll("[data-goal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.goal;
      const amount = Number(btn.dataset.amount);
      state.goalExtra[id] = (state.goalExtra[id] || 0) + amount;
      store.save("marlowe-goals-v1", state.goalExtra);
      render();
    });
  });
}

window.addEventListener("hashchange", render);
render();
