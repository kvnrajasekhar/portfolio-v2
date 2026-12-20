/* global process, Buffer */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import os from "node:os";
import { spawn } from "node:child_process";
import { ABOUT_SECTIONS } from "../src/components/about/aboutData.js";

let origin = process.argv[2];
let server;
if (!origin) {
  const root = path.resolve("dist");
  assert.ok(fs.existsSync(path.join(root, "index.html")), "run npm run build before the browser check");
  const mime = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
  server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    let file = path.resolve(root, "." + pathname);
    if (!file.startsWith(root + path.sep) && file !== root) { response.writeHead(403); response.end(); return; }
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) file = path.join(root, "index.html");
    response.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(response);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
}
const profile = path.join(os.tmpdir(), `codex-about-regression-${process.pid}`);
const output = path.resolve(".taste-skill/about-regression");
fs.mkdirSync(profile, { recursive: true });
fs.mkdirSync(output, { recursive: true });
const portFile = path.join(profile, "DevToolsActivePort");
if (fs.existsSync(portFile)) fs.unlinkSync(portFile);
const executable = process.env.CHROME_PATH || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const child = spawn(executable, ["--headless=new", `--user-data-dir=${profile}`, "--remote-debugging-port=0",
  "--no-first-run", "--no-default-browser-check", "--no-proxy-server", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-extensions", "--hide-scrollbars",
  "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "about:blank"],
{ stdio: "ignore", windowsHide: true });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let socket;
let session;
let sequence = 0;
const pending = new Map();
const exceptions = [];
function send(method, params = {}, sessionId = session) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`${method} timed out`)); }, method === "Page.captureScreenshot" ? 60000 : 20000);
    pending.set(id, message => { clearTimeout(timer); message.error ? reject(new Error(message.error.message)) : resolve(message.result); });
    socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function until(expression) {
  for (let i = 0; i < 400; i++) {
    if (await evaluate(`Boolean(${expression})`)) return;
    await sleep(100);
  }
  throw new Error(`Condition not reached: ${expression}`);
}
async function screenshot(name) {
  if (process.env.ABOUT_CHECK_NO_CAPTURE) return;
  const result = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  fs.writeFileSync(path.join(output, `${name}.png`), Buffer.from(result.data, "base64"));
}

try {
  for (let i = 0; i < 200 && !fs.existsSync(portFile); i++) await sleep(100);
  assert.ok(fs.existsSync(portFile), "headless browser started");
  const port = Number(fs.readFileSync(portFile, "utf8").split("\n")[0]);
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  socket = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.addEventListener("open", resolve, { once: true }); socket.addEventListener("error", reject, { once: true }); });
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); }
    if (message.method === "Network.loadingFailed") console.error("Resource failure:", message.params.errorText);
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") console.error("Page error:", message.params.args.map(a=>a.value||a.description).join(" "));
    if (message.method === "Runtime.exceptionThrown") exceptions.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  });
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  session = (await send("Target.attachToTarget", { targetId, flatten: true })).sessionId;
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Page.bringToFront");
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  const themeScript = await send("Page.addScriptToEvaluateOnNewDocument", { source: 'if(location.protocol.startsWith("http"))localStorage.setItem("theme","dark")' });

  if (process.env.ABOUT_CHECK_INTERACTIONS) {
    await send("Emulation.setDeviceMetricsOverride", { width:1440,height:720,deviceScaleFactor:1,mobile:false });
    await send("Page.navigate", { url: `${origin}/about` });
    await until('document.querySelectorAll(".about-card-face").length === 6');
    await sleep(1500);
    assert.equal(await evaluate('document.getElementById("site-footer").hidden'),true,"footer starts hidden");
    await evaluate('window.scrollTo({top:0,behavior:"instant"})');
    await until('scrollY > innerHeight && scrollY < document.documentElement.scrollHeight-innerHeight*2');
    assert.ok(await evaluate('scrollY > innerHeight'),"scrolling above the first cycle wraps");
    await evaluate('window.scrollTo({top:document.documentElement.scrollHeight-innerHeight,behavior:"instant"})');
    await until('scrollY < document.documentElement.scrollHeight-innerHeight*2');
    assert.ok(await evaluate('scrollY < document.documentElement.scrollHeight-innerHeight*2'),"scrolling past the last cycle wraps");
    const point=await evaluate('(() => {const r=document.querySelector(".about-card-arc canvas").getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2-260}})()');
    await send("Input.dispatchMouseEvent", {type:"mouseMoved",...point});
    await until(`document.querySelector('.about-rolling-section[aria-hidden="false"] h1')?.textContent === ${JSON.stringify(ABOUT_SECTIONS.at(-1).title)}`);
    const hoveredTitle=await evaluate('document.querySelector(\'.about-rolling-section[aria-hidden="false"] h1\')?.textContent');
    assert.equal(hoveredTitle,ABOUT_SECTIONS.at(-1).title,"hovering a neighboring card selects its description");
    const leader=await evaluate('document.querySelector(".about-card-leader path").getAttribute("d")');
    assert.ok(leader?.startsWith("M "),"connector targets the hovered card");
    await send("Input.dispatchMouseEvent", {type:"mouseMoved",x:point.x+35,y:point.y+15});
    await sleep(500);
    assert.notEqual(await evaluate('document.querySelector(".about-card-leader path").getAttribute("d")'),leader,"cursor movement tilts the hovered card");
    assert.equal(await evaluate('[...document.querySelectorAll(".about-rolling-section")].filter(e=>+getComputedStyle(e).opacity>0).length'),1,"only one hovered description is visible");
    await evaluate('document.querySelector(".about-footer-toggle").click()');
    await until('!document.getElementById("site-footer").hidden');
    await evaluate('window.scrollTo({top:document.querySelector(".about-stage").parentElement.offsetHeight-innerHeight+150,behavior:"instant"})');
    await until(`document.querySelector('.about-rolling-section[aria-hidden="false"] h1')?.textContent === ${JSON.stringify(ABOUT_SECTIONS.at(-1).title)}`);
    assert.ok(await evaluate('scrollY > document.querySelector(".about-stage").parentElement.offsetHeight-innerHeight+100'),"footer mode allows scrolling beyond the final card");
    assert.equal(await evaluate('document.querySelector(\'.about-rolling-section[aria-hidden="false"] h1\')?.textContent'),ABOUT_SECTIONS.at(-1).title,"footer mode stops at the last description");
    await evaluate('document.querySelector(".about-footer-toggle").click()');
    await until('document.getElementById("site-footer").hidden');
    await evaluate('window.scrollTo({top:0,behavior:"instant"})');
    await sleep(300);
    assert.ok(await evaluate('scrollY > innerHeight'),"hiding the footer resumes looping");
    console.log("Loop boundaries, footer toggle, neighboring-card hover, pointer tilt, connector and readable descriptions passed");
  } else {
  for (const [width, height] of (process.env.ABOUT_CHECK_LIGHT_ONLY ? [] : [[1440, 720], [390, 844], [320, 667]])) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 768 });
    const navigation = await send("Page.navigate", { url: `${origin}/about` });
    assert.ok(!navigation.errorText, navigation.errorText);
    await until('document.readyState === "complete"');
    console.log("Loaded", await evaluate('location.href+" ("+document.documentElement.outerHTML.length+" bytes)"'));
    await until('document.querySelectorAll(".about-card-face").length === 6');
    await evaluate('document.querySelector(".about-footer-toggle").click()');
    await sleep(1200);
    assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'), false, "no horizontal overflow");
    assert.equal(await evaluate('document.querySelectorAll(".about-card-arc canvas").length'),1,"one 3D surface renders the complete cards");
    await screenshot(`drum-${width}`);

    if (width === 1440) {
      const titleTop = await evaluate('document.querySelector(".about-rolling-section h1").getBoundingClientRect().top');
      await evaluate('window.scrollTo(0,(document.querySelector(".about-stage").parentElement.offsetHeight-innerHeight)*0.5/5)');
      await sleep(1200);
      const visible = await evaluate('[...document.querySelectorAll(".about-rolling-section")].filter(el=>Number(getComputedStyle(el).opacity)>0).length');
      assert.ok(visible <= 1, "description blocks never overlap during a transition");
      const currentTitleTop = await evaluate('document.querySelector(".about-rolling-section h1").getBoundingClientRect().top');
      assert.ok(Math.abs(currentTitleTop-titleTop)<1, "editorial text stays anchored during scrolling");
      await screenshot("drum-mid-roll");
      await evaluate('window.scrollTo({top:0,behavior:"instant"})');
      await sleep(700);
    }

    if (width === 1440) {
      const point=await evaluate('(() => {const r=document.querySelector(".about-card-arc canvas").getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()');
      await send("Input.dispatchMouseEvent", {type:"mouseMoved",...point});
      await sleep(300);
      await screenshot("drum-hover");
      await send("Input.dispatchMouseEvent", {type:"mousePressed",button:"left",clickCount:1,...point});
      await send("Input.dispatchMouseEvent", {type:"mouseReleased",button:"left",clickCount:1,...point});
    } else await evaluate('document.querySelector(".about-card-face").click()');
    for (let i = 0; i < ABOUT_SECTIONS.length; i++) {
      const section = ABOUT_SECTIONS[i];
      await until(`document.querySelector('[role="dialog"] h1')?.textContent === ${JSON.stringify(section.title)}`);
      await sleep(1000);
      const box = await evaluate(`(() => {
        const el=document.querySelector('[role="dialog"] .about-detail-card');
        const rect=el.getBoundingClientRect();
        const content=el.querySelector('.about-detail-card-content').getBoundingClientRect();
        return {top:rect.top,bottom:rect.bottom,height:innerHeight,contentBottom:content.bottom,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight};
      })()`);
      assert.ok(box.top >= 0 && box.bottom <= height + 1, `${width}x${height} ${section.slug}: complete slab fits (${JSON.stringify(box)})`);
      assert.ok(box.contentBottom <= box.bottom + 1 && box.scrollHeight <= box.clientHeight + 2, `${section.slug}: metadata is not clipped`);
      const thumbnailFit = await evaluate('(() => {const i=document.querySelector(".about-detail-image"),r=i.getBoundingClientRect();return !i.complete||!i.naturalWidth||Math.abs(r.width/r.height-i.naturalWidth/i.naturalHeight)<.02})()');
      assert.ok(thumbnailFit, "thumbnail retains its original aspect ratio");
      if (i === 4) await screenshot(`detail-fitness-${width}`);
      if (i < ABOUT_SECTIONS.length - 1) {
        const nextTitle = ABOUT_SECTIONS[i + 1].title;
        await evaluate(`[...document.querySelectorAll('[role="dialog"] button')].find(el=>el.textContent.trim()===${JSON.stringify(nextTitle)}).click()`);
      }
    }
    await send("Input.dispatchKeyEvent", {type:"keyDown",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
    await send("Input.dispatchKeyEvent", {type:"keyUp",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
    await until('!document.querySelector("[role=dialog]")');
    assert.equal(await evaluate('document.documentElement.style.overflowY'), "", "closing restores page scrolling");
    console.log(`${width}x${height}: 6 complete detail cards, no clipping, back navigation passed`);
  }
  await send("Page.removeScriptToEvaluateOnNewDocument", { identifier: themeScript.identifier });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: 'if(location.protocol.startsWith("http"))localStorage.setItem("theme","light")' });
  await send("Emulation.setDeviceMetricsOverride", { width:390,height:844,deviceScaleFactor:1,mobile:true });
  await send("Page.navigate", { url: `${origin}/about` });
  await until('document.querySelector(".about-root")?.dataset.theme === "light" && document.querySelectorAll(".about-card-face").length === 6');
  await sleep(1200);
  await screenshot("drum-light-390");
  await evaluate('document.querySelector(".about-card-face").click()');
  await until('document.querySelector("[role=dialog] .about-detail-card")');
  await sleep(1000);
  const lightFit=await evaluate('(() => {const r=document.querySelector("[role=dialog] .about-detail-card").getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1})()');
  assert.ok(lightFit,"light-mode detail card fits the phone viewport");
  await screenshot("detail-light-390");
  console.log("390x844 light mode: glass drum and complete detail card passed");
  }
  assert.equal(exceptions.length, 0, exceptions.join("\n"));
  console.log(`Screenshots: ${output}`);
} catch (error) {
  console.error("Browser exceptions:", exceptions);
  const diagnostics = await evaluate('({url:location.href,dialogs:[...document.querySelectorAll("[role=dialog] h1")].map(e=>e.textContent),thumbs:[...document.querySelectorAll(".about-detail-image")].map(i=>({w:i.getBoundingClientRect().width,h:i.getBoundingClientRect().height,nw:i.naturalWidth,nh:i.naturalHeight,style:i.getAttribute("style")}))})').catch(() => null);
  fs.writeFileSync(path.join(output,"failure.json"),JSON.stringify({message:error.message,diagnostics},null,2));
  if (socket?.readyState === WebSocket.OPEN && session) {
    console.error(await evaluate('document.body.innerText.slice(0,1800)').catch(() => "page unavailable"));
    await screenshot("failure").catch(() => {});
  }
  throw error;
} finally {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({id:++sequence,method:"Browser.close"}));
    socket.close();
    await sleep(500);
  }
  if (child.exitCode === null) child.kill();
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
}
