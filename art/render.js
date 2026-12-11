const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => console.log('PAGEERR:', e.message));
  for (const s of ['lounge', 'bar']) {
    await p.goto(`file://${__dirname}/scene.html?scene=${s}`);
    await p.waitForSelector('body[data-ready="1"]'); await p.waitForTimeout(300);
    await p.locator('#svg').screenshot({ path: `${__dirname}/rumeg_${s}.png` });
  }
  await b.close();
})();
