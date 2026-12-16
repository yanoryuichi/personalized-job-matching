# システム設計

Apifyが求人情報を定期収集し、n8nが最新の成功実行のDatasetを読み取る。収集と評価は別々の処理として管理する。

## n8nの処理

| ステージ | ノード | 役割 |
| --- | --- | --- |
| 起動 | Manual Trigger / Schedule Trigger | 手動または定期起動 |
| 取得 | Get Apify Runs / Get Job Listings | 最新の成功実行から求人情報を取得 |
| 整形 | Extract Job Data / Prepare Job Data | 入力項目の抽出、AI向け整形 |
| 分割 | Batch Job Listings | ID重複排除、20件ずつ分割 |
| 評価 | Evaluate Jobs By AI Agent / OpenAI Chat Model | 意味的な評価、勤務条件の事実抽出、説明文生成 |
| 採点 | Score and Filter Jobs | JSON・ID・件数検証、採点、判定、除外 |
| 永続化 | Upsert Jobs to Airtable | ID単位の登録・更新 |
| 出力 | Clear Google Sheet / Search New Jobs / Sort New Jobs / Export to Google Sheets | 新着レポートの再生成 |

## 設計判断

LLMの出力を後続処理のインターフェースとして明示し、最終判断をJavaScriptに分離する。AIの評価自体は非決定的だが、同じ評価JSONに対する採点は再現可能。Airtableを永続化先、Google Sheetsを閲覧用とする。異なるIDは独立して評価する。

## 公開版の制約

取得件数には設定可能な上限があり、ページングは未実装。候補が0件の場合、後続ノードが実行されず以前のレポートが残る可能性がある。既存候補が後日基準を下回った場合も、過去のAirtableレコードは削除しない。公開版は実運用から個人依存の設定を除いたもので、外部連携は未検証。

公開しているJavaScriptとプロンプトは実装の考え方を示すサンプルであり、実運用ワークフローとは自動同期しない。ワークフロー画面とノードの説明は [workflows/README.md](../workflows/README.md) を参照。
