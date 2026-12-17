// Optional browser suite. Uses an isolated profile and synthetic writing only.
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

async function run() {
    const browser = await chromium.launch({channel:process.env.JOURNAL_BROWSER || 'chrome'});
    try {
        const context = await browser.newContext({
            timezoneId:'Asia/Tokyo', viewport:{width:1366,height:768}, colorScheme:'light'
        });
        const url = pathToFileURL(resolve(__dirname,'../index.html')).href;
        const errors = [], requests = [];
        let mock;
        // Intercept the entire network before the app is opened.
        await context.route(/^https?:/, async route=>{
            const req = route.request();
            requests.push(req.url());
            if (!mock) return route.abort();
            try { await mock(route,req) } catch (error) {
                errors.push(error.message);
                await route.abort().catch(()=>{});
            }
        });
        const page = await context.newPage();
        page.on('pageerror', err=>errors.push(err.message));
        page.setDefaultTimeout(3500);
        await page.clock.setFixedTime(new Date('2026-12-16T17:30:00Z'));
        const get = s=>page.locator(s).first();
        const click = s=>get(s).click();
        const fill = (s,t)=>get(s).fill(t);
        const text = s=>get(s).textContent();
        const value = s=>get(s).inputValue();
        const select = (s,v)=>get(s).selectOption(v);
        const esc = ()=>page.keyboard.press('Escape');
        const stored = k=>page.evaluate(key=>localStorage.getItem(key), k);
        const entries = async()=>JSON.parse(await stored('journalEntries'));
        const waitDraft = ()=>page.waitForFunction(()=>document.querySelector('#draftIndicator').textContent==='Draft saved');
        const importBackup = data=>get('#importFileInput').setInputFiles({
            name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))
        });
        await page.goto(url);
        assert.equal(await stored('journalEntries'),null);
        assert.equal(await text('#entryDate'),'December 17, 2026');
        const question = await text('#promptText');
        await click('#shuffleBtn');
        assert.notEqual(await text('#promptText'),question);
        await click('#usePrompt');
        assert((await value('#journalEntry')).includes(await text('#promptText')));
        await click('#focusBtn');
        assert(!(await get('.masthead').isVisible()));
        await esc();
        await fill('#entryTitle','Winter walk');
        await fill('#journalEntry','First synthetic entry.');
        await click('[data-mood="peaceful"]');
        await click('#addStep');
        await fill('#nextStep','Water the plants');
        await waitDraft();
        await page.reload();
        assert.equal(await value('#nextStep'),'Water the plants');
        assert.equal(await value('#entryTitle'),'Winter walk');
        assert.equal(await value('#journalEntry'),'First synthetic entry.');
        assert.equal(await get('[data-mood="peaceful"]').getAttribute('aria-pressed'),'true');
        await click('#getFeedbackBtn');
        const first = await text('#question');
        await click('#another');
        assert.notEqual(await text('#question'),first);
        await click('#answer');
        assert((await value('#journalEntry')).startsWith('First synthetic entry.\n\n'));
        await page.keyboard.press('Control+s');
        assert.equal((await entries())[0].date,'2026-12-17');
        assert.equal((await entries())[0].mood,'peaceful');
        assert.equal(await stored('journalDraft'),null);
        assert.equal(await stored('journalDraftInfo'),null);
        assert.equal(await page.locator('[data-mood][aria-pressed=true]').count(),0);
        await click('.task [data-task]');
        assert((await entries())[0].done);
        await fill('#journalEntry','A second thought');
        await click('[data-day="2026-12-16"]');
        await click('#confirmAction');
        await click('#saveOnlyBtn');
        assert.equal((await entries())[1].mood,null);
        assert.equal((await entries())[1].date,'2026-12-16');
        assert.equal(await text('#streakCount'),'2-day streak');
        await click('[data-page="history"]');
        await fill('#searchInput','winter');
        assert.equal(await page.locator('.history-item').count(),1);
        await click('[data-star]');
        await click('.history-item .read');
        await click('#editEntry');
        await fill('#editContent','Cancelled');
        await esc();
        assert.notEqual((await entries())[0].content,'Cancelled');
        await click('.history-item .read');
        await click('#editEntry');
        await fill('#editContent','Edited entry <b>literal markup</b>');
        await click('#saveEdited');
        assert.equal((await entries())[0].content,'Edited entry <b>literal markup</b>');
        await click('#clearSearch');
        await select('#filterType','star');
        assert.equal(await page.locator('.history-item').count(),1);
        assert.equal(await page.locator('.history-item b').count(),0);
        await click('[data-page="insights"]');
        await select('#period','7');
        assert.equal(await text('.metrics strong'),'2');
        await click('.days button:not(:disabled)');
        assert.equal(await value('#filterDay'),'2026-12-16');
        await click('#exportBtn');
        const downloaded = page.waitForEvent('download');
        await click('#exportAllBtn');
        const backup = JSON.parse(await readFile(await (await downloaded).path(),'utf8'));
        assert.deepEqual(backup.entries,await entries());
        assert(!JSON.stringify(backup).includes('apiKey'));
        await importBackup([...backup.entries,{id:100,content:'Imported',date:'2026-12-15'},null]);
        await get('#confirmModal').waitFor();
        assert.match(await text('#confirmMessage'),/1 new entry.*2 duplicate.*1 unreadable/);
        assert.equal((await entries()).length,2);
        await click('#confirmAction');
        assert.equal((await entries()).length,3);
        await click('.history-item .read');
        await click('#deleteEntry');
        await click('#confirmAction');
        assert.equal((await entries()).length,2);
        await click('#themeToggle');
        await page.reload();
        assert.equal(await get('html').getAttribute('data-theme'),'dark');
        assert.deepEqual(requests,[]);
        console.log('Passed: local dates, prompts, drafts, save, mood reset, steps, streaks, history, edit, delete, insights, backup and merge.');

        // Requests never reach a provider. Check preview and dispatch separately.
        await click('#settingsToggle');
        await select('#providerSelect','openai');
        await fill('#apiKey','not-a-working-key');
        await select('#contextEntries','5');
        await esc();
        await fill('#entryTitle','Private title');
        await fill('#journalEntry','Only this writing');
        await click('#addStep');
        await fill('#nextStep','Private next step');
        await click('#getFeedbackBtn');
        assert.equal(await get('#includeHistory').isChecked(),false);
        assert(!(await text('#requestPreview')).includes('Imported'));
        await get('#includeHistory').check();
        assert((await text('#requestPreview')).includes('Imported'));
        assert.deepEqual(requests,[]);
        const preview = await text('#requestPreview');
        let finish;
        const held = new Promise(resolve=>{finish=resolve});
        mock = async (route,req)=>{
            const body = req.postDataJSON();
            assert.equal(body.messages[0].role,'developer');
            assert.equal(body.max_completion_tokens,400);
            assert.equal(preview,req.url()+'\n\n'+body.messages.map(m=>m.role+':\n'+m.content).join('\n\n'));
            assert.equal(body.messages[1].content.includes('Private'),false);
            await held;
            await route.fulfill({json:{choices:[{message:{content:'Fictional feedback.'}}]}});
        };
        await click('#send');
        await get('#abortRequest').waitFor();
        assert.equal((await entries())[0].content,'Only this writing');
        await fill('#journalEntry','New draft during response');
        await waitDraft();
        finish();
        await get('#feedbackSection .prose').waitFor();
        assert.equal((await entries())[0].feedback,'Fictional feedback.');
        assert.equal(await value('#journalEntry'),'New draft during response');
        assert.equal(await stored('journalDraft'),'New draft during response');
        assert.equal(await stored('journalRememberedApiKeys'),null);
        assert.equal((await stored('journalSettings')).includes('not-a-working-key'),false);

        await click('#getFeedbackBtn');
        assert.equal(await get('#includeHistory').isChecked(),false);
        mock = async (route,req)=>{
            assert(!req.postData().includes('Only this writing'));
            await route.fulfill({status:429,json:{error:{message:'Test rejection'}}});
        };
        await click('#send');
        await page.waitForFunction(()=>document.querySelector('#feedbackSection').textContent.includes('429'));
        assert.equal((await entries()).length,4);
        await click('#feedbackSection [data-open]');
        await click('#reflectSaved');
        await click('#configure');
        await select('#providerSelect','custom');
        await fill('#customEndpoint','https://journal.invalid/v1/chat/completions');
        await fill('#customModel','mock-model');
        await esc();
        await get('#reflection').waitFor();
        mock = async (route,req)=>{
            assert.equal(req.url(),'https://journal.invalid/v1/chat/completions');
            assert.equal(req.headers().authorization,undefined);
            assert.equal(req.postDataJSON().model,'mock-model');
            await route.fulfill({json:{choices:[{message:{content:[{text:'Retry response'}]}}]}});
        };
        await click('#send');
        await get('#feedbackSection .prose').waitFor();
        assert.equal((await entries()).length,4);
        assert.equal((await entries())[0].feedback,'Retry response');
        await click('#settingsToggle');
        await select('#providerSelect','venice');
        await fill('#apiKey','fake-venice-test-key');
        await esc();
        await fill('#journalEntry','Venice mock');
        await click('#getFeedbackBtn');
        mock = async (route,req)=>{
            assert.equal(req.url(),'https://api.venice.ai/api/v1/chat/completions');
            assert.equal(req.postDataJSON().messages[0].role,'system');
            await route.fulfill({json:{choices:[{message:{content:'Third provider'}}]}});
        };
        await click('#send');
        await get('#feedbackSection .prose').waitFor();
        assert.equal((await entries())[0].feedback,'Third provider');
        assert.equal(requests.length,4);
        await click('#settingsToggle');
        await click('#forgetKeys');
        await esc();
        assert.equal(await page.evaluate(()=>sessionStorage.getItem('journalApiKeys').includes('key')),false);
        assert.deepEqual(errors,[]);
        console.log('Passed: explicit consent, preview fidelity, no step/title leakage, concurrent writing, provider failure, retry and all three mock routes.');

        for (const width of [320,390,680,768,900,1024,1366,1440]) {
            await page.setViewportSize({width,height:820});
            for (const name of ['journal','history','insights']) {
                await click('.tabs [data-page='+name+']');
                assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), name+' overflow at '+width);
            }
        }
        await click('.tabs [data-page=journal]');
        await fill('#journalEntry','Do not lose this');
        await waitDraft();
        await page.evaluate(()=>{
            const set = Storage.prototype.setItem;
            Storage.prototype.setItem = function(key, value) {
                if (key==='journalEntries') throw Error('simulate full storage');
                return set.call(this,key,value);
            };
        });
        const before = await stored('journalEntries');
        await click('#saveOnlyBtn');
        assert.equal(await value('#journalEntry'),'Do not lose this');
        assert.equal(await stored('journalDraft'),'Do not lose this');
        assert.equal(await stored('journalEntries'),before);
        await page.reload();
        await page.evaluate(()=>localStorage.setItem('journalEntries','[{"id":1,"content":"Another tab","date":"2022-02-02"}]'));
        await click('#saveOnlyBtn');
        assert.equal((await entries())[0].content,'Another tab');
        assert.equal(await value('#journalEntry'),'Do not lose this');
        await page.evaluate(()=>localStorage.setItem('journalEntries','unreadable'));
        await page.reload();
        await click('#themeToggle');
        await click('#saveOnlyBtn');
        assert.equal(await stored('journalEntries'),'unreadable');
        assert.equal(await value('#journalEntry'),'Do not lose this');
        assert(await get('#storageWarning').isVisible());
        assert.deepEqual(errors,[]);
        console.log('Passed: layout at eight widths, quota failure, competing writes, malformed data, zero uncaught errors.');
        await page.evaluate(()=>{
            localStorage.setItem('journalDraft','Pre-upgrade draft');
            localStorage.removeItem('journalDraftInfo');
            localStorage.setItem('journalEntries', JSON.stringify([{
                id:197, datetime:'2024-03-15T09:05:00.000Z', date:'2024-03-15',
                content:'An older note', mood:'neutral', feedback:'An earlier response'
            }]));
            localStorage.setItem('journalSettings',JSON.stringify({provider:'venice',contextEntries:50,
                contextBudget:50000,apiKey:'sample-old-venice-key'}));
        });
        await page.reload();
        assert.equal(await value('#journalEntry'),'Pre-upgrade draft');
        assert.equal(await value('#contextEntries'),'50');
        assert(!(await stored('journalSettings')).includes('sample-old-venice-key'));
        assert.equal(await value('#apiKey'),'sample-old-venice-key');
        await click('#getFeedbackBtn');
        assert(!(await get('#includeHistory').isChecked()));
        assert(!(await text('#requestPreview')).includes('An older note'));
        await esc();
        await click('#saveOnlyBtn');
        assert.equal((await entries())[1].feedback,'An earlier response');
        assert.equal((await entries())[1].mood,'neutral');
        await click('#exportBtn');
        await click('#clearAllBtn');
        await Promise.all([page.waitForEvent('load'),click('#confirmAction')]);
        assert.equal(await stored('journalEntries'),null);
        assert.equal(await stored('journalDraft'),null);
        assert.equal(await value('#apiKey'),'');
        assert.deepEqual(errors,[]);
        console.log('Passed: v2 entries, legacy key migration, drafts, history consent and erase.');
    } finally { await browser.close() }
}
run().catch(error=>{console.error(error);process.exitCode=1});
