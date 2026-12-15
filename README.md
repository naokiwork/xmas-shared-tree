# 🎄 みんなで飾る合同ツリー

ひろばの大きなツリーに、今ページを開いている人みんなで飾りつけをする Web アプリです。
だれかが飾ると、その瞬間に全員の画面に飾りが届きます。

## あそびかた

- 飾り（ボール・ほし・ベル・キャンディ・ゆき・ハート・プレゼント）と色を選んで、ツリーをタップ
- 飾りをタップすると、だれが飾ったかがわかる
- てっぺんの星をタップすると、全員の画面にキラキラが届く
- 飾りが増えるほど星が明るくなり、合計50個ごとにお祝いの演出
- ツリーに残るのは新しい順に300個まで（古い飾りから落ちていく）

## しくみ

- `src/worker.js` … Cloudflare Worker と Durable Object `TreeRoom`（SQLite）。全員が1つの部屋に WebSocket でつながる
  - WebSocket Hibernation API を使うので、だれも操作していないあいだは料金がほぼかからない
  - 飾りの位置・種類・色をサーバー側でも確認し、連続設置は1人0.7秒・1分30個まで
- `public/` … 画面（SVG のツリー、Canvas の雪、Web Audio の効果音）
- `tools/og.html` … リンクプレビュー画像 `public/og.png` の元

## ローカルで動かす

```bash
npm install
npm run dev
```

## デプロイ

Cloudflare ダッシュボード → Workers & Pages → Create → Import a repository でこのリポジトリを選んでデプロイ。
Durable Object は `wrangler.jsonc` の設定から自動で作られます。以後 `main` への push で自動デプロイされます。
