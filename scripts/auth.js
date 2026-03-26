const BASE_URL = 'https://dev.adiumpro.com';

export async function unlockVercel(page, password) {
  await page.goto(BASE_URL, { waitUntil: 'networkidle2' });

  const vercelInput = await page.$('input[name="_vercel_password"]');
  if (vercelInput) {
    await vercelInput.type(password);
    await page.keyboard.press('Enter');
    await page.waitForNavigation({ waitUntil: 'networkidle2' });
  }
}

export async function login(page, email) {
  await page.goto(`${BASE_URL}/sign-in`, { waitUntil: 'networkidle2' });

  const emailBtn = await page.evaluateHandle(() =>
    Array.from(document.querySelectorAll('button')).find(el =>
      el.innerText?.toLowerCase().includes('email')
    )
  );

  if (!emailBtn.asElement()) throw new Error('No se encontró el botón "Continuar con email"');

  await emailBtn.asElement().click();
  await page.waitForNavigation({ waitUntil: 'networkidle2' });

  await page.type('input[name="email"]', email);
  await page.keyboard.press('Enter');
  await page.waitForNavigation({ waitUntil: 'networkidle2' });

  if (page.url().includes('sign-in')) {
    throw new Error(`Login fallido para ${email}. Verificar que el usuario tiene bypass de OTP.`);
  }

  console.log(`  Sesión iniciada → ${page.url()}`);
}
