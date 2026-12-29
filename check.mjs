import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  let errors = [];
  const page = await browser.newPage({
    viewport: { width: 1100, height: 650 },
    hasTouch: true,
  });
  page.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 300));
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status());
  });
  page.setDefaultTimeout(15000);
  await page.goto(process.env.URL_GAME || "http://localhost:4173/");
  const click = (s) => page.locator(s).click(),
    shot = async (n) => {
      await page.waitForTimeout(480);
      await page.screenshot({ path: `/tmp/${n}.jpg` });
    };
  await page.waitForSelector("#play");
  await shot("menu");
  await click("#settings");
  await page.selectOption("select", "Low");
  await click("#back");
  await page.reload();
  await page.waitForSelector("#play");
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.od1).preset),
    "Low",
  );
  for (let i of [1, 0, 2, 3, 4]) {
    await click(`nav button:nth-child(${i + 1})`);
    await click("#play");
    if (i === 4) {
      await click("#map");
      await click("text=Rotate");
      await click("text=Save");
      await click("text=Remove");
      await click("text=Load");
      assert.equal(await page.locator(".part").count(), 1);
      await click("text=Test run");
    }
    await page.keyboard.down("w");
    await page.waitForFunction(
      () =>
        document.querySelector("#hud")?.textContent &&
        !/^(45|60|90|55)s/.test(document.querySelector("#hud").textContent),
    );
    await page.keyboard.up("w");
    await shot("game" + i);
    console.log(i, await page.innerText("#hud"));
    await page.keyboard.press("Escape");
    await click("#exit");
    if (i === 4) await click("text=Exit");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  await page.tap("nav button:nth-child(2)");
  await page.tap("#play");
  await page.setViewportSize({ width: 844, height: 390 });
  let pad = await page.locator("#pad").boundingBox(),
    cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: pad.x + pad.width / 2, y: pad.y + 8 }],
  });
  await page.waitForFunction(() =>
    /[1-9]\d* KM/.test(document.querySelector("#hud").innerText),
  );
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  console.log("touch", await page.innerText("#hud"));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
