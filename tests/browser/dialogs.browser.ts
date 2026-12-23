import { expect, test } from "@playwright/test";

test("a hand-written dialog gives focus back to its opener, and says how it closed", async ({ page }) => {
  await page.goto("/app/");
  await page.evaluate(() => {
    document
      .querySelector("#main")
      ?.insertAdjacentHTML("beforeend", '<button id="opener" data-hv-open="plain">Open</button><dialog id="plain"><button data-hv-close="done">Done</button></dialog>');
    document.addEventListener("hv-dialog-close", (event) => Reflect.set(window, "returned", event.detail.returnValue));
  });
  await page.click("#opener");
  await expect(page.locator("#plain")).toHaveAttribute("open", "");
  await page.click('#plain [data-hv-close="done"]');
  await expect.poll(() => page.evaluate(() => Reflect.get(window, "returned"))).toBe("done");
  await expect(page.locator("#opener")).toBeFocused();
});
