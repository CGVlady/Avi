// one visit, the same steps on the old and the new page: load, films, open a
// project, close it, FULL, theme; page errors; the films after a lost card
const { chromium, devices } = require('playwright');
const [url, dev, out, mode] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const opt = dev === 'desk' ? { viewport: { width: 1440, height: 900 } } : { ...devices[dev === 'android' ? 'Pixel 5' : 'iPhone 13'] };
  const ctx = await b.newContext(opt);
  await ctx.addInitScript((m) => {
    window.__v = []; const op = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { if (this.tagName === 'VIDEO' && !window.__v.includes(this)) window.__v.push(this); return op.call(this) };
    if (m && m.startsWith('spare')) try { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('holm-films-spare-3', JSON.stringify({ n: 2, at: Date.now() })); sessionStorage.setItem('holm-films-spare-3', JSON.stringify({ n: +m.slice(5), at: Date.now() })); sessionStorage.setItem('seeded', '1') } } catch {}
  }, mode || '');
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message.slice(0, 160)));
  page.on('console', (m) => m.type() === 'error' && errs.push('console ' + m.text().slice(0, 160)));
  const log = (...a) => console.log(dev, ...a);
  const films = () => page.evaluate(() => { const v = window.__v.filter((x) => x.getAttribute('src') || x.currentSrc).filter((x) => /loop/.test(x.currentSrc || x.src)); return { made: v.length, playing: v.filter((x) => !x.paused).length } });
  const open = async () => { const t0 = Date.now(); await page.waitForFunction(() => !document.documentElement.classList.contains('veiled'), null, { timeout: 240000 }); return Math.round((Date.now() - t0) / 1000) };
  await page.goto(url, { waitUntil: 'load' });
  log('opened in', await open(), 's'); await page.waitForTimeout(6000);
  log('films', JSON.stringify(await films()));
  if (mode === 'lose') {
    await page.evaluate(() => document.querySelector('#gl canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await page.waitForEvent('load', { timeout: 60000 }).catch(() => log('no reload'));
    log('after lost card: reopened in', await open(), 's', 'spare', await page.evaluate(() => localStorage.getItem('holm-films-spare-3')));
    await page.waitForTimeout(6000); log('films', JSON.stringify(await films()));
  }
  if (!mode) {
    await page.screenshot({ path: `${out}-1.png` });
    const st = () => page.evaluate(() => document.body.dataset.state || '-');
    const tap = (x, y) => dev === 'desk' ? page.mouse.click(x, y) : page.touchscreen.tap(x, y);
    const vp = page.viewportSize(); await tap(vp.width / 2, vp.height / 2); await page.waitForTimeout(7000);
    log('tap card -> state', await st()); await page.screenshot({ path: `${out}-2.png` });
    await page.keyboard.press('Escape'); await page.waitForTimeout(1500);
    if ((await st()) === 'sheet') { await page.locator('#sheet .sh-close').click({ force: true }).catch(() => {}); await page.waitForTimeout(5000) } else await page.waitForTimeout(3500);
    log('close -> state', await st(), 'films', JSON.stringify(await films()));
    if (dev === 'desk') {
      await page.locator('#ui-full').click(); await page.waitForTimeout(4000);
      const n = page.locator('.full-name').first(); const bx = await n.boundingBox(); if (bx) { await page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2, { steps: 8 }); await page.waitForTimeout(2500) }
      await page.screenshot({ path: `${out}-3.png` }); log('FULL ok');
      await page.locator('#ui-featured').click(); await page.waitForTimeout(3000);
      await page.locator('#ui-light').click(); await page.waitForTimeout(5000); log('theme ->', await page.evaluate(() => document.documentElement.dataset.look));
    } else { await page.locator('#ui-look').click(); await page.waitForTimeout(5000); log('theme ->', await page.evaluate(() => document.documentElement.dataset.look)) }
    log('films end', JSON.stringify(await films()));
  }
  log('errors', errs.length, errs.slice(0, 4).join(' | '));
  await b.close();
})().catch((e) => { console.log(dev, 'FAILED', e.message.slice(0, 200)); process.exit(1) });
