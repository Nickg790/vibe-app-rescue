# 60-second walkthrough

**Before recording:** run the broken and fixed versions side by side. In PowerShell, from this folder:

```
git worktree add ../vibe-app-before before
cd ../vibe-app-before
npm run demo
```

In a second terminal, from this folder:

```
$env:PORT=3001
npm run demo
```

The broken app is on http://localhost:3000 and the fixed one is on http://localhost:3001. Log in to both as `maya@example.com`. The password is in the README.

| Time | Show | Say |
|---|---|---|
| 0:00 | The broken app, logged in | "This is a small invoice app with three bugs I see in AI-built apps. I planted them for this demo." |
| 0:08 | Refresh the broken app | "One: refresh the page, and you're logged out." |
| 0:14 | Open `localhost:3000/api/invoices?userId=2` | "Two: I'm not logged in, and I can still open another user's invoices." |
| 0:24 | Log in again, stop the broken server, click Refresh | "Three: if the server fails, the page just says loading, forever." |
| 0:34 | The fixed app: refresh, then open `localhost:3001/api/invoices?userId=2` | "Here's the fixed version. Refresh works. Ask for someone else's invoices, and you only get your own." |
| 0:44 | Stop the fixed server, click Refresh | "And if the server is down, it says so." |
| 0:50 | `npm test`, then HANDOFF.md | "You get small changes, a test for every fix, and a plain note. Send me your bug and I'll tell you what it needs." |

**Afterwards:** remove the extra copy with `git worktree remove ../vibe-app-before`.
