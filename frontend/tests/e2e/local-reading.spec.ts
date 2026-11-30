import { expect, test } from "@playwright/test";

test("tra cứu, đọc luận giải, chỉ số, lịch và nguồn mà không lưu dữ liệu cá nhân", async ({ page }) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => requests.push(`${request.url()} ${request.postData() ?? ""}`));
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Những con số/ })).toBeVisible();
  const vietnameseFonts = await page.evaluate(async () => {
    const normal = await document.fonts.load('400 24px "Playfair Display"', "Những con số viết nên bạn");
    const italic = await document.fonts.load('italic 400 24px "Playfair Display"', "viết nên bạn.");
    const mono = await document.fonts.load('400 12px "IBM Plex Mono"', "Số chủ đạo · Năm cá nhân");
    const sans = await document.fonts.load('400 16px "Be Vietnam Pro"', "Nguyễn, Trường, Thường, Huệ, Đỗ, Yến");
    return normal.length > 0 && italic.length > 0 && mono.length > 0 && sans.length > 0;
  });
  expect(vietnameseFonts).toBe(true);
  await page.getByRole("button", { name: "Xem bản đồ" }).click();
  await expect(page.locator(".birth-form").getByRole("alert")).toHaveCount(2);

  await page.getByLabel("Họ tên khai sinh").fill("Đỗ Hồng Yến");
  await page.getByLabel("Ngày sinh dương lịch").fill("29/02/2000");
  await page.getByRole("button", { name: "Xem bản đồ" }).click();
  await expect(page.getByRole("heading", { name: "Đỗ Hồng Yến" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tổng quan bản đồ số" })).toBeVisible();

  const nav = page.getByRole("navigation", { name: "Chủ đề luận giải" });
  await expect(nav.getByRole("button")).toHaveCount(16);
  await nav.getByRole("button", { name: /Gia đình/ }).click();
  await expect(page.getByRole("heading", { name: "Gia đình", exact: true })).toBeVisible();
  const apiOrigin = process.env.PLAYWRIGHT_API_ORIGIN;
  const readingResponse = apiOrigin ? page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.origin === apiOrigin && url.pathname === "/api/readings/stream" && /"period":"day"/.test(response.request().postData() ?? "")
      && /"day":30/.test(response.request().postData() ?? "");
  }) : null;
  await nav.getByRole("button", { name: /Sức khỏe và sinh hoạt/ }).click();
  await expect(page.getByRole("link", { name: "WHO · Vận động thể chất" })).toBeVisible();
  const tools = page.getByRole("navigation", { name: "Công cụ" });
  await tools.getByRole("button", { name: "Chỉ số chi tiết" }).click();
  await expect(page.getByRole("heading", { name: "4 Đỉnh cao" })).toBeVisible();
  await page.locator(".featured-number summary").click();
  await expect(page.locator(".featured-number").getByRole("link", { name: /Công thức của Hans Decoz/ })).toBeVisible();

  await tools.getByRole("button", { name: "Lịch cá nhân" }).click();
  await page.getByLabel("Chọn ngày").fill("2026-11-30");
  await expect(page.getByRole("heading", { name: "Ngày 30/11/2026" })).toBeVisible();
  if (readingResponse) {
    expect((await readingResponse).ok()).toBe(true);
    await expect(page.locator(".calendar-reading").getByText("Điều riêng của ngày này")).toBeVisible();
    await expect(page.locator(".calendar-reading .cite.inferred").first()).toBeVisible();
  }
  await page.getByRole("button", { name: "Năm", exact: true }).click();
  await expect(page.locator(".month-grid button")).toHaveCount(12);
  await page.locator(".month-grid button").filter({ hasText: /^Tháng 2/ }).click();
  await expect(page.locator(".day-grid button")).toHaveCount(28);
  await page.getByRole("button", { name: /^Ngày 28, chỉ số/ }).click();
  await expect(page.getByRole("heading", { name: "28/02/2026" })).toBeVisible();
  const layout = await page.evaluate(() => ({ actual: document.documentElement.scrollWidth, width: window.innerWidth }));
  expect(layout.actual).toBeLessThanOrEqual(layout.width);

  await page.getByRole("button", { name: "Tra cứu người khác" }).click();
  await expect(page.getByLabel("Họ tên khai sinh")).toHaveValue("Đỗ Hồng Yến");
  await page.reload();
  await expect(page.getByLabel("Họ tên khai sinh")).toHaveValue("");
  expect(requests.filter((request) => /Hồng|%E1%BB%97|29\/02\/2000|2000-02-29/i.test(request))).toEqual([]);
  expect(errors).toEqual([]);
});

test("vẫn đọc được bài khi API ngoại tuyến và chòm sao đổi theo chủ đề", async ({ page }, testInfo) => {
  if (testInfo.project.name === "mobile") await page.setViewportSize({ width: 320, height: 720 });
  await page.route("**/api/**", (route) => route.abort());
  await page.goto("/");
  await page.getByLabel("Họ tên khai sinh").fill("Nguyễn Minh An");
  await page.getByLabel("Ngày sinh dương lịch").pressSequentially("12041999");
  await expect(page.getByLabel("Ngày sinh dương lịch")).toHaveValue("12/04/1999");
  await page.getByRole("button", { name: "Xem bản đồ" }).click();
  await expect(page.getByText("Bản ngoại tuyến")).toBeVisible();
  await expect(page.getByText(/Không kết nối được máy chủ luận giải/)).toBeVisible();
  await expect(page.locator(".reading-heading").first()).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Chủ đề luận giải" });
  await expect(page.locator(".constellation figcaption").last()).toHaveText("Vòng tròn quanh Số chủ đạo");
  await nav.getByRole("button", { name: /Gia đình/ }).click();
  await expect(nav.getByRole("button", { name: /Gia đình/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".constellation figcaption").last()).toHaveText("Mái nhà");
  await expect.poll(() => page.locator(".cosmos").evaluate((el) => getComputedStyle(el).getPropertyValue("--a").trim())).toBe("rgb(255, 196, 107)");
  await expect(page.getByRole("heading", { name: /Linh hồn/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /UNICEF/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

const sse = (events: [string, unknown][]) => events.map(([event, data]) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`).join("");

test("luận giải AI chỉ gửi các con số, hiện dần từng câu và ghi nguồn", async ({ page }) => {
  const bodies: string[] = [];
  await page.route("**/api/interpretations/status", (route) => route.fulfill({ json: { enabled: true, model: "test" } }));
  await page.route("**/api/readings/stream", async (route) => {
    const body = route.request().postData() ?? "";
    bodies.push(body);
    const request = JSON.parse(body) as { kind: string; topicId?: string; period?: string };
    const id = request.topicId ?? request.period ?? "";
    const meta = {
      kind: request.kind, id, title: id, origin: "ai", model: "test",
      sources: { "soulUrge-6": { label: "Linh hồn 6 · Chăm sóc", text: "Đoạn nguồn về Linh hồn 6.", status: "reviewed", reference: { id: "soulUrge", label: "World Numerology · Linh hồn", url: "https://www.worldnumerology.com/numerology-soul-urge/" } } },
      findings: { "f-trong-ngoai": { text: "Nhận định trong và ngoài.", refs: ["soulUrge-6"] } },
    };
    const lines = [
      { type: "headline", text: `Ý chính ${id}` },
      { type: "heading", text: "Phần một" },
      { type: "sentence", sentence: { kind: "sourced", text: "Câu theo nguồn.", refs: ["soulUrge-6"] } },
      { type: "sentence", sentence: { kind: "inferred", text: "Câu suy luận.", refs: ["f-trong-ngoai"] } },
      { type: "sentence", sentence: { kind: "open", text: "Câu ví dụ.", refs: [] } },
      { type: "action", sentence: { kind: "open", text: "Việc một", refs: [] } },
    ];
    const blocks = [
      { type: "heading", text: "Phần một" },
      { type: "paragraph", sentences: lines.slice(2, 5).map((line) => (line as { sentence: unknown }).sentence) },
      { type: "actions", items: [lines[5].sentence] },
    ];
    await route.fulfill({ contentType: "text/event-stream", body: sse([["meta", meta], ...lines.map((line) => ["line", line] as [string, unknown]), ["done", { ...meta, headline: `Ý chính ${id}`, blocks }]]) });
  });
  await page.goto("/");
  await page.getByLabel("Họ tên khai sinh").fill("Đỗ Hồng Yến");
  await page.getByLabel("Ngày sinh dương lịch").fill("29/02/2000");
  await page.getByRole("button", { name: "Xem bản đồ" }).click();
  await expect(page.getByText("Ý chính overview")).toBeVisible();
  await expect(page.getByText("Câu theo nguồn.")).toBeVisible();
  await expect(page.locator(".reader-article .cite.sourced a").first()).toHaveText("1");
  await expect(page.locator(".reader-article .reader-sections .cite.inferred")).toBeVisible();
  await page.locator(".reader-article .cite.sourced a").first().click();
  await expect(page.getByText("Đoạn nguồn về Linh hồn 6.")).toBeVisible();
  await expect(page.getByText("Nhận định trong và ngoài.")).toBeVisible();
  await expect(page.getByText("Việc một")).toBeVisible();
  // Lúc vào trang chỉ luận giải phần Tổng quan; chủ đề khác chỉ gọi khi được mở.
  await page.waitForTimeout(500);
  expect(bodies).toHaveLength(1);
  const nav = page.getByRole("navigation", { name: "Chủ đề luận giải" });
  await nav.getByRole("button", { name: /Tiền bạc/ }).click();
  await expect(page.getByText("Ý chính money")).toBeVisible();
  expect(bodies).toHaveLength(2);
  await nav.getByRole("button", { name: /Tổng quan/ }).click();
  await expect(page.getByText("Ý chính overview")).toBeVisible();
  expect(bodies).toHaveLength(2);
  await page.getByRole("navigation", { name: "Công cụ" }).getByRole("button", { name: "Lịch cá nhân" }).click();
  await expect(page.getByText("Ý chính day")).toBeVisible();
  expect(bodies.some((body) => /Hồng|Yến|Do Hong|2000|"year":2000/.test(body))).toBe(false);
  expect(bodies.every((body) => /"chart":\{"profile"/.test(body))).toBe(true);
});
