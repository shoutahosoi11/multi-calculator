# 電卓

四則逆算（□を求める問題）を、式をそのまま打って解くための電卓です。スマホのブラウザで使えます。

**使う場所：** 下記リンクをタップしてみてね
https://shoutahosoi11.github.io/multi-calculator/

- 問題の式を打つと、答えが自動で出ます（例：`5+□×2=15` → `□ = 5`）。
- 答えは分数で出ます。問題に小数があると小数で出ます。答えの下のボタンで切り替えられます。
- 次の問題は「全消去」から打ちます。

## 開発

```bash
npm install
npm run dev     # http://localhost:5173/multi-calculator/
npm test        # テスト
npm run build   # 本番用ビルド（dist/）
```
