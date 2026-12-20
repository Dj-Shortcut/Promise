const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [390, 1360]) {
      const page = await browser.newPage({
        viewport: { width, height: 960 },
        offline: true,
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.setDefaultTimeout(5000);
      await page.goto(pathToFileURL("Promise.html").href);
      await page.click("#verify");
      assert.match(await page.innerText("#report"), /2\/5/);
      for (let i = 0; i < 3; i++) {
        await page.locator("#report button").nth(i).click();
        assert.ok(await page.innerText("#explain"));
      }
      await page.click("#fix");
      assert.match(await page.innerText("#report"), /5\/5/);
      await page.click("#terms");
      await page.fill("#cap", "25");
      await page.click("#edit button");
      assert.match(await page.innerText("#terms"), /25%/);
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.click("#save"),
      ]);
      const exported = JSON.parse(
        require("node:fs").readFileSync(await download.path()),
      );
      assert.equal(exported.contract.cap, 25);
      assert.equal(exported.approved, true);
      assert.equal(exported.count, 31104);
      await page.click("#reset");
      assert.match(await page.innerText("#report"), /Awaiting/);
      assert.deepEqual(errors, []);
      console.log("Offline checkout passed at width", width);
    }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
