const byId = (id) => document.getElementById(id);

let currentUser = null;

byId("login-form").addEventListener("submit", logIn);
byId("refresh").addEventListener("click", loadInvoices);
byId("logout").addEventListener("click", logOut);
start();

async function start() {
  const response = await fetch("/api/me");
  if (!response.ok) return showLogin();
  showInvoices(await response.json());
  await loadInvoices();
}

async function logIn(event) {
  event.preventDefault();
  const response = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: byId("email").value, password: byId("password").value }),
  });
  const result = await response.json();
  if (!response.ok) {
    byId("login-error").textContent = result.error;
    return;
  }
  showInvoices(result);
  await loadInvoices();
}

async function logOut() {
  await fetch("/api/logout", { method: "POST" });
  showLogin();
}

async function loadInvoices() {
  if (!currentUser) return showLogin();
  byId("loading").hidden = false;
  const response = await fetch(`/api/invoices?userId=${currentUser.id}`);
  const invoices = await response.json();
  byId("invoice-rows").replaceChildren(...invoices.map(invoiceRow));
  byId("loading").hidden = true;
}

function showLogin(message = "") {
  currentUser = null;
  byId("login-error").textContent = message;
  byId("invoice-rows").replaceChildren();
  byId("invoices").hidden = true;
  byId("login").hidden = false;
}

function showInvoices(user) {
  currentUser = user;
  byId("password").value = "";
  byId("welcome").textContent = `Logged in as ${user.name}`;
  byId("login").hidden = true;
  byId("invoices").hidden = false;
}

function invoiceRow(invoice) {
  const amount = invoice.amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
  const row = document.createElement("tr");
  for (const text of [invoice.id, invoice.client, invoice.due, amount, invoice.status]) {
    const cell = document.createElement("td");
    cell.textContent = text;
    row.append(cell);
  }
  return row;
}
