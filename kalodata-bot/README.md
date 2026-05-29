# kalodata 週次取得 bot

毎週月曜に kalodata へログインし、条件に合う商品の上位30件を取得して
Googleスプレッドシートに追記します。

## 何をするか
1. 地域を「日本」に設定
2. 商品タブをクリック
3. フィルター設定（カテゴリー=美容・パーソナルケア / 販売経路コンテンツ=動画 /
   販売経路チャンネル=連携クリエイター / 売上成長率 > 0% / 掲載日 30日以内）
4. 検索結果の上位30件をGoogleスプレッドシートに記録

実行は **GitHub Actions のスケジュール（毎週月曜 09:00 JST）** で自動化します。

---

## セットアップ手順

### 0. このフォルダを新しいリポジトリへ
このフォルダ（`kalodata-bot/`）の中身を、**新しいリポジトリの直下**に置いてください。
特に `workflows/weekly.yml` は **`.github/workflows/weekly.yml`** に移動します。

```
新リポジトリ/
├── .github/workflows/weekly.yml   ← workflows/weekly.yml を移動
├── package.json
├── src/
│   ├── config.js
│   ├── index.js
│   ├── scrape.js
│   └── sheets.js
├── .env.example
└── .gitignore
```

### A. 別リポジトリを Claude のアクセス範囲に追加する手順
今のセッションは `cloudtkrk/lp` しか操作できません。別リポで私に作業させたい場合：

1. https://code.claude.com/docs/en/claude-code-on-the-web を開く
2. 環境（Environment）の設定で、対象リポジトリを「ソース／許可リポジトリ」に追加
3. GitHubの Claude連携（GitHub App）にそのリポジトリへのアクセス権を付与
4. 追加後、新しいセッションを開始すると私がそのリポを操作できます

> ※ アクセス範囲の変更はあなた側の設定操作が必要で、私からは変更できません。

### B. Googleサービスアカウントの作成手順（スプレッドシート書き込み用）
1. **Google Cloud コンソール** https://console.cloud.google.com を開く
2. プロジェクトを作成（既存でも可）
3. 「APIとサービス」→「ライブラリ」で **Google Sheets API** を検索して**有効化**
4. 「APIとサービス」→「認証情報」→「認証情報を作成」→**サービスアカウント**を作成
5. 作成したサービスアカウントを開き「キー」→「鍵を追加」→**JSON**形式で作成 → JSONファイルがダウンロードされる
6. ダウンロードしたJSON内の **`client_email`**（例: `xxx@xxx.iam.gserviceaccount.com`）をコピー
7. **対象のスプレッドシートを開き、右上「共有」**でその `client_email` を **編集者** として共有
8. スプレッドシートのURL `https://docs.google.com/spreadsheets/d/【ここがID】/edit` の
   **ID部分**を控える → これが `SPREADSHEET_ID`

### C. GitHub Secrets / Variables の登録
新リポジトリの **Settings → Secrets and variables → Actions** で登録：

| 種類 | 名前 | 値 |
|------|------|----|
| Secret | `KALODATA_EMAIL` | kalodataのログインメール |
| Secret | `KALODATA_PASSWORD` | kalodataのパスワード |
| Secret | `GOOGLE_CREDENTIALS` | Bでダウンロードした**JSONファイルの中身をそのまま貼り付け** |
| Secret | `SPREADSHEET_ID` | BのスプレッドシートID |
| Variable | `SHEET_NAME` | 書き込み先タブ名（任意。既定 `kalodata`） |

### D. 動作確認
- 新リポジトリの **Actions タブ → kalodata-weekly → Run workflow** で手動実行できます。
- 失敗した場合、実行結果の Artifacts に `debug-*.png` / `debug-*.html` が残るので、
  画面を見ながら `src/config.js` のラベルや `src/scrape.js` のセレクタを調整してください。

---

## ローカルで試す
```bash
cd kalodata-bot
npm install
npx playwright install --with-deps chromium
cp .env.example .env   # 値を埋める
npm start
```

---

## ⚠ 重要な注意（セレクタ調整について）
kalodataの画面構成（ボタンの文言・テーブルの列順）は、私が実画面を確認できない
ため**推定**で書いています。初回実行で `debug-*.png` を見ながら、以下を実画面に
合わせて調整してください。

- `src/config.js` … フィルターのラベル文言（英語UIなら英語に）
- `src/scrape.js` … クリック箇所・テーブル行/列のセレクタ、列の並び

これらを実画面に合わせれば安定動作します。調整は私（Claude）にも依頼できます。
画面のスクショやHTMLを共有いただければ、セレクタを具体的に直します。
