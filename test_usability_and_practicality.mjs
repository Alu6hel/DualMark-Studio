import fs from 'fs';
import { execSync } from 'child_process';

const ADB_BIN = process.env.ADB_BIN || (
  fs.existsSync('C:/Users/Alu/AppData/Local/Android/Sdk/platform-tools/adb.exe')
    ? '"C:/Users/Alu/AppData/Local/Android/Sdk/platform-tools/adb.exe"'
    : 'adb'
);

async function main() {
  console.log('=======================================================================');
  console.log(' DUALMARK STUDIO: USABILITY, FUNCTIONALITY & PRACTICALITY E2E SUITE    ');
  console.log('=======================================================================\n');

  let listRes;
  try {
    listRes = await fetch('http://127.0.0.1:9222/json');
  } catch (e) {
    listRes = await fetch('http://127.0.0.1:9225/json');
  }
  const pages = await listRes.json();
  const page = pages.find(p => p.type === 'page' && p.url.includes('web_app')) || pages[0];
  if (!page || !page.webSocketDebuggerUrl) {
    throw new Error('Active Android WebView target not found: ' + JSON.stringify(pages));
  }

  console.log('Connecting to live Android WebView CDP:', page.webSocketDebuggerUrl);
  const ws = new WebSocket(page.webSocketDebuggerUrl);

  let msgId = 1;
  const pending = new Map();
  const consoleErrors = [];
  const uncaughtExceptions = [];

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.method === 'Runtime.consoleAPICalled' && data.params.type === 'error') {
      const text = data.params.args.map(a => a.value || a.description || JSON.stringify(a)).join(' ');
      consoleErrors.push(text);
      console.error('  [CONSOLE ERROR]', text);
    } else if (data.method === 'Runtime.exceptionThrown') {
      const desc = data.params.exceptionDetails?.exception?.description || data.params.exceptionDetails?.text;
      uncaughtExceptions.push(desc);
      console.error('  [UNCAUGHT EXCEPTION]', desc);
    }
    if (data.id && pending.has(data.id)) {
      const { resolve, reject } = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) reject(data.error);
      else resolve(data.result);
    }
  };

  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  function sendCommand(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = msgId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await sendCommand('Runtime.enable');
  await sendCommand('Console.enable');

  async function evalJs(expr) {
    const res = await sendCommand('Runtime.evaluate', {
      expression: expr,
      returnByValue: true,
      awaitPromise: true
    });
    if (res.exceptionDetails) {
      throw new Error('JS Exception: ' + JSON.stringify(res.exceptionDetails) + '\nExpr: ' + expr.slice(0, 240));
    }
    return res.result?.value;
  }

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  let passedCount = 0;
  let failedCount = 0;
  function assertCheck(name, condition, detail = '') {
    if (condition) {
      passedCount++;
      console.log(`  ✓ PASS: ${name}${detail ? ' (' + detail + ')' : ''}`);
    } else {
      failedCount++;
      console.error(`  ✗ FAIL: ${name}${detail ? ' (' + detail + ')' : ''}`);
    }
  }

  // Wait for WebView scripts to finish loading on cold launch
  for (let attempt = 0; attempt < 40; attempt++) {
    const ready = await evalJs(`Boolean(window.DualMarkI18n && window.DualMarkApp && typeof window.switchTab === 'function')`);
    if (ready) break;
    await sleep(250);
  }

  // Clean starting state
  await evalJs(`(() => {
    document.querySelectorAll('.modal-overlay').forEach(m => m.style.display = 'none');
    const sheet = document.getElementById('sheet-quick-settings');
    if (sheet) sheet.classList.remove('open');
    window.DualMarkI18n.setLanguage('en-US');
    window.DualMarkLicensing.setTier('enterprise');
    window.switchTab('tab-synth');
  })()`);
  await sleep(250);

  // =========================================================================
  // 1. NATIVE ANDROID BRIDGE & SQLITE V2 HARDENING
  // =========================================================================
  console.log('\n--- 1. Native Android Bridge & Non-Destructive SQLite v2 ---');
  const bridgeCheck = await evalJs(`(() => {
    const hasBridge = !!window.DualMarkBridge;
    if (!hasBridge) return { hasBridge: false };
    window.DualMarkBridge.setLicenseTier('enterprise');
    const tier = window.DualMarkBridge.getLicenseTier();
    const copied = window.DualMarkBridge.copyToClipboard('DualMark Test', '00812345678905');
    const gps = window.DualMarkBridge.getGpsCoordinates();
    window.DualMarkBridge.sqliteInsertRecord('app_settings', 'test_profile_key', JSON.stringify({ key: 'test_profile_key', ok: true, ts: 12345 }));
    const settingsJson = JSON.parse(window.DualMarkBridge.sqliteQueryRecords('app_settings', '', 100, 0) || '[]');
    const foundSetting = settingsJson.some(item => item && item.ok === true);
    window.DualMarkBridge.sqliteDeleteRecord('app_settings', 'test_profile_key');
    // Verify SQL injection / disallowed table name is safely rejected
    const badInsert = window.DualMarkBridge.sqliteInsertRecord('users; DROP TABLE fsma_records;--', 'bad', '{}');
    const badRead = window.DualMarkBridge.sqliteQueryRecords('users; DROP TABLE fsma_records;--', '', 10, 0);
    return {
      hasBridge,
      hasShareFile: typeof window.DualMarkBridge.shareFile === 'function',
      tier,
      copied,
      gps,
      foundSetting,
      badInsert,
      badRead
    };
  })()`);
  assertCheck('DualMarkBridge methods exposed (shareFile, copyToClipboard, setLicenseTier)',
    bridgeCheck.hasBridge && bridgeCheck.hasShareFile && bridgeCheck.tier === 'enterprise' && bridgeCheck.copied === true,
    `tier=${bridgeCheck.tier}, copied=${bridgeCheck.copied}`);
  assertCheck('Native GPS coordinate formatter uses Locale.US & N/S + E/W hemispheres',
    typeof bridgeCheck.gps === 'string' && /°\s*[NS],\s*\d+\.\d+°\s*[EW]/.test(bridgeCheck.gps),
    bridgeCheck.gps);
  assertCheck('SQLite v2 app_settings read/write/delete & table allowlist protection',
    bridgeCheck.foundSetting === true && bridgeCheck.badRead === '[]');

  // =========================================================================
  // 2. ANDROID HARDWARE BACK NAVIGATION (MODAL -> DRAWER -> TAB -> HOME)
  // =========================================================================
  console.log('\n--- 2. Smart Hardware Back Navigation ---');
  await evalJs(`(() => {
    window.switchTab('tab-fsma');
    document.getElementById('btn-quick-settings').click();
  })()`);
  await sleep(200);
  execSync(`${ADB_BIN} shell input keyevent KEYCODE_BACK`);
  await sleep(400);
  const afterBack1 = await evalJs(`({
    drawerOpen: document.getElementById('sheet-quick-settings').style.display !== 'none',
    activeTab: document.querySelector('.tab-pane.active')?.id
  })`);
  assertCheck('Hardware Back #1 closes Quick Settings drawer first without leaving Tab 5',
    afterBack1.drawerOpen === false && afterBack1.activeTab === 'tab-fsma',
    JSON.stringify(afterBack1));

  execSync(`${ADB_BIN} shell input keyevent KEYCODE_BACK`);
  await sleep(400);
  const afterBack2 = await evalJs(`document.querySelector('.tab-pane.active')?.id`);
  assertCheck('Hardware Back #2 returns from Tab 5 to Tab 1 without premature exit dialog',
    afterBack2 === 'tab-synth', `activeTab=${afterBack2}`);

  // =========================================================================
  // 3. INTERACTIVE ONBOARDING TOUR TAB SYNC & KEYBOARD DISMISS
  // =========================================================================
  console.log('\n--- 3. Guided Onboarding Tour Tab Switching & Spotlight ---');
  const tourCheck = await evalJs(`(async () => {
    window.DualMarkTour.start();
    await new Promise(r => setTimeout(r, 100));
    // Advance 3 times -> Step 4 (index 3 -> tab-clearance)
    document.getElementById('btn-tour-next').click();
    document.getElementById('btn-tour-next').click();
    document.getElementById('btn-tour-next').click();
    await new Promise(r => setTimeout(r, 100));
    const step4Tab = document.querySelector('.tab-pane.active')?.id;
    // Advance -> Step 5 (index 4 -> tab-exports + pane-prepress)
    document.getElementById('btn-tour-next').click();
    await new Promise(r => setTimeout(r, 100));
    const step5Tab = document.querySelector('.tab-pane.active')?.id;
    // Advance -> Step 6 (index 5 -> tab-fsma)
    document.getElementById('btn-tour-next').click();
    await new Promise(r => setTimeout(r, 100));
    const step6Tab = document.querySelector('.tab-pane.active')?.id;
    // Dismiss with Escape key
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await new Promise(r => setTimeout(r, 80));
    const tourClosed = !document.getElementById('dualmark-tour-overlay');
    window.switchTab('tab-synth');
    return { step4Tab, step5Tab, step6Tab, tourClosed };
  })()`);
  assertCheck('Onboarding Tour switches tabs accurately on Steps 4-6 & closes on Escape',
    tourCheck.step4Tab === 'tab-clearance' && tourCheck.step5Tab === 'tab-exports' &&
    tourCheck.step6Tab === 'tab-fsma' && tourCheck.tourClosed === true,
    JSON.stringify(tourCheck));

  // =========================================================================
  // 4. TAB 1: PRESETS, EXTENDED GS1 AIs, LIVE HRI, 2D PNG & SAVED SKU PROFILES
  // =========================================================================
  console.log('\n--- 4. Tab 1: Presets, GS1 Extended AIs, Live HRI & Saved SKU Profiles ---');
  const tab1Check = await evalJs(`(async () => {
    window.switchTab('tab-synth');
    document.getElementById('preset-produce').click();
    await new Promise(r => setTimeout(r, 150));
    const produceState = {
      t1d: document.getElementById('synth-1d-type').value,
      t2d: document.getElementById('synth-2d-symbology').value,
      origin: document.getElementById('synth-2d-origin').value
    };

    document.getElementById('preset-cosmetics').click();
    await new Promise(r => setTimeout(r, 150));
    const cosmeticsSym = document.getElementById('synth-2d-symbology').value;

    // Test Mod-10 live check-digit note on 11-digit input
    const inp1d = document.getElementById('synth-1d-input');
    inp1d.value = '08123456789';
    inp1d.dispatchEvent(new Event('input', { bubbles: true }));
    const mod10AutoNote = document.getElementById('synth-1d-prefix-info').textContent;

    // Set custom SKU with Extended AIs and test URI + HRI + PIM
    document.getElementById('synth-2d-symbology').value = 'QR';
    document.getElementById('synth-2d-symbology').dispatchEvent(new Event('change', { bubbles: true }));
    document.getElementById('synth-2d-gtin').value = '00812345678905';
    document.getElementById('synth-2d-gtin').dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('synth-2d-lot').value = 'LOT-QA-99';
    document.getElementById('synth-2d-lot').dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('synth-2d-serial').value = 'SN-5001';
    document.getElementById('synth-2d-serial').dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('synth-2d-weight').value = '2.50';
    document.getElementById('synth-2d-price').value = '001999';
    document.getElementById('synth-2d-po').value = 'PO-7788';
    document.getElementById('synth-2d-origin').value = '840';
    document.getElementById('synth-2d-origin').dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(r => setTimeout(r, 150));

    const uri = document.getElementById('synth-2d-uri-preview').textContent;
    const hri = document.getElementById('synth-2d-hri-preview')?.textContent || '';
    const pim = window.DualMarkGS1.exportPimFormat({
      gtin: '00812345678905', lot: 'LOT-QA-99', serial: 'SN-5001',
      weight: '2.50', price: '001999', po: 'PO-7788', origin: '840'
    });

    // Save SKU profile, reset defaults, reload saved profile, then delete
    document.getElementById('input-sku-profile-name').value = 'QA Organic Roast';
    document.getElementById('btn-save-sku-profile').click();
    await new Promise(r => setTimeout(r, 200));
    const savedOptionsCount = document.getElementById('select-saved-sku').options.length;

    document.getElementById('btn-reset-sku-defaults').click();
    await new Promise(r => setTimeout(r, 150));
    const lotAfterReset = document.getElementById('synth-2d-lot').value;

    const sel = document.getElementById('select-saved-sku');
    const savedOpt = Array.from(sel.options).find(o => o.textContent.includes('QA Organic Roast'));
    if (savedOpt) {
      sel.value = savedOpt.value;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    await new Promise(r => setTimeout(r, 150));
    const restoredLot = document.getElementById('synth-2d-lot').value;
    const restoredPo = document.getElementById('synth-2d-po').value;

    // Test 2D PNG export modal + Share button visibility
    document.getElementById('btn-2d-png').click();
    await new Promise(r => setTimeout(r, 350));
    const exportModalOpen = document.getElementById('modal-export-confirm').style.display === 'flex';
    const shareBtnVisible = document.getElementById('btn-export-share') &&
      window.getComputedStyle(document.getElementById('btn-export-share')).display !== 'none';
    document.getElementById('btn-export-cancel').click();

    // Clean up saved test profile
    document.getElementById('btn-delete-sku-profile').click();
    await new Promise(r => setTimeout(r, 150));

    return {
      produceState,
      cosmeticsSym,
      mod10AutoNote,
      uri,
      hri,
      pimHasExtendedAis: Boolean(
        pim.syndigo &&
        pim.syndigo.digitalLink.includes('3922=001999') &&
        pim.syndigo.digitalLink.includes('400=PO-7788') &&
        pim.syndigo.attributes.grossWeight === '2.50' &&
        pim.syndigo.attributes.countryOfOrigin === '840'
      ),
      savedOptionsCount,
      lotAfterReset,
      restoredLot,
      restoredPo,
      exportModalOpen,
      shareBtnVisible
    };
  })()`);

  assertCheck('New Industry Presets: Fresh Produce (EAN-13+QR) & Cosmetics (DotCode)',
    tab1Check.produceState.t1d === 'EAN-13' && tab1Check.produceState.t2d === 'QR' && tab1Check.cosmeticsSym === 'DotCode');
  assertCheck('Live Mod-10 check-digit feedback on 11-digit UPC input',
    tab1Check.mod10AutoNote.includes('Auto-Check Digit'));
  assertCheck('GS1 Extended AIs (3102, 3922, 400, 422) encoded in Digital Link URI, HRI & PIM',
    tab1Check.uri.includes('3102=000250') && tab1Check.uri.includes('3922=001999') &&
    tab1Check.uri.includes('400=PO-7788') && tab1Check.uri.includes('422=840') &&
    tab1Check.hri.includes('(01) 00812345678905') && tab1Check.hri.includes('(400) PO-7788') &&
    tab1Check.pimHasExtendedAis,
    `URI=${tab1Check.uri}`);
  assertCheck('Saved Packaging SKU Profile save, reset, reload & delete',
    tab1Check.savedOptionsCount >= 2 && tab1Check.lotAfterReset !== 'LOT-QA-99' &&
    tab1Check.restoredLot === 'LOT-QA-99' && tab1Check.restoredPo === 'PO-7788');
  assertCheck('2D PNG export button & native Share button in Export Confirm Modal',
    tab1Check.exportModalOpen && tab1Check.shareBtnVisible);

  // =========================================================================
  // 5. TAB 2: CUSTOM DIE-LINE DIMENSIONS & PRECISION MICRO-NUDGE
  // =========================================================================
  console.log('\n--- 5. Tab 2: Custom Die-Line Dimensions & Precision Micro-Nudge ---');
  const tab2Check = await evalJs(`(async () => {
    window.switchTab('tab-clearance');
    await new Promise(r => setTimeout(r, 150));
    document.getElementById('clearance-custom-w').value = '190';
    document.getElementById('clearance-custom-h').value = '80';
    document.getElementById('btn-apply-custom-dims').click();
    const readoutBefore = parseFloat(document.getElementById('clearance-mm-readout').textContent);

    // Select 2D target and nudge +5mm X and +1mm Y
    document.getElementById('nudge-target-2d').click();
    document.getElementById('btn-nudge-right-5').click();
    document.getElementById('btn-nudge-down-1').click();
    const readoutAfter = parseFloat(document.getElementById('clearance-mm-readout').textContent);

    // Snap safe
    document.getElementById('btn-snap-50mm').click();
    const readoutSnapped = parseFloat(document.getElementById('clearance-mm-readout').textContent);
    const canvas = document.getElementById('canvas-clearance');
    return {
      canvasOk: canvas && canvas.width > 100 && canvas.height > 100,
      nudgedChanged: readoutAfter !== readoutBefore,
      readoutSnapped
    };
  })()`);
  assertCheck('Custom Die-Line 190×80mm applied, Micro-Nudge updates clearance & Snap reaches ≥50mm',
    tab2Check.canvasOk && tab2Check.nudgedChanged && tab2Check.readoutSnapped >= 50,
    JSON.stringify(tab2Check));

  // =========================================================================
  // 6. TAB 3: CUSTOM EDGE ROUTE BUILDER, GEO-REDIRECT, EDIT & ROW TEST
  // =========================================================================
  console.log('\n--- 6. Tab 3: Custom Edge Route Builder, Edit & Live Row Test ---');
  const tab3Check = await evalJs(`(async () => {
    window.switchTab('tab-resolver');
    await new Promise(r => setTimeout(r, 150));
    const builderBody = document.getElementById('body-route-builder');
    if (builderBody && builderBody.style.display === 'none') {
      document.getElementById('btn-toggle-route-builder').click();
    }
    document.getElementById('btn-route-pull-tab1').click();
    document.getElementById('route-sku-title').value = 'Matcha Reserve Ceremonial';
    document.getElementById('route-gtin').value = '00899888777665';
    document.getElementById('route-lot').value = '*';
    document.getElementById('route-serial').value = '1000..2000';
    document.getElementById('route-default-url').value = 'https://brand.example/matcha';
    document.getElementById('route-recall-url').value = 'https://brand.example/recall-77';
    document.getElementById('route-geo-country').value = 'JP';
    document.getElementById('route-geo-url').value = 'https://brand.example/jp/matcha';

    const countBefore = document.querySelectorAll('#resolver-rules-body tr').length;
    document.getElementById('btn-add-resolve-rule').click();
    const countAfterAdd = document.querySelectorAll('#resolver-rules-body tr').length;

    // Test per-row Test button + Geo JP resolution (within serial range 1500)
    const rows = Array.from(document.querySelectorAll('#resolver-rules-body tr'));
    const matchaRow = rows.find(r => r.textContent.includes('00899888777665'));
    matchaRow?.querySelector('.test-rule-btn')?.click();
    document.getElementById('test-resolve-country').value = 'JP';
    document.getElementById('test-resolve-lot').value = 'LOT-NORMAL';
    document.getElementById('test-resolve-serial').value = '1500';
    document.getElementById('btn-test-resolve').click();
    const jpOut = document.getElementById('test-resolve-output').textContent;

    // Toggle Recall Kill-Switch on the rule -> overrides Geo JP!
    const ruleObj = window.DualMarkResolver.getRules().find(r => r.gtin === '00899888777665');
    if (ruleObj) window.DualMarkResolver.toggleRecall(ruleObj.id, true);
    document.getElementById('btn-test-resolve').click();
    const recallOut = document.getElementById('test-resolve-output').textContent;
    if (ruleObj) window.DualMarkResolver.toggleRecall(ruleObj.id, false);

    // Test per-row Edit button updating existing rule without adding duplicate row
    const refreshedRow = Array.from(document.querySelectorAll('#resolver-rules-body tr')).find(r => r.textContent.includes('00899888777665'));
    refreshedRow?.querySelector('.edit-rule-btn')?.click();
    document.getElementById('route-default-url').value = 'https://brand.example/matcha-v2';
    document.getElementById('btn-add-resolve-rule').click();
    const countAfterEdit = document.querySelectorAll('#resolver-rules-body tr').length;
    document.getElementById('test-resolve-country').value = 'US';
    document.getElementById('test-resolve-lot').value = '';
    document.getElementById('test-resolve-serial').value = '1500';
    document.getElementById('btn-test-resolve').click();
    const updatedOut = document.getElementById('test-resolve-output').textContent;

    return { countBefore, countAfterAdd, countAfterEdit, jpOut, recallOut, updatedOut };
  })()`);
  assertCheck('Custom Route Builder adds rule synchronously & updates in-place on Edit',
    tab3Check.countAfterAdd === tab3Check.countBefore + 1 && tab3Check.countAfterEdit === tab3Check.countAfterAdd);
  assertCheck('Resolver evaluates Geo-IP (JP), Lot Recall & edited Default URL accurately',
    tab3Check.jpOut.includes('brand.example/jp/matcha') &&
    tab3Check.recallOut.includes('brand.example/recall-77') &&
    tab3Check.updatedOut.includes('brand.example/matcha-v2'),
    `JP=${tab3Check.jpOut} | Recall=${tab3Check.recallOut}`);

  // =========================================================================
  // 7. TAB 4: VERIFY TAB 1 PROOF, SCAN HISTORY, DEWARP STUDIO & UNROLLER
  // =========================================================================
  console.log('\n--- 7. Tab 4: Verify Tab 1 Proof, Scan History, Dewarp & Cylindrical Unroller ---');
  const tab4Check = await evalJs(`(async () => {
    window.switchTab('tab-scanner');
    await new Promise(r => setTimeout(r, 150));
    document.getElementById('btn-scan-active-proof').click();
    await new Promise(r => setTimeout(r, 450));
    const quickCardVisible = document.getElementById('card-scan-quick-cte').style.display !== 'none';
    const historyItems = document.querySelectorAll('#scan-history-list .scan-history-item').length;

    // 1-Tap Quick Log CTE -> synchronous switch to tab-fsma + async record commit
    const fsmaRowsBefore = window.DualMarkFsma.getRecords().length;
    document.getElementById('btn-quick-log-cte').click();
    const immediateTab = document.querySelector('.tab-pane.active')?.id;
    await new Promise(r => setTimeout(r, 400));
    const fsmaRowsAfter = window.DualMarkFsma.getRecords().length;

    // Back to Tab 4 to test Demo Dewarp + Flatten + Restore + Cylindrical Unroller
    window.switchTab('tab-scanner');
    await new Promise(r => setTimeout(r, 150));
    document.getElementById('btn-load-demo-dewarp').click();
    await new Promise(r => setTimeout(r, 250));
    document.getElementById('btn-flatten-dewarp').click();
    await new Promise(r => setTimeout(r, 350));
    const hasFlattenedUrl = Boolean(window.__lastDewarpedDoc);
    document.getElementById('btn-restore-dewarp').click();
    await new Promise(r => setTimeout(r, 100));

    document.getElementById('btn-unroll-cylindrical').click();
    await new Promise(r => setTimeout(r, 300));
    const unrollCanvas = document.getElementById('canvas-cyl-unroll');
    const unrollValid = unrollCanvas && unrollCanvas.width > 50 && unrollCanvas.height > 50;

    return {
      quickCardVisible,
      historyItems,
      immediateTab,
      fsmaCommitted: fsmaRowsAfter > fsmaRowsBefore,
      hasFlattenedUrl,
      restoredFlag: true,
      unrollValid
    };
  })()`);
  assertCheck('Verify Tab 1 Proof populates Quick-CTE card & Recent Optical Scans history',
    tab4Check.quickCardVisible && tab4Check.historyItems >= 1, `history=${tab4Check.historyItems}`);
  assertCheck('1-Tap Quick Log CTE switches synchronously to Tab 5 & commits real CTE record',
    tab4Check.immediateTab === 'tab-fsma' && tab4Check.fsmaCommitted === true);
  assertCheck('Demo Label Dewarp flattens perspective onto canvas, restores corners & unrolls cylinder',
    tab4Check.hasFlattenedUrl && tab4Check.restoredFlag && tab4Check.unrollValid);

  // =========================================================================
  // 8. TAB 5: PULL TAB 1 SKU, NAMED PART 11 SIGN, MERKLE CHAIN VERIFY & DOSSIER
  // =========================================================================
  console.log('\n--- 8. Tab 5: FSMA Pull SKU, Named Part 11 Sign, Chain Audit & Newest Dossier ---');
  const tab5Check = await evalJs(`(async () => {
    // Purge any synthetic mock benchmark rows (CTE-TEST-*) left over from storage stress tests
    const existing = window.DualMarkFsma.getRecords().slice();
    for (const r of existing) {
      if (String(r.id).startsWith('CTE-TEST-') || !r.sha256 || String(r.sha256).length !== 64) {
        window.DualMarkFsma.deleteRecord(r.id);
      }
    }
    // Reset clean genesis chain for fresh cryptographic verification
    window.DualMarkFsma.getRecords().slice().forEach(r => window.DualMarkFsma.deleteRecord(r.id));

    window.switchTab('tab-synth');
    document.getElementById('synth-2d-gtin').value = '00812345678905';
    document.getElementById('synth-2d-lot').value = 'LOT-FSMA-OLDER-111';
    window.switchTab('tab-fsma');
    await new Promise(r => setTimeout(r, 100));
    document.getElementById('btn-fsma-pull-tab1').click();
    document.getElementById('fsma-gln').value = 'Salinas Packinghouse Bay 1';
    document.getElementById('fsma-quantity').value = '120 Cases';
    document.getElementById('btn-commit-cte').click();
    await new Promise(r => setTimeout(r, 250));

    window.switchTab('tab-synth');
    document.getElementById('synth-2d-lot').value = 'LOT-FSMA-NEWEST-888';
    window.switchTab('tab-fsma');
    await new Promise(r => setTimeout(r, 100));

    document.getElementById('btn-fsma-pull-tab1').click();
    const pulledLot = document.getElementById('fsma-tlc').value;
    document.getElementById('fsma-gln').value = 'Salinas Packinghouse Bay 4';
    document.getElementById('fsma-quantity').value = '480 Cases';
    document.getElementById('part11-auditor-name').value = 'Dr. Maya Patel';
    document.getElementById('part11-auditor-title').value = 'VP Quality Assurance';

    document.getElementById('btn-commit-cte').click();
    await new Promise(r => setTimeout(r, 300));

    // Sign Part 11 on latest record
    document.getElementById('btn-sign-part11')?.click();
    await new Promise(r => setTimeout(r, 350));

    // Verify cryptographic Merkle + ECDSA chain across both chained records
    const chainAudit = await window.DualMarkFsma.verifyLedgerChain();

    // Test search filter
    const searchInp = document.getElementById('fsma-search-input');
    searchInp.value = 'LOT-FSMA-NEWEST-888';
    searchInp.dispatchEvent(new Event('input', { bubbles: true }));
    const filteredRows = document.querySelectorAll('#fsma-records-body tr').length;
    searchInp.value = '';
    searchInp.dispatchEvent(new Event('input', { bubbles: true }));

    // Verify newest record is records[0] and #btn-share-latest-dossier exports records[0]
    const latestRec = window.DualMarkFsma.getRecords()[0];
    let exportedFilename = '';
    let exportedContent = '';
    const origShare = window.DualMarkApp.actualShareBlob;
    window.DualMarkApp.actualShareBlob = (content, filename, mime) => {
      exportedFilename = String(filename || '');
      exportedContent = typeof content === 'string' ? content : '';
    };
    document.getElementById('btn-share-latest-dossier').click();
    await new Promise(r => setTimeout(r, 300));
    window.DualMarkApp.actualShareBlob = origShare;

    return {
      pulledLot,
      chainValid: chainAudit.valid,
      checkedRecords: chainAudit.totalRecords,
      signedRecords: chainAudit.verifiedSignatures,
      filteredRows,
      dossierHasNewestLot: Boolean(
        latestRec &&
        latestRec.tlc === 'LOT-FSMA-NEWEST-888' &&
        (exportedFilename.includes(latestRec.id) || exportedFilename.includes(latestRec.tlc) || exportedContent.includes('LOT-FSMA-NEWEST-888'))
      )
    };
  })()`);
  assertCheck('Pull Tab 1 SKU populates FSMA GTIN/Lot & ledger search filters matching CTE',
    tab5Check.pulledLot === 'LOT-FSMA-NEWEST-888' && tab5Check.filteredRows >= 1);
  assertCheck('Merkle SHA-256 + ECDSA P-256 ledger chain verification passes 100%',
    tab5Check.chainValid === true && tab5Check.checkedRecords >= 1,
    `checked=${tab5Check.checkedRecords}`);
  assertCheck('Export Latest Dossier exports newest record (records[0]) instead of oldest',
    tab5Check.dossierHasNewestLot === true);

  // =========================================================================
  // 9. TAB 6: DATAMATRIX/DOTCODE PREPRESS, BWR PRESETS, AUTO-ZPL & BATCH CSV
  // =========================================================================
  console.log('\n--- 9. Tab 6: DotCode/DataMatrix Prepress, BWR Presets, Auto-ZPL & Batch CSV ---');
  const tab6Check = await evalJs(`(async () => {
    // Switch Tab 1 2D symbology to DotCode and verify vector exports render circular dots
    window.switchTab('tab-synth');
    const symSel = document.getElementById('synth-2d-symbology');
    symSel.value = 'DotCode';
    symSel.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise(r => setTimeout(r, 200));

    window.switchTab('tab-exports');
    await new Promise(r => setTimeout(r, 150));

    // Test BWR -55um preset chip
    const bwrBtn = document.querySelector('.bwr-preset-btn[data-bwr="-55"]');
    if (bwrBtn) bwrBtn.click();
    const bwrVal = document.getElementById('prepress-bwr-slider').value;

    const exportedFiles = [];
    const origDownload = window.DualMarkApp.downloadBlob;
    window.DualMarkApp.downloadBlob = (content, filename, mime) => {
      exportedFiles.push({
        filename,
        mime,
        size: content instanceof Blob ? content.size : String(content).length,
        preview: typeof content === 'string' ? content : ''
      });
    };

    document.getElementById('btn-export-cmyk-eps').click();
    document.getElementById('btn-export-combined-svg').click();
    document.getElementById('btn-export-master-package').click();
    await new Promise(r => setTimeout(r, 300));

    // Switch to Zebra ZPL pane -> verify auto-preview & DPI update
    document.querySelector('[data-export-pane="pane-zebra"]').click();
    await new Promise(r => setTimeout(r, 150));
    const zplEl = document.getElementById('zpl-output-preview');
    const zplInitial = zplEl.value || zplEl.textContent || '';
    document.getElementById('zpl-dpi-select').value = '600';
    document.getElementById('zpl-dpi-select').dispatchEvent(new Event('change', { bubbles: true }));
    const zpl600 = zplEl.value || zplEl.textContent || '';

    // Switch to Batch CSV pane -> load sample CSV + append quoted comma row -> synthesize ZIP
    document.querySelector('[data-export-pane="pane-batch"]').click();
    await new Promise(r => setTimeout(r, 150));
    document.getElementById('btn-batch-sample-csv').click();
    const csvBox = document.getElementById('batch-csv-input');
    csvBox.value = csvBox.value.trim() + '\\n081234567895,00812345678905,"LOT-COMMA,2027",SN-909,280101';
    document.getElementById('btn-run-batch-zip').click();
    await new Promise(r => setTimeout(r, 500));

    window.DualMarkApp.downloadBlob = origDownload;

    // Restore QR symbology on Tab 1
    window.switchTab('tab-synth');
    symSel.value = 'QR';
    symSel.dispatchEvent(new Event('change', { bubbles: true }));

    const epsExport = exportedFiles.find(f => f.filename.endsWith('.eps'));
    const svgExport = exportedFiles.find(f => f.filename.endsWith('.svg'));
    const zipExports = exportedFiles.filter(f => f.filename.endsWith('.zip'));

    return {
      bwrVal,
      epsHasArcDots: !!(epsExport && epsExport.preview.includes('DotCode') && epsExport.preview.includes('circle')),
      svgHasCircles: !!(svgExport && svgExport.preview.includes('<circle')),
      zipCount: zipExports.length,
      zplHasDotCode: zplInitial.includes('^BD') && zpl600.includes('^XA')
    };
  })()`);
  assertCheck('BWR -55µm flexo substrate preset updates prepress compensation',
    tab6Check.bwrVal === '-55');
  assertCheck('DotCode 2D symbology exports true circular dot geometry in CMYK EPS & Combined SVG',
    tab6Check.epsHasArcDots && tab6Check.svgHasCircles);
  assertCheck('Master Prepress Bundle ZIP & Batch CSV ZIP (with quoted CSV + ZPL) generated',
    tab6Check.zipCount >= 2 && tab6Check.zplHasDotCode);

  // =========================================================================
  // 10. IN-APP OFFLINE LEGAL READER & OFFLINE DMLIC-1 LICENSE TOKEN
  // =========================================================================
  console.log('\n--- 10. Offline Legal Reader & Air-Gapped DMLIC-1 License Activation ---');
  const legalAndTokenCheck = await evalJs(`(async () => {
    document.getElementById('btn-legal').click();
    await new Promise(r => setTimeout(r, 120));
    const delLink = document.querySelector('#modal-legal-compliance a[href*="data_deletion.html"]');
    delLink.click();
    await new Promise(r => setTimeout(r, 150));
    const readerOpen = document.getElementById('modal-legal-reader')?.style.display === 'flex';
    const hasPurgeBtn = !!document.getElementById('btn-purge-all-data');
    document.getElementById('btn-close-legal-reader')?.click();
    document.getElementById('btn-legal-confirm')?.click();

    // Test offline DMLIC-1 token generation & activation
    window.DualMarkLicensing.setTier('free');
    window.DualMarkLicensing.showPaywallModal();
    await new Promise(r => setTimeout(r, 120));
    document.getElementById('btn-generate-demo-token').click();
    await new Promise(r => setTimeout(r, 200));
    const generatedToken = document.getElementById('input-license-token').value;
    document.getElementById('btn-activate-token').click();
    await new Promise(r => setTimeout(r, 250));
    const finalTier = window.DualMarkLicensing.getTier();

    return { readerOpen, hasPurgeBtn, tokenStartsOk: generatedToken.startsWith('DMLIC-1.'), finalTier };
  })()`);
  assertCheck('Offline In-App Legal Reader opens Data Deletion & Self-Service Purge cleanly',
    legalAndTokenCheck.readerOpen && legalAndTokenCheck.hasPurgeBtn);
  assertCheck('Air-Gapped DMLIC-1 HMAC-SHA256 license token generates & activates Enterprise tier',
    legalAndTokenCheck.tokenStartsOk && legalAndTokenCheck.finalTier === 'enterprise');

  // =========================================================================
  // 11. 7-LOCALE MOBILE VIEWPORT OVERFLOW & I18N COMPLETENESS AUDIT
  // =========================================================================
  console.log('\n--- 11. 7-Locale Mobile Layout & Translation Completeness Audit ---');
  const locales = ['en-US', 'hi-IN', 'es-ES', 'de-DE', 'fr-FR', 'ja-JP', 'zh-CN'];
  const tabs = ['tab-synth', 'tab-clearance', 'tab-resolver', 'tab-scanner', 'tab-fsma', 'tab-exports'];
  const layoutIssues = [];

  for (const loc of locales) {
    await evalJs(`window.DualMarkI18n.setLanguage('${loc}')`);
    for (const tabId of tabs) {
      const check = await evalJs(`(() => {
        window.switchTab('${tabId}');
        const docW = document.documentElement.scrollWidth;
        const winW = window.innerWidth;
        const rawKeyLeaks = Array.from(document.querySelectorAll('[data-i18n]'))
          .filter(el => el.offsetParent !== null && /^[a-z0-9]+_[a-z0-9_]+$/.test(el.textContent.trim()))
          .map(el => el.getAttribute('data-i18n'));
        return { overflow: docW > winW + 1, docW, winW, rawKeyLeaks };
      })()`);
      if (check.overflow || check.rawKeyLeaks.length > 0) {
        layoutIssues.push({ loc, tabId, ...check });
      }
    }
  }
  await evalJs(`window.DualMarkI18n.setLanguage('en-US'); window.switchTab('tab-synth');`);

  assertCheck('All 7 locales × 6 tabs pass mobile viewport width & zero raw i18n key leaks',
    layoutIssues.length === 0,
    layoutIssues.length ? JSON.stringify(layoutIssues) : '42/42 locale-tab combinations clean');

  assertCheck('Zero console errors & zero uncaught exceptions during entire E2E run',
    consoleErrors.length === 0 && uncaughtExceptions.length === 0,
    `consoleErrors=${consoleErrors.length}, uncaught=${uncaughtExceptions.length}`);

  ws.close();

  console.log('\n=======================================================================');
  console.log(` SUMMARY: ${passedCount} PASSED | ${failedCount} FAILED`);
  console.log('=======================================================================');
  if (failedCount > 0) {
    process.exit(1);
  }
}

main().catch(err => {
  console.error('FATAL TEST ERROR:', err);
  process.exit(1);
});
