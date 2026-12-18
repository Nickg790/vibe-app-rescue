import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { runInNewContext } from "node:vm";
import { createApp } from "../app/server.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const { users, invoices } = JSON.parse(read("fixtures/demo-data.json"));
const MAYA = { email: "maya@example.com", password: "demo-maya-1" };

// --- Login still works ---

test("a correct password opens the user's invoices", async (t) => {
  const page = openPage(browserFetch(await startServer(t)));
  await logIn(page, MAYA);
  assert.equal(page.byId("invoices").hidden, false);
  assert.equal(page.byId("invoice-rows").children.length, 3);
});

test("a wrong password is refused", async (t) => {
  const page = openPage(browserFetch(await startServer(t)));
  await logIn(page, { ...MAYA, password: "wrong" });
  assert.equal(page.byId("invoices").hidden, true);
  assert.equal(page.byId("login-error").textContent, "Wrong email or password.");
});

// --- Bug 1: refreshing the page logs the user out ---

test("bug 1: refreshing the page keeps the user logged in", async (t) => {
  const fetch = browserFetch(await startServer(t));
  await logIn(openPage(fetch), MAYA);
  const refreshed = openPage(fetch);
  await eventually(() => refreshed.byId("invoice-rows").children.length === 3, "invoices are back");
  assert.equal(refreshed.byId("login").hidden, true);
});

test("bug 1: logging out ends the session on the server", async (t) => {
  const url = await startServer(t);
  const { headers } = await post(`${url}/api/login`, MAYA);
  const cookie = headers.get("set-cookie")?.split(";")[0] ?? "";
  await fetch(`${url}/api/logout`, { method: "POST", headers: { cookie } });
  const { status } = await fetch(`${url}/api/me`, { headers: { cookie } });
  assert.equal(status, 401);
});

// --- Bug 2: the private API only checks login in the browser ---

test("bug 2: the invoice API refuses visitors who aren't logged in", async (t) => {
  const { status } = await fetch(`${await startServer(t)}/api/invoices?userId=1`);
  assert.equal(status, 401);
});

test("bug 2: a user can't read someone else's invoices", async (t) => {
  const fetch = browserFetch(await startServer(t));
  await logIn(openPage(fetch), MAYA);
  const result = await (await fetch("/api/invoices?userId=2")).json();
  assert.deepEqual(result.map((invoice) => invoice.userId), [1, 1, 1]);
});

// --- Bug 3: a failed request leaves the page loading forever ---

test("bug 3: a server error shows a message instead of loading forever", async (t) => {
  t.mock.method(console, "error", () => {});
  const url = await startServer(t, async () => {
    throw new Error("database is down");
  });
  const page = openPage(browserFetch(url));
  await logIn(page, MAYA);
  assertFailureIsShown(page);
});

test("bug 3: a lost connection shows a message instead of loading forever", async (t) => {
  const fetch = browserFetch(await startServer(t));
  let online = true;
  const page = openPage((...args) => (online ? fetch(...args) : Promise.reject(new TypeError("offline"))));
  await logIn(page, MAYA);
  online = false;
  await page.fire("refresh", "click");
  assertFailureIsShown(page);
});

// --- Helpers ---

function assertFailureIsShown(page) {
  assert.equal(page.byId("loading").hidden, true, "the loading message should be gone");
  assert.equal(page.byId("error").hidden, false, "an error message should be visible");
  assert.notEqual(page.byId("error").textContent, "");
}

async function startServer(t, loadInvoices) {
  loadInvoices ??= async (userId) => invoices.filter((invoice) => invoice.userId === userId);
  const server = createApp(users, loadInvoices);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  return `http://127.0.0.1:${server.address().port}`;
}

function post(url, body) {
  const headers = { "Content-Type": "application/json" };
  return fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
}

/** A fetch that remembers the last cookie, like a browser tab. */
function browserFetch(baseUrl) {
  let cookie = "";
  return async (path, options = {}) => {
    const headers = { ...options.headers, cookie };
    const response = await fetch(baseUrl + path, { ...options, headers });
    for (const line of response.headers.getSetCookie()) cookie = line.split(";")[0];
    return response;
  };
}

/** Runs the real app.js against a minimal stand-in for the elements in index.html. */
function openPage(fetch) {
  const elements = new Map();
  for (const [tag, id] of read("app/public/index.html").matchAll(/<[^>]*\sid="([^"]+)"[^>]*>/g)) {
    elements.set(id, fakeElement(/\shidden\b/.test(tag)));
  }
  const byId = (id) => elements.get(id) ?? null;
  const document = { getElementById: byId, createElement: () => fakeElement() };
  runInNewContext(read("app/public/app.js"), { AbortSignal, document, fetch });
  const fire = async (id, type) => {
    try {
      await byId(id).handlers[type]({ preventDefault() {} });
    } catch {
      // A browser only logs this, so the page stays as it is.
    }
  };
  return { byId, fire };
}

function fakeElement(hidden = false) {
  return {
    hidden,
    value: "",
    textContent: "",
    children: [],
    handlers: {},
    addEventListener(type, handler) {
      this.handlers[type] = handler;
    },
    append(...children) {
      this.children.push(...children);
    },
    replaceChildren(...children) {
      this.children = children;
    },
  };
}

async function logIn(page, { email, password }) {
  page.byId("email").value = email;
  page.byId("password").value = password;
  await page.fire("login-form", "submit");
}

async function eventually(check, message) {
  const deadline = Date.now() + 1000;
  while (Date.now() < deadline) {
    if (check()) return;
    await wait(5);
  }
  assert.fail(`Waited 1 second, but this never happened: ${message}`);
}
