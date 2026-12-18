# Kanemichi（家計・返済アプリ）

支出を入れると、今月あといくら使えるかと、返し終わる月が分かるアプリです。

| | |
|---|---|
| アプリ | https://kanemichi.vercel.app/ |
| 作品ページ | https://hiromu-works.vercel.app/P14.html （操作できるデモと、使い方・仕組みの説明） |
| 作り方 | 日々の支出と、分割払いや奨学金の返済の予定を、1つの画面で管理したくて作りました。何を作るかと、できたものの確認は自分で受け持ち、設計・実装は生成AIに依頼しました。 |
| このリポジトリ | 公開用コピーです。履歴は1つのコミットにまとめています。内部の名前の一部を公開用に置き換えています。その状態で型チェック・ビルド・テストが通ることを確かめています。 |

## 実装を読む順番

1. [計画の月を1か月ずつ進め、残高を次の月へ持ち越す処理](src/utils/calculations/monthlyCalculations.ts)（`calculateMonthlyPlan()`）
2. [完済月とグラフの延長、完済前後の差](src/utils/calculations/planProjection.ts)（`payoffMonth()`、`extendChartProjection()`、`ordinaryCashFlowGain()`）
3. [支払いの時期のテスト](tests/payment-timing.test.ts)

## 動かし方と構成

- 通常のURLで開くと、端末内の空の家計簿と初回ガイドが開きます。
- URLに `?mode=demo` を付けると、デモ用アカウントとサンプルの家計データで開きます。デモの選択はタブ内で保持します。
- 通常モードはメニューからホーム画面に追加できます。初回のオンライン起動後はオフラインでも閲覧・記録できます。

`npm ci` で依存を導入し、`npm run dev` で起動します。Vercel は Vite を選び、ビルドコマンドを `npm run build`、出力先を `dist` に設定します。

- `VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY` はログインとクラウドバックアップ用です。公開用の Supabase プロジェクトで [バケットとアクセス制御のSQL](supabase/kanemichi.sql) を実行し、認証の Site URL に配信先を設定します。Supabase の Authentication → Providers で Google と GitHub を有効にし、Redirect URLs に配信先を追加します。
- `GEMINI_API_KEY` はデモ専用です。Vercel のサーバー環境変数に Gemini の API キーを設定します。
- `VITE_KAKEIRO_URL` は、別のホストでデモを配信するときに「アプリを開く」が指す通常モードのURLです。同じホストで両モードを配信する場合は省略できます。

## AI

通常モードのAIには、サーバー環境変数 `CLOUDFLARE_ACCOUNT_ID` と `CLOUDFLARE_AI_TOKEN` を設定します。送信の許可はブラウザ内でログイン中のアカウントごとに保存し、未ログイン時はゲスト用の設定を使います。AIを使えない場合は端末で見直しのヒントや下書きを出します。

| 機能 | Cloudflare Workers AI に送る内容 |
| --- | --- |
| AI相談（最初の回答） | 対象月、収入・支払い・残高、カテゴリ別合計。標準カテゴリは標準名、独自カテゴリは「独自カテゴリ1」などの仮名。 |
| AI相談（続けて質問） | 最初の回答と同じ項目の月の集計、質問文、直近12件までのやりとり（発言者と本文、本文は1件2,000文字まで）。 |
| 月のメモ | 対象月、収入・支払い・残高。 |
| CSVの照合 | CSVの行（日付・名称・金額）、明細の各行の日付の前後3日に入る支出（日付・メモ・金額・照合用の仮ID、現金払いを除く）、標準カテゴリのID。 |

サーバーは各機能の指示文と生成設定も付けます。デモはサンプルデータで動作します。

## 開発

型チェックは `npm run lint`、テストは `node --import tsx --test tests/*.test.ts`、CSV照合テストは `node --import tsx scripts/check-reconcile.mjs` で実行します。

ビルド後のオフライン配信テストは `node scripts/check-offline.mjs` で実行します。
