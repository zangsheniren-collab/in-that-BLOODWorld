# BLOODWORLD — GitHub Pages セットアップ

## ファイル構成
以下の11ファイルを、リポジトリ直下（root）へそのまま配置してください。フォルダ分けは不要です。

- `index.html` — 通常の世界観案内ページ
- `style.css` — 通常ページのデザイン
- `script.js` — 通常ページの操作・長押し演出
- `event.html` — SNOWDOME DREAMER イベントページ
- `event.css` — イベントページのデザイン
- `event.js` — 雪・スノードーム・傾き検知
- `audio.js` — BGM再生、音量、UI効果音
- `effects.js` — スクロール演出、灰の粒子、ページ遷移
- `bloodworld-ambience.mp3` — BLOODWORLD用オリジナル環境音
- `snowdome-dream.mp3` — SNOWDOME DREAMER用オリジナルBGM

## GitHub Pages
GitHubリポジトリの `Settings` → `Pages` → `Deploy from a branch` → `main` → `/(root)` を選んで保存します。

## 音について
BGMはこのサイトのために制作したオリジナル音源で、外部配信サービスや外部URLに依存しません。ブラウザの自動再生制限に対応するため、初回は画面左下のSOUNDボタンを押すと再生します。音量スライダーで調整できます。効果音はWeb Audio APIで生成しています。

## イベント更新
次回イベントへ変更する場合は、`event.html` のイベントタイトル・開催期間・本文を更新します。イベント専用のBGMを変える場合は `snowdome-dream.mp3` を置き換えてください。ファイル名を変更した場合は `event.html` の audio 要素の `src` も合わせて変更してください。

## 招待リンク
LINEオープンチャット「BLOOD WΘRLD 【オリキャラ異能戦線】」への招待リンクは `index.html` に設定済みです。
