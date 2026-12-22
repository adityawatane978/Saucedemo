# SauceDemo Playwright tests

End-to-end tests for [SauceDemo](https://www.saucedemo.com/) using JavaScript, Playwright Test, and the Page Object Model.

## Setup

```powershell
npm install
npx playwright install chromium
```

## Run tests

```powershell
npm test
```

Run with a visible browser or use Playwright's interactive runner:

```powershell
npm run test:headed
npm run test:ui
```

The tests cover an invalid login, a one-product checkout, and returning to the inventory after that order to complete a four-product checkout. Checkout assertions verify each product price, item subtotal, 8% tax, total, and the order confirmation.
