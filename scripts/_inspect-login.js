import puppeteer from 'puppeteer';
import { writeFileSync, mkdirSync } from 'fs';

mkdirSync('./inspect', { recursive: true });

const browser = await puppeteer.launch({ headless: false, slowMo: 150 });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });

// Step 1: desbloquear Vercel
console.log('Desbloqueando Vercel...');
await page.goto('https://dev.adiumpro.com', { waitUntil: 'networkidle2' });
const vercelInput = await page.$('input[name="_vercel_password"]');
if (vercelInput) {
  await vercelInput.type('SXe00b37TrGVKAO');
  await page.keyboard.press('Enter');
  await page.waitForNavigation({ waitUntil: 'networkidle2' });
  console.log('Vercel desbloqueado. URL:', page.url());
}

// Step 2: sign-in page - capturar todos los botones
console.log('Navegando a /sign-in...');
await page.goto('https://dev.adiumpro.com/sign-in', { waitUntil: 'networkidle2' });
await page.screenshot({ path: './inspect/1-sign-in.png' });

const buttons = await page.evaluate(() =>
  Array.from(document.querySelectorAll('button, a')).map(el => ({
    tag: el.tagName,
    text: el.innerText?.trim(),
    type: el.type,
    className: el.className,
    id: el.id,
  }))
);
console.log('Botones encontrados:', JSON.stringify(buttons, null, 2));
writeFileSync('./inspect/1-buttons.json', JSON.stringify(buttons, null, 2));

// Step 3: click en "continuar con email" (buscar por texto)
const emailLoginBtn = await page.evaluateHandle(() => {
  const allBtns = Array.from(document.querySelectorAll('button, a'));
  return allBtns.find(el => el.innerText?.toLowerCase().includes('email'));
});

if (emailLoginBtn.asElement()) {
  console.log('Encontrado boton de email, haciendo click...');
  await emailLoginBtn.asElement().click();
  await new Promise(r => setTimeout(r, 2000));
  await page.screenshot({ path: './inspect/2-after-email-btn.png' });
  console.log('URL:', page.url());
} else {
  console.log('No se encontro boton de email');
  await page.screenshot({ path: './inspect/2-no-email-btn.png' });
}

// Step 4: capturar inputs del form de email
const inputs = await page.evaluate(() =>
  Array.from(document.querySelectorAll('input')).map(el => ({
    type: el.type,
    name: el.name,
    id: el.id,
    placeholder: el.placeholder,
    className: el.className,
  }))
);
console.log('Inputs:', JSON.stringify(inputs, null, 2));
writeFileSync('./inspect/3-inputs.json', JSON.stringify(inputs, null, 2));

// Step 5: ingresar email del bypass user
const emailInput = await page.$('input[type="email"]') || await page.$('input[type="text"]') || await page.$('input');
if (emailInput) {
  await emailInput.type('bypass.cac@wollen.dev');
  await page.screenshot({ path: './inspect/4-email-typed.png' });

  const submitBtn = await page.evaluateHandle(() => {
    const allBtns = Array.from(document.querySelectorAll('button'));
    return allBtns.find(el => el.type === 'submit') || allBtns[0];
  });
  if (submitBtn.asElement()) await submitBtn.asElement().click();
  else await page.keyboard.press('Enter');

  console.log('Email enviado, esperando respuesta...');
  await new Promise(r => setTimeout(r, 4000));
  await page.screenshot({ path: './inspect/5-after-email-submit.png' });
  console.log('URL post-submit:', page.url());

  const inputsAfter = await page.evaluate(() =>
    Array.from(document.querySelectorAll('input')).map(el => ({
      type: el.type, name: el.name, id: el.id, placeholder: el.placeholder,
    }))
  );
  console.log('Inputs post-submit:', JSON.stringify(inputsAfter, null, 2));
  writeFileSync('./inspect/5-inputs-after-submit.json', JSON.stringify(inputsAfter, null, 2));
} else {
  console.log('No se encontro input para email');
}

// Step 6: esperar para ver si hay bypass OTP automatico
console.log('Esperando posible bypass OTP...');
await new Promise(r => setTimeout(r, 6000));
await page.screenshot({ path: './inspect/6-final.png' });
console.log('URL final:', page.url());

await browser.close();
console.log('\nInspeccion completa. Ver carpeta ./inspect/');
