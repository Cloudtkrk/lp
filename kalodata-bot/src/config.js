// =====================================================================
// 設定ファイル
// kalodataのUIは変更される可能性があります。動かない場合はまずここの
// ラベル/URLを実画面に合わせて調整してください。
// （UIが英語表示の場合は、各ラベルを英語に書き換えてください）
// =====================================================================

export const CONFIG = {
  // --- kalodata ---
  baseUrl: process.env.KALODATA_BASE_URL || "https://www.kalodata.com",
  loginUrl: process.env.KALODATA_LOGIN_URL || "https://www.kalodata.com/login",

  // ログイン情報（GitHub Secrets / .env から読み込み）
  email: process.env.KALODATA_EMAIL || "",
  password: process.env.KALODATA_PASSWORD || "",

  // 取得件数
  topN: Number(process.env.TOP_N || 30),

  // --- フィルター条件（実画面のボタン/メニューの表示文言に合わせる）---
  filters: {
    region: process.env.FILTER_REGION || "日本",                 // ① 地域
    category: process.env.FILTER_CATEGORY || "美容・パーソナルケア", // ③ カテゴリー
    salesChannelContent: process.env.FILTER_CONTENT || "動画",       // 販売経路（コンテンツ）
    salesChannelChannel: process.env.FILTER_CHANNEL || "連携クリエイター", // 販売経路（チャンネル）
    revenueGrowthMin: Number(process.env.FILTER_GROWTH_MIN || 0),    // 売上成長率 > 0%
    listingWithinDays: Number(process.env.FILTER_LISTING_DAYS || 30) // 掲載日 30日以内
  },

  // タイムアウト（ミリ秒）
  navTimeout: Number(process.env.NAV_TIMEOUT || 60000),

  // --- Googleスプレッドシート ---
  sheet: {
    spreadsheetId: process.env.SPREADSHEET_ID || "",
    // 書き込み先シート名（タブ名）
    sheetName: process.env.SHEET_NAME || "kalodata"
  }
};

// テーブルから取り出す列の見出し（スプレッドシート1行目に書く）
export const SHEET_HEADERS = [
  "取得日",
  "順位",
  "商品名",
  "カテゴリー",
  "売上",
  "販売数",
  "売上成長率",
  "掲載日",
  "商品URL"
];
