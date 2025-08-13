# steam-common (steamsum)

複数のSteamユーザーが「共通して所有しているゲーム」を一覧表示するためのCLIツールです。Node.js (ESM) で実装され、Windows / macOS / Linux で動作します。

## 必要環境

- Node.js 18 以上
- Steam Web API Key（APIキー）

## セットアップ

1. このリポジトリをクローン（またはダウンロード）
2. `.env` を作成してAPIキーを設定

```bash
cp .env.example .env
${EDITOR:-vi} .env  # STEAM_API_KEY=... を設定
```

3. 依存パッケージをインストール

```bash
npm i
```

4. グローバルでコマンド名 `steam-common` を使いたい場合（任意）

```bash
npm link
```

リンクせずローカル実行する場合は次のように実行できます。

```bash
npx . --users someVanity 76561198000000000 --json
```

## Steam Web API Key の取得

https://steamcommunity.com/dev/apikey にアクセスし、案内に従ってAPIキーを取得してください。取得したキーを `.env` に `STEAM_API_KEY=取得したキー` の形式で設定します。

## プライバシーと制限事項

- このツールが所有ゲームを取得するには、対象アカウントの「ゲームの詳細」が「公開」である必要があります。非公開やフレンド限定の場合はゲームが取得できません。
- バニティURL（任意URL名）の解決は、名前が存在しない／誤っている場合に失敗します。
- 自分のAPIキーで他のユーザーを照会できますが、対象が公開設定でない場合はそのユーザー分の結果は空になります。

## 使い方

```bash
steam-common --users 76561198000000000 someVanity anotherVanity
steam-common -u foo -u bar -u 7656119XXXXXXXXXX --json
```

オプション:

- `--users`, `-u`: 複数のSteam識別子（SteamID64 または バニティ名）を指定します。`-u` を複数回指定するか、`--users` の後に並べて指定できます。
- `--json`: 表形式ではなくJSONで出力します。
- `--timeout <ms>`: HTTPタイムアウト（デフォルト 15000ms）。
- `--verbose`: 詳細ログ（HTTP先やリトライ状況）を stderr に出します。

終了コード:

- `0`: 成功（共通ゲームが0件でも成功扱い）
- `1`: 予期しないエラー
- `2`: 使い方のエラー（APIキー未設定、正しく解決できたユーザーが2未満など）

## 出力

デフォルトは以下の列を持つ表形式です。

- `appid`: SteamのAppID
- `name`: ゲーム名
- `owners`: `-`（プレースホルダー）
- `median_playtime_min`: `-`（プレースホルダー）

`--json` を付けると、上記と同等のデータを整形済みJSON配列で出力します。

共通ゲームが0件の場合は、その旨のメッセージを表示して終了コード0で終了します。

## 実行例

```bash
# 表形式の出力
steam-common -u someVanity -u 76561198000000000

# JSON形式の出力
steam-common --users 76561198000000000 anotherVanity --json
```

## 実装上のメモ（堅牢性）

- 各ユーザーの所有ゲーム取得は並列で行います。
- バニティ解決の失敗や、ゲームが取得できないユーザーは警告してスキップします。
- 2ユーザー未満になる場合は終了コード2で終了します。
- HTTPリクエストはデフォルトで15秒のタイムアウト、最大3回の指数バックオフ付きリトライを行います。

## GitHubにプッシュする前のチェックリスト

- `.gitignore` に `.env` と `node_modules/` が含まれていること（このリポジトリでは設定済み）。
- 既に `.env` を誤ってコミットしている場合は、履歴からの除去やAPIキーのローテーションを検討してください。
- `npm i` で依存をインストール後、`npx . --help` あるいは実際のユーザーIDを用いた実行で基本動作を確認。
- Node.js 18 以上であることを確認。

