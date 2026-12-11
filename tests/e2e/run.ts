/**
 * End-to-end: four people play a whole game in real browsers (Microsoft Edge or Chrome must be installed),
 * on desktop, tablet and phone sizes, in Thai and English. Needs `npm run build` first.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright-core';
import { createApp } from '../../server/app.ts';

const root = join(import.meta.dirname, '..', '..');
const shots = join(root, 'test-results');
mkdirSync(shots, { recursive: true });
const dir = mkdtempSync(join(tmpdir(), 'taorai-e2e-'));
const app = createApp({ dbPath: join(dir, 'db.sqlite'), distDir: join(root, 'dist'), writer: null });
await new Promise<void>((r) => app.server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`;

let browser!: Browser;
for (const channel of ['msedge', 'chrome']) { try { browser = await chromium.launch({ channel }); break; } catch { /* try the next */ } }
assert(browser, 'Edge or Chrome is required');

interface P { page: Page; name: string; lang: 'th' | 'en'; frames: string[]; problems: string[] }
async function person(name: string, lang: 'th' | 'en', width: number, height: number): Promise<P> {
  const ctx = await browser.newContext({ viewport: { width, height }, locale: lang === 'th' ? 'th-TH' : 'en-US', hasTouch: width < 800, acceptDownloads: true });
  const page = await ctx.newPage();
  const p: P = { page, name, lang, frames: [], problems: [] };
  page.setDefaultTimeout(8000);
  page.on('console', (m) => { if (m.type() === 'error') p.problems.push(m.text()); });
  page.on('pageerror', (e) => p.problems.push(String(e)));
  page.on('websocket', (ws) => ws.on('framereceived', (f) => p.frames.push(String(f.payload))));
  return p;
}
const steps: string[] = [];
const ok = (s: string): void => { steps.push(s); console.log(`  ok  ${s}`); };
async function look(p: P, label: string): Promise<void> {
  await p.page.evaluate(() => document.fonts.ready);
  const over = await p.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert(over <= 0, `${label}/${p.name}: page is ${over}px wider than the screen`);
  const small = await p.page.evaluate(() => [...document.querySelectorAll('button,select,summary,input:not([type=checkbox]):not(.sr)')]
    .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 43; }).map((e) => (e.textContent || e.tagName).slice(0, 30)));
  assert.deepEqual(small, [], `${label}/${p.name}: targets smaller than 44px`);
  const text = await p.page.evaluate(() => document.body.innerText.replaceAll('เท่าไหร่?', '').replaceAll('ไทย', ''));
  if (p.lang === 'en') assert(!/[ก-๙]/.test(text.replaceAll('มะลิ', '').replaceAll('ต้น', '')), `${label}/${p.name}: Thai in the English UI`);
  await p.page.screenshot({ path: join(shots, `${label}-${p.name}.png`), fullPage: true });
}

try {
  const ann = await person('Ann', 'en', 1280, 800);
  const mali = await person('มะลิ', 'th', 390, 844);
  const bob = await person('Bob', 'en', 320, 640);
  const ton = await person('ต้น', 'th', 820, 1180);
  const all = [ann, mali, bob, ton];

  // ---- home, create, join
  await Promise.all(all.map((p) => p.page.goto(base)));
  for (const p of all) { assert.equal(await p.page.getAttribute('html', 'lang'), p.lang); await look(p, '01-home'); }
  await mali.page.getByRole('button', { name: 'วิธีเล่น' }).click(); await look(mali, '02-how'); await mali.page.keyboard.press('Escape');
  await bob.page.getByRole('button', { name: 'ไทย' }).click(); await bob.page.getByRole('button', { name: 'สร้างห้อง' }).waitFor();
  await bob.page.getByRole('button', { name: 'English' }).click();
  ok('home screen, rules and language switch');

  await ann.page.getByRole('button', { name: 'Create a room' }).click();
  await ann.page.getByLabel('Your name').fill('Ann');
  await ann.page.getByRole('dialog').getByRole('button', { name: 'Create a room' }).click();
  const code = (await ann.page.locator('.room-code').innerText()).trim();
  assert.match(code, /^[A-Z2-9]{5}$/);
  await bob.page.getByRole('button', { name: 'Join a room' }).click();
  await bob.page.getByLabel('Room code').fill('zzzzz'); await bob.page.getByLabel('Your name').fill('Bob');
  await bob.page.getByRole('dialog').getByRole('button', { name: 'Join a room' }).click();
  await bob.page.getByText('No room has that code').waitFor();
  await bob.page.getByLabel('Room code').fill(code.toLowerCase());
  await bob.page.getByRole('dialog').getByRole('button', { name: 'Join a room' }).click();
  await bob.page.locator('.room-code').waitFor();
  ok('create a room, join by code, wrong code explained');
  await mali.page.goto(`${base}/r/${code}`);
  await mali.page.getByLabel('ชื่อของคุณ').fill('BOB'); await mali.page.getByRole('button', { name: 'เข้าห้อง' }).click();
  await mali.page.getByText('มีคนในห้องใช้ชื่อนี้แล้ว').waitFor();
  await mali.page.getByLabel('ชื่อของคุณ').fill('มะลิ'); await mali.page.getByRole('button', { name: 'เข้าห้อง' }).click();
  await ton.page.goto(`${base}/r/${code}`); await ton.page.getByLabel('ชื่อของคุณ').fill('ต้น'); await ton.page.getByRole('button', { name: 'เข้าห้อง' }).click();
  await ann.page.locator('.roster li').nth(3).waitFor();
  ok('join by invite link, duplicate name refused');

  await mali.page.getByRole('button', { name: 'พร้อมแล้ว' }).click();
  await ann.page.getByText('Ready', { exact: true }).waitFor();
  await ann.page.locator('.field', { hasText: 'Rounds' }).locator('select').selectOption('custom');
  await ann.page.getByLabel('Number of rounds').fill('4'); await ann.page.getByLabel('Number of rounds').press('Enter');
  await ann.page.locator('.field', { hasText: 'Questions' }).locator('select').selectOption('mixed');
  await bob.page.locator('.field', { hasText: 'Questions' }).locator('select:disabled').waitFor();
  await bob.page.waitForFunction(() => document.querySelectorAll('.rotation li').length === 4);
  for (const p of all) await look(p, '03-lobby');
  ok('lobby: ready, host-only settings, rotation preview');

  // ---- four rounds
  await ann.page.getByRole('button', { name: /Start/ }).click();
  const score = new Map(all.map((p) => [p, 0]));
  for (let round = 0; round < 4; round++) {
    const setter = all[[0, 2, 1, 3][round]]; // order of joining: Ann, Bob, Mali, Ton
    const rest = all.filter((p) => p !== setter);
    const s = setter.page;
    const tr = (en: string, th: string): string => (setter.lang === 'th' ? th : en);
    await s.locator('.prepare').waitFor();
    for (const p of rest) await p.page.locator('.wait').waitFor();
    for (const p of rest) p.frames.length = 0;

    if (round === 1 || round === 2) {
      await s.getByRole('tab', { name: tr('Write one', 'เขียนเอง') }).click();
      await s.getByLabel(tr('Question', 'คำถาม'), { exact: true }).fill(`Custom <b>question</b> ${round}?`);
      await s.getByLabel(tr('Correct answer', 'คำตอบที่ถูก')).fill('not a number');
      await s.getByRole('button', { name: tr('Preview question', 'ดูตัวอย่างคำถาม') }).click();
      await s.getByText(tr('The answer must be a number', 'คำตอบต้องเป็นตัวเลข')).waitFor();
      await s.getByLabel(tr('Correct answer', 'คำตอบที่ถูก')).fill('1,234.5');
      await s.getByLabel(tr('Unit', 'หน่วย')).fill('km');
      if (round === 2) { // save it, then use it from the library
        await s.getByRole('button', { name: tr('Save to my questions', 'บันทึกเป็นคำถามของฉัน') }).click();
        await s.getByRole('tab', { name: tr('My questions', 'คำถามของฉัน') }).click();
        await s.getByRole('button', { name: tr('Use this', 'ใช้ข้อนี้') }).click();
      } else {
        // someone else's activity must not wipe a half-written question
        await ton.page.reload(); await ton.page.locator('.wait').waitFor();
        assert.equal(await s.getByLabel('Unit').inputValue(), 'km');
        await s.getByRole('button', { name: 'Preview question' }).click();
      }
    } else {
      await s.getByRole('button', { name: tr('Get a question', 'ขอคำถาม') }).last().click();
      await s.locator('.preview').waitFor();
      const first = await s.locator('.preview .question').innerText();
      await s.getByRole('button', { name: tr('Try another', 'ขอข้ออื่น') }).click();
      await s.waitForFunction((q) => { const e = document.querySelector<HTMLElement>('.preview .question'); return e && e.innerText !== q; }, first);
    }
    await s.locator('.preview').waitFor();
    const answer = Number((await s.locator('.secret-answer').innerText()).replace(/,/g, '').match(/-?[\d.]+/)![0]);
    await look(setter, `1${round}a-prepare`); await look(rest[0], `1${round}a-waiting`);
    await s.getByRole('button', { name: tr('Start the round', 'เริ่มรอบนี้') }).click();

    // guess: one under, one exact, one over; in the last round everybody is over
    const high = round === 3;
    const fix = (n: number): string => String(Number(n.toFixed(3)));
    const guesses = high ? [answer + 1, answer + 2, answer + 1] : [answer - 10, answer, answer + 10];
    for (const [i, p] of rest.entries()) {
      const box = p.page.locator('#guess');
      await box.fill('abc'); assert(await p.page.locator('.guess-form .primary').isDisabled());
      await box.fill(fix(guesses[i]));
      if (i === 0) { // a reload keeps the unlocked draft
        await p.page.waitForTimeout(900); await p.page.reload(); await p.page.locator('#guess').waitFor();
        assert.equal(await p.page.locator('#guess').inputValue(), fix(guesses[i]));
      }
      if (i === 1) await look(p, `1${round}b-guess`);
      await p.page.locator('.guess-form .primary').click();
      if (i < 2) await p.page.locator('.locked-guess').waitFor();
    }
    for (const p of all) await p.page.locator('.board').waitFor();
    for (const p of rest) {
      for (const f of p.frames.filter((x) => x.startsWith('{"type":"state"'))) {
        const st = JSON.parse(f).state;
        assert.equal(st.secret, null); assert.equal(st.result, null);
        assert(!('answer' in (st.question ?? {})), 'the answer reached a guesser');
      }
    }
    await look(all[round], `1${round}c-reveal`);
    const slots = await s.locator('.slot').count();
    assert.equal(slots, high ? 3 : 4); // ALL TOO HIGH + estimates, duplicates merged
    await s.getByRole('button', { name: tr('Open betting', 'เริ่มลงหมาก') }).click();

    for (const [i, p] of rest.entries()) {
      const target = p.page.locator('.slot').nth(high ? 0 : 2).locator('button.slot-body');
      const other = p.page.locator('.slot').nth(1).locator('button.slot-body');
      await target.click(); await other.click(); await other.click(); // third tap moves the oldest marker
      await p.page.locator('.slot').nth(1).locator('.take').click(); await p.page.locator('.slot').nth(1).locator('.take').click();
      await target.click(); await target.click();
      assert.equal(await p.page.locator('.slot').nth(high ? 0 : 2).locator('.disc:visible').count() >= 2, true);
      if (i === 0) await look(p, `1${round}d-bet`);
      await p.page.locator('.area-head .primary').click();
      score.set(p, score.get(p)! + 2 + (!high && i === 1 ? 2 : 0));
    }
    await s.getByRole('button', { name: tr('Reveal the answer', 'เฉลยคำตอบ') }).waitFor();
    await look(rest[0], `1${round}e-showdown`);
    await s.getByRole('button', { name: tr('Reveal the answer', 'เฉลยคำตอบ') }).click();
    for (const p of all) await p.page.locator('.answer').waitFor();
    for (const p of all) {
      assert.match(await p.page.locator('.slot.won').innerText(), high ? /All too high|ทายสูงเกินหมด/ : /./);
      const me = await p.page.locator('.leaders li.me b').evaluate((e) => Number(e.firstChild!.textContent));
      assert.equal(me, score.get(p), `${p.name}'s score after round ${round + 1}`);
    }
    for (const p of all) await look(p, `1${round}f-results`);
    ok(`round ${round + 1}: ${['bank question', 'custom question', 'library question', 'bank question, ALL TOO HIGH'][round]}; setter ${setter.name}; scores agree on every screen`);
    await s.locator('.area-head .primary').click();
  }

  // ---- end, rematch, reconnect, host transfer
  for (const p of all) {
    await p.page.locator('.final').waitFor();
    const totals = (await p.page.locator('.leaders li').evaluateAll((rows) => rows.map((r) => [r.querySelector('.tag-name')!.textContent, Number(r.querySelector('b')!.firstChild!.textContent)])));
    assert.deepEqual(Object.fromEntries(totals), Object.fromEntries(all.map((x) => [x.name, score.get(x)])));
    await look(p, '20-final');
  }
  ok('final leaderboard identical on all four screens');
  await ann.page.getByRole('button', { name: 'Play again' }).click();
  for (const p of all) await p.page.locator('.lobby').waitFor();
  await look(ann, '21-rematch');
  ok('rematch returns everyone to the lobby');
  await bob.page.reload(); await bob.page.locator('.lobby').waitFor();
  await bob.page.goto(base); await bob.page.goBack(); await bob.page.locator('.lobby').waitFor();
  ok('reload and back button return to the same seat');
  const recovered = all.map((p) => p.page.getByText(p.lang === 'th' ? 'กำลังเชื่อมต่อใหม่' : 'Reconnecting').waitFor()
    .then(() => p.page.locator('.banner').waitFor({ state: 'detached' })));
  for (const ws of [...app.hub['sessions'].keys()]) ws.terminate();
  await Promise.all(recovered);
  ok('dropped connections recover by themselves');
  await ann.page.getByRole('button', { name: 'Leave room' }).click();
  await ann.page.getByRole('dialog').getByRole('button', { name: 'Leave room' }).click();
  await ann.page.locator('.home').waitFor();
  await bob.page.getByRole('button', { name: /Start/ }).waitFor();
  ok('host leaves, next player becomes host');

  // ---- question library
  await ann.page.getByRole('button', { name: 'My questions' }).click();
  await ann.page.getByText('No questions yet').waitFor();
  await ann.page.getByRole('button', { name: 'Add question' }).click();
  await ann.page.locator('textarea[name=text]').fill('How many moons has Mars?');
  await ann.page.getByLabel('Correct answer').fill('2');
  await ann.page.getByLabel('Tags').fill('space; easy');
  await ann.page.getByRole('button', { name: 'Save' }).click();
  await ann.page.getByText('#space').waitFor();
  assert.equal(await ann.page.getByRole('button', { name: 'Hide answer' }).count(), 0);
  await ann.page.getByRole('button', { name: 'Duplicate' }).click();
  await ann.page.waitForFunction(() => document.querySelectorAll('.lib > li').length === 2);
  await ann.page.getByRole('button', { name: 'Edit' }).first().click();
  await ann.page.locator('textarea[name=text]').fill('Edited, "quoted"?'); await ann.page.getByRole('button', { name: 'Save' }).click();
  await ann.page.getByText('Edited, "quoted"?').waitFor();
  await ann.page.getByRole('button', { name: 'Delete' }).last().click(); await ann.page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await ann.page.waitForFunction(() => document.querySelectorAll('.lib > li').length === 1);
  for (const kind of ['CSV', 'JSON']) {
    const [dl] = await Promise.all([ann.page.waitForEvent('download'), ann.page.getByRole('button', { name: `Export ${kind}` }).click()]);
    const file = join(dir, dl.suggestedFilename()); await dl.saveAs(file);
    const before = await ann.page.locator('.lib > li').count();
    await ann.page.locator('input[type=file]').setInputFiles(file);
    await ann.page.waitForFunction((n) => document.querySelectorAll('.lib > li').length === n * 2, before);
  }
  writeFileSync(join(dir, 'bad.json'), '{'); await ann.page.locator('input[type=file]').setInputFiles(join(dir, 'bad.json'));
  await ann.page.getByText('could not be read').waitFor();
  await ann.page.getByLabel('Search').fill('nothing like this'); await ann.page.getByText('Nothing matches').waitFor();
  await ann.page.getByLabel('Search').fill(''); await look(ann, '30-library');
  ok('library: add, duplicate, edit, delete, search, export and import CSV/JSON');

  // ---- a full table: ten players, long names, huge numbers
  const big = await person('Host', 'en', 1280, 800), tiny = await person('Tiny', 'en', 320, 640);
  await big.page.goto(base); await big.page.getByRole('button', { name: 'Create a room' }).click();
  await big.page.getByLabel('Your name').fill('WWWWWWWWWWWWWWWWWWWW'); await big.page.getByRole('dialog').getByRole('button', { name: 'Create a room' }).click();
  await big.page.locator('.field', { hasText: 'Questions' }).locator('select').selectOption('custom');
  await big.page.locator('.field', { hasText: 'Time to guess' }).locator('select').selectOption('120');
  const room = (await big.page.locator('.room-code').innerText()).trim();
  await tiny.page.goto(`${base}/r/${room}`); await tiny.page.getByLabel('Your name').fill('MMMMMMMMMMMMMMMMMMMM'); await tiny.page.getByRole('button', { name: 'Join a room' }).click();
  await tiny.page.locator('.lobby').waitFor();
  const bots = await Promise.all(Array.from({ length: 8 }, async (_, i) => {
    const ws = new WebSocket(base.replace('http', 'ws') + '/ws');
    await new Promise((r) => { ws.onopen = r; });
    let n = 0;
    const bot = (type: string, payload: unknown): void => ws.send(JSON.stringify({ id: ++n, type, payload }));
    bot('join', { code: room, name: `Long player name ${i}` });
    return { ws, bot, i };
  }));
  await big.page.locator('.roster li').nth(9).waitFor(); await look(big, '40-ten-lobby'); await look(tiny, '40-ten-lobby');
  await big.page.getByRole('button', { name: /Start/ }).click();
  await big.page.locator('textarea[name=text]').fill('A very long question '.repeat(14)); await big.page.getByLabel('Correct answer').fill('999999999999'); await big.page.getByLabel('Unit').fill('kilometres per hour per second squared');
  await big.page.getByRole('button', { name: 'Preview question' }).click(); await big.page.getByRole('button', { name: 'Start the round' }).click();
  await tiny.page.locator('#guess').fill('-123456789012345'); await tiny.page.locator('.countdown b').waitFor(); assert(Number(await tiny.page.locator('.countdown b').innerText()) > 90); await look(tiny, '41-ten-guess'); await tiny.page.locator('.guess-form .primary').click();
  for (const b of bots) b.bot('guess', { value: (b.i + 1) * 111111111111.5, lock: true });
  await big.page.getByRole('button', { name: 'Open betting' }).click();
  await tiny.page.locator('button.slot-body').first().click(); await tiny.page.locator('.take').waitFor(); await look(tiny, '42-ten-bet'); await look(big, '42-ten-bet');
  await tiny.page.locator('.area-head .primary').click();
  for (const b of bots) b.bot('bet', { slots: ['low', 'low'], lock: true });
  await big.page.getByRole('button', { name: 'Reveal the answer' }).click();
  await tiny.page.locator('.answer').waitFor(); await look(tiny, '43-ten-results'); await look(big, '43-ten-results');
  for (const b of bots) b.ws.close();
  all.push(big, tiny);
  ok('ten players with long names and huge numbers fit on every screen');

  for (const p of all) assert.deepEqual(p.problems, [], `${p.name}: browser errors`);
  ok('no browser errors on any screen');
  console.log(`\nE2E passed: ${steps.length} checks. Screenshots in test-results/`);
} catch (e) {
  for (const [c, ctx] of browser.contexts().entries()) for (const page of ctx.pages()) await page.screenshot({ path: join(shots, `FAIL-${c}.png`) }).catch(() => {});
  console.error('\nE2E FAILED after:', steps.at(-1) ?? 'start', '\n', e);
  process.exitCode = 1;
} finally {
  await browser.close();
  await app.close();
  rmSync(dir, { recursive: true, force: true });
}
