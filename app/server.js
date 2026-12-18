import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { checkPassword, endSession, findSessionUser, startSession } from "./auth.js";

const PAGES = {
  "GET /": ["index.html", "text/html"],
  "GET /app.js": ["app.js", "text/javascript"],
};

export function createApp(users, loadInvoices) {
  return createServer(async (request, response) => {
    try {
      await handle(request, response, users, loadInvoices);
    } catch (error) {
      console.error(error);
      sendJson(response, 500, { error: "Something went wrong. Please try again." });
    }
  });
}

async function handle(request, response, users, loadInvoices) {
  const url = new URL(request.url, "http://localhost");
  const route = `${request.method} ${url.pathname}`;

  if (PAGES[route]) {
    const [file, type] = PAGES[route];
    const page = await readFile(new URL(`public/${file}`, import.meta.url));
    response.writeHead(200, { "Content-Type": `${type}; charset=utf-8` }).end(page);
    return;
  }

  if (route === "POST /api/login") {
    const { email, password } = await readJson(request);
    const user = checkPassword(users, email, password);
    if (!user) return sendJson(response, 401, { error: "Wrong email or password." });
    startSession(response, user);
    return sendJson(response, 200, { id: user.id, name: user.name });
  }

  if (route === "GET /api/me") {
    const user = findSessionUser(request, users);
    if (!user) return sendJson(response, 401, { error: "Please log in." });
    return sendJson(response, 200, { id: user.id, name: user.name });
  }

  if (route === "POST /api/logout") {
    endSession(request, response);
    return sendJson(response, 200, {});
  }

  if (route === "GET /api/invoices") {
    const user = findSessionUser(request, users);
    if (!user) return sendJson(response, 401, { error: "Please log in." });
    return sendJson(response, 200, await loadInvoices(user.id));
  }

  sendJson(response, 404, { error: "Not found." });
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 10_000) break;
  }
  try {
    return JSON.parse(body) ?? {};
  } catch {
    return {};
  }
}

function sendJson(response, status, body) {
  response
    .writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" })
    .end(JSON.stringify(body));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dataFile = process.argv[2];
  if (!dataFile) {
    console.error("Usage: node app/server.js <data file>");
    process.exit(1);
  }
  const { users, invoices } = JSON.parse(readFileSync(dataFile, "utf8"));
  const loadInvoices = async (userId) => invoices.filter((invoice) => invoice.userId === userId);
  const port = Number(process.env.PORT) || 3000;
  createApp(users, loadInvoices).listen(port, "127.0.0.1", () => {
    console.log(`Open http://localhost:${port}`);
  });
}
