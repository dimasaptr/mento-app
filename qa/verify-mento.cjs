// Run against qa/preview.mjs with Playwright installed in the QA environment.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const origin = 'http://127.0.0.1:' + (process.argv[2] || 4180);

(async () => {
  const browser = await chromium.launch({ channel: process.env.MENTO_BROWSER || 'msedge', headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(6000);
  const id = (key) => page.locator('[data-testid="' + key + '"]:visible').first();
  const click = (key) => id(key).click();
  const state = (key) => page.evaluate((domain) =>
    JSON.parse(localStorage.getItem('mento-' + domain) || '{}').state, key);
  const shot = async (name) => {
    await page.waitForTimeout(320);
    await page.screenshot({ path: '.expo/mento-' + name + '.png' });
  };
  const stop = async () => {
    const target = id('sesi-stop-hold');
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(1750);
    await page.mouse.up();
  };
  const finish = async () => {
    await id('ringkasan-duration').waitFor();
    await page.waitForTimeout(520);
    for (let i = 0; i < 8 && await id('ringkasan-medal-next').isVisible(); i++) {
      await click('ringkasan-medal-next');
      await page.waitForTimeout(400);
    }
    await click('ringkasan-home');
    await id('home-weekly-value').waitFor();
  };
  try {
    await page.goto(origin);
    await id('profile-tinggiCm').waitFor();
    assert.equal(await id('profile-tinggiCm').inputValue(), '');
    assert.equal(await id('profile-beratKg').inputValue(), '');
    assert.equal(await id('profile-targetMenitMingguan').inputValue(), '150');
    assert.equal(await id('profile-targetKaloriHarian').count(), 0);
    await id('profile-tinggiCm').fill('172');
    await id('profile-beratKg').fill('65');
    await click('goal-gain');
    assert.doesNotMatch(await page.locator('body').innerText(), /Dipilih/);
    await click('program-naik-di-rumah');
    await click('profile-form-submit');
    await id('home-weekly-value').waitFor();
    assert.equal(await id('home-weekly-value').innerText(), '0');
    assert.equal(await id('home-points').innerText(), '0 poin');
    await shot('home-first');
    await click('program-start');
    await id('sesi-timer').waitFor();
    await stop();
    await id('sesi-stop-discard').waitFor();
    assert.equal((await state('active-session')).activeSession.status, 'paused');
    await shot('discard');
    await click('sesi-stop-rejected-continue');
    await page.waitForTimeout(450);
    assert.equal((await state('active-session')).activeSession.status, 'running');
    await stop();
    await click('sesi-stop-discard');
    await id('home-weekly-value').waitFor();
    assert.equal((await state('active-session')).activeSession, null);
    assert.equal((await state('sessions'))?.sessions?.length ?? 0, 0);
    console.log('OK profil kosong, mulai, lanjut, keluar tanpa simpan');
    await click('home-program-open');
    await id('program-manual').waitFor();
    await shot('schedule');
    await click('program-manual');
    await id('detail-manual-minutes').fill('10');
    await click('detail-manual-submit');
    await finish();
    assert.equal((await state('progress')).saldo, 3);
    await page.reload();
    await id('home-weekly-value').waitFor();
    assert.match(await id('home-program-card').innerText(), /Sisa 20 menit/);
    await shot('partial');
    await click('home-program-open');
    await click('program-manual');
    await id('detail-manual-minutes').fill('20');
    await click('detail-manual-submit');
    await finish();
    assert.match(await id('home-program-card').innerText(), /Sesi 2\/5/);
    assert.equal((await state('progress')).saldo, 7);
    await shot('rest');
    console.log('OK sesi terpisah 10 + 20 menit, pemulihan, saldo dan persistensi');
    await click('home-manual');
    await id('olahraga-search').fill('Kettlebell');
    await click('olahraga-card-kettlebell');
    await id('detail-manual-minutes').fill('1');
    await click('detail-manual-submit');
    await finish();
    assert.equal((await state('sessions')).sessions.length, 3);
    assert.equal((await state('progress')).saldo, 7);
    assert.match(await id('home-program-card').innerText(), /Sesi 2\/5/);
    console.log('OK input manual bebas tidak memajukan program');
    for (const device of ['iphone','android']) {
      await page.setViewportSize({ width: 620, height: 990 });
      await page.goto(origin + '/ponsel?device=' + device + '&fresh=1');
      const frame = page.frameLocator('iframe');
      await frame.getByTestId('profile-tinggiCm').fill('165');
      await frame.getByTestId('profile-beratKg').fill('63');
      await frame.getByTestId('profile-form-submit').click();
      assert.equal(await frame.getByTestId('home-weekly-value').innerText(), '0');
      await page.reload();
      await frame.getByTestId('home-weekly-value').waitFor();
      await shot(device);
      assert.equal((await state('profile')).tinggiCm, 165);
      console.log('OK simulasi dan muat ulang', device);
    }
    assert.deepEqual(errors, []);
  } catch (error) {
    console.log(page.url(), (await page.locator('body').innerText()).slice(0, 380), errors);
    await shot('failure');
    throw error;
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exitCode = 1; });
