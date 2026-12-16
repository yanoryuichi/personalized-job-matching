# n8n ワークフロー

n8nを中心に求人情報の取得、AI評価、採点・選別、データの保存、閲覧用レポートの生成を自動化しています。

![n8nのワークフロー画面](workflow.webp)

上図は実運用中のワークフロー画面です。以下では処理の役割に沿って説明します。公開しているプロンプト、JavaScript、評価ポリシーは架空の求職者を対象としたサンプルです。

## 起動

`Manual Trigger` または `Schedule Trigger` により、手動または定期的に処理を開始します。求人サイトからの情報収集はApify側で別途定期実行します。

## 1. Job Data Collection — 求人情報の取得・整形

| ノード | 処理内容 |
| --- | --- |
| Get Apify Runs | Apifyの最新の成功実行を取得する。 |
| Get Job Listings | 実行結果に対応するDatasetから求人情報を取得する。 |
| Extract Job Data | 求人ID、タイトル、本文などの必要な項目を抽出する。 |
| Prepare Job Data | AIによる評価に必要な形式に整形する。 |

収集対象サイトやスクレイピングの実装は非公開です。[外部サービス連携](../docs/integrations.md) と [Datasetのサンプル](../examples/apify-dataset.json) を参照してください。

## 2. AI Evaluation & Scoring — AI評価・採点・選別

| ノード | 処理内容 |
| --- | --- |
| Batch Job Listings | 求人IDの重複を排除し、複数のバッチに分割する。 |
| Evaluate Jobs By AI Agent | 求職者のプロフィールと評価基準を含むプロンプトに基づき、各求人を評価し、構造化JSONを生成する。 |
| OpenAI Chat Model | AI Agentが利用するLLMを提供する。 |
| Score and Filter Jobs | 評価結果の形式、件数、求人IDを検証し、最終スコアを算出して応募候補を選別する。 |

LLMによる意味的な評価と、JavaScriptによる決定論的な採点・選別を分離しています。求職者ごとのプロンプトと評価ポリシーによって、個人に適した求人を抽出できます。

関連ファイル：[システムプロンプト](../prompts/system.md)、[サンプルプロフィール](../prompts/profile.example.md)、[入力指示](../prompts/user.md)、[バッチ処理](../src/batch-job-listings.js)、[採点・選別](../src/score-and-filter-jobs.js)、[評価ポリシー](../docs/scoring.md)

## 3. Job Storage — データの蓄積

`Upsert Jobs to Airtable` で、応募候補を求人IDをキーとしてAirtableに登録・更新します。初回検出日時を保持し、過去に検出した求人情報も管理します。

## 4. Report Generation — 閲覧用レポートの生成

| ノード | 処理内容 |
| --- | --- |
| Clear Google Sheet | 閲覧用データを更新するため、ヘッダーを残して既存行をクリアする。 |
| Search New Jobs | Airtableから初検出条件を満たす求人を取得する。 |
| Sort New Jobs | 初回検出日とスコアの降順で並べる。 |
| Export to Google Sheets | 選別済みの求人をGoogle Sheetsに出力する。 |

Airtableをデータの蓄積・管理先とし、Google Sheetsを閲覧用とすることで役割を分離しています。図では青色の領域に含まれるレポート準備ノードも、ここではレポート生成工程として説明しています。

関連ファイル：[ソート処理](../src/sort-new-jobs.js)、[レポートのサンプル](../examples/report.csv)

## 公開範囲

本リポジトリは実運用システムの技術ポートフォリオです。n8nにインポートするワークフローJSON、認証情報、実際の接続設定は公開していません。
