const { test, expect } = require('@playwright/test');

// Chaque test utilise son propre e-mail, donc sa propre carte
async function topUp(page, email, amount) {
  await page.goto('/');
  await page.getByLabel('Votre e-mail').fill(email);
  await page.getByLabel('Montant de la recharge').fill(String(amount));
  await page.getByRole('button', { name: 'Recharger' }).click();
  await expect(page.getByTestId('balance')).toHaveText(`Solde : ${amount.toFixed(2)} TND`);
}

test('recharger sa carte met le solde à jour', async ({ page }) => {
  await topUp(page, 'recharge@test.tn', 10);

  await expect(page.getByRole('status')).toHaveText('Recharge effectuée : 10.00 TND');
});

test('commander affiche la confirmation et le nouveau solde', async ({ page }) => {
  await topUp(page, 'commande@test.tn', 10);

  await page.getByLabel('Quantité Sandwich thon').fill('1');
  await page.getByRole('button', { name: 'Commander' }).click();

  await expect(page.getByRole('status')).toContainText('confirmée, total 4.00 TND');
  await expect(page.getByTestId('balance')).toHaveText('Solde : 6.00 TND');
});

test('le code promo ETU10 réduit le total de 10 %', async ({ page }) => {
  await topUp(page, 'promo@test.tn', 10);

  await page.getByLabel('Quantité Salade').fill('1');
  await page.getByLabel('Code promo').fill('ETU10');
  await page.getByRole('button', { name: 'Commander' }).click();

  await expect(page.getByRole('status')).toContainText('confirmée, total 4.50 TND');
});

test('un solde insuffisant affiche l\'erreur de l\'API', async ({ page }) => {
  await topUp(page, 'pauvre@test.tn', 6);

  await page.getByLabel('Quantité Pizza').fill('1');
  await page.getByRole('button', { name: 'Commander' }).click();

  await expect(page.getByRole('status')).toHaveText('Solde insuffisant');
});