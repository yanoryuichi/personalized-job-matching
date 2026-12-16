# 外部サービス連携

## Apify

定期実行するActorがDatasetに求人情報を格納する。n8nは最新の成功実行を取得し、その `defaultDatasetId` からDatasetを読み取る。Actorの実装と対象サイトは非公開。

入力契約は [サンプルDataset](../examples/apify-dataset.json) を参照。`detailPageUrl` の末尾をIDとして使用するため、実際の収集元に合わせてこの変換を調整すること。`titleInList`、`detailText`、`scrapedAt`、`occupation` を取得し、AIに渡すのはID・タイトル・本文の3項目。

## OpenAI / n8n

n8nではApifyコミュニティノード（`@apify/n8n-nodes-apify`）と各サービスの連携ノードを利用する。OpenAI Chat ModelをAI Agentに接続する。`prompts/system.md` の `{{ PROFILE }}` はプロフィール本文を手動で挿入する場所であり、n8nの式ではない。`prompts/user.md` の `{{ $json.context }}` はn8nの式として評価する。

実際の認証情報、外部リソースID、インポート用ワークフローJSONは公開しない。

## Airtable

AIが抽出した勤務条件（`employmentConditions`）は「稼働条件」列に参考情報として保存する。求人サイトや募集元への確認事項（`questionsForJobSite`）は「求人サイト確認事項」列に保存する。

Name（求人ID）をキーにUpsertする。テーブルの列は以下の通り。

| 列 | 型 |
| --- | --- |
| Name | Single line text（主フィールド） |
| 求人タイトル、職業、稼働条件、報酬 | Text |
| スコア | Number |
| 判定 | Single select（強く応募候補、応募候補、条件確認） |
| 合う理由、懸念点、求人サイト確認事項 | Long text |
| 取得日時 | Date with time |
| 初回検出日時 | Created time |
| 初検出 | Formula |

初検出の式（元の実装に準拠）：

```text
IF(AND(IS_SAME({初回検出日時}, {取得日時}, "day"), NOT(IS_BEFORE({初回検出日時}, DATEADD(TODAY(), -3, "days")))), 1, 0)
```

初回検出と取得が同日で、初回検出が直近3日の範囲にあるレコードを抽出する。厳密な日付境界はAirtableのタイムゾーン設定に依存する。

## Google Sheets

`jobs_raw` シートの先頭行に以下の列を設定する。

```text
取得日時,求人ID,求人タイトル,職業,スコア,判定,稼働条件,報酬,合う理由,懸念点,求人サイト確認事項
```

先頭行を保持して既存データをクリアし、初検出日（Asia/Tokyo）とスコアの降順で出力する。クリアは1回のみ実行し、API制限等に備えリトライを設定している。表示用シートでは日付表示や折り返し、条件付き書式を設定できる。対象サイト固有のリンク生成式は公開しない。

公開版の接続設定・実行は未検証。利用サービスのプラン、料金、制限は各自確認すること。
