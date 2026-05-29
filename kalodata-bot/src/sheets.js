import { google } from "googleapis";
import { CONFIG, SHEET_HEADERS } from "./config.js";

// サービスアカウント認証クライアントを作る
function getAuth() {
  // 認証情報は環境変数 GOOGLE_CREDENTIALS（JSON文字列）から読む
  const raw = process.env.GOOGLE_CREDENTIALS;
  if (!raw) {
    throw new Error("GOOGLE_CREDENTIALS が未設定です（サービスアカウントのJSONを設定してください）");
  }
  const creds = JSON.parse(raw);
  return new google.auth.GoogleAuth({
    credentials: creds,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"]
  });
}

// ヘッダー行が無ければ作る
async function ensureHeader(sheets, spreadsheetId, sheetName) {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheetName}!A1:A1`
  });
  const hasHeader = res.data.values && res.data.values.length > 0;
  if (!hasHeader) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${sheetName}!A1`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [SHEET_HEADERS] }
    });
    console.log("   ヘッダー行を作成しました");
  }
}

/**
 * 取得した行データをスプレッドシートの末尾に追記する。
 * @param {Array<Array>} records 1行=1商品の配列
 */
export async function appendToSheet(records) {
  const { spreadsheetId, sheetName } = CONFIG.sheet;
  if (!spreadsheetId) {
    throw new Error("SPREADSHEET_ID が未設定です");
  }

  const auth = getAuth();
  const sheets = google.sheets({ version: "v4", auth });

  await ensureHeader(sheets, spreadsheetId, sheetName);

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${sheetName}!A1`,
    valueInputOption: "USER_ENTERED",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: records }
  });

  console.log(`   スプレッドシートに ${records.length} 行を追記しました`);
}
