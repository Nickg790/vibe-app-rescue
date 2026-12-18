# Handoff note: Invoice Desk login fixes

This is a sample of the note that comes with every fix.

## What I fixed

1. **Refreshing the page logged people out.** The app only remembered the login until the page reloaded. The server now remembers it for 8 hours, or until the person logs out.
2. **Invoices were open to anyone.** The server sent any user's invoices to anyone who asked, without checking the login. It now checks every time and sends only that person's own invoices.
3. **The page could load forever.** If the server was down or returned an error, nothing told the user. They now see a short message and can try again.

## What changed

Four app files: `app/server.js`, `app/auth.js`, `app/public/app.js` and `app/public/index.html`. There are no new packages, and the design is the same apart from the error message.

## How I tested it

- I wrote 8 automated tests. Six of them fail on the old version, and all 8 pass now.
- In a browser, I logged in, refreshed the page, and stopped the server mid-session, on both versions.

## What to do now

1. Review and merge the branch.
2. On your live site, set `NODE_ENV=production` so the login cookie is only sent over HTTPS.
3. The old version exposed invoices. If real customer data was in the app, check your server logs for requests to `/api/invoices` that you don't recognize.

## Still to watch

These were outside the three bugs, so I left them alone:

- **Restarts log everyone out.** Logins are kept in the server's memory. Move them to your database before you have many users or more than one server.
- **No limit on wrong passwords.** Someone could keep guessing. Add a limit before launch.
- **No password reset.** A user who forgets their password has no way back in.

## To undo

Revert the merge. No data was changed.
