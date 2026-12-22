const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../pages/LoginPage');
const { InventoryPage } = require('../pages/InventoryPage');
const { CartPage } = require('../pages/CartPage');
const { CheckoutPage } = require('../pages/CheckoutPage');

const credentials = {
  username: 'standard_user',
  password: 'secret_sauce'
};

const products = {
  backpack: { name: 'Sauce Labs Backpack', price: 29.99 },
  bikeLight: { name: 'Sauce Labs Bike Light', price: 9.99 },
  boltTShirt: { name: 'Sauce Labs Bolt T-Shirt', price: 15.99 },
  fleeceJacket: { name: 'Sauce Labs Fleece Jacket', price: 49.99 }
};

async function expectMoneyLabel(locator, label, expectedAmount) {
  await expect(locator).toContainText(new RegExp(`^${label}: \\$\\d+(?:\\.\\d+)?$`));
  const displayedAmount = Number((await locator.innerText()).match(/\$(\d+(?:\.\d+)?)/)[1]);
  expect(Math.round(displayedAmount * 100)).toBe(Math.round(expectedAmount * 100));
}

async function loginSuccessfully(page) {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(credentials.username, credentials.password);
  await expect(page).toHaveURL(/\/inventory\.html$/);
}

async function verifyPrices(items, expectedProducts, checkoutPage, verifyTotals = false) {
  await expect(items).toHaveCount(expectedProducts.length);

  for (const product of expectedProducts) {
    const item = items.filter({ hasText: product.name });
    await expect(item).toHaveCount(1);
    await expect(item.getByTestId('inventory-item-price')).toHaveText(`$${product.price.toFixed(2)}`);
  }

  if (verifyTotals) {
    const subtotal = expectedProducts.reduce((sum, product) => sum + product.price, 0);
    const tax = Math.round(subtotal * 0.08 * 100) / 100;
    const total = Math.round((subtotal + tax) * 100) / 100;

    await expectMoneyLabel(checkoutPage.subtotalLabel, 'Item total', subtotal);
    await expectMoneyLabel(checkoutPage.taxLabel, 'Tax', tax);
    await expectMoneyLabel(checkoutPage.totalLabel, 'Total', total);
  }
}

async function completePurchase(page, expectedProducts) {
  const inventoryPage = new InventoryPage(page);
  const cartPage = new CartPage(page);
  const checkoutPage = new CheckoutPage(page);

  await inventoryPage.addProductsToCart(expectedProducts.map((product) => product.name));
  await expect(inventoryPage.cartBadge).toHaveText(String(expectedProducts.length));
  await inventoryPage.openCart();
  await expect(page).toHaveURL(/\/cart\.html$/);
  await verifyPrices(cartPage.cartItems, expectedProducts, checkoutPage);
  await cartPage.checkout();
  await expect(page).toHaveURL(/\/checkout-step-one\.html$/);

  await checkoutPage.enterCustomerDetails('Aaditya', 'Tester', '12345');
  await expect(page).toHaveURL(/\/checkout-step-two\.html$/);
  await verifyPrices(checkoutPage.summaryItems, expectedProducts, checkoutPage, true);
  await checkoutPage.finishOrder();
  await expect(page).toHaveURL(/\/checkout-complete\.html$/);
  await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');
  await expect(page.getByText('Your order has been dispatched, and will arrive just as fast as the pony can get there!')).toBeVisible();
}

test('rejects invalid login credentials', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(credentials.username, 'invalid_password');

  await expect(page).toHaveURL(/\/$/);
  await expect(loginPage.errorMessage).toContainText('Username and password do not match');
});

test('logs in and purchases one product with verified prices', async ({ page }) => {
  await loginSuccessfully(page);
  await completePurchase(page, [products.backpack]);
});

test('returns home and purchases four products with verified prices', async ({ page }) => {
  await loginSuccessfully(page);
  const checkoutPage = new CheckoutPage(page);

  await completePurchase(page, [products.backpack]);
  await checkoutPage.returnToProducts();
  await expect(page).toHaveURL(/\/inventory\.html$/);

  await completePurchase(page, [
    products.backpack,
    products.bikeLight,
    products.boltTShirt,
    products.fleeceJacket
  ]);
});
