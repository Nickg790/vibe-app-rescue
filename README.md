# App rescue: three login bugs fixed

Invoice Desk is a small invoice app with the kind of login bugs that AI-built apps often ship with. This repo shows the broken version, the fixes and the tests that prove them.

This is a demo. I planted the bugs on purpose, all names and invoices are made up, and it isn't client work.

## What was broken

| What the user sees | Cause | Fix |
|---|---|---|
| Refreshing the page logs you out | The login was only kept in the page's memory | The server now remembers the login with a secure cookie |
| Anyone can open any user's invoices, even without logging in | Only the page checked the login, and the server trusted the user ID in the web address | The server checks the login and sends only that user's invoices |
| The page says "Loading" forever when a request fails | The page never handled errors | The page shows a message, and gives up on slow requests after 10 seconds |

The whole rescue is in [pull request #1](https://github.com/Nickg790/vibe-app-rescue/pull/1), with one commit per fix. [HANDOFF.md](HANDOFF.md) is the note a client would get.

## Run it

You need Node.js (tested on version 24). There is nothing to install.

```
npm run demo
```

Open http://localhost:3000 and log in with a demo account:

| Email | Password |
|---|---|
| `maya@example.com` | `demo-maya-1` |
| `ben@example.com` | `demo-ben-2` |

## See the changes

The broken version is tagged `before`. To see what changed in the app:

```
git diff before -- app
```

Run the tests. All 8 pass:

```
npm test
```

To run the same tests against the broken app, where 6 of the 8 fail:

```
git restore --source before -- app
npm test
git restore -- app
```

The last command brings the fixed version back.
