import { chromium } from "playwright";
import { CONFIG } from "./config.js";

// 失敗時のデバッグ用にスクリーンショット/HTMLを保存
async function dumpDebug(page, name) {
  try {
    await page.screenshot({ path: `debug-${name}.png`, fullPage: true });
    const html = await page.content();
    const fs = await import("fs");
    fs.writeFileSync(`debug-${name}.html`, html);
    console.log(`  [debug] debug-${name}.png / .html を保存しました`);
  } catch (e) {
    console.log("  [debug] スクショ保存に失敗:", e.message);
  }
}

// 表示文言からボタン/メニュー項目をクリックする汎用ヘルパー
async function clickByText(page, text, { timeout = 15000 } = {}) {
  const locator = page.getByText(text, { exact: false }).first();
  await locator.waitFor({ state: "visible", timeout });
  await locator.click();
}

/**
 * kalodataにログインし、フィルターを適用して上位N件の商品を取得する。
 *
 * 注意: 以下のセレクタ/操作はkalodataの実画面に合わせて調整が必要です。
 * 各ステップでスクリーンショットを保存するので、初回はそれを見ながら
 * clickByText の文言や待機箇所を微調整してください。
 */
export async function scrapeKalodata() {
  if (!CONFIG.email || !CONFIG.password) {
    throw new Error("KALODATA_EMAIL / KALODATA_PASSWORD が未設定です");
  }

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-blink-features=AutomationControlled"]
  });
  const context = await browser.newContext({
    locale: "ja-JP",
    viewport: { width: 1600, height: 1000 },
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
      "(KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
  });
  const page = await context.newPage();
  page.setDefaultTimeout(CONFIG.navTimeout);

  try {
    // ---------------------------------------------------------------
    // ログイン
    // ---------------------------------------------------------------
    console.log("1) ログインページへ移動");
    await page.goto(CONFIG.loginUrl, { waitUntil: "domcontentloaded" });

    // メール/パスワード入力欄（type属性で拾う。ダメなら placeholder で調整）
    await page.fill('input[type="email"], input[name="email"]', CONFIG.email);
    await page.fill('input[type="password"], input[name="password"]', CONFIG.password);
    // ログインボタン
    await Promise.all([
      page.waitForLoadState("networkidle").catch(() => {}),
      clickByText(page, "ログイン").catch(() => clickByText(page, "Log in"))
    ]);
    await page.waitForTimeout(3000);
    await dumpDebug(page, "after-login");

    // ---------------------------------------------------------------
    // ① 地域を「日本」に設定
    // ---------------------------------------------------------------
    console.log(`2) 地域を「${CONFIG.filters.region}」に設定`);
    // 地域セレクタを開く → 日本を選択（実画面に合わせて調整）
    await clickByText(page, "地域").catch(() => {});
    await clickByText(page, CONFIG.filters.region).catch(() => {});
    await page.waitForTimeout(1500);

    // ---------------------------------------------------------------
    // ② 商品タブをクリック
    // ---------------------------------------------------------------
    console.log("3) 商品タブをクリック");
    await clickByText(page, "商品").catch(() => clickByText(page, "Product"));
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(2000);
    await dumpDebug(page, "product-tab");

    // ---------------------------------------------------------------
    // ③ フィルター設定
    // ---------------------------------------------------------------
    console.log("4) フィルターを設定");
    const f = CONFIG.filters;

    // カテゴリー
    await clickByText(page, "カテゴリー").catch(() => {});
    await clickByText(page, f.category).catch(() => {});
    await page.waitForTimeout(1000);

    // 販売経路（コンテンツ）=動画
    await clickByText(page, "コンテンツ").catch(() => {});
    await clickByText(page, f.salesChannelContent).catch(() => {});
    await page.waitForTimeout(1000);

    // 販売経路（チャンネル）=連携クリエイター
    await clickByText(page, "チャンネル").catch(() => {});
    await clickByText(page, f.salesChannelChannel).catch(() => {});
    await page.waitForTimeout(1000);

    // 売上成長率 > 0%（数値入力欄に下限を入れる。実画面のラベルに合わせる）
    await clickByText(page, "売上成長率").catch(() => {});
    const growthInput = page
      .locator('input[placeholder*="最小"], input[placeholder*="Min"], input[type="number"]')
      .first();
    if (await growthInput.count()) {
      await growthInput.fill(String(f.revenueGrowthMin));
    }
    await page.waitForTimeout(500);

    // 掲載日 30日以内
    await clickByText(page, "掲載日").catch(() => {});
    await clickByText(page, `${f.listingWithinDays}日`).catch(() => {});
    await page.waitForTimeout(1500);

    // 適用ボタンがあれば押す
    await clickByText(page, "適用").catch(() => clickByText(page, "Apply").catch(() => {}));
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(3000);
    await dumpDebug(page, "after-filters");

    // ---------------------------------------------------------------
    // ④ 検索結果上位N件を取得
    // ---------------------------------------------------------------
    console.log(`5) 上位${CONFIG.topN}件を取得`);
    // テーブルの行を取得（実画面の構造に合わせて行セレクタを調整）
    await page.waitForSelector("table tbody tr, [role='row']", { timeout: 30000 });

    const rows = await page.evaluate((topN) => {
      const out = [];
      const trs = document.querySelectorAll("table tbody tr");
      const list = trs.length ? trs : document.querySelectorAll("[role='row']");
      for (let i = 0; i < list.length && out.length < topN; i++) {
        const tr = list[i];
        const cells = Array.from(tr.querySelectorAll("td, [role='cell']"))
          .map((c) => c.innerText.trim())
          .filter((t) => t.length > 0);
        if (cells.length === 0) continue;
        const link = tr.querySelector("a");
        out.push({ cells, url: link ? link.href : "" });
      }
      return out;
    }, CONFIG.topN);

    if (rows.length === 0) {
      await dumpDebug(page, "no-rows");
      throw new Error(
        "商品行を取得できませんでした。debug-no-rows.html を確認し、行セレクタ/フィルター操作を調整してください。"
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    const records = rows.map((r, idx) => {
      // cells の中身は実画面の列順に依存します。初回はログを見て並びを確認し、
      // 必要に応じてインデックスを調整してください。
      const c = r.cells;
      return [
        today,          // 取得日
        idx + 1,        // 順位
        c[0] || "",     // 商品名
        c[1] || "",     // カテゴリー
        c[2] || "",     // 売上
        c[3] || "",     // 販売数
        c[4] || "",     // 売上成長率
        c[5] || "",     // 掲載日
        r.url           // 商品URL
      ];
    });

    console.log(`   取得成功: ${records.length}件`);
    return records;
  } catch (err) {
    await dumpDebug(page, "error");
    throw err;
  } finally {
    await browser.close();
  }
}
