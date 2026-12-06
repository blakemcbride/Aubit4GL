#!/usr/bin/env node
// Screenshot utility: login to the Angular UI, start a program, wait, snap.
// Optionally click a menu item by its text first.
// Usage: node screenshot-program.js <program> [outfile] [waitMs] [clickMenuText]

const { Builder, By, until } = require('selenium-webdriver');
const firefox = require('selenium-webdriver/firefox');
const fs = require('fs');

const program = process.argv[2] || 'run1';
const out = process.argv[3] || `/tmp/shot-${program.replace(/\W+/g, '_')}.png`;
const waitMs = parseInt(process.argv[4] || '6000', 10);
const clickText = process.argv[5] || null;
const BASE = process.env.TEST_SERVER || 'http://localhost:8080';

(async () => {
    const opts = new firefox.Options().addArguments('-headless');
    if (fs.existsSync('/snap/firefox/current/usr/lib/firefox/firefox')) {
        opts.setBinary('/snap/firefox/current/usr/lib/firefox/firefox');
    }
    const driver = await new Builder().forBrowser('firefox').setFirefoxOptions(opts).build();
    try {
        await driver.get(BASE);
        await driver.executeScript(`
            window.__logs = [];
            for (const m of ['log','warn','error']) {
                const orig = console[m];
                console[m] = (...a) => {
                    window.__logs.push(m.toUpperCase() + ': ' + a.map(x => {
                        try { return typeof x === 'string' ? x : JSON.stringify(x); }
                        catch (e) { return String(x); }
                    }).join(' '));
                    orig(...a);
                };
            }
        `);
        await driver.wait(until.elementLocated(By.css('mat-select')), 15000);
        await driver.findElement(By.css('mat-select')).click();
        await driver.wait(until.elementLocated(By.css('mat-option')), 10000);
        for (const o of await driver.findElements(By.css('mat-option'))) {
            if ((await o.getText()).trim() === program) { await o.click(); break; }
        }
        for (const [sel, text] of [
            ['input[formcontrolname="username"]', 'aubit4gl'],
            ['input[formcontrolname="password"]', 'x']]) {
            const el = await driver.findElement(By.css(sel));
            await el.clear(); await el.sendKeys(text);
            if (await el.getAttribute('value') !== text) {
                await driver.executeScript(
                    'arguments[0].value=arguments[1];arguments[0].dispatchEvent(new Event("input",{bubbles:true}));',
                    el, text);
            }
        }
        await driver.findElement(By.css('button[type="submit"]')).click();
        await new Promise(r => setTimeout(r, waitMs));
        if (clickText) {
            let clicked = false;
            for (const m of await driver.findElements(By.css('.menu-item'))) {
                if ((await m.getText().catch(() => '')).trim() === clickText) {
                    console.log(`clicking menu item "${clickText}"`);
                    await m.click(); clicked = true; break;
                }
            }
            if (!clicked) console.log(`menu item "${clickText}" NOT FOUND`);
            await new Promise(r => setTimeout(r, waitMs));
        }
        fs.writeFileSync(out, await driver.takeScreenshot(), 'base64');
        console.log(`saved ${out}`);
        const logs = await driver.executeScript('return window.__logs || []');
        fs.writeFileSync(out + '.console.log', logs.join('\n'));
        console.log(`console log: ${out}.console.log (${logs.length} lines)`);
    } finally {
        await driver.quit();
    }
})();
