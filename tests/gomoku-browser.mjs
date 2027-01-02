import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

// Real React, native dialogs, pointer events, and CSS in an isolated Chromium profile.
// No production route, account, server connection, or additional package is needed.
const require = createRequire(import.meta.url);
const webpack = require("next/dist/compiled/webpack/webpack").webpack;
const root = fileURLToPath(new URL("../", import.meta.url));
mkdirSync(path.join(root, ".next"), { recursive: true });
const work = mkdtempSync(path.join(root, ".next/gomoku-browser-"));
const browser = process.env.PERABEL_TEST_BROWSER || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/chromium", "/usr/bin/google-chrome",
].find(existsSync);
assert.ok(browser, "Set PERABEL_TEST_BROWSER to a Chromium executable.");
const local = name => path.join(root, "tests/browser", name);
await new Promise((resolve, reject) => {
  const compiler = webpack({
    mode: "development", devtool: false, context: root, entry: local("gomoku-fixture.tsx"),
    output: { path: work, filename: "fixture.js", publicPath: "/" },
    resolve: { extensions: [".tsx", ".ts", ".js"], alias: {
      "@/features/perabel/shared/room-socket": local("environment.ts"),
      "@/features/auth/use-auth-session": local("environment.ts"),
      "@/components/ui/button": local("room-profile.tsx"),
      "next/image": local("image.tsx"), "next/navigation": local("environment.ts"), "next/link": local("link.ts"), "@": root,
    } },
    module: { rules: [
      { test: /\.tsx?$/, exclude: /node_modules/, use: local("source-loader.cjs") },
      { test: /\.css$/, use: local("source-loader.cjs") },
    ] },
  });
  compiler.run((error, stats) => compiler.close(() => {
    if (error || stats.hasErrors()) reject(error || new Error(stats.toString({ all: false, errors: true })));
    else resolve();
  }));
}).catch(error => { throw new Error(error.message); });
// The simplest table, because these checks draw without a graphics card.
const fixtureHtml = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif}button,input{font:inherit}button{color:inherit}h2,p{margin-top:0}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}</style><div id="root"></div><script>localStorage.setItem("perabel:3d-quality","low");localStorage.setItem("perabel:3d-place","plain")</script><script src="fixture.js"></script>';
writeFileSync(path.join(work, "index.html"), fixtureHtml);
// Pictures on the 3D table have to come from a server, not from files.
const types = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml" };
const server = createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  const file = [work, path.join(root, "public")].map(folder => path.join(folder, path.normalize(pathname))).find(file => existsSync(file) && path.extname(file));
  if (!file) return void response.writeHead(404).end();
  response.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const page = `http://127.0.0.1:${server.address().port}/index.html`;
// A machine without a mouse is otherwise taken for a phone, which cannot hover.
const chrome = spawn(browser, ["--headless=new", "--no-sandbox", "--enable-unsafe-swiftshader", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4", "--remote-debugging-pipe", `--user-data-dir=${path.join(work, "profile")}`, "about:blank"], { windowsHide: true, stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"] });
let browserError = "";
chrome.stderr.on("data", chunk => { browserError = (browserError + chunk.toString()).slice(-2000); });
chrome.on("error", error => { browserError = error.message; });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
try {
  let sequence = 0, sessionId, buffer = "";
  const pending = new Map(), exceptions = [], navigations = [];
  chrome.stdio[4].on("data", chunk => {
    buffer += chunk.toString();
    let delimiter;
    while ((delimiter = buffer.indexOf("\0")) >= 0) {
      const raw = buffer.slice(0, delimiter); buffer = buffer.slice(delimiter + 1);
      if (!raw) continue;
      const message = JSON.parse(raw);
      if (message.id) {
        const request = pending.get(message.id); pending.delete(message.id);
        if (!request) continue;
        clearTimeout(request.timer);
        if (message.error) request.reject(new Error(message.error.message)); else request.resolve(message.result);
      }
      if (message.method === "Page.frameRequestedNavigation") navigations.push(message.params.url);
      if (message.method === "Runtime.exceptionThrown") exceptions.push(message.params.exceptionDetails);
    }
  });
  const command = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(method + " timed out: " + browserError)); }, 15000);
    pending.set(id, { resolve, reject, timer });
    chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + "\0");
  });
  const target = await command("Target.createTarget", { url: "about:blank" });
  const attached = await command("Target.attachToTarget", { targetId: target.targetId, flatten: true });
  sessionId = attached.sessionId;
  const evaluate = async expression => {
    const result = await command("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  const waitFor = async expression => {
    for (let i = 0; i < 100; i++) { if (await evaluate(expression)) return; await sleep(50); }
    throw new Error(`Timed out: ${expression}; exceptions: ${JSON.stringify(exceptions)}`);
  };
  const click = async selector => {
    const point = await evaluate(`(() => { const target = document.querySelector(${JSON.stringify(selector)}); target.scrollIntoView({block:"nearest",inline:"nearest"}); const r = target.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
    await command("Input.dispatchMouseEvent", { type: "mousePressed", ...point, button: "left", clickCount: 1 });
    await command("Input.dispatchMouseEvent", { type: "mouseReleased", ...point, button: "left", clickCount: 1 });
  };
  /** The loading screen is gone, so the first picture of the table is complete. */
  const table = "!!window.fixture && !!document.querySelector('.table-scene canvas') && !document.querySelector('.table-loading')";
  const press = async key => { for (const type of ["keyDown", "keyUp"]) await command("Input.dispatchKeyEvent", { type, key, code: key, windowsVirtualKeyCode: { Enter: 13, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }[key] }); };
  /** Walks over the board with the arrow keys until the table names this place, and chooses it. */
  const choose = async place => {
    await evaluate("document.querySelector('.table-scene canvas').focus()");
    const named = () => evaluate("document.querySelector('.table-scene [role=status]').textContent.split(' ')[0]");
    await press("ArrowUp");
    for (let i = 0; i < 40; i++) {
      const at = await named();
      if (at === place) { await press("Enter"); return; }
      const across = place.charCodeAt(0) - at.charCodeAt(0), up = Number(place.slice(1)) - Number(at.slice(1));
      await press(across ? across > 0 ? "ArrowRight" : "ArrowLeft" : up > 0 ? "ArrowUp" : "ArrowDown");
    }
    throw new Error(`${place} was not reached`);
  };
  const screenshot = async name => {
    const { data } = await command("Page.captureScreenshot", { format: "png" });
    writeFileSync(path.join(work, name + ".png"), Buffer.from(data, "base64"));
    if (process.argv.includes("--locale-only")) {
      const jpeg = await command("Page.captureScreenshot", { format: "jpeg", quality: 72 });
      writeFileSync(path.join(work, name + ".jpg"), Buffer.from(jpeg.data, "base64"));
    }
  };
  await command("Runtime.enable");
  await command("Page.enable");
  await command("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  if (process.argv.includes("--maintenance-only")) {
    await command("Page.navigate", { url: page });
    await waitFor("!!window.fixture");
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      await command("Emulation.setDeviceMetricsOverride", {width, height, deviceScaleFactor: 1, mobile: width < 500});
      await evaluate("fixture.maintenanceAdmin('draining')");
      await waitFor("document.querySelector('.admin-maintenance')?.textContent.includes('게임 종료 대기')");
      assert.ok(await evaluate("document.querySelector('.admin-maintenance').textContent.includes('서버 잠금 해제')"));
      await screenshot("maintenance-admin-" + width);
      await evaluate("fixture.maintenanceLobby('draining')");
      await waitFor("document.querySelector('.pb-lobby-create')?.disabled === true");
      assert.ok(await evaluate("document.querySelector('.pb-lobby-current').textContent.includes('서버 점검 준비 중입니다.')"));
      await screenshot("maintenance-lobby-draining-" + width);
      await evaluate("fixture.maintenanceLobby('maintenance')");
      await waitFor("document.querySelector('.pb-lobby-current')?.textContent.includes('서버 점검 중입니다.')");
      assert.ok(await evaluate("document.querySelector('.pb-lobby-create').disabled"));
      await screenshot("maintenance-lobby-" + width);
    }
    await evaluate("fixture.maintenanceLobby('normal')");
    await waitFor("document.querySelector('.pb-lobby-create')?.disabled === false");
    await evaluate("fixture.maintenanceLobby('unknown')");
    await click(".pb-lobby-create");
    await waitFor("!!document.querySelector('.pb-create-dialog[open]')");
    await click(".pb-create-form button[type=submit]");
    await waitFor("fixture.createdRoom()?.gameType === 'gomoku'");
    await click(".pb-create-form button[type=button]");
    await evaluate("fixture.guestLobby('reconnecting')");
    await click(".pb-lobby-create");
    await waitFor("document.body.dataset.route === '/login?next=%2F'");
    assert.deepEqual(exceptions, [], "browser runtime errors");
    console.log("Maintenance admin and lobby render at desktop and mobile sizes:", work);
    chrome.kill();
    process.exit(0);
  }
  if (process.argv.includes("--header-only")) {
    const mouse = (x, y) => command("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    const bottom = () => evaluate("document.querySelector('.perabel-header').getBoundingClientRect().bottom");
    const shown = "document.querySelector('.perabel-header').getBoundingClientRect().bottom >= 56";
    const hidden = "document.querySelector('.perabel-header').getBoundingClientRect().bottom <= 0";
    await command("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await command("Page.navigate", { url: page });
    await waitFor(table);
    await mouse(700, 400);
    assert.ok(await bottom() <= 0, "the header is hidden in a game");
    assert.equal(await evaluate("document.querySelector('.table-room').getBoundingClientRect().top"), 0);
    await screenshot("header-hidden-1440");
    await mouse(700, 1);
    await waitFor(shown);
    assert.ok(await evaluate("document.querySelector('.side-tools').getBoundingClientRect().top >= 64"), "the round buttons give way");
    await screenshot("header-shown-1440");
    // The menu of the profile keeps the header, and a press anywhere else closes both.
    await click(".lounge-profile summary");
    await waitFor("document.querySelector('.lounge-profile details').open");
    await mouse(700, 500); await sleep(600);
    assert.ok(await evaluate(shown));
    await screenshot("header-profile-1440");
    await command("Input.dispatchMouseEvent", { type: "mousePressed", x: 300, y: 500, button: "left", clickCount: 1 });
    await command("Input.dispatchMouseEvent", { type: "mouseReleased", x: 300, y: 500, button: "left", clickCount: 1 });
    assert.equal(await evaluate("document.querySelector('.lounge-profile details').open"), false);
    await mouse(310, 510);
    await waitFor(hidden);
    await click(".match-round-menu .round-button");
    await waitFor("!!document.querySelector('.round-panel .gm-menu-leave button')");
    await screenshot("header-menu-1440");
    await click(".match-round-menu .round-button");
    for (const [width, height] of [[390, 844], [844, 390]]) {
      await command("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: true });
      await command("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
      await command("Page.navigate", { url: page });
      await waitFor(table);
      assert.ok(await bottom() <= 0);
      assert.ok(await evaluate("document.querySelector('.gm-mobile-toolbar').getBoundingClientRect().top < 16 && document.documentElement.scrollHeight <= innerHeight + 1"));
      await screenshot("header-phone-" + width);
    }
    await click(".gm-mobile-toolbar > button:not(.mobile-chat-button)");
    await waitFor("!!document.querySelector('#gm-menu-drawer .gm-menu-leave button')");
    await click("#gm-menu-drawer .gm-menu-leave button");
    await waitFor("!!document.querySelector('.game-dialog[open] .primary-button')");
    await screenshot("leave-844");
    await click(".game-dialog[open] .primary-button");
    await waitFor("document.body.dataset.route === '/' && !!document.querySelector('[data-lobby]')");
    assert.equal(await evaluate("fixture.counters().leaves"), 1);
    assert.deepEqual(exceptions, [], "browser runtime errors");
    console.log("Header, profile menu and leaving passed:", work);
    chrome.kill();
    process.exit(0);
  }
  if (process.argv.includes("--mobile-lobby-only")) {
    await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await command("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
    await command("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
    await command("Page.navigate", { url: page });
    await waitFor(table);
    assert.ok(await evaluate("document.querySelector('.mobile-chat-button').getBoundingClientRect().right <= document.querySelector('.gm-mobile-toolbar > button:not(.mobile-chat-button)').getBoundingClientRect().left"));
    const drawer = async (button, id, name) => {
      const scroll = await evaluate("window.scrollY");
      await evaluate(`void (window.drawerFrames = new Promise(resolve => {
        const positions = [];
        document.addEventListener("click", () => requestAnimationFrame(start => {
          function frame(now) {
            const drawer = document.querySelector('#${id}.room-drawer[open]');
            if (drawer) positions.push(drawer.querySelector('.room-drawer-surface').getBoundingClientRect().left);
            if (now - start < 260) requestAnimationFrame(frame);
            else resolve(positions);
          }
          frame(start);
        }), { once: true, capture: true });
      }))`);
      await click(button);
      await waitFor(`document.querySelector('#${id}')?.open === true`);
      const frames = await evaluate("window.drawerFrames");
      assert.ok(frames.length > 1 && frames.every((left, index) => !index || left <= frames[index - 1] + 1), "drawer slides inward without reversing");
      assert.equal(await evaluate(`document.querySelector('#${id}').scrollLeft`), 0);
      assert.equal(await evaluate("window.scrollY"), scroll);
      await screenshot(name);
      // The button stands still only once the drawer has come in.
      await waitFor(`document.querySelector('#${id} .room-drawer-surface').getAnimations().every(({ playState }) => playState === 'finished')`);
      await click(`#${id} .room-drawer-heading button`);
      await waitFor(`!document.querySelector('#${id}')`);
    };
    await drawer(".gm-mobile-toolbar > button:not(.mobile-chat-button)", "gm-menu-drawer", "mobile-match-menu");
    await drawer(".mobile-chat-button", "mobile-room-chat", "mobile-match-chat");
    await evaluate('fixture.lounge("a")');
    await waitFor("!!document.querySelector('.lounge-game-settings')");
    await sleep(350);
    const checkSettings = async (viewer, disabled) => {
      await evaluate(`fixture.lounge("${viewer}")`);
      await waitFor(`!!document.querySelector('.lounge-select') === ${!disabled}`);
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.lounge-settings-panel')).display"), "none");
      await screenshot(`mobile-lounge-${viewer}`);
      await click(".lounge-game-settings");
      await waitFor("!!document.querySelector('.lounge-dialog[open]')");
      assert.equal(await evaluate("document.querySelector('.lounge-dialog fieldset').disabled"), disabled);
      await sleep(250);
      await screenshot(`mobile-settings-${viewer}`);
      await click(".lounge-dialog .icon-button");
    };
    await checkSettings("a", false);
    await drawer(".mobile-chat-button", "mobile-room-chat", "mobile-lounge-chat");
    await checkSettings("b", true);
    await command("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    assert.equal(await evaluate("getComputedStyle(document.querySelector('.lounge-actions .mobile-chat-button')).display"), "none");
    await screenshot("desktop-lounge-chat");
    await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await evaluate("window.savedContext = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind.startsWith('webgl') ? null : window.savedContext.call(this, kind, ...rest); }; fixture.setBoard('othello')");
  await waitFor("!!document.querySelector('.table-unavailable') && !document.querySelector('.table-scene, .table-loading')");
  assert.ok(await evaluate("(() => { const box=document.querySelector('.table-unavailable'), r=box.getBoundingClientRect();return r.top >= 0 && r.bottom <= innerHeight && box.scrollHeight <= box.clientHeight+1; })()"));
  await screenshot("no-webgl-390");
  await click(".gm-mobile-toolbar > button:not(.mobile-chat-button)");
  await waitFor("!!document.querySelector('#gm-menu-drawer[open] .gm-surrender')");
  await click("#gm-menu-drawer .room-drawer-heading button");
  await evaluate("HTMLCanvasElement.prototype.getContext = window.savedContext");
  console.log("PASS a device without WebGL is told so and keeps its menu");
  await evaluate('fixture.setBoard("janggi"); fixture.setupJanggi()');
    await command("Emulation.setDeviceMetricsOverride", { width: 568, height: 320, deviceScaleFactor: 1, mobile: true });
    await waitFor("document.querySelectorAll('.formation-choice').length === 4");
    await sleep(250);
    assert.ok(await evaluate("(()=>{const d=document.querySelector('.janggi-setup .game-dialog-body');return d.scrollWidth<=d.clientWidth+1 && d.scrollHeight<=d.clientHeight+1})()"));
    await screenshot("janggi-formation-landscape");
    await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await screenshot("janggi-formation-mobile");
    await evaluate('fixture.setupJanggi(["a"])');
    await waitFor("document.querySelector('.janggi-setup h2')?.textContent.includes('포진 선택을 기다리는 중')");
    await screenshot("janggi-wait-mobile");
    await command("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await evaluate("fixture.localePage('locale')");
    await waitFor("!!document.querySelector('.pb-lobby-browser')");
    await click(".lounge-profile summary");
    assert.equal(await evaluate("document.querySelector('.profile-language > button').textContent.trim()"), "언어");
    assert.ok(await evaluate("document.querySelector('.pb-lobby-browser').getBoundingClientRect().height >= innerHeight - 150"));
    await screenshot("desktop-profile-lobby");
    assert.deepEqual(exceptions, [], "browser runtime errors");
    console.log("Mobile menu, chat, lounge permissions and formation checks passed:", work);
  } else if (process.argv.includes("--panel-layout-only")) {
    for (const [width, height] of [[1440, 1000], [1366, 768], [1024, 768], [1024, 480], [390, 844]]) {
      await command("Emulation.setDeviceMetricsOverride", {width, height, deviceScaleFactor:1, mobile:width<=900});
      await command("Emulation.setTouchEmulationEnabled", {enabled:width<=900,maxTouchPoints:1});
      await command("Page.navigate", {url:page});
      await waitFor(table);
      for (const type of ["gomoku","janggi","chess","othello","go"]) {
        if (type !== "gomoku") {
          await evaluate("fixture.setBoard('" + type + "')");
          await waitFor("!!document.querySelector('.board-match[data-game=\""+type+"\"]')");
        }
        await waitFor(table);
        const layout = await evaluate(`(() => {
          const left = document.querySelector('.gm-controls'), chat = document.querySelector('.gm-sidebar .room-chat');
          const board = document.querySelector('.gm-main, .board-stage');
          const a = left.getBoundingClientRect(), b = chat.getBoundingClientRect(), c = board.getBoundingClientRect();
          const log = chat.querySelector('.room-chat-log');
          return {left:a.height, chat:b.height, 
            boardHeight:c.height, boardWidth:c.width,
            controlOverflow:left.scrollHeight-left.clientHeight, chatOverflow:log.scrollHeight-log.clientHeight,
            pageWidth:document.documentElement.scrollWidth, pageHeight:document.documentElement.scrollHeight,
            mobileChatHidden:getComputedStyle(chat.parentElement).display==='none'};
        })()`);
        console.log(type, width, height, JSON.stringify(layout));
        assert.ok(layout.pageWidth <= width+1 && layout.pageHeight <= height+1 && layout.boardWidth > 145);
        if (width > 900) {
          assert.ok(layout.chatOverflow > 0, "chat history scrolls independently");
          if (height >= 768) {
            assert.ok(layout.controlOverflow <= 1, "compact controls");
            assert.ok(layout.left < layout.boardHeight, "controls do not stretch to board height");
          }
        } else assert.ok(layout.mobileChatHidden);
        if (width === 1440 || width === 390) await screenshot("compact-"+type+"-"+width);
      }
    }
    assert.deepEqual(exceptions, [], "browser runtime errors");
    console.log("Panel layout browser checks passed:", work);
  } else if (process.argv.includes("--locale-only")) {
    for (const [width,height] of [[1440,900],[390,844]]) {
      await command("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<600});
      await command("Page.navigate",{url:page});
      await waitFor("!!window.fixture");
      await evaluate("window.fixture.localePage('locale')");
      await waitFor("!!document.querySelector('.lounge-profile summary')");
      for (const locale of ["en","ja"]) {
        await click(".lounge-profile summary");
        await waitFor("document.querySelector('.lounge-profile details').open");
        // On PC, walk the mouse like a player: hover, click, then cross the other rows to the option.
        const walk = async (from, to) => {
          const points = await evaluate(`[${JSON.stringify(from)},${JSON.stringify(to)}].map(selector => { const r=document.querySelector(selector).getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })`);
          for (let step=0;step<=10;step++) await command("Input.dispatchMouseEvent",{type:"mouseMoved",x:points[0].x+(points[1].x-points[0].x)*step/10,y:points[0].y+(points[1].y-points[0].y)*step/10});
        };
        const trigger = ".profile-language > button", option = `.profile-language-options button[lang=${locale}]`;
        if (width > 600) {
          await walk(".lounge-profile summary", trigger);
          await waitFor("!!document.querySelector('.profile-language-options')");
        }
        await click(trigger);
        await waitFor("!!document.querySelector('.profile-language-options')");
        await screenshot(`profile-language-${locale}-${width}`);
        if (width > 600) await walk(trigger, option);
        await click(option);
        await waitFor(`document.documentElement.lang === '${locale}'`);
        assert.equal(await evaluate("document.querySelector('.lounge-profile details').open"),false);
        assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth + 1"),true);
        await evaluate("document.querySelector('.site-footer').scrollIntoView({block:'end'})");
        await screenshot(`locale-${locale}-${width}`);
      }
      await evaluate("window.fixture.localePage('privacy')");
      await waitFor("!!document.querySelector('.legal-page h1')");
      assert.equal(await evaluate("document.querySelector('.legal-page h1').textContent"),"プライバシーポリシー");
      await evaluate("window.scrollTo(0,0)");
      await screenshot(`privacy-ja-${width}`);
      await evaluate("window.fixture.localePage('terms')");
      await waitFor("document.querySelector('.legal-page h1')?.textContent === '利用規約'");
      await screenshot(`terms-ja-${width}`);
    }
    console.log("Language/footer and policy browser checks passed:", work);
  } else { for (const [width, height] of [[1440, 1000], [1024, 1000], [768, 1024], [412, 915], [390, 844], [360, 640], [320, 568], [844, 390], [568, 320]]) {
    const mobile = width <= 900;
    await command("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
    await command("Emulation.setTouchEmulationEnabled", { enabled: mobile, maxTouchPoints: 1 });
    await command("Page.navigate", { url: page });
    await waitFor(table);
    assert.equal(await evaluate("!!document.querySelector('.gm-camera, .gm-ad-slot, .gm-controls-eyebrow')"), false);
    assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), true, `horizontal overflow at ${width}`);
    // The players and the state of the match are things on the table; the same in words is there for a screen reader.
    assert.equal(await evaluate("document.querySelector('.gm-match-overview').getBoundingClientRect().width <= 2 && document.querySelectorAll('.gm-match-overview .gm-player').length === 2"), true);
    if (mobile) {
      const fit = await evaluate("(() => { const room=document.querySelector('.table-room').getBoundingClientRect();return {page:document.documentElement.scrollHeight,body:document.body.scrollHeight,bottom:room.bottom,width:room.width,height:room.height}; })()");
      assert.ok(fit.page <= height + 1 && fit.body <= height + 1 && fit.bottom <= height && fit.width >= 140 && fit.height >= 140, `viewport fit at ${width}x${height}: ${JSON.stringify(fit)}`);
      assert.match(await evaluate("document.querySelector('.gm-elapsed time').textContent"), /^\d+:\d{2}$/);
      await screenshot(`gomoku-overview-${width}`);
    }
    if (!mobile) {
      await click(".match-round-menu .round-button");
      await waitFor("document.querySelectorAll('.round-panel .gm-display-toggle input[role=switch]:not(:checked)').length === 1");
      assert.ok(await evaluate("!!document.querySelector('.round-panel .gm-return-button') && !!document.querySelector('.round-panel .game-spectators-button')"));
      assert.equal(await evaluate("/착수 기록|방 설정|게임 설정/.test(document.querySelector('.gm-menu-controls').textContent)"), false);
      assert.ok(await evaluate("['undo','draw','surrender'].every(name => document.querySelector('.round-panel .gm-' + name)) && !document.querySelector('.gm-controls .gm-actions')"));
      assert.ok(await evaluate("!!document.querySelector('.round-panel .gm-menu-theme .gm-places') && document.querySelectorAll('.round-panel .gm-menu-help button').length === 2"));
      if (width === 1440) await screenshot("gomoku-menu-1440");
      await click(".match-round-menu .round-button");
      // The chat is a popup over the table, which keeps its size and place.
      const room = () => evaluate("JSON.stringify(document.querySelector('.table-room').getBoundingClientRect())");
      const alone = await room();
      assert.equal(await evaluate("document.querySelector('.side-chat-popup').checkVisibility({ visibilityProperty: true })"), false);
      await click(".side-chat-button");
      await waitFor("document.querySelector('.side-chat-popup').checkVisibility({ visibilityProperty: true })");
      await sleep(250);
      assert.equal(await room(), alone);
      assert.ok(await evaluate("(() => { const a=document.querySelector('.side-chat-popup').getBoundingClientRect(), b=document.querySelector('.bottom-bar')?.getBoundingClientRect(); return a.height>=200 && a.right<=innerWidth && a.bottom<=(b ? b.top : innerHeight); })()"));
      // The next window starts without this choice again.
      await evaluate("localStorage.removeItem('perabel:chat-popup')");
    }
    if (width === 1440 || width === 390) {
      await evaluate("fixture.showMatch()");
      await sleep(400);
      await screenshot("gomoku-match-" + width);
      await command("Page.reload");
      await waitFor(table);
    }
    const commits = await evaluate("fixture.counters().selectorCommits");
    await evaluate("fixture.send('상태 구독 테스트')");
    await waitFor("!!document.querySelector('[data-delivery=sending]')");
    assert.equal(await evaluate("fixture.counters().selectorCommits"), commits, "chat updates must not render a status-only subscriber");
    await evaluate("fixture.acknowledge()");
    if (mobile) {
      await click(".mobile-chat-button");
      await waitFor("!!document.querySelector('dialog.room-drawer[open]')");
      await waitFor("(() => { const e=document.querySelector('dialog .room-chat-log'); return e.scrollHeight-e.scrollTop-e.clientHeight<=2; })()");
    }
    const prefix = mobile ? "dialog " : ".gm-sidebar ";
    for (const text of ["짧은 말", "줄바꿈을 안정적으로 유지하는 채팅 메시지입니다 ".repeat(4), "가".repeat(180), "첫 번째 줄\n두 번째 줄"] ) {
      await evaluate(`fixture.send(${JSON.stringify(text)})`);
      await waitFor(`!!document.querySelector(${JSON.stringify(prefix + "[data-delivery=sending]")})`);
      const geometry = () => evaluate(`(() => { const e=document.querySelector(${JSON.stringify(prefix + ".room-chat-message:last-child p")}); const r=e.getBoundingClientRect(); const range=document.createRange();range.selectNodeContents(e);return {width:r.width,height:r.height,lines:range.getClientRects().length}; })()`);
      const before = await geometry();
      await evaluate("fixture.acknowledge()");
      await waitFor(`!document.querySelector(${JSON.stringify(prefix + "[data-delivery=sending]")})`);
      assert.deepEqual(await geometry(), before, `delivery reflow at ${width}: ${text.slice(0, 12)}`);
    }
    await screenshot(`gomoku-${width}`);
    if (mobile) {
      await click("dialog.room-drawer .room-drawer-heading button");
      await waitFor("!document.querySelector('dialog.room-drawer')");
      await click(".gm-mobile-toolbar > button:not(.mobile-chat-button)");
      await waitFor("!!document.querySelector('#gm-menu-drawer[open]')");
      assert.ok(await evaluate("document.querySelectorAll('#gm-menu-drawer .gm-display-toggle input[role=switch]:not(:checked)').length === 1 && !!document.querySelector('#gm-menu-drawer .gm-menu-theme .gm-places')"));
      if (width === 390) await screenshot("gomoku-menu-390");
      // The guide and the settings take the place of the menu.
      await click("#gm-menu-drawer .gm-menu-help button:first-child");
      await waitFor("!!document.querySelector('dialog.game-guide[open] figure svg') && !document.querySelector('#gm-menu-drawer')");
      assert.ok(await evaluate("(() => { const e=document.querySelector('dialog.game-guide').getBoundingClientRect(); return e.left>=0 && e.right<=innerWidth && e.top>=0 && e.bottom<=innerHeight; })()"), `guide fit at ${width}`);
      if (width === 390) { await sleep(300); await screenshot("gomoku-guide-390"); }
      await click("dialog.game-guide .primary-button");
      assert.equal(await evaluate("document.querySelector('.game-guide-steps [aria-current]').getAttribute('aria-label').slice(0, 2)"), "2.");
      await evaluate("document.querySelector('dialog.game-guide').dispatchEvent(new Event('cancel', { cancelable: true }))");
      await waitFor("!document.querySelector('dialog.game-guide')");
      await click(".gm-mobile-toolbar > button:not(.mobile-chat-button)");
      await waitFor("!!document.querySelector('#gm-menu-drawer[open]')");
      await click("#gm-menu-drawer .gm-menu-help button:last-child");
      await waitFor("!!document.querySelector('dialog.game-settings[open]') && !document.querySelector('#gm-menu-drawer')");
      if (width === 390) { await sleep(300); await screenshot("gomoku-settings-390"); }
      await evaluate("document.querySelector('dialog.game-settings').dispatchEvent(new Event('cancel', { cancelable: true }))");
      await waitFor("!document.querySelector('dialog.game-settings')");
    }
    console.log(`PASS ${width}x${height}: layout, turn treatment, menu, selector isolation, chat wrapping${mobile ? ', no page scroll' : ''}`);
  }
  // The crossing between the four stones, H8, is forbidden. The same press places a stone once the rule is off,
  // or on a phone chooses the place for a button on the table to confirm.
  for (const [width,height,x,y] of [[1440,960,671,437],[390,844,199,459]]) {
    await command("Emulation.setDeviceMetricsOverride", {width,height,deviceScaleFactor:1,mobile:width<800});
    await command("Emulation.setTouchEmulationEnabled", {enabled:width<800,maxTouchPoints:1});
    for (const rule of [true, false]) {
      await evaluate(`fixture.forbiddenMatch(${rule})`);
      await waitFor(table);
      await sleep(400);
      const before = await evaluate("fixture.counters().moves");
      if (rule) await screenshot("gomoku-forbidden-"+width);
      for (const type of ["mousePressed", "mouseReleased"]) await command("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
      await sleep(400);
      await screenshot(`gomoku-forbidden-${width}-${rule}`);
      assert.equal(await evaluate("fixture.counters().moves"), before + (rule || width < 800 ? 0 : 1), `H8 at ${width}, rule ${rule}`);
    }
  }
  await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await evaluate("fixture.openRules()");
  await waitFor("!!document.querySelector('.lounge-dialog[open] select[name=boardSize]')");
  assert.deepEqual(await evaluate("Array.from(document.querySelector('select[name=boardSize]').options, option => Number(option.value))"), [9, 13, 15, 19]);
  assert.equal(await evaluate("document.querySelector('select[name=boardSize]').value"), "15");
  assert.equal(await evaluate("document.querySelector('input[name=gomokuForbidDoubleThree]').checked"), true);
  assert.equal(await evaluate("document.querySelectorAll('dialog input[role=switch]').length"),3);
  assert.equal(await evaluate("document.querySelector('input[name=option-rows]').checked"), false);
  assert.ok(await evaluate("document.querySelector('.gomoku-time-card').getBoundingClientRect().bottom < document.querySelector('.gomoku-setting-size').getBoundingClientRect().top"));
  await screenshot("gomoku-rule-settings");
  await evaluate("fixture.closeModal()");
  await evaluate("fixture.openCreate()");
  await waitFor("!!document.querySelector('.pb-create-dialog[open]')");
  assert.equal(await evaluate("document.querySelector('#pb-room-name').value.trim().length > 0"), true, 'new rooms start with a random name');
  await click('#pb-room-name');
  assert.equal(await evaluate("document.querySelector('#pb-room-name').value"), '', 'first focus clears the suggested name');
  await command('Input.insertText', { text: 'My room' });
  await click('.pb-create-form h2');
  await click('#pb-room-name');
  assert.equal(await evaluate("document.querySelector('#pb-room-name').value"), 'My room', 'returning to the field keeps the custom name');
  assert.equal(await evaluate("!!document.querySelector('.pb-create-form [name=maxPlayers], .pb-create-form [name=gomokuTurnSeconds]')"), false);
  assert.equal(await evaluate("!!document.querySelector('.pb-create-form input[type=checkbox]')"), false);
  assert.equal(await evaluate("document.querySelector('#pb-room-password').value"), "");
  assert.equal(await evaluate("document.querySelector('#pb-room-name').compareDocumentPosition(document.querySelector('#pb-room-password')) & Node.DOCUMENT_POSITION_FOLLOWING"), 4);
  await click('.pb-game-grid label:has(input[value=chess])');
  await click('.pb-create-form button[type=submit]');
  await waitFor("fixture.createdRoom()?.gameType === 'chess' && fixture.createdRoom()?.password === ''");
  await click('#pb-room-password');
  await command('Input.insertText', {text:'secret'});
  await click('.pb-create-form button[type=submit]');
  await waitFor("fixture.createdRoom()?.password === 'secret'");
  await click('#pb-room-password');
  await command('Input.dispatchKeyEvent', {type:'keyDown', key:'a', code:'KeyA', modifiers:2});
  await command('Input.dispatchKeyEvent', {type:'keyUp', key:'a', code:'KeyA', modifiers:2});
  await command('Input.dispatchKeyEvent', {type:'keyDown', key:'Backspace', code:'Backspace'});
  await command('Input.dispatchKeyEvent', {type:'keyUp', key:'Backspace', code:'Backspace'});
  // One category is shown at a time.
  assert.ok(await evaluate("document.querySelectorAll('.pb-game-grid img').length > 1"));
  await waitFor("Array.from(document.querySelectorAll('.pb-game-grid img')).every(img => img.complete && img.naturalWidth > 0 && img.clientWidth <= img.parentElement.clientWidth)");
  assert.ok(await evaluate("document.querySelector('.pb-game-select').scrollWidth <= document.querySelector('.pb-game-select').clientWidth + 1"));
  assert.equal(await evaluate("document.querySelector('.pb-create-dialog .game-dialog-body').scrollWidth <= document.querySelector('.pb-create-dialog .game-dialog-body').clientWidth + 1"), true);
  await screenshot("room-create-minimal");
  await command("Emulation.setDeviceMetricsOverride", {width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await screenshot("room-create-desktop");
  await command("Emulation.setDeviceMetricsOverride", {width:390,height:844,deviceScaleFactor:1,mobile:true});
  await evaluate("fixture.closeModal()");
  console.log("PASS native settings and minimal private-room creation dialogs");
  for (const size of [9, 13, 15, 19]) {
    await evaluate(`fixture.setSize(${size})`);
    await waitFor(table);
    assert.ok(await evaluate(`document.querySelector('.table-scene canvas').getAttribute('aria-label').startsWith('${size}×${size}')`));
    assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), true, `board overflow: ${size}`);
    await screenshot(`gomoku-size-${size}`);
  }
  console.log("PASS 9x9, 13x13, 15x15 and 19x19 board rendering");
  const playing = await evaluate("document.querySelector('.gm-elapsed time').textContent");
  await sleep(1200);
  assert.notEqual(await evaluate("document.querySelector('.gm-elapsed time').textContent"), playing);
  const placed = await evaluate("fixture.counters().moves");
  await evaluate("fixture.pause()");
  await waitFor("!!document.querySelector('.gm-reconnect-dialog[open]')");
  const paused = await evaluate("document.querySelector('.gm-elapsed time').textContent");
  await sleep(1200);
  assert.equal(await evaluate("document.querySelector('.gm-elapsed time').textContent"), paused);
  assert.equal(await evaluate("fixture.counters().moves"), placed);
  await evaluate("fixture.resume()");
  await waitFor("!document.querySelector('.gm-reconnect-dialog')");
  await command("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await waitFor("!matchMedia('(prefers-reduced-motion: reduce)').matches");
  await evaluate("fixture.finish()");
  assert.equal(await evaluate("!!document.querySelector('.game-result[open]')"), false);
  await sleep(1000);
  await screenshot("gomoku-winning-line-390");
  await waitFor("!!document.querySelector('.game-result[open]')");
  await command("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  const finished = await evaluate("document.querySelector('.gm-elapsed time').textContent");
  await sleep(1200);
  assert.equal(await evaluate("document.querySelector('.gm-elapsed time').textContent"), finished);
  await click(".game-result .secondary-button");
  await waitFor("!document.querySelector('.game-result[open]')");
  await click(".gm-mobile-toolbar > button:not(.mobile-chat-button)");
  await waitFor("document.querySelector('#gm-menu-drawer input[aria-label=\"수순 표시\"]')?.checked === true");
  await click("#gm-menu-drawer .room-drawer-heading button");
  await waitFor("!document.querySelector('#gm-menu-drawer')");
  console.log("PASS winning animation precedes result; finished board review shows the full move order");
  await evaluate("fixture.startAgain()");
  await waitFor("!document.querySelector('.game-result[open]')");
  await waitFor(table);
  await sleep(400);
  await click(".gm-mobile-toolbar > button:not(.mobile-chat-button)");
  await waitFor("!!document.querySelector('#gm-menu-drawer .gm-menu-leave button')");
  await click("#gm-menu-drawer .gm-menu-leave button");
  await waitFor("!!document.querySelector('.game-dialog[open] .primary-button')");
  await click(".game-dialog[open] .primary-button");
  await waitFor("document.body.dataset.route==='/' && !!document.querySelector('[data-lobby]')");
  assert.equal(await evaluate("fixture.counters().leaves"), 1);
  console.log("PASS the menu of the match exits the room and reaches room selection");
  for (const width of [1440, 390, 320]) {
    await command("Emulation.setDeviceMetricsOverride", {width, height: width === 1440 ? 960 : 800, deviceScaleFactor:1, mobile:width < 800});
    await click(".profile-shortcut");
    await waitFor("!!document.querySelector('.profile-editor[open]')");
    assert.equal(await evaluate("!!document.querySelector('.profile-editor .dialog-actions button[type=submit]:not(:disabled)')"), false);
    assert.ok(await evaluate("document.querySelector('.profile-editor-avatar').getBoundingClientRect().right < document.querySelector('.profile-editor-fields').getBoundingClientRect().left"));
    await screenshot("profile-view-" + width);
    if (width !== 320) {
      const before = await evaluate("document.querySelector('.profile-editor').getBoundingClientRect().height");
      await evaluate(`(() => {
        const input = document.querySelector('.profile-editor input[type=file]');
        const files = new DataTransfer();
        files.items.add(new File(["invalid"], "bad.txt", {type: "text/plain"}));
        input.files = files.files;
        input.dispatchEvent(new Event('change', {bubbles: true}));
      })()`);
      await waitFor("!!document.querySelector('.warning-dialog[open]')");
      assert.equal(await evaluate("document.querySelector('.profile-editor').getBoundingClientRect().height"), before);
      await screenshot("profile-warning-" + width);
      await click(".warning-confirm");
      await waitFor("!document.querySelector('.warning-dialog[open]') && !!document.querySelector('.profile-editor[open]')");
    }
    if (width === 390) {
      await evaluate(`(async () => {
        const input = document.querySelector('.profile-editor input[type=file]');
        const files = new DataTransfer();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 40;
        const blob = await new Promise(resolve => canvas.toBlob(resolve));
        files.items.add(new File([blob], "avatar.png", {type: "image/png"}));
        input.files = files.files;
        input.dispatchEvent(new Event('change', {bubbles: true}));
      })()`);
      await waitFor("!!document.querySelector('.profile-editor-remove') && !!document.querySelector('.profile-editor .dialog-actions button[type=submit]:not(:disabled)')");
      await click(".profile-editor-remove");
      await waitFor("!document.querySelector('.profile-editor .dialog-actions button[type=submit]:not(:disabled)')");
    }
    await evaluate("document.querySelector('.profile-editor input[name=bio]').focus()");
    await command("Input.insertText", {text: "오목 한 판 어때요?"});
    await waitFor("!!document.querySelector('.profile-editor .dialog-actions button[type=submit]:not(:disabled)')");
    await screenshot("profile-edit-" + width);
    await click(".profile-editor .dialog-actions button[type=button]");
    await waitFor("!document.querySelector('.profile-editor .dialog-actions button[type=submit]:not(:disabled)') && !document.querySelector('.profile-editor input[name=bio]').value");
    assert.equal(await evaluate("!!document.querySelector('.profile-editor .icon-button')"), false);
    await evaluate("document.querySelector('.profile-editor').dispatchEvent(new Event('cancel', {cancelable:true,bubbles:true}))");
  }
  console.log("PASS account profile layout, edit and cancel");
  // The game picker filters rooms while preserving the independent name search.
  for (const [width, height] of [[1440, 1000], [390, 844], [320, 568]]) {
    await command("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width <= 900 });
    await waitFor("document.querySelectorAll('.pb-lobby-row').length===2");
    assert.equal(await evaluate("!!document.querySelector('.pb-lobby-hero')"), false);
    assert.ok(await evaluate("document.querySelector('.site-footer').getBoundingClientRect().top >= document.querySelector('.pb-lobby-browser').getBoundingClientRect().bottom"));
    assert.equal(await evaluate("!!document.querySelector('.pb-lobby-overview [data-connected]')"), false);
    assert.equal(await evaluate("!!document.querySelector('.pb-lobby-overview, .pb-lobby-footnote, .pb-lobby-hero .pb-lobby-create')"), false);
    assert.equal(await evaluate("document.querySelector('.pb-lobby-list-heading').getBoundingClientRect().bottom <= document.querySelector('.pb-lobby-toolbar').getBoundingClientRect().top + 1"), true, 'room title and create button precede search filters');
    assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth+1"), true);
    await screenshot('lobby-ivory-' + width);
    await click('.pb-lobby-game-select');
    await waitFor("!!document.querySelector('.pb-game-filter-dialog[open]')");
    await waitFor("Array.from(document.querySelectorAll('.pb-game-filter-grid img')).length>1 && Array.from(document.querySelectorAll('.pb-game-filter-grid img')).every(e=>e.complete&&e.naturalWidth>0&&e.clientWidth<=e.parentElement.clientWidth)");
    assert.ok(await evaluate("document.querySelector('.pb-game-filter-dialog .game-dialog-body').scrollWidth <= document.querySelector('.pb-game-filter-dialog .game-dialog-body').clientWidth + 1"));
    await screenshot('lobby-game-picker-' + width);
    await click('.pb-game-filter-grid [data-game=gomoku]');
    await waitFor("!document.querySelector('.pb-game-filter-dialog') && document.querySelectorAll('.pb-lobby-row').length===1");
    assert.equal(await evaluate("document.querySelector('.pb-lobby-room-details h3').textContent"), 'Ivory Gomoku');
    await waitFor("document.activeElement===document.querySelector('.pb-lobby-game-select')");
    await evaluate("(() => {const input=document.querySelector('#pb-room-search');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'missing');input.dispatchEvent(new Event('input',{bubbles:true}));})()");
    await waitFor("document.querySelectorAll('.pb-lobby-row').length===0");
    assert.equal(await evaluate("document.querySelector('.pb-lobby-message h3').textContent.trim()"), '조건에 맞는 방이 없어요', 'empty results explain that no rooms match');
    await click('.pb-lobby-search button');
    await waitFor("document.querySelectorAll('.pb-lobby-row').length===1");
    await click('.pb-lobby-game-select');
    await waitFor("!!document.querySelector('.pb-game-filter-dialog[open]')");
    await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await waitFor("!document.querySelector('.pb-game-filter-dialog')");
    await click('.pb-lobby-game-select');
    await waitFor("!!document.querySelector('.pb-game-filter-dialog[open]')");
    await click('.pb-game-filter-options > button:first-child');
    await waitFor("document.querySelectorAll('.pb-lobby-row').length===2");
  }
  console.log('PASS lobby branding, game picker, focus return, Escape dismissal and combined name search at desktop and mobile sizes');
  for (const type of ['chess', 'janggi', 'go', 'othello']) {
    for (const [width, height] of [[1440, 1000], [1366, 768], [1024, 768], [844, 390], [568, 320], [390, 844], [320, 568]]) {
      await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width <= 900 });
      await command("Emulation.setTouchEmulationEnabled", { enabled: width <= 900, maxTouchPoints: 1 });
      await evaluate(`fixture.setBoard('${type}')`);
      await waitFor(`!!document.querySelector('.board-match[data-game="${type}"]') && ${table}`);
      assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), true, `${type} overflow at ${width}`);
        if (width > 900) assert.equal(await evaluate("getComputedStyle(document.querySelector('.match-sidebar .room-chat-message, .gm-sidebar .room-chat-message')).flexDirection"), 'row', `${type} chat avatar and message alignment`);
      assert.equal(await evaluate("document.querySelector('.table-scene canvas').dataset.canPlace"), "false", `${type} waits for the opponent`);
      await evaluate("window.savedBoard = document.querySelector('.table-scene canvas'); fixture.offline()");
      await waitFor("document.querySelector('.board-match')?.dataset.turn==='paused'");
      assert.equal(await evaluate("window.savedBoard === document.querySelector('.table-scene canvas')"), true, `${type} preserves board while offline`);
      await evaluate('fixture.online()');
      await waitFor("document.querySelector('.board-match')?.dataset.turn==='opponent'");
      assert.equal(await evaluate("window.savedBoard === document.querySelector('.table-scene canvas')"), true);
      const layout = await evaluate(`(() => {
        const room = document.querySelector('.table-room').getBoundingClientRect(), panel = document.querySelector('.gm-controls');
        return { bottom: room.bottom, top: room.top, width: room.width, height: room.height,
          page: document.documentElement.scrollHeight, scroll: panel.scrollHeight-panel.clientHeight };
      })()`);
      assert.ok(layout.width > 145 && layout.height > 145 && layout.top >= 0 && layout.bottom <= height+1 &&
        layout.page <= height+1 && layout.scroll <= 1, `${type} ${width}x${height}: ${JSON.stringify(layout)}`);
      await screenshot(`${type}-${width}`);
      await evaluate("fixture.setTurn('a')");
      await waitFor("document.querySelector('.board-match')?.dataset.turn==='mine'");
      if (type !== 'go') {
        assert.equal(await evaluate("document.querySelectorAll('.board-rules,.board-match-heading,.match-ad-slot').length"), 0);
        await waitFor("document.querySelector('.table-scene canvas').dataset.canPlace === 'true'");
        await screenshot(`${type}-own-turn-${width}`);
      }
      if (type === 'go') {
        assert.equal(await evaluate("document.querySelectorAll('.board-rules, .board-turn-caption, .board-match-heading, .match-ad-slot').length"), 0);
        assert.equal(await evaluate("!!document.querySelector('.gm-player[data-active=true]')"), true);
        if (width <= 900) {
          const before = await evaluate("fixture.counters().moves");
          // Choosing only previews the stone; the button on the table confirms it.
          await choose("J10");
          assert.equal(await evaluate("fixture.counters().moves"), before);
          await screenshot(`go-preview-${width}`);
          await evaluate("fixture.scoreGo()");
          await waitFor("!!document.querySelector('.bottom-bar p')");
          assert.ok(await evaluate("document.querySelector('.bottom-bar p').getBoundingClientRect().bottom <= innerHeight+1"), "scoring controls fit");
          await screenshot(`go-scoring-${width}`);
        } else await screenshot(`go-own-turn-${width}`);
      }
      if (type === "chess") {
        const before = await evaluate("fixture.counters().moves");
        await choose("E2");
        await screenshot(`chess-selected-${width}`);
        await choose("E4");
        await waitFor(`fixture.counters().moves===${before+1}`);
      }
      if (type === "chess" && width === 1440) {
        await evaluate("fixture.playBoardMove()");
        await waitFor("!!document.querySelector('.gm-last-move-value')");
        assert.equal(await evaluate("document.querySelector('.gm-last-move-value').textContent"),"E4");
        await screenshot("chess-move");
      }
      if ((type === "janggi" || type === "othello") && width === 1440) {
        await command("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
        await evaluate("fixture.playBoardMove()");
        await sleep(550);
        if (type === "othello") assert.deepEqual(await evaluate("[...document.querySelectorAll('.gm-stone-name')].map(e=>e.textContent)"), ["흑 · 4개","백 · 1개"]);
        await screenshot(type + "-move");
        await command("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      }
      await evaluate("fixture.finishBoard('a')");
      await waitFor("!!document.querySelector('.game-result[open]')");
      assert.equal(await evaluate("document.querySelector('.game-result h3').textContent"), '승리!');
      await screenshot(`${type}-result-${width}`);
      await click('.game-result .secondary-button');
      await waitFor("!document.querySelector('.game-result[open]')");
      assert.equal(await evaluate("!!document.querySelector('.table-scene canvas')"), true);
    }
    console.log(`PASS ${type}: desktop/mobile table, the same table after a reconnect, result dialog and review`);
  }
  await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await evaluate("window.savedContext = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind.startsWith('webgl') ? null : window.savedContext.call(this, kind, ...rest); }; fixture.setBoard('othello')");
  await waitFor("!!document.querySelector('.table-unavailable') && !document.querySelector('.table-scene, .table-loading')");
  assert.ok(await evaluate("(() => { const box=document.querySelector('.table-unavailable'), r=box.getBoundingClientRect();return r.top >= 0 && r.bottom <= innerHeight && box.scrollHeight <= box.clientHeight+1; })()"));
  await screenshot("no-webgl-390");
  await click(".gm-mobile-toolbar > button:not(.mobile-chat-button)");
  await waitFor("!!document.querySelector('#gm-menu-drawer[open] .gm-surrender')");
  await click("#gm-menu-drawer .room-drawer-heading button");
  await evaluate("HTMLCanvasElement.prototype.getContext = window.savedContext");
  console.log("PASS a device without WebGL is told so and keeps its menu");
  await evaluate('fixture.setBoard("janggi"); fixture.setupJanggi()');
  await waitFor("!!document.querySelector('.janggi-setup[open]')");
  for (const [width,height] of [[1440,900],[390,844],[320,568],[568,320]]) {
    await command('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor:1, mobile:width<900});
    await sleep(150);
    assert.ok(await evaluate("(()=>{const d=document.querySelector('.janggi-setup .game-dialog-body');return d.scrollWidth<=d.clientWidth+1 && d.scrollHeight<=d.clientHeight+1})()"), 'formation dialog fits '+width);
    await screenshot('janggi-setup-'+width);
  }
  await click('.formation-choice:nth-child(2)');
  await waitFor("document.querySelector('.formation-choice:nth-child(2)').getAttribute('aria-pressed')==='true'");
  await evaluate("document.querySelector('.janggi-setup').dispatchEvent(new Event('cancel',{cancelable:true}))");
  assert.ok(await evaluate("document.querySelector('.janggi-setup').open && !document.querySelector('.janggi-setup .icon-button')"));
  await click('.formation-confirm');
  await evaluate('fixture.setupJanggi(["a"])');
  await waitFor("document.querySelector('.janggi-setup[open] h2')?.textContent.includes('상대방의 포진 선택')");
  await screenshot('janggi-setup-wait');
  await evaluate('fixture.setBoard("janggi")');
  await waitFor("!document.querySelector('.janggi-setup')");
  await evaluate('fixture.guestLobby()');
  await waitFor("!!document.querySelector('.perabel-login') && !!document.querySelector('.pb-lobby-enter')");
  assert.equal(await evaluate("document.querySelector('.pb-lobby-enter').getAttribute('href')"), '/login?next=%2Frooms%2FTEST01');
  assert.equal(await evaluate("document.querySelector('.perabel-login').textContent.includes('유저 로그인')"), true);
  for (const [width, height] of [[1440,1000], [390,844], [320,568]]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 800 });
    assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), true);
    const edges = await evaluate("(() => { const a=document.querySelector('.lounge-brand').getBoundingClientRect(); const b=document.querySelector('.pb-lobby-browser').getBoundingClientRect(); const c=document.querySelector('.perabel-login').getBoundingClientRect(); return [Math.abs(a.left-b.left), Math.abs(c.right-b.right)]; })()");
    assert.ok(edges.every(delta=>delta<2), `navigation/content alignment at ${width}: ${edges}`);
    await screenshot(`guest-lobby-${width}`);
  }
  await evaluate('fixture.nicknameSetup()');
  await waitFor("!!document.querySelector('.nickname-setup[open]')");
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  assert.equal(await evaluate("!!document.querySelector('.nickname-setup[open]')"), true);
  const nicknameInput = value => evaluate(`(() => { const e=document.querySelector('#first-nickname'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)}); e.dispatchEvent(new Event('input',{bubbles:true})); })()`);
  const confirmSelector = '.nickname-setup button[type=submit]';
  assert.equal(await evaluate(`document.querySelector('${confirmSelector}').textContent`), '확인');
  assert.equal(await evaluate(`document.querySelector('${confirmSelector}').disabled`), true);
  assert.equal(await evaluate("document.querySelector('.nickname-setup .pb-logout').type"), 'button');
  await nicknameInput('   ');
  assert.equal(await evaluate(`document.querySelector('${confirmSelector}').disabled`), true);
  await nicknameInput('');
  for (const [width, height] of [[1440,1000], [390,844], [320,568]]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 800 });
    assert.equal(await evaluate(`(() => { const a=document.querySelector('${confirmSelector}').getBoundingClientRect(); const b=document.querySelector('.nickname-setup .pb-logout').getBoundingClientRect(); return Math.abs(a.top-b.top)<1 && b.right<a.left && a.right<=innerWidth && b.left>=0; })()`), true, `nickname buttons at ${width}`);
    await screenshot(`first-nickname-${width}`);
  }
  await evaluate("(() => { const e=document.querySelector('#first-nickname'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'새 이름'); e.dispatchEvent(new Event('input',{bubbles:true})); })()");
  await waitFor(`!document.querySelector('${confirmSelector}').disabled`);
  await screenshot('first-nickname-enabled');
  await click(confirmSelector);
  await waitFor("!document.querySelector('.nickname-setup[open]')");
  assert.equal(await evaluate('fixture.nicknameSaves()'), 1);
  await evaluate('fixture.closeModal()');
  for (const [width, height] of [[1440,1000], [390,844], [320,568]]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 800 });
    await evaluate('fixture.showAdmin()');
    await waitFor("document.querySelectorAll('.admin-metric').length===4");
    assert.equal(await evaluate("document.documentElement.scrollWidth<=innerWidth+1"), true, `admin overflow at ${width}`);
    assert.equal(await evaluate("[...document.querySelectorAll('.admin-table-scroll')].at(-1).querySelectorAll('tbody tr').length"), 2);
    await screenshot(`admin-${width}`);
  }
  await evaluate('fixture.showAdmin(false)');
  await waitFor("!!document.querySelector('.admin-denied')");
  assert.equal(await evaluate("!!document.querySelector('.admin-metrics')"), false);
  console.log('PASS guest browsing/login links, aligned navigation, mandatory nickname setup and admin dashboard/403 states');
  for (const mode of ["roomsPreview","lounge"]) {
    await evaluate("fixture."+mode+"()");
    await waitFor(mode==="lounge" ? "!!document.querySelector('.lounge-start')" : "document.querySelectorAll('.pb-lobby-row').length===5");
    for (const [width,height] of [[1440,960],[390,844],[320,660]]) {
      await command("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<800});
      await sleep(240);
      await screenshot(mode+"-"+width);
      if (mode === "roomsPreview") {
        await click(".pb-lobby-create");
        await waitFor("document.querySelectorAll('.pb-game-grid img').length > 1 && Array.from(document.querySelectorAll('.pb-game-grid img')).every(img=>img.complete&&img.naturalWidth>0&&img.clientWidth<=img.parentElement.clientWidth)");
        assert.ok(await evaluate("document.querySelector('.pb-game-select').scrollWidth <= document.querySelector('.pb-game-select').clientWidth + 1"));
        await screenshot("create-room-" + width);
        await click(".pb-create-form .secondary-button");
        await waitFor("!document.querySelector('.pb-create-dialog')");
      }
      if (mode === "roomsPreview" && width === 1440) {
        await evaluate("(() => {const input=document.querySelector('#pb-room-search');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'test03');input.dispatchEvent(new Event('input',{bubbles:true}));})()");
        await waitFor("document.querySelectorAll('.pb-lobby-row').length===1 && !!document.querySelector('.pb-lobby-game-icon[data-game=janggi]')");
        await click('.pb-lobby-search button');
        await waitFor("document.querySelectorAll('.pb-lobby-row').length===5");
      }
      assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth+1"),mode+" overflow "+width);
    }
  }
  await command("Emulation.setTouchEmulationEnabled", { enabled: false });
  await evaluate("fixture.returningLounge()");
  await waitFor("document.querySelectorAll('.lounge-return-spinner').length === 1");
  assert.ok(await evaluate("!document.querySelector('.room-return-wait') && document.querySelector('.lounge-start').disabled && document.querySelector('[data-player-id=b] .lounge-return-spinner') && !document.querySelector('[data-player-id=a] .lounge-return-spinner')"));
  for (const [width,height] of [[1440,960],[390,844]]) {
    await command("Emulation.setDeviceMetricsOverride", {width,height,deviceScaleFactor:1,mobile:width<800});
    await sleep(240);
    await screenshot("return-wait-"+width);
  }
  await evaluate("fixture.returningLounge(['a','b'])");
  await waitFor("!document.querySelector('.lounge-return-spinner')");
  await evaluate("fixture.returningLounge([],true)");
  await waitFor("!document.querySelector('.lounge-return-spinner') && !document.querySelector('.lounge-start').disabled");
  console.log("PASS individual return progress and start restriction");
  for (const viewer of ["a", "b", "c"]) {
    await evaluate(`fixture.lounge("${viewer}")`);
    await waitFor("!!document.querySelector('.lounge-start')");
    for (const [width, height] of [[1440,960],[920,768],[390,960],[320,660]]) {
      await command("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width <= 900 });
      await sleep(240);
      assert.equal(await evaluate("!!document.querySelector('.lounge-select')"), viewer === "a");
      assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), "lounge overflow " + width);
      if (width > 900) {
        assert.ok(await evaluate("document.querySelector('.lounge-viewers').getBoundingClientRect().right <= document.querySelector('.lounge-players').getBoundingClientRect().left"));
      }
      assert.ok(await evaluate("document.querySelector('.lounge-players .lounge-start').getBoundingClientRect().top >= document.querySelector('.role-zone-players').getBoundingClientRect().bottom"));
      await screenshot("lounge-" + viewer + "-" + width);
      if (width === 390) {
        assert.equal(await evaluate("getComputedStyle(document.querySelector('.lounge-settings-panel')).display"), "none");
        await click(".lounge-game-settings");
        await waitFor("!!document.querySelector('.lounge-dialog[open] form')");
        assert.equal(await evaluate("document.querySelector('.lounge-dialog fieldset').disabled"), viewer !== "a");
        await screenshot("lounge-rules-" + viewer + "-390");
        await click(".lounge-dialog .icon-button");
      }
      if (width > 900) assert.ok(await evaluate("document.querySelector('.arena-role-board > .room-chat').getBoundingClientRect().top >= document.querySelector('.role-zone-players').getBoundingClientRect().bottom"));
      assert.equal(await evaluate("!!document.querySelector('.lounge-player-toolbar .lounge-room-edit')"), viewer === "a");
      assert.equal(await evaluate("!!document.querySelector('.lounge-player-toolbar .lounge-select')"), viewer === "a");
      assert.equal(await evaluate("!!document.querySelector('.lounge-rule-edit')"), viewer === "a");
      assert.ok(await evaluate("/3·3 금수.*3·4 연결 표시.*무르기/.test(document.querySelector('.lounge-rule-list').textContent) && !document.querySelector('.lounge-settings-panel form, .lounge-rule-description')"));
      if (width > 900) {
        assert.ok(await evaluate("document.querySelector('.lounge-settings-panel').getBoundingClientRect().left >= document.querySelector('.lounge-players').getBoundingClientRect().right"));
        assert.ok(await evaluate("Math.abs(document.querySelector('.lounge-settings-panel').getBoundingClientRect().bottom - document.querySelector('.lounge-viewers').getBoundingClientRect().bottom) <= 1"));
        assert.ok(await evaluate("Math.abs(document.querySelector('.lounge-settings-panel').getBoundingClientRect().bottom - document.querySelector('.arena-role-board > .room-chat').getBoundingClientRect().bottom) <= 1"));
      }
    }
  }
  await command("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await evaluate('fixture.lounge("a")');
  await waitFor("!!document.querySelector('.lounge-actions')");
  await click(".lounge-room-edit");
  await waitFor("!!document.querySelector('dialog[open] input[name=name]')");
  await screenshot("lounge-room-edit");
  await click("dialog[open] .game-dialog-heading button");
  await click(".lounge-rule-edit");
  await waitFor("!!document.querySelector('dialog[open] select[name=boardSize]')");
  await screenshot("lounge-rule-edit");
  await evaluate("(() => { const select = document.querySelector('dialog[open] select[name=boardSize]'); select.value = '13'; select.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await click("dialog[open] button[type=submit]");
  await waitFor("!document.querySelector('dialog[open]') && document.querySelector('.lounge-rule-list').textContent.includes('13 × 13')");
  await click(".lounge-select");
  await waitFor("!!document.querySelector('.lounge-game-list .go')");
  await click(".lounge-game-list button:has(.go)");
  await waitFor("!!document.querySelector('.lounge-banner-photo[data-game=go]') && !document.querySelector('.lounge-banner-photo[data-game=gomoku]')");
  assert.ok(await evaluate("document.querySelector('.lounge-rule-game').textContent.includes('바둑') && document.querySelector('.lounge-rule-list').textContent.includes('바둑판 크기')"));
  await screenshot("lounge-go");
  await evaluate("fixture.openRules()");
  await waitFor("!!document.querySelector('dialog [name=goHandicap]')");
  assert.equal(await evaluate("document.querySelectorAll('dialog [name=boardSize], dialog [name=goHandicap], dialog [name=goKomi], dialog [name=goTurnSeconds]').length"),4);
  await screenshot("go-settings");
  await evaluate("fixture.closeModal()");
  await click(".lounge-select");
  await waitFor("!!document.querySelector('.lounge-game-list .gomoku')");
  await click(".lounge-game-list button:has(.gomoku)");
  await waitFor("!!document.querySelector('.lounge-banner-photo[data-game=gomoku]')");
  await click('[data-player-id="b"] .member-settings');
  await waitFor("document.querySelectorAll('.member-menu:popover-open > button').length === 3");
  await screenshot("member-actions");
  await click(".lounge-title h1");
  await waitFor("!document.querySelector('.member-menu:popover-open')");
  await evaluate("document.querySelector('[data-player-id=b]').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))");
  await waitFor("!!document.querySelector('.member-menu:popover-open')");
  await click(".member-menu:popover-open > button:first-of-type");
  await waitFor("!!document.querySelector('.arena-spectators [data-player-id=b]')");
  assert.ok(await evaluate("!document.querySelector('.seat-join')"));
  assert.ok(await evaluate("Array.from(document.querySelectorAll('.arena-spectators')).every(e => e.scrollHeight <= e.clientHeight)"));
  await click('[data-player-id="b"] .member-settings');
  await click(".member-menu:popover-open > button:nth-of-type(2)");
  await click(".member-menu:popover-open .member-confirm");
  await waitFor("!document.querySelector('.lounge-select') && !!document.querySelector('.arena-spectators .arena-host-crown')");
  await click(".lounge-spectate");
  await waitFor("document.querySelectorAll('.seat-join').length === 2");
  await screenshot("join-seat");
  await click("[data-seat='1'] .seat-join");
  await waitFor("!!document.querySelector('.lounge-players [data-player-id=a]')");
  await evaluate("fixture.lounge('a', Array.from({length:14},(_,i)=>'guest'+i))");
  await waitFor("document.querySelector('.arena-spectators').scrollHeight > document.querySelector('.arena-spectators').clientHeight");
  await evaluate("fixture.roomsPreview(); delete document.body.dataset.route");
  await waitFor("!!document.querySelector('.pb-lobby-enter')");
  const pos = await evaluate("(() => {const r=document.querySelector('.pb-lobby-enter').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
  await command("Input.dispatchMouseEvent",{type:"mousePressed",...pos,button:"left",clickCount:1});
  await command("Input.dispatchMouseEvent",{type:"mouseMoved",x:pos.x-14,y:pos.y,buttons:1});
  await command("Input.dispatchMouseEvent",{type:"mouseReleased",x:pos.x-14,y:pos.y,button:"left",clickCount:1});
  assert.equal(await evaluate("!!document.body.dataset.route"),false);
  await click(".pb-lobby-enter");
  await waitFor("!!document.body.dataset.route");
  const center = selector => evaluate(`(() => {
    const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2};
  })()`);
  for (const touch of [false, true]) {
    await command("Emulation.setDeviceMetricsOverride", { width: touch ? 390 : 1440, height: 960, deviceScaleFactor: 1, mobile: touch });
    await command("Emulation.setTouchEmulationEnabled", { enabled: touch, maxTouchPoints: 1 });
    await evaluate('fixture.lounge("a")');
    await waitFor("!!document.querySelector('.lounge-actions')");
    await sleep(220);
    assert.ok(await evaluate("!document.querySelector('.lounge-selected')"));
    const drag = async (from, to, capture) => {
      const a = await center(from), b = await center(to);
      const pointer = (i, point) => touch
        ? command("Input.dispatchTouchEvent", { type: ["touchStart","touchMove","touchEnd"][i], touchPoints: i === 2 ? [] : [point] })
        : command("Input.dispatchMouseEvent", { type: ["mousePressed","mouseMoved","mouseReleased"][i], ...point, button: "left", buttons: i === 2 ? 0 : 1, clickCount: 1 });
      await pointer(0, a);
      await pointer(1, b);
      await waitFor("!!document.querySelector('[data-drop-target]')");
      assert.equal(await evaluate("getSelection().toString()"), "");
      if (capture) await screenshot("drag-" + (touch ? "mobile" : "pc"));
      await pointer(2, b);
      await waitFor("!document.querySelector('.room-drag-preview')");
    };
    await drag('[data-player-id=b] .lounge-avatar', '.role-zone-spectators', true);
    await waitFor("!!document.querySelector('.arena-spectators [data-player-id=b]')");
    await drag('[data-player-id=b] .lounge-avatar', '.arena-empty-seat');
    await waitFor("!!document.querySelector('[data-player-id=b][data-seat=\"2\"]')");
    await drag('[data-player-id=a] .lounge-avatar', '[data-player-id=b]');
    await waitFor("!!document.querySelector('[data-player-id=a][data-seat=\"2\"]')");
    await screenshot("restored-" + (touch ? "mobile" : "pc"));
  }
  console.log("PASS lounge roles, seat actions, scroll, link guard, mouse and touch drag");
  await command("Emulation.setDeviceMetricsOverride",{width:1440,height:960,deviceScaleFactor:1,mobile:false});
  await command("Emulation.setTouchEmulationEnabled", {enabled:false});
  await evaluate('fixture.drawMatch()');
  await waitFor("!!document.querySelector('.gm-game') && !document.querySelector('dialog[open]')");
  await click(".match-round-menu .round-button");
  await waitFor("!!document.querySelector('.gm-draw:not(:disabled)')");
  await click('.gm-draw');
  await waitFor("!document.querySelector('.round-panel')");
  await click(".match-round-menu .round-button");
  await waitFor("document.querySelector('.gm-draw')?.disabled");
  await evaluate('fixture.drawMatch(false, "b")');
  await waitFor("!document.querySelector('.gm-return-button')");
  await screenshot('gomoku-guest-menu');
  await evaluate('fixture.drawMatch(true, "b")');
  await waitFor("!!document.querySelector('dialog[open] .dialog-actions .primary-button')");
  await screenshot('gomoku-draw-request');
  assert.equal(await evaluate("document.querySelector('dialog[open]').getAttribute('role')"), 'alertdialog');
  await command('Input.dispatchKeyEvent', {type:'keyDown', key:'Escape', code:'Escape', windowsVirtualKeyCode:27});
  await command('Input.dispatchKeyEvent', {type:'keyUp', key:'Escape', code:'Escape', windowsVirtualKeyCode:27});
  assert.ok(await evaluate("!!document.querySelector('dialog[open] .dialog-actions .primary-button')"));
  await click('dialog[open] .dialog-actions .primary-button');
  await waitFor("!!document.querySelector('.game-result[open]')");
  await screenshot('gomoku-draw-result');
  assert.equal(await evaluate("document.querySelector('.game-result h3').textContent"), '무승부');
  await evaluate('fixture.drawMatch(false)');
  await waitFor("!document.querySelector('.game-result[open]')");
  await evaluate('fixture.autoDraw()');
  await waitFor("!!document.querySelector('.game-result[open]')");
  assert.equal(await evaluate("document.querySelector('.game-result h3').textContent"), '무승부');
  assert.match(await evaluate("document.querySelector('.game-result-reason').textContent"), /양쪽 모두/);
  await screenshot('gomoku-auto-draw-1440');
  await command("Emulation.setDeviceMetricsOverride", {width:390,height:844,deviceScaleFactor:1,mobile:true});
  await sleep(200);
  await screenshot('gomoku-auto-draw-390');
  await command("Emulation.setDeviceMetricsOverride", {width:1440,height:960,deviceScaleFactor:1,mobile:false});
  await command("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await evaluate('fixture.drawMatch(false)');
  await waitFor("!document.querySelector('.game-result[open]') && !matchMedia('(prefers-reduced-motion: reduce)').matches");
  await evaluate("fixture.finish()");
  await sleep(1000);
  await screenshot('gomoku-winning-line-1440');
  await waitFor("!!document.querySelector('.game-result[open]')");
  await command("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });


  await command("Emulation.setDeviceMetricsOverride",{width:1024,height:768,deviceScaleFactor:1,mobile:false});
  await evaluate("fixture.google()");
  await waitFor("!!document.querySelector('a[aria-busy]')");
  assert.ok(await evaluate('document.fonts.load(\'500 14px "Google Sans"\').then(fonts => fonts.length === 1)'));
  await command("Emulation.setTouchEmulationEnabled", {enabled:false});
  await click("a[aria-busy]");
  await sleep(200);
  assert.ok(navigations.some(url => url.endsWith("/api/auth/google?next=%2Frooms%2FTEST01")), "Google login must start navigation");
  assert.deepEqual(exceptions, [], "browser runtime errors");
  console.log("PASS pause/resume and final play time; no browser runtime errors");
  console.log(`Screenshots: ${work}`);
  }
} finally {
  chrome.kill();
  server.close();
}
