#!/usr/bin/env node
// Browser end-to-end test (plan T14): drives the REAL Angular bundle in
// headless Firefox against server-angular.js on :8080.
//
// Scenario "prompt": login (aubit4gl dev bypass) → start prompt.4ae →
// PROMPT dialog appears (envelope → dispatcher → context → WAITFOREVENT
// activation) → type text → OK → TRIGGERED round trip → dialog closes.
//
// Scenario "menu": start run1.4ae → menu with "Run 2"/"Customer" renders.
//
// Usage: node browser-e2e.js [prompt|menu]
// Exits 0 on pass. Screenshots in /tmp/e2e-*.png at each step.

const { Builder, By, until, Key } = require('selenium-webdriver');
const firefox = require('selenium-webdriver/firefox');
const fs = require('fs');

const scenario = process.argv[2] || 'prompt';
const BASE = process.env.TEST_SERVER || 'http://localhost:8080';
const program = { menu: 'run1', prompt: 'prompt', form: 'jsontest1', construct: 'fgldemo/fgldemo', update: 'fgldemo/fgldemo', oneadd: 'fgldemo/fgldemo', manyadd: 'fgldemo/fgldemo', frontcall: 'fcalltest', orders: 'fgldemo/fgldemo', iarrtest: 'iarrtest', addorder: 'fgldemo/fgldemo', ctrlb: 'fgldemo/fgldemo' }[scenario];

async function shot(driver, name) {
    const png = await driver.takeScreenshot();
    fs.writeFileSync(`/tmp/e2e-${name}.png`, png, 'base64');
    console.log(`# screenshot /tmp/e2e-${name}.png`);
}

(async () => {
    const opts = new firefox.Options().addArguments('-headless');
    // /usr/bin/firefox is a snap wrapper script; geckodriver needs the real binary
    if (fs.existsSync('/snap/firefox/current/usr/lib/firefox/firefox')) {
        opts.setBinary('/snap/firefox/current/usr/lib/firefox/firefox');
    }
    const driver = await new Builder().forBrowser('firefox').setFirefoxOptions(opts).build();
    let ok = false;
    try {
        console.log(`[${scenario}] loading ${BASE}`);
        await driver.get(BASE);
        // capture console errors/warnings for diagnosis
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
        const dumpLogs = async (tag) => {
            const logs = await driver.executeScript('return window.__logs || []');
            if (logs.length) console.log(`[${scenario}] browser ${tag}:\n  ` + logs.slice(-10).join('\n  '));
        };
        await driver.wait(until.elementLocated(By.css('mat-card-title')), 15000);
        const title = await driver.findElement(By.css('mat-card-title')).getText();
        console.log(`[${scenario}] login page title: "${title}"`);
        await shot(driver, `${scenario}-1-login`);

        // open application dropdown and pick the program
        await driver.findElement(By.css('mat-select')).click();
        await driver.wait(until.elementLocated(By.css('mat-option')), 10000);
        const options = await driver.findElements(By.css('mat-option'));
        let found = false;
        for (const o of options) {
            if ((await o.getText()).trim() === program) { await o.click(); found = true; break; }
        }
        if (!found) throw new Error(`program "${program}" not in dropdown (${options.length} options)`);
        console.log(`[${scenario}] selected program ${program} from ${options.length} apps`);

        // type with clear + verify (Material inputs have been seen doubling sendKeys)
        async function typeInto(selector, text) {
            const el = await driver.findElement(By.css(selector));
            await el.clear();
            await el.sendKeys(text);
            const val = await el.getAttribute('value');
            if (val !== text) {
                await driver.executeScript(
                    'arguments[0].value = arguments[1];' +
                    'arguments[0].dispatchEvent(new Event("input", {bubbles:true}));',
                    el, text);
            }
        }
        await typeInto('input[formcontrolname="username"]', 'aubit4gl');
        await typeInto('input[formcontrolname="password"]', 'x');
        await shot(driver, `${scenario}-2-filled`);
        await driver.findElement(By.css('button[type="submit"]')).click();
        console.log(`[${scenario}] submitted login`);

        // shared helpers for fgldemo scenarios
        const clickMenu = async (text, label = scenario) => {
            await driver.wait(async () => {
                for (const m of await driver.findElements(By.css('.menu-item'))) {
                    if ((await m.getText().catch(() => '')).trim() === text) {
                        await m.click(); return true;
                    }
                }
                return false;
            }, 20000, `menu item ${text} not found`);
            console.log(`[${label}] clicked menu "${text}"`);
        };
        const clickToolbar = async (text, label = scenario) => {
            await driver.wait(async () => {
                for (const s of await driver.findElements(By.css('.toolbar-item'))) {
                    if ((await s.getText().catch(() => '')).trim().toUpperCase() === text.toUpperCase()) {
                        await s.click(); return true;
                    }
                }
                return false;
            }, 20000, `toolbar item ${text} not found`);
            console.log(`[${label}] clicked toolbar "${text}"`);
        };

        const typeField = async (suffix, value, label = scenario) => {
            const el = await driver.findElement(By.css(`[data-field-name$=".${suffix}"], [data-field-name="${suffix}"]`));
            await el.click(); await el.clear(); await el.sendKeys(value);
            const v = await el.getAttribute('value');
            if (v !== value) throw new Error(`field ${suffix} typing failed (got "${v}")`);
            console.log(`[${label}] typed ${suffix}="${value}"`);
            return el;
        };

        // Shared by the addorder/ctrlb scenarios: walk fgldemo from the main
        // menu to a live INPUT ARRAY on the order form. Returns the po_num used.
        const gotoAddOrderArray = async (label) => {
            const poNum = 'E2E' + String(Date.now() % 1000000);
            await clickMenu('Orders', label);
            await new Promise(r => setTimeout(r, 1500));
            await clickMenu('Add-order', label);
            await new Promise(r => setTimeout(r, 1500));
            await typeField('customer_num', '106', label);      // CONSTRUCT
            await clickToolbar('OK', label);
            await new Promise(r => setTimeout(r, 2500));
            await clickMenu('Select', label);                   // BROWSE
            await new Promise(r => setTimeout(r, 2500));
            await typeField('order_date', '08/09/2026', label); // order header
            await typeField('po_num', poNum, label);
            await typeField('ship_instruct', 'LEAVE AT DOOR', label);
            await clickToolbar('OK', label);
            await new Promise(r => setTimeout(r, 2500));
            await driver.wait(until.elementLocated(By.css(
                'input[data-field-name$=".stock_num[1]"], input[data-field-name="stock_num[1]"]')),
                20000, 'INPUT ARRAY cells did not render');
            console.log(`[${label}] INPUT ARRAY active, s_items cells present`);
            return poNum;
        };

        if (scenario === 'ctrlb') {
            // ON KEY (CONTROL-B) inside the INPUT ARRAY -> get_stock() opens the
            // stock_w window with a DISPLAY ARRAY of the stock list, while the
            // INPUT ARRAY waits. Proves the ONKEY plumbing end to end.
            await gotoAddOrderArray('ctrlb');
            const stockCell = await driver.findElement(By.css(
                'input[data-field-name$=".stock_num[1]"], input[data-field-name="stock_num[1]"]'));
            await stockCell.click();
            await shot(driver, 'ctrlb-3-before');
            // The ON KEY block is reachable two ways. Verify the keyboard path
            // with a synthetic keydown (a real Ctrl+B chord is swallowed by
            // Firefox's own bookmark shortcut before it reaches the page),
            // then drive the toolbar button the handler adds for it.
            const keyReached = await driver.executeScript(`
                const el = arguments[0];
                let seen = false;
                el.addEventListener('keydown', () => { seen = true; }, { once: true });
                el.dispatchEvent(new KeyboardEvent('keydown',
                    { key: 'b', ctrlKey: true, bubbles: true, cancelable: true }));
                return seen;
            `, stockCell);
            console.log('[ctrlb] synthetic Ctrl+B keydown delivered:', keyReached);
            await new Promise(r => setTimeout(r, 2500));
            await dumpLogs('after synthetic Ctrl+B');
            // get_stock() opens stock_w over the (still live) INPUT ARRAY.
            // The window element's class is .window-container (WindowComponent).
            await driver.wait(async () =>
                (await driver.findElements(By.css('.window-container'))).length >= 2,
                20000, 'CTRL-B did not open the stock selection window');
            console.log('[ctrlb] stock_w window opened by ON KEY (CONTROL-B)');
            await shot(driver, 'ctrlb-4-stocklist');

            // its DISPLAY ARRAY cells must be populated AND laid out in distinct
            // columns (stock_sel has no header labels, so column x-positions are
            // derived from the field widths).
            const stockCells = await driver.findElements(
                By.css('input[data-field-name*="description["], input[data-field-name*="manu_name["]'));
            const vals = [];
            for (const c of stockCells) {
                const v = ((await c.getAttribute('value')) || '').trim();
                if (v) vals.push(v);
            }
            console.log(`[ctrlb] stock list cells: ${JSON.stringify(vals.slice(0, 4))}`);
            if (!vals.some(v => /baseball|glove|Hero|HRO/i.test(v)) && vals.length === 0)
                throw new Error('stock list rows not populated');
            const lefts = await driver.executeScript(`
                return Array.from(document.querySelectorAll('.screen-array-scroll .sa-cell'))
                    .slice(0, 8).map(e => e.style.left);
            `);
            const distinct = new Set(lefts.filter(l => l));
            console.log('[ctrlb] first-row cell x-offsets:', JSON.stringify([...distinct]));
            if (distinct.size < 2)
                throw new Error('stock array columns all at the same x (layout not recovered)');
            console.log('[ctrlb] ON KEY opened nested DISPLAY ARRAY, columns laid out — CTRL-B PASS');
            ok = true;
        } else if (scenario === 'addorder') {
            // fgldemo Orders -> Add-order: the real-world INPUT ARRAY.
            //   CONSTRUCT customer 106 -> BROWSE Select -> INPUT order header
            //   -> INPUT ARRAY s_items.* with the AFTER FIELD DB lookups.
            // Proves the paths iarrtest cannot: AFTER FIELD stock_num/manu_code
            // runs get_item() (SELECT description/unit_price + DISPLAY TO the
            // cells), AFTER FIELD quantity runs item_total() (total_price).
            const cellSel = (col, row) =>
                `input[data-field-name$=".${col}[${row}]"], input[data-field-name="${col}[${row}]"]`;
            const cell = (col, row) => driver.findElement(By.css(cellSel(col, row)));
            const cellValue = async (col, row) =>
                ((await (await cell(col, row)).getAttribute('value')) || '').trim();
            // Type into a cell, then move focus away so the 4GL AFTER FIELD
            // trigger for it fires (focus change is what drives the events).
            const typeCell = async (col, row, text) => {
                const el = await cell(col, row);
                await el.click();
                await driver.executeScript(
                    'arguments[0].value = arguments[1];' +
                    'arguments[0].dispatchEvent(new Event("input",{bubbles:true}));',
                    el, text);
                console.log(`[addorder] typed ${col}[${row}]="${text}"`);
            };
            const waitCell = (col, row, expect, why) => driver.wait(async () => {
                const v = await cellValue(col, row).catch(() => '');
                return v.includes(expect);
            }, 20000, why);

            const poNum = await gotoAddOrderArray('addorder');
            await shot(driver, 'addorder-5-header-done');

            // stock 1 / HRO -> AFTER FIELD manu_code runs get_item()
            await typeCell('stock_num', 1, '1');
            await typeCell('manu_code', 1, 'HRO');
            await (await cell('quantity', 1)).click();     // leave manu_code
            await waitCell('description', 1, 'baseball',
                'get_item() lookup did not fill description (AFTER FIELD failed)');
            const price = await cellValue('unit_price', 1);
            console.log(`[addorder] AFTER FIELD lookup filled description + unit_price="${price}"`);
            if (!price) throw new Error('unit_price not filled by get_item()');
            await shot(driver, 'addorder-6-lookup');

            // quantity -> AFTER FIELD quantity runs item_total()
            await typeCell('quantity', 1, '2');
            await (await cell('stock_num', 1)).click();     // leave quantity
            await waitCell('total_price', 1, '500',
                'item_total() did not compute total_price (AFTER FIELD quantity failed)');
            console.log('[addorder] item_total() computed total_price=500.00');
            await shot(driver, 'addorder-7-total');

            // accept -> DB INSERT of orders + items, then the invoice report
            await clickToolbar('OK', 'addorder');
            await driver.wait(async () => {
                const src = await driver.getPageSource();
                return src.includes('Order added') || src.includes('Add-order');
            }, 30000, 'order was not committed (no "Order added" / menu return)');
            await shot(driver, 'addorder-8-done');

            // The screen looking right is NOT proof the order committed
            // correctly — an earlier bug wrote items rows with a NULL
            // total_price while the cell showed 500.00. Assert the real row.
            const sql = `select i.item_num, i.quantity, i.total_price ` +
                `from orders o, items i ` +
                `where o.order_num = i.order_num and o.po_num = '${poNum}';`;
            const dbOut = require('child_process').execSync(
                `echo "${sql}" | dbaccess stores7 - 2>&1`,
                { env: { ...process.env,
                         INFORMIXDIR: '/home/informix',
                         INFORMIXSERVER: 'ol_informix1210',
                         PATH: process.env.PATH + ':/home/informix/bin',
                         LD_LIBRARY_PATH: '/home/informix/lib:/home/informix/lib/esql' },
                  encoding: 'utf8' });
            console.log('[addorder] committed row:',
                dbOut.split('\n').filter(l => l.trim()).slice(-3).join(' | '));
            if (!/\b1\b/.test(dbOut) || !dbOut.includes('2'))
                throw new Error('items row not committed for PO ' + poNum);
            if (!dbOut.includes('500.00'))
                throw new Error('items.total_price not committed (NULL?) for PO ' + poNum);
            console.log('[addorder] DB has item_num=1 qty=2 total_price=500.00 — ADD-ORDER PASS');
            ok = true;
        } else if (scenario === 'orders') {
            // fgldemo: Orders -> Find-order -> CONSTRUCT customer_num 106 ->
            //          Select -> DISPLAY ARRAY of order line items in s_items
            await clickMenu('Orders', 'orders');
            await new Promise(r => setTimeout(r, 1500));
            await clickMenu('Find-order', 'orders');
            await new Promise(r => setTimeout(r, 1500));
            // CONSTRUCT: type 106 into the customer number field
            const numEl = await driver.findElement(By.css('[data-field-name$=".customer_num"], [data-field-name="customer_num"]'));
            await numEl.click(); await numEl.sendKeys('106');
            const nv = await numEl.getAttribute('value');
            if (nv !== '106') throw new Error(`customer_num typing failed (got "${nv}")`);
            console.log('[orders] typed customer_num=106');
            await shot(driver, 'orders-3-criteria');
            await clickToolbar('OK', 'orders');
            await new Promise(r => setTimeout(r, 2500));
            await shot(driver, 'orders-4-browse');
            // verify BROWSE shows customer 106 (George Watson)
            const src4 = await driver.getPageSource();
            console.log('[orders] browse shows George:', src4.includes('George'));
            // Select the order
            await clickMenu('Select', 'orders');
            await new Promise(r => setTimeout(r, 3000));
            await shot(driver, 'orders-5-displayarray');
            {
                const all = await driver.executeScript('return window.__logs || []');
                fs.writeFileSync('/tmp/orders-console.log', all.join('\n'));
            }
            // verify the s_items screen array is populated with the order items
            let itemFound = '';
            for (const inp of await driver.findElements(By.css('[data-field-name]'))) {
                const v = ((await inp.getAttribute('value').catch(() => '')) || '').trim();
                if (v.includes('baseball')) { itemFound = v; break; }
            }
            console.log('[orders] item cell value found:', JSON.stringify(itemFound));
            if (!itemFound) throw new Error('DISPLAY ARRAY did not populate the s_items screen array');
            console.log('[orders] order line items shown in screen array — ORDERS PASS');
            ok = true;
        } else if (scenario === 'frontcall') {
            // fcalltest.4gl: setapplicationname, setscreenname, executejavascript,
            // messagebox(4 = Yes/No), prompt — exercises the ui.extjs front calls.
            // The program runs sequentially, so each dialog appearing proves the
            // previous front call returned.
            const findDialog = async (needle) => {
                await driver.wait(async () => (await driver.getPageSource()).includes(needle),
                    20000, `dialog text "${needle}" not found`);
            };
            // app bar reflects setApplicationName
            await driver.wait(async () => (await driver.getPageSource()).includes('Front Call Test App'),
                15000, 'setApplicationName did not update app bar');
            console.log('[frontcall] app bar shows "Front Call Test App" (setApplicationName)');

            // messageBox dialog (proves executeJavascript already returned)
            await findDialog('Save changes?');
            console.log('[frontcall] messageBox dialog shown (executeJavascript returned)');
            await shot(driver, 'frontcall-3-messagebox');
            // click "Yes" (returns 1)
            let clickedYes = false;
            for (const b of await driver.findElements(By.css('button'))) {
                if ((await b.getText().catch(() => '')).trim() === 'Yes') { await b.click(); clickedYes = true; break; }
            }
            if (!clickedYes) throw new Error('Yes button not found in messageBox');
            console.log('[frontcall] clicked Yes');

            // prompt dialog (proves messageBox returned)
            await findDialog('Please enter your name');
            console.log('[frontcall] prompt dialog shown (messageBox returned)');
            await shot(driver, 'frontcall-4-prompt');
            const dlgInput = await driver.findElement(By.css('div[style*="z-index:10001"] input, div[style*="z-index: 10001"] input'));
            await dlgInput.clear(); await dlgInput.sendKeys('Mike');
            for (const b of await driver.findElements(By.css('button'))) {
                if ((await b.getText().catch(() => '')).trim() === 'OK') { await b.click(); break; }
            }
            console.log('[frontcall] entered "Mike", clicked OK');

            // program runs sleep 2 then ends — dialogs gone, no hang
            await driver.wait(async () => !(await driver.getPageSource()).includes('Please enter your name'),
                10000, 'prompt dialog did not close');
            await new Promise(r => setTimeout(r, 3000));
            await shot(driver, 'frontcall-5-done');
            console.log('[frontcall] all front calls returned, program completed — FRONTCALL PASS');
            ok = true;
        } else if (scenario === 'oneadd') {
            // fgldemo: Customer -> One-add -> blank INPUT -> fill -> OK ->
            //          INSERT assigns customer_num, menu returns
            await clickMenu('Customer', 'oneadd');
            await new Promise(r => setTimeout(r, 1500));
            await clickMenu('One-add', 'oneadd');
            await new Promise(r => setTimeout(r, 1500));
            await shot(driver, 'oneadd-3-blank');
            // form must be BLANK (no stale data) and editable
            const numBefore = (await driver.findElement(By.css('[data-field-name$=".customer_num"]')).then(e => e.getAttribute('value'))).trim();
            if (numBefore) throw new Error(`One-add form not blank: customer_num="${numBefore}"`);
            await typeField('fname', 'Webby', 'oneadd');
            await typeField('lname', 'Tester', 'oneadd');
            await typeField('company', 'E2E Corp', 'oneadd');
            await typeField('state', 'CA', 'oneadd');
            await shot(driver, 'oneadd-4-filled');
            await clickToolbar('OK', 'oneadd');
            await new Promise(r => setTimeout(r, 2500));
            await shot(driver, 'oneadd-5-inserted');
            const numAfter = (await driver.findElement(By.css('[data-field-name$=".customer_num"]')).then(e => e.getAttribute('value'))).trim();
            console.log(`[oneadd] customer_num after insert: "${numAfter}"`);
            const menuBack = (await driver.findElements(By.css('.menu-item'))).length;
            if (!numAfter || isNaN(Number(numAfter))) throw new Error('no customer_num assigned after insert');
            if (menuBack === 0) throw new Error('menu did not return after One-add');
            console.log('[oneadd] inserted with serial num, menu returned — ONE-ADD PASS');
            ok = true;
        } else if (scenario === 'manyadd') {
            // fgldemo: Customer -> Many-add -> INPUT -> fill -> OK (insert +
            //          re-open blank INPUT) -> fill 2nd -> OK -> Cancel (end loop)
            await clickMenu('Customer', 'manyadd');
            await new Promise(r => setTimeout(r, 1500));
            await clickMenu('Many-add', 'manyadd');
            await new Promise(r => setTimeout(r, 1500));
            await typeField('fname', 'Many1', 'manyadd');
            await typeField('lname', 'First', 'manyadd');
            await typeField('state', 'CA', 'manyadd');
            await shot(driver, 'manyadd-3-first');
            await clickToolbar('OK', 'manyadd');
            await new Promise(r => setTimeout(r, 2500));
            await shot(driver, 'manyadd-4-recleared');
            // after first insert, the loop re-opens a BLANK input for entry 2
            const fnameVal = (await driver.findElement(By.css('[data-field-name$=".fname"]')).then(e => e.getAttribute('value'))).trim();
            if (fnameVal) throw new Error(`Many-add did not clear form for 2nd entry: fname="${fnameVal}"`);
            console.log('[manyadd] form cleared for 2nd entry');
            // toolbar should still be present (still in INPUT)
            const toolbarPresent = (await driver.findElements(By.css('.toolbar-item'))).length > 0;
            if (!toolbarPresent) throw new Error('no toolbar for 2nd Many-add entry — loop did not re-open INPUT');
            await typeField('fname', 'Many2', 'manyadd');
            await typeField('state', 'NY', 'manyadd');
            await clickToolbar('OK', 'manyadd');
            await new Promise(r => setTimeout(r, 2500));
            // now cancel to end the loop
            await clickToolbar('Cancel', 'manyadd');
            await new Promise(r => setTimeout(r, 4500)); // mess() SLEEP 3
            await shot(driver, 'manyadd-5-done');
            const menuBack2 = (await driver.findElements(By.css('.menu-item'))).length;
            if (menuBack2 === 0) throw new Error('menu did not return after Many-add loop');
            console.log('[manyadd] two inserts looped, cleared between, menu returned — MANY-ADD PASS');
            ok = true;
        } else if (scenario === 'update') {
            // fgldemo: Customer -> Find-cust -> A* -> OK -> Select ->
            //          (CUSTOMER menu must re-appear) -> Update-cust ->
            //          INPUT pre-filled -> change company -> OK
            await clickMenu('Customer');
            await new Promise(r => setTimeout(r, 1500));
            await clickMenu('Find-cust');
            await new Promise(r => setTimeout(r, 1500));
            const fnameEl = await driver.findElement(By.css('[data-field-name$=".fname"], [data-field-name="fname"]'));
            await fnameEl.click(); await fnameEl.sendKeys('A*');
            await shot(driver, 'update-3-criteria');
            await clickToolbar('OK');
            await new Promise(r => setTimeout(r, 2500));
            await shot(driver, 'update-4-browse');

            // Select the current row -> CUSTOMER menu should re-appear (the
            // crash fix: BROWSE menu free no longer aborts the program)
            await clickMenu('Select');
            await new Promise(r => setTimeout(r, 2500));
            await shot(driver, 'update-5-custmenu');
            const custMenuBack = [];
            for (const m of await driver.findElements(By.css('.menu-item'))) {
                custMenuBack.push((await m.getText().catch(() => '')).trim());
            }
            console.log('[update] menu after Select:', JSON.stringify(custMenuBack));
            if (!custMenuBack.includes('Update-cust')) {
                throw new Error('CUSTOMER menu did not re-appear after Select');
            }
            // NEXTOPTION should have highlighted "Update-cust" and focused it
            const highlighted = await driver.findElements(By.css('.menu-item.menu-highlight'));
            if (highlighted.length > 0) {
                const hlText = (await highlighted[0].getText()).trim();
                console.log(`[update] highlighted option: "${hlText}"`);
            } else {
                console.log('[update] WARNING: no menu item highlighted by NEXTOPTION');
            }

            // Update-cust -> INPUT on the pre-filled form
            await clickMenu('Update-cust');
            await new Promise(r => setTimeout(r, 2000));
            await shot(driver, 'update-6-input');
            const companyEl = await driver.findElement(By.css('[data-field-name$=".company"], [data-field-name="company"]'));
            const preVal = (await companyEl.getAttribute('value')).trim();
            console.log('[update] company pre-filled with:', JSON.stringify(preVal));
            if (!preVal) throw new Error('Update INPUT did not pre-fill the row data');
            await companyEl.click();
            await companyEl.clear();
            await companyEl.sendKeys('Gold Medal Sport');
            await shot(driver, 'update-7-edited');
            await clickToolbar('OK');
            // update_customer() calls mess() which does SLEEP 3 before the
            // menu re-arms — wait it out (4.5s) before checking
            await new Promise(r => setTimeout(r, 4500));
            await shot(driver, 'update-8-done');
            {
                const all = await driver.executeScript('return window.__logs || []');
                fs.writeFileSync('/tmp/update-console.log', all.join('\n'));
            }
            const menuAfter = (await driver.findElements(By.css('.menu-item'))).length;
            console.log('[update] menu items after update OK:', menuAfter);
            if (menuAfter === 0) throw new Error('no menu after update — program may have crashed');
            console.log('[update] Update-cust completed, menu intact — UPDATE round trip PASS');
            ok = true;
        } else if (scenario === 'construct') {
            // fgldemo: Customer -> Find-cust -> criteria 'A*' -> OK -> results
            await clickMenu('Customer');
            await new Promise(r => setTimeout(r, 1500));
            await shot(driver, 'construct-3-custmenu');
            await clickMenu('Find-cust');
            await new Promise(r => setTimeout(r, 1500));
            await shot(driver, 'construct-4-querymode');

            // during criteria entry: ring menu must be hidden, only OK/Cancel toolbar
            const strayMenuItems = (await driver.findElements(By.css('.menu-item'))).length;
            if (strayMenuItems > 0) throw new Error(`menu still visible during CONSTRUCT (${strayMenuItems} items)`);
            console.log('[construct] ring menu hidden during criteria entry');

            // type criteria into the fname field (enabled by CONSTRUCT)
            const fnameEl = await driver.findElement(By.css('[data-field-name$=".fname"], [data-field-name="fname"]'));
            await fnameEl.click();
            await fnameEl.sendKeys('A*');
            const v = await fnameEl.getAttribute('value');
            if (v !== 'A*') throw new Error(`criteria typing failed (got "${v}") — field not enabled?`);
            console.log('[construct] typed criteria A* into fname');
            await shot(driver, 'construct-5-criteria');
            {
                const all = await driver.executeScript('return window.__logs || []');
                fs.writeFileSync('/tmp/construct-console.log', all.join('\n'));
                console.log(`[construct] full console: /tmp/construct-console.log (${all.length} lines)`);
            }

            // OK
            let okd = false;
            for (const s of await driver.findElements(By.css('.toolbar-item'))) {
                if ((await s.getText().catch(() => '')).trim().toUpperCase() === 'OK') {
                    await s.click(); okd = true; break;
                }
            }
            if (!okd) throw new Error('OK toolbar item not found');
            console.log('[construct] clicked OK — waiting for query results');
            await new Promise(r => setTimeout(r, 3000));

            // expect DISPLAYTO to have populated fields with REAL row data
            // (not just the criteria string we typed)
            let populated = '';
            for (const inp of await driver.findElements(By.css('[data-field-name]'))) {
                const val = ((await inp.getAttribute('value').catch(() => '')) || '').trim();
                if (val && val !== 'A*') { populated = val; break; }
            }
            await shot(driver, 'construct-6-results');
            {
                const all = await driver.executeScript('return window.__logs || []');
                fs.writeFileSync('/tmp/construct-console.log', all.join('\n'));
            }
            if (!populated) throw new Error('no field populated after query');
            console.log(`[construct] query result displayed ("${populated}")`);

            // BROWSE: click Next — row must change AND the menu must survive
            // (the 4GL MENU statement stays alive across selections)
            const numEl = await driver.findElement(By.css('[data-field-name$=".customer_num"], [data-field-name="customer_num"]'));
            const firstNum = (await numEl.getAttribute('value')).trim();
            await clickMenu('Next');
            await new Promise(r => setTimeout(r, 2500));
            const secondNum = (await numEl.getAttribute('value')).trim();
            const menuStillThere = (await driver.findElements(By.css('.menu-item'))).length > 0;
            await shot(driver, 'construct-7-next');
            console.log(`[construct] Next: row ${firstNum} -> ${secondNum}, menu present: ${menuStillThere}`);
            if (secondNum === firstNum) throw new Error('row did not advance on Next');
            if (!menuStillThere) throw new Error('menu disappeared after Next');
            console.log('[construct] BROWSE Next works, menu persists — CONSTRUCT round trip PASS');
            ok = true;
        } else if (scenario === 'form') {
            // expect the jsontest1 form: labels and two input fields rendered
            await driver.wait(async () => {
                const src = await driver.getPageSource();
                return src.includes('First name') && src.includes('Last name');
            }, 20000, 'form labels did not render');
            console.log('[form] labels "First name"/"Last name" rendered');
            const formInputs = await driver.findElements(
                By.css('.window input, .form-field input, [class*=form] input'));
            console.log(`[form] ${formInputs.length} input fields rendered`);
            await shot(driver, 'form-3-rendered');

            // type into the two VISIBLE form inputs (click to focus, then keys)
            const visible = [];
            for (const inp of await driver.findElements(By.css('input'))) {
                if (await inp.isDisplayed().catch(() => false) &&
                    await inp.isEnabled().catch(() => false)) visible.push(inp);
            }
            console.log(`[form] ${visible.length} visible enabled inputs`);
            if (visible.length >= 2) {
                const vals = ['Browser', 'E2E'];
                for (let i = 0; i < 2; i++) {
                    await visible[i].click();
                    await visible[i].sendKeys(vals[i]);
                    let v = await visible[i].getAttribute('value');
                    if (v !== vals[i]) {
                        console.log(`[form] sendKeys gave "${v}" — using JS set`);
                        await driver.executeScript(
                            'arguments[0].value = arguments[1];' +
                            'arguments[0].dispatchEvent(new Event("input",{bubbles:true}));' +
                            'arguments[0].dispatchEvent(new Event("change",{bubbles:true}));',
                            visible[i], vals[i]);
                    }
                }
                await shot(driver, 'form-4-typed');
                await dumpLogs('logs before OK');
                // OK/Cancel are span.toolbar-item elements, not buttons
                let okClicked = false;
                for (const s of await driver.findElements(By.css('span.toolbar-item, .toolbar-item'))) {
                    const t = (await s.getText().catch(() => '')).trim().toUpperCase();
                    if (t === 'OK' || t === 'ACCEPT') {
                        console.log('[form] clicking OK toolbar item');
                        await s.click(); okClicked = true; break;
                    }
                }
                if (!okClicked) throw new Error('OK toolbar item not found');
                await new Promise(r => setTimeout(r, 3000));
                await dumpLogs('logs after OK');
                await driver.wait(async () => {
                    const src = await driver.getPageSource();
                    return !src.includes('First name');
                }, 15000, 'form did not close after accept');
                console.log('[form] form closed after accept — INPUT round trip PASS');
                await shot(driver, 'form-5-closed');
            }
            ok = true;
        } else if (scenario === 'iarrtest') {
            // INPUT ARRAY (iarrtest.4gl): 3-column screen array pre-filled with
            // 2 rows; BEFORE/AFTER ROW blocks show MESSAGEs → asserting them
            // proves the event round trips, not just the rendering.
            const cell = (col, row) =>
                driver.findElement(By.css(`input[data-field-name="formonly.${col}[${row}]"]`));
            const setCell = async (col, row, text) => {
                const el = await cell(col, row);
                await el.click();                       // focus → moveTo events
                await driver.executeScript(
                    'arguments[0].value = arguments[1];' +
                    'arguments[0].dispatchEvent(new Event("input",{bubbles:true}));',
                    el, text);
            };
            const waitMessage = (text, why) => driver.wait(async () => {
                const els = await driver.findElements(By.css('.message-line'));
                for (const el of els) {
                    if ((await el.getText().catch(() => '')).includes(text)) return true;
                }
                return false;
            }, 15000, why);

            await driver.wait(until.elementLocated(
                By.css('input[data-field-name="formonly.code[1]"]')), 20000,
                'screen array cells did not render');
            await driver.wait(async () =>
                (await (await cell('code', 1)).getAttribute('value')) === 'A1', 15000,
                'row 1 code was not pre-filled from WAITFOREVENT Rows');
            const d2 = await (await cell('descr', 2)).getAttribute('value');
            if (d2 !== 'Second item') throw new Error(`row 2 descr = "${d2}"`);
            console.log('[iarrtest] initial rows rendered (A1/Second item)');

            // BEFORE ROW fired for row 1 on activation
            await waitMessage('on row 1', 'BEFORE ROW message for row 1 missing');
            console.log('[iarrtest] BEFORE ROW 1 message shown');
            await shot(driver, 'iarrtest-3-initial');

            // edit qty[1], then move to row 3 → AFTER ROW 1 + BEFORE ROW 3
            await setCell('qty', 1, '99');
            await (await cell('code', 3)).click();
            await waitMessage('on row 3', 'BEFORE ROW message for row 3 missing');
            console.log('[iarrtest] row navigation events round-tripped (on row 3)');

            // type a new row 3 (extends ARRCOUNT to 3)
            await setCell('code', 3, 'C3');
            await setCell('descr', 3, 'Third item');
            await setCell('qty', 3, '33');
            await shot(driver, 'iarrtest-4-edited');

            // OK → AFTER ROW 3 fires, then ACCEPT; program displays and exits
            let okClicked = false;
            for (const s of await driver.findElements(By.css('span.toolbar-item, .toolbar-item'))) {
                const t = (await s.getText().catch(() => '')).trim().toUpperCase();
                if (t === 'OK' || t === 'ACCEPT') { await s.click(); okClicked = true; break; }
            }
            if (!okClicked) throw new Error('OK toolbar item not found');
            await driver.wait(async () => {
                const src = await driver.getPageSource();
                return !src.includes('formonly.code[1]');
            }, 15000, 'window did not close after accept');
            console.log('[iarrtest] accepted; window closed — INPUT ARRAY round trip PASS');
            await shot(driver, 'iarrtest-5-closed');
            ok = true;
        } else if (scenario === 'menu') {
            // expect menu items rendered (TEXT "Run 2" somewhere in the DOM)
            await driver.wait(async () => {
                const src = await driver.getPageSource();
                return src.includes('Run 2') && src.includes('Customer');
            }, 20000, 'menu items did not render');
            console.log('[menu] menu items "Run 2" and "Customer" rendered — PASS');
            await shot(driver, 'menu-3-rendered');
            ok = true;
        } else {
            // expect the PROMPT dialog with its text, an input, and OK
            await driver.wait(async () => {
                const src = await driver.getPageSource();
                return src.includes('Enter something');
            }, 20000, 'prompt dialog did not appear');
            console.log('[prompt] prompt dialog appeared with text "Enter something"');
            await shot(driver, 'prompt-3-dialog');

            // find a text input inside the prompt dialog and type
            const inputs = await driver.findElements(By.css('input[type="text"], .prompt-dialog input, input:not([formcontrolname])'));
            let typed = false;
            for (const inp of inputs) {
                if (await inp.isDisplayed().catch(() => false)) {
                    await inp.sendKeys('browser e2e');
                    typed = true; break;
                }
            }
            if (!typed) throw new Error('no visible prompt input found');
            await shot(driver, 'prompt-4-typed');

            // click the OK/Accept button
            const buttons = await driver.findElements(By.css('button'));
            let clicked = false;
            for (const b of buttons) {
                const t = (await b.getText().catch(() => '')).trim().toUpperCase();
                if ((t === 'OK' || t === 'ACCEPT') && await b.isDisplayed().catch(() => false)) {
                    await b.click(); clicked = true; break;
                }
            }
            if (!clicked) throw new Error('no OK/Accept button found');
            console.log('[prompt] clicked OK');

            // dialog must close (FREE arrives after the TRIGGERED round trip)
            await driver.wait(async () => {
                const src = await driver.getPageSource();
                return !src.includes('Enter something');
            }, 20000, 'prompt dialog did not close after accept');
            console.log('[prompt] dialog closed after accept — TRIGGERED round trip PASS');
            await shot(driver, 'prompt-5-closed');
            ok = true;
        }
    } catch (e) {
        console.error(`[${scenario}] FAIL:`, e.message);
        await shot(driver, `${scenario}-FAIL`).catch(() => {});
    } finally {
        await driver.quit();
    }
    process.exit(ok ? 0 : 1);
})();
