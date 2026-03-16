import { expect, test } from "playwright/test";

test.describe("AI writer shell", () => {
  test("desktop interactions", async ({ page }) => {
    await page.route("**/api/continue", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/plain; charset=utf-8",
        body: "延续现有语气继续写下去，让这段文案自然补足场景、价值和收尾动作。",
      });
    });

    await page.goto("http://127.0.0.1:3000");

    await expect(page.getByRole("button", { name: "新建文档" })).toBeVisible();
    await expect(
      page.locator('input[value="春季新品发布邮件"]').first()
    ).toBeVisible();
    await expect(page.getByText("字数", { exact: false })).toBeVisible();

    await page.getByRole("button", { name: "AI 续写" }).click();
    await expect(
      page.getByRole("button", { name: "AI 续写中" })
    ).toBeDisabled();
    await expect(page.getByText("AI 续写建议")).toBeVisible();

    await expect
      .poll(async () => {
        const text = await page
          .locator("text=AI 续写建议")
          .locator("..")
          .textContent();
        return text?.length ?? 0;
      })
      .toBeGreaterThan(30);

    await page.getByRole("button", { name: "导出文档" }).click();
    await expect(page.getByText("导出为 Markdown")).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByText("春季新品发布邮件").first().click({ button: "right" });
    await expect(
      page.getByRole("menuitem", { name: "重命名" })
    ).toBeVisible();
    await page.keyboard.press("Escape");

    await page.screenshot({
      path: "test-results/desktop-home.png",
      fullPage: true,
    });
  });

  test("mobile drawer interactions", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();

    await page.goto("http://127.0.0.1:3000");

    await page.getByRole("button", { name: "打开文档侧边栏" }).click();
    const drawer = page.locator('[data-slot="sheet-content"]');
    await expect(drawer.getByRole("button", { name: "新建文档" })).toBeVisible();
    await expect(drawer.getByText("最近文档")).toBeVisible();

    await drawer.getByText("品牌博客结构草稿").click();
    await expect(
      page.locator('input[value="品牌博客结构草稿"]').first()
    ).toBeVisible();

    await page.screenshot({
      path: "test-results/mobile-home.png",
      fullPage: true,
    });

    await context.close();
  });
});
