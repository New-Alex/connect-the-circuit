# Connect the Circuit

A short, three-language puzzle for AD Build Log. Rotate the wire tiles to lead the signal from the square source to both terminals. The five circuits share one 90-second timer. Lock in the connected terminals to advance, or skip a circuit for zero points. When time expires, any connected terminals on the current board are counted. Each terminal is worth 10 points and 1% demo discount, up to 100 points and 10%. Practice has no timer and earns no discount.

Open `index.html` to play in a regular browser. Use a local HTTP server if you want consistent browser storage across runs. Personal best and language are stored locally. The demo has no server, payments, coupons or redemption. The project contact opens the owner’s Telegram profile.

## Verify

- `node --test tests/puzzle.test.cjs`
- `node tests/browser.cjs` with Playwright 1.62.1 and Google Chrome available. Set `PLAYWRIGHT_MODULE` to the absolute module path if it lives outside this folder. The browser test captures screenshots at 390 and 1280 px.

## Telegram

After publication approval, host the five runtime files over HTTPS and configure a Telegram Mini App to open the resulting URL. The Telegram Web App bridge is the only external runtime script. It supplies the native Back button and opens the contact in Telegram. The game also works when the bridge is unavailable. A public link and live Telegram verification require a deployment and an app configuration.

## AD Build Log

Follow [AD Build Log on Telegram](https://t.me/domnichev_build) for project updates on software development, automation and analytics. Share what you are building or suggest an improvement in the channel comments.
