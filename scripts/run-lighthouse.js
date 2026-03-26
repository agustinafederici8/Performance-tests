import 'dotenv/config';
import puppeteer from 'puppeteer';
import lighthouse from 'lighthouse';
import { writeFileSync, mkdirSync } from 'fs';
import { users } from './users.js';
import { urls } from './urls.js';
import { unlockVercel, login } from './auth.js';

const PORT = 9222;

for (const user of users) {
  console.log(`\n[${user.label}] Iniciando sesión con ${user.email}...`);

  const browser = await puppeteer.launch({
    headless: true,
    args: [`--remote-debugging-port=${PORT}`, '--no-sandbox'],
  });

  try {
    const page = await browser.newPage();

    await unlockVercel(page, process.env.VERCEL_PASSWORD);
    await login(page, user.email);

    mkdirSync(`./reports/${user.country}`, { recursive: true });

    for (const [index, url] of urls.entries()) {
      console.log(`  Testeando: ${url}`);

      const { report } = await lighthouse(url, {
        port: PORT,
        output: 'html',
        logLevel: 'error',
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      });

      const filename = `./reports/${user.country}/report-${index + 1}.html`;
      writeFileSync(filename, report);
      console.log(`  Reporte guardado → ${filename}`);
    }
  } catch (err) {
    console.error(`  Error en [${user.label}]:`, err.message);
  } finally {
    await browser.close();
  }
}

console.log('\nTodos los tests completados.');
