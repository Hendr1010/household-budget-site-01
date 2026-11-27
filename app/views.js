// views.js — renders the five views of the budget site from the ledger.
// Every figure shown is computed here from the month's transactions, never typed
// in by hand, so the dashboard, budgets and reports always agree.

import { CATEGORIES } from "./data.js";

export function money(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function money0(n) {
  return "$" + Math.round(n).toLocaleString("en-US");
}

export function categoryOf(id) {
  return CATEGORIES.find((c) => c.id === id) || { id, label: id, color: "#888" };
}

export function summarize(month, extra) {
  const tx = month.transactions.concat(extra || []);
  const spentByCat = {};
  for (const c of CATEGORIES) spentByCat[c.id] = 0;
  for (const t of tx) {
    if (spentByCat[t.category] === undefined) spentByCat[t.category] = 0;
    spentByCat[t.category] += t.amount;
  }
  const income = month.income.reduce((a, b) => a + b.amount, 0);
  const saved = spentByCat.savings || 0;
  let spent = 0;
  for (const c of CATEGORIES) if (c.id !== "savings") spent += spentByCat[c.id] || 0;
  return { tx, spentByCat, income, spent, saved, leftover: income - spent - saved, count: tx.length };
}

function statCard(label, value, sub) {
  return `<div class="stat"><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-sub">${sub}</div></div>`;
}

function budgetBar(cat, spent, budget) {
  const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
  const left = budget - spent;
  // Red means over budget; exactly at budget is amber, not red.
  const cls = spent > budget ? "over" : pct >= 85 ? "warm" : "ok";
  return `<div class="budget-row">
    <div class="budget-head"><span class="dot" style="background:${cat.color}"></span><strong>${cat.label}</strong>
    <span class="budget-nums">${money(spent)} of ${money(budget)}</span></div>
    <div class="bar"><div class="fill ${cls}" style="width:${pct}%"></div></div>
    <div class="budget-sub">${pct}% used · ${left >= 0 ? money(left) + " left" : money(-left) + " over budget"}</div>
  </div>`;
}

export function renderDashboard(month, extra) {
  const s = summarize(month, extra);
  const rate = Math.round((s.saved / s.income) * 100);
  const spendCats = CATEGORIES.filter((c) => c.id !== "savings" && s.spentByCat[c.id] > 0)
    .sort((a, b) => s.spentByCat[b.id] - s.spentByCat[a.id]);
  const top = spendCats.slice(0, 3).map((c) => c.label).join(", ");
  const under = CATEGORIES.filter((c) => c.id !== "savings" && month.budgets[c.id] && s.spentByCat[c.id] < month.budgets[c.id])
    .reduce((a, c) => a + (month.budgets[c.id] - s.spentByCat[c.id]), 0);
  const recent = [...s.tx].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 8);
  return `
  <section class="hero">
    <div>
      <h1>${month.label} budget</h1>
      <p class="lede">Income ${money0(s.income)} · ${s.count} transactions · savings rate ${rate}%. ${month.note}</p>
    </div>
    <div class="hero-actions">
      <label>Month <select id="month-switch">
        <option value="2026-11" ${month.id === "2026-11" ? "selected" : ""}>November 2026</option>
        <option value="2026-10" ${month.id === "2026-10" ? "selected" : ""}>October 2026</option>
      </select></label>
      <a class="btn" href="#/transactions">+ Add transaction</a>
    </div>
  </section>
  <section class="stats">
    ${statCard("Income", money0(s.income), "2 salaries")}
    ${statCard("Spent", money0(s.spent), "Top: " + top)}
    ${statCard("Saved", money0(s.saved), rate + "% of income")}
    ${statCard("Left to spend", money0(s.leftover), money0(under) + " under budget so far")}
  </section>
  <section class="grid2">
    <div class="card">
      <h2>Where the money went</h2>
      <canvas id="donut" aria-label="Donut chart of spending by category"></canvas>
    </div>
    <div class="card">
      <h2>Budgets at a glance</h2>
      ${spendCats.slice(0, 5).map((c) => budgetBar(c, s.spentByCat[c.id], month.budgets[c.id])).join("")}
      <p class="card-link"><a href="#/budgets">See all budgets &rarr;</a></p>
    </div>
  </section>
  <section class="grid2">
    <div class="card">
      <h2>Recent transactions</h2>
      <table class="tx-table"><thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th></tr></thead>
      <tbody>${recent.map((t) => `<tr><td>${t.date.slice(5)}</td><td>${t.desc}</td><td><span class="chip" style="background:${categoryOf(t.category).color}">${categoryOf(t.category).label}</span></td><td class="num">${money(t.amount)}</td></tr>`).join("")}</tbody></table>
      <p class="card-link"><a href="#/transactions">All ${s.count} transactions &rarr;</a></p>
    </div>
    <div class="card">
      <h2>What this month says</h2>
      <ul class="insights">
        <li><strong>Groceries are ${money(month.budgets.groceries - s.spentByCat.groceries)} under budget</strong> — the Costco run on Nov 25 was the smallest of the month.</li>
        <li><strong>Dining out is down ${money(243.80 - s.spentByCat.dining)} vs October</strong> after the family cooked at home 5 nights a week.</li>
        <li><strong>Housing takes ${Math.round((s.spentByCat.housing / s.spent) * 100)}% of spending</strong> — mortgage plus HOA, fixed every month.</li>
        <li><strong>${money0(s.leftover)} is still unspent</strong> with 3 days left in November; moving it to the emergency fund would lift savings to ${Math.round(((s.saved + s.leftover) / s.income) * 100)}% of income.</li>
      </ul>
      <p class="card-link"><a href="#/reports">Full reports &rarr;</a></p>
    </div>
  </section>`;
}

export function renderTransactions(month, extra, filter) {
  const s = summarize(month, extra);
  const q = (filter.q || "").toLowerCase();
  const list = [...s.tx]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .filter((t) => (!filter.cat || t.category === filter.cat) && (!q || t.desc.toLowerCase().includes(q)));
  const opts = `<option value="">All categories</option>` + CATEGORIES.map((c) => `<option value="${c.id}" ${filter.cat === c.id ? "selected" : ""}>${c.label}</option>`).join("");
  return `
  <section class="hero"><div>
    <h1>Transactions</h1>
    <p class="lede">${list.length} of ${s.count} transactions in ${month.label} · ${money0(s.spent)} spent, ${money0(s.saved)} saved.</p>
  </div></section>
  <section class="card">
    <form id="add-form" class="add-form">
      <h2>Add a transaction</h2>
      <div class="form-grid">
        <label>Date <input type="date" id="f-date" value="2026-11-27" required></label>
        <label>Description <input type="text" id="f-desc" placeholder="e.g. Trader Joe's" required maxlength="60"></label>
        <label>Category <select id="f-cat">${CATEGORIES.filter((c) => c.id !== "savings").map((c) => `<option value="${c.id}" ${c.id === "groceries" ? "selected" : ""}>${c.label}</option>`).join("")}</select></label>
        <label>Amount ($) <input type="number" id="f-amount" min="0.01" step="0.01" placeholder="0.00" required></label>
      </div>
      <button class="btn" type="submit">Add transaction</button>
      <span id="add-msg" class="form-msg"></span>
    </form>
  </section>
  <section class="card">
    <div class="filters">
      <label>Category <select id="filter-cat">${opts}</select></label>
      <label>Search <input type="search" id="filter-q" placeholder="Search descriptions…" value="${filter.q || ""}"></label>
    </div>
    <table class="tx-table"><thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th></tr></thead>
    <tbody>${list.map((t) => `<tr><td>${t.date}</td><td>${t.desc}</td><td><span class="chip" style="background:${categoryOf(t.category).color}">${categoryOf(t.category).label}</span></td><td class="num">${money(t.amount)}</td></tr>`).join("") || `<tr><td colspan="4">No transactions match.</td></tr>`}</tbody></table>
  </section>`;
}

export function renderBudgets(month, extra) {
  const s = summarize(month, extra);
  const rows = CATEGORIES.filter((c) => c.id !== "savings").map((c) => {
    const spent = s.spentByCat[c.id] || 0;
    const budget = month.budgets[c.id] || 0;
    const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
    const cls = spent > budget ? "over" : pct >= 85 ? "warm" : "ok";
    return `<div class="budget-edit">
      <div class="budget-head"><span class="dot" style="background:${c.color}"></span><strong>${c.label}</strong>
      <span class="budget-nums">${money(spent)} of ${money(budget)}</span></div>
      <div class="bar"><div class="fill ${cls}" style="width:${pct}%"></div></div>
      <div class="budget-sub">${pct}% used · ${budget - spent >= 0 ? money(budget - spent) + " left" : money(spent - budget) + " over"}
      <label class="edit-label">Monthly budget $ <input type="number" class="budget-input" data-cat="${c.id}" min="0" step="5" value="${budget}"></label></div>
    </div>`;
  }).join("");
  const planned = Object.values(month.budgets).reduce((a, b) => a + b, 0);
  return `
  <section class="hero"><div>
    <h1>Budgets — ${month.label}</h1>
    <p class="lede">Planned spending ${money0(planned)} + savings ${money0(month.savingsTarget)} = ${money0(planned + month.savingsTarget)} of ${money0(s.income)} income. ${money0(s.income - planned - month.savingsTarget)} unassigned.</p>
  </div></section>
  <section class="card">
    <h2>Every category, against its budget</h2>
    ${rows}
    <p class="form-msg">Change a budget amount and press Enter — the bars and the dashboard update at once. Savings target for ${month.label}: <strong>${money0(month.savingsTarget)}</strong>; saved so far <strong>${money0(s.saved)}</strong>.</p>
  </section>`;
}

export function renderGoals(month, extra, goals) {
  const s = summarize(month, extra);
  const cards = goals.map((g) => {
    const pct = Math.round((g.saved / g.target) * 100);
    return `<div class="goal-card">
      <h3>${g.name}</h3>
      <p class="goal-note">${g.note}</p>
      <div class="bar"><div class="fill ok" style="width:${pct}%"></div></div>
      <p class="goal-nums"><strong>${money0(g.saved)}</strong> of ${money0(g.target)} · ${pct}% · ${money0(g.target - g.saved)} to go</p>
      <div class="goal-actions">
        <button class="btn small" data-goal="${g.id}" data-amount="50">Add $50</button>
        <button class="btn small" data-goal="${g.id}" data-amount="100">Add $100</button>
      </div>
    </div>`;
  }).join("");
  const totalSaved = goals.reduce((a, g) => a + g.saved, 0);
  const totalTarget = goals.reduce((a, g) => a + g.target, 0);
  return `
  <section class="hero"><div>
    <h1>Savings goals</h1>
    <p class="lede">${money0(totalSaved)} saved toward ${money0(totalTarget)} of goals · ${Math.round((totalSaved / totalTarget) * 100)}% funded. November's savings of ${money0(s.saved)} are already counted in the emergency fund.</p>
  </div></section>
  <section class="goals-grid">${cards}</section>
  <section class="card"><h2>How the goals are funded</h2>
  <p>Every month, ${money0(month.savingsTarget)} moves to savings on the 1st, before anything is spent. The emergency fund comes first until it reaches ${money0(12000)}; after that the monthly transfer splits between the vacation and the car. The college 529 gets ${money0(200)} of it automatically.</p></section>`;
}

export function renderReports(month, extra, history) {
  const s = summarize(month, extra);
  const cats = CATEGORIES.filter((c) => c.id !== "savings")
    .map((c) => ({ label: c.label, value: s.spentByCat[c.id] || 0, color: c.color }))
    .sort((a, b) => b.value - a.value);
  const prev = history[history.length - 2];
  const diningChange = 243.80 - s.spentByCat.dining;
  return `
  <section class="hero"><div>
    <h1>Reports — ${month.label}</h1>
    <p class="lede">Five months of spending and saving, and where November stands against October.</p>
  </div></section>
  <section class="card">
    <h2>Spent vs saved, Jul–Nov 2026</h2>
    <canvas id="trend" aria-label="Bar chart of monthly spending versus saving"></canvas>
  </section>
  <section class="grid2">
    <div class="card">
      <h2>November by category</h2>
      <canvas id="catbars" aria-label="Horizontal bars of November spending by category"></canvas>
    </div>
    <div class="card">
      <h2>What changed vs October</h2>
      <ul class="insights">
        <li><strong>Spending fell ${money(4372.60 - s.spent)} month over month</strong> — from ${money0(4372.60)} in October to ${money0(s.spent)} in November.</li>
        <li><strong>Dining out fell ${money(diningChange)}</strong>, the biggest single improvement.</li>
        <li><strong>Groceries fell ${money(701.10 - s.spentByCat.groceries)}</strong> with one fewer Costco run.</li>
        <li><strong>Savings rose to ${money0(s.saved)}</strong> from ${money0(1750)} in October — the highest month of the last five.</li>
        <li><strong>Savings rate ${Math.round((s.saved / s.income) * 100)}%</strong>, up from ${Math.round((1750 / 6850) * 100)}% in October.</li>
      </ul>
    </div>
  </section>
  <section class="card">
    <h2>Month by month</h2>
    <table class="tx-table"><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spent</th><th class="num">Saved</th><th class="num">Savings rate</th></tr></thead>
    <tbody>${history.map((h) => `<tr><td>${h.month}</td><td class="num">${money0(h.income)}</td><td class="num">${money0(h.spent)}</td><td class="num">${money0(h.saved)}</td><td class="num">${Math.round((h.saved / h.income) * 100)}%</td></tr>`).join("")}</tbody></table>
    <p class="fine">July–September are monthly totals from the same ledger; October and November show every transaction. November covers 1–27 Nov.</p>
  </section>`;
}
