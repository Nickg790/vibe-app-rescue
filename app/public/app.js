const byId = (id) => document.getElementById(id);

byId("login-form").addEventListener("submit", logIn);
byId("refresh").addEventListener("click", loadInvoices);
byId("logout").addEventListener("click", logOut);
start();

async function start() {
  try {
    showInvoices(await callApi("/api/me"));
  } catch (error) {
    return showLogin(error.status === 401 ? "" : explain(error));
  }
  await loadInvoices();
}

async function logIn(event) {
  event.preventDefault();
  const login = { email: byId("email").value, password: byId("password").value };
  try {
    const user = await callApi("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(login),
    });
    showInvoices(user);
  } catch (error) {
    byId("login-error").textContent = explain(error);
    return;
  }
  await loadInvoices();
}

async function logOut() {
  try {
    await callApi("/api/logout", { method: "POST" });
    showLogin();
  } catch (error) {
    showError(explain(error));
  }
}

async function loadInvoices() {
  byId("loading").hidden = false;
  showError("");
  try {
    const invoices = await callApi("/api/invoices");
    byId("invoice-rows").replaceChildren(...invoices.map(invoiceRow));
  } catch (error) {
    if (error.status === 401) return showLogin("Your session ended. Please log in again.");
    showError(explain(error));
  } finally {
    byId("loading").hidden = true;
  }
}

/** Returns the JSON answer. Throws if the server refuses, fails or takes over 10 seconds. */
async function callApi(path, options) {
  const response = await fetch(path, { ...options, signal: AbortSignal.timeout(10_000) });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error), { status: response.status });
  return result;
}

function explain(error) {
  return error.status ? error.message : "Can't reach the server. Please try again in a moment.";
}

function showError(message) {
  byId("error").textContent = message;
  byId("error").hidden = !message;
}

function showLogin(message = "") {
  byId("login-error").textContent = message;
  byId("invoice-rows").replaceChildren();
  byId("invoices").hidden = true;
  byId("login").hidden = false;
}

function showInvoices(user) {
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
