import "dotenv/config";
import { scrapeKalodata } from "./scrape.js";
import { appendToSheet } from "./sheets.js";

async function main() {
  console.log("=== kalodata 週次取得 開始 ===", new Date().toISOString());

  const records = await scrapeKalodata();
  await appendToSheet(records);

  console.log("=== 完了 ===");
}

main().catch((err) => {
  console.error("エラー:", err.message);
  process.exit(1);
});
