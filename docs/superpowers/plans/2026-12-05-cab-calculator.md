# CAB電卓 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** iPhone のブラウザで動く、□入りの式を正確に解く CAB 四則逆算用の電卓を作り、GitHub Pages で公開する。

**Architecture:** バックエンドなしの 1 ページ。入力文字列 → 構文解析 → 「(□の多項式)÷(□の多項式)」で分数計算 → 分母を払って `A□ = B` → 解く → 元の式に代入して検算、一致したときだけ表示。計算部分は React に依存しない純粋関数にして Vitest で固める。

**Tech Stack:** React 18 + TypeScript + Vite + Vitest（+ jsdom, @testing-library/react は画面テストのみ）。素の CSS。計算ライブラリなし（BigInt）。

**Spec:** `docs/superpowers/specs/2026-12-05-cab-calculator-design.md`

## Global Constraints

- 依存は React / React DOM と開発用ツールのみ。計算・UI ライブラリを追加しない。
- 数はすべて `Fraction`（BigInt 分子・分母）で扱う。`number` で計算しない。
- 入力文字列の文字集合：`0-9 . □ + - × ÷ / % ( ) =`（マイナスは ASCII `-`）。
- 表示：数の負号は `-`、式の引き算記号は `−`（U+2212）、× ÷ = の前後に空白、`/` の前後は空白なし。
- 表示モード：入力に `.` があれば小数、なければ分数。切替は入力が変わるとリセット。
- 小数表示：割り切れれば全桁。割り切れなければ小数第4位まで切り捨て＋`…`。小数第4位まで全部 0 なら 0 以外の数字が 4 桁出るまで。
- 文言：`式が正しくありません` / `成り立つ` / `成り立たない` / `□はどんな数でも成り立つ` / `答えなし` / `0では割れません` / `対応外の式です` / `計算できません` / `✓ 一致`
- Vite `base: '/cab-calculator/'`。公開先 `https://shoutahosoi11.github.io/multi-calculator/`。

## Review Focus

1. 分数キーと ÷ の優先順位（`3÷4/5` が `15/4`、`□×4/5` が `□×(4/5)`）→ Task 3, 4 にテストあり
2. □で割る式で答えが分母を 0 にする（`5÷(□-2)=0`）→ Task 4 `noAnswer`
3. 打ちかけの式で誤表示しない（`5+`、`(3`、`.`、`5+□×2=`）→ Task 3 `incomplete`、Task 4 `nothing`
4. 負の答え・負の係数の途中式（`□+5=2` → `-3`、`36÷□=4` の `4□ = 36`）→ Task 5
5. 演算子連打と 2 個目の小数点（`5×-` に `+` → `5+`、`1.2` に `.` → 無視）→ Task 6

---

### Task 1: プロジェクト作成と分数

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `.gitignore`
- Create: `src/fraction.ts`, `src/fraction.test.ts`

**Interfaces:**
- Produces:
  - `type Fraction = { readonly numerator: bigint; readonly denominator: bigint }`（常に約分済み・分母 > 0）
  - `class DivisionByZeroError extends Error`
  - `createFraction(numerator: bigint, denominator?: bigint): Fraction`（分母 0 で `DivisionByZeroError`）
  - `fractionFromDecimalText(text: string): Fraction`（`"0.4"`, `".5"`, `"5."`, `"12"`）
  - `addFractions`, `subtractFractions`, `multiplyFractions`, `divideFractions(a: Fraction, b: Fraction): Fraction`（÷0 で `DivisionByZeroError`）
  - `negateFraction(a)`, `isZeroFraction(a): boolean`, `fractionsEqual(a, b): boolean`, `ZERO_FRACTION`, `ONE_FRACTION`

- [ ] **Step 1: 雛形を作る**（`git init`、`npm create vite@latest . -- --template react-ts` 相当を手で最小構成に。`vite.config.ts` に `base: '/cab-calculator/'` と `test: { environment: 'jsdom' }`。`npm i -D vitest jsdom @testing-library/react`）
- [ ] **Step 2: 失敗するテストを書く** — `src/fraction.test.ts`
  - `fractionFromDecimalText("0.1")` + `"0.2"` が `createFraction(3n, 10n)` と等しい
  - `createFraction(6n, -4n)` → `{numerator: -3n, denominator: 2n}`
  - `fractionFromDecimalText(".5")` = 1/2、`"5."` = 5、`"0.4"` = 2/5
  - `divideFractions(ONE_FRACTION, ZERO_FRACTION)` が `DivisionByZeroError` を投げる
  - `createFraction(1n, 0n)` が `DivisionByZeroError` を投げる
- [ ] **Step 3: `npx vitest run src/fraction.test.ts` → FAIL（モジュールなし）**
- [ ] **Step 4: `src/fraction.ts` を実装**（約分は BigInt の gcd）
- [ ] **Step 5: 同コマンド → PASS**
- [ ] **Step 6: Commit** `feat: scaffold project and add exact fraction arithmetic`

### Task 2: 数の表示

**Files:** Create `src/format-number.ts`, `src/format-number.test.ts`

**Interfaces:**
- Consumes: `Fraction`, `createFraction`
- Produces: `type DisplayMode = 'fraction' | 'decimal'`、`formatNumber(value: Fraction, mode: DisplayMode): string`

- [ ] **Step 1: 失敗するテスト**（`[値, モード, 期待]` の表で）
  - 60 → `"60"`（両モード）
  - 3/10 → decimal `"0.3"` / fraction `"3/10"`
  - 5/3 → decimal `"1.6666…"` / fraction `"5/3"`
  - -1/6 → decimal `"-0.1666…"` / fraction `"-1/6"`
  - 1/30000 → decimal `"0.00003333…"`
  - 1/8 → `"0.125"`、1/1024 → `"0.0009765625"`、-7/2 → decimal `"-3.5"`
- [ ] **Step 2: `npx vitest run src/format-number.test.ts` → FAIL**
- [ ] **Step 3: 実装** — 割り切れ判定は分母から 2 と 5 を除いて 1 になるか。割り切れない場合は |値| を筆算で 1 桁ずつ出す。小数第4位までに 0 以外の数字があれば第4位で止め、なければ 0 以外の数字が 4 桁出るまで続ける。末尾に `…`、負なら先頭に `-`。
- [ ] **Step 4: PASS 確認**
- [ ] **Step 5: Commit** `feat: format numbers as fraction or decimal`

### Task 3: 構文解析

**Files:** Create `src/parse.ts`, `src/parse.test.ts`

**Interfaces:**
- Consumes: `Fraction`, `fractionFromDecimalText`
- Produces:
  ```ts
  type BinaryOperator = '+' | '-' | '×' | '÷' | '/'
  type ExpressionNode =
    | { kind: 'number'; value: Fraction }
    | { kind: 'box' }
    | { kind: 'negate'; operand: ExpressionNode }
    | { kind: 'percent'; operand: ExpressionNode }
    | { kind: 'binary'; operator: BinaryOperator; left: ExpressionNode; right: ExpressionNode }
  type ParseResult =
    | { status: 'complete'; left: ExpressionNode; right: ExpressionNode | null } // right: '=' が無い or 右辺が空
    | { status: 'incomplete' }
    | { status: 'invalid' }
  parseEquation(input: string): ParseResult
  containsBox(node: ExpressionNode): boolean
  ```

文法（再帰下降、強い順）：`primary := number | □ | ( expression )` → `postfix := primary %*` → `unary := - unary | postfix` → `fraction := unary (/ unary)*` → `term := fraction ((×|÷) fraction)*` → `expression := term ((+|-) term)*` → `equation := expression (= expression?)?`。入力の途中で終わって次が足りない → `incomplete`、それ以外の不正 → `invalid`。数字のない `.` 単独で終わる → `incomplete`。

- [ ] **Step 1: 失敗するテスト**
  - `"1+2×3"` → `binary +`（右が `binary ×`）
  - `"3÷4/5"` → `binary ÷`（右が `binary /` 4,5）
  - `"□×4/5"` → `binary ×`（右が `binary /`）
  - `"-3+□"` → 左が `negate(3)`、`"5×-3"` → complete、`"20%"` → `percent(20)`
  - complete で right null：`"5+□×2="`、`"0.1+0.2"`
  - incomplete：`""`、`"5+"`、`"(3"`、`"."`、`"5×"`
  - invalid：`"1=2=3"`、`"2(3+□)"`、`"□□"`、`"2□"`、`"()"`、`"3)"`、`"=5"`、`"1.2.3"`
  - `containsBox` が `"5+□"` で true、`"5+2"` で false
- [ ] **Step 2: `npx vitest run src/parse.test.ts` → FAIL**
- [ ] **Step 3: 実装**
- [ ] **Step 4: PASS 確認**
- [ ] **Step 5: Commit** `feat: parse calculator input into expression tree`

### Task 4: 解く・検算

**Files:** Create `src/solve.ts`, `src/solve.test.ts`

**Interfaces:**
- Consumes: Task 1, Task 3
- Produces:
  ```ts
  type LinearExpression = { boxCoefficient: Fraction; constant: Fraction }
  type SolutionSteps = {
    clearedLeft: LinearExpression; clearedRight: LinearExpression // 分母を払った後の両辺
    boxCoefficient: Fraction; constant: Fraction                // A□ = B（A > 0 に正規化）
  }
  type CalculationResult =
    | { kind: 'nothing' } | { kind: 'invalid' }
    | { kind: 'value'; value: Fraction }
    | { kind: 'truth'; holds: boolean }
    | { kind: 'answer'; value: Fraction; steps: SolutionSteps; leftValue: Fraction; rightValue: Fraction }
    | { kind: 'anyNumber' } | { kind: 'noAnswer' } | { kind: 'divisionByZero' }
    | { kind: 'unsupported' } | { kind: 'cannotCalculate' }
  calculate(input: string): CalculationResult
  evaluateWithBox(node: ExpressionNode, boxValue: Fraction): Fraction // ÷0 で DivisionByZeroError
  ```

アルゴリズム（内部）：
- 各ノードを `{ numerator: Polynomial; denominator: Polynomial }`（`Polynomial = Fraction[]`、添字=次数）に評価。定数で割るときは分子の係数を割り、分母に入れない。□を含む式で割ったら `boxWasInDenominator = true`。分子・分母の定数項が両方 0 なら共通の □ を 1 つずつ外す（`1÷□+1÷□` 対策）。分母が零多項式 → `divisionByZero`。
- 分岐：parse `invalid` → `invalid`、`incomplete` → `nothing`。□なし：right null → `value`、あり → `truth`。□あり：right null → `nothing`。
- `P = 左分子×右分母`、`Q = 右分子×左分母`、`P − Q` の末尾 0 を除き次数 ≥ 2 → `unsupported`。`A = P1−Q1`、`B = Q0−P0`。`A = 0`：`B = 0` なら `boxWasInDenominator ? unsupported : anyNumber`、それ以外 `noAnswer`。
- `x = B/A`。`evaluateWithBox` で左右を計算、`DivisionByZeroError` → `noAnswer`、不一致 → `cannotCalculate`。`A < 0` なら `A, B` に -1 を掛けて steps に入れる。

- [ ] **Step 1: 失敗するテスト**（`[入力, 期待]` の表）
  - `"0.1+0.2="` → value 3/10、`"0.1+0.2"` → value 3/10
  - `"1+1=2"` → truth true、`"1+1=3"` → truth false
  - `"5+□×2=15"` → answer 5、steps：clearedLeft `2□+5`、clearedRight `0□+15`、A=2、B=10
  - `"32+□×0.4=8+□×4/5"` → 60、A=2/5、B=24
  - `"36÷□=4"` → 9、clearedLeft `0□+36`、clearedRight `4□+0`、A=4、B=36
  - `"3÷4/5=□"` → 15/4、`"□÷4+5=9"` → 16、`"1÷□+1÷□=4"` → 1/2、`"50+50×10%=□"` → 55、`"□+5=2"` → -3
  - `"□+1=□+1"` → anyNumber、`"□+1=□+2"` → noAnswer、`"5÷(□-2)=0"` → noAnswer
  - `"5÷0+□=1"` → divisionByZero、`"□×□=36"` → unsupported、`"□÷□=1"` → unsupported
  - `"5+□×2="` → nothing、`"5+"` → nothing、`"1=2=3"` → invalid
  - 乱数 300 件（seed 固定の mulberry32 をテスト内に書く）：□を 1 回だけ含み、0 以外の整数・小数・分数の定数と `+ - × ÷ /` を左右どちらかに 1〜4 回かぶせた式を作り、x（0 以外のランダム分数）を代入した値を右辺に `(-7/3)` 形式で書く → `calculate` が `answer` かつ値が x と等しい。式の分母が 0 になる組み合わせは作り直す。
- [ ] **Step 2: `npx vitest run src/solve.test.ts` → FAIL**
- [ ] **Step 3: 実装**
- [ ] **Step 4: PASS 確認**
- [ ] **Step 5: Commit** `feat: solve box equations with exact verification`

### Task 5: 途中式と検算の文字列

**Files:** Create `src/format-steps.ts`, `src/format-steps.test.ts`

**Interfaces:**
- Consumes: `formatNumber`, `DisplayMode`, `SolutionSteps`, `LinearExpression`, `Fraction`
- Produces:
  - `formatExpressionText(input: string): string` — `"32+□×0.4=8+□×4/5"` → `"32 + □ × 0.4 = 8 + □ × 4/5"`。`-` は先頭・`(`・`×`・`÷`・`/`・`=` の直後なら負号（空白なし）、それ以外は ` − `。
  - `formatLinearExpression(linear: LinearExpression, mode: DisplayMode): string`
  - `formatSolutionLines(input: string, steps: SolutionSteps, answer: Fraction, mode: DisplayMode): string[]` — [元の式, 整理した式, `A□ = B`, `□ = B ÷ A = 答え`（A=1 なら `□ = 答え`）]。直前の行と同じ文字列の行は省く。負の割る数は `(-0.4)` とカッコ。
  - `formatCheckLines(input: string, answer: Fraction, leftValue: Fraction, rightValue: Fraction, mode: DisplayMode): string[]` — 各辺の □ を答えに置換（負なら `(-3)`）して ` = 値` を付けた 2 行。

- [ ] **Step 1: 失敗するテスト**
  - `formatLinearExpression`：`{2,5}` → `"2□ + 5"`、`{-2/5,0}` decimal → `"-0.4□"`、`{1,-3}` → `"□ − 3"`、`{-1,0}` → `"-□"`、`{0,15}` → `"15"`、`{0,0}` → `"0"`
  - `formatSolutionLines("5+□×2=15", …, 5, 'fraction')` → `["5 + □ × 2 = 15", "2□ + 5 = 15", "2□ = 10", "□ = 10 ÷ 2 = 5"]`
  - `formatSolutionLines("32+□×0.4=8+□×4/5", …, 60, 'decimal')` → `["32 + □ × 0.4 = 8 + □ × 4/5", "0.4□ + 32 = 0.8□ + 8", "0.4□ = 24", "□ = 24 ÷ 0.4 = 60"]`
  - `formatSolutionLines("36÷□=4", …, 9, 'fraction')` → `["36 ÷ □ = 4", "36 = 4□", "4□ = 36", "□ = 36 ÷ 4 = 9"]`
  - `formatSolutionLines("□×2=10", …)` → `["□ × 2 = 10", "2□ = 10", "□ = 10 ÷ 2 = 5"]`（重複行を省く）
  - `formatCheckLines("32+□×0.4=8+□×4/5", 60, 56, 56, 'decimal')` → `["32 + 60 × 0.4 = 56", "8 + 60 × 4/5 = 56"]`
  - `formatCheckLines("□+5=2", -3, 2, 2, 'fraction')` → `["(-3) + 5 = 2", "2 = 2"]`
- [ ] **Step 2: FAIL 確認** `npx vitest run src/format-steps.test.ts`
- [ ] **Step 3: 実装**
- [ ] **Step 4: PASS 確認**
- [ ] **Step 5: Commit** `feat: format solution steps and check lines`

### Task 6: キー入力ルール

**Files:** Create `src/input.ts`, `src/input.test.ts`

**Interfaces:**
- Produces:
  - `type CalculatorKey = '0'|'1'|'2'|'3'|'4'|'5'|'6'|'7'|'8'|'9'|'.'|'□'|'+'|'-'|'×'|'÷'|'/'|'%'|'('|')'|'='|'backspace'|'clear'`
  - `applyKey(input: string, key: CalculatorKey): string`
  - `chooseDefaultDisplayMode(input: string): DisplayMode`

規則：`-` は末尾が空・`(`・`×`・`÷`・`/` なら追加（負号）。それ以外の二項演算子（`+ - × ÷ /`）は、末尾の演算子の並びを全部消してから追加（末尾が空か `(` のときの `+ × ÷ /` はそのまま追加し、解析で invalid）。`.` は末尾の数にすでに `.` があれば無視。`backspace` は 1 文字削除、`clear` は `""`。

- [ ] **Step 1: 失敗するテスト**
  - `("5+", "×")` → `"5×"`、`("5×", "-")` → `"5×-"`、`("5×-", "+")` → `"5+"`、`("", "-")` → `"-"`、`("(", "-")` → `"(-"`
  - `("1.2", ".")` → `"1.2"`、`("1.2+3", ".")` → `"1.2+3."`
  - `("5+□", "backspace")` → `"5+"`、`("5+□", "clear")` → `""`
  - `chooseDefaultDisplayMode("32+□×0.4=8")` → `'decimal'`、`("3÷4/5=□")` → `'fraction'`、`("20%")` → `'fraction'`
- [ ] **Step 2: FAIL 確認** `npx vitest run src/input.test.ts`
- [ ] **Step 3: 実装**
- [ ] **Step 4: PASS 確認**
- [ ] **Step 5: Commit** `feat: add key input rules and default display mode`

### Task 7: 画面

**Files:** Create `src/App.tsx`, `src/App.css`, `src/App.test.tsx`; Modify `index.html`, `src/main.tsx`

**Interfaces:**
- Consumes: `applyKey`, `chooseDefaultDisplayMode`, `calculate`, `formatNumber`, `formatSolutionLines`, `formatCheckLines`

構成（上から）：入力欄（`formatExpressionText(input)`、長いと文字を縮小）/ 結果行（`□ = 60` or `= 0.3` or 文言）＋ `value`・`answer` のときだけ「分数⇄小数」ボタン / 途中式カード（answer のみ）/ 検算カード（answer のみ、`✓ 一致`）/ キーパッド。
キー配置：`7 8 9 ÷` / `4 5 6 ×` / `1 2 3 −` / `0 . □ +` / `( ) / %` / `← 1文字消す`（2 列）`全消去` `=`。
状態：`input: string`、`displayModeOverride: DisplayMode | null`（入力変更で null）。
速さ：各キーは `onPointerDown`（`preventDefault`）。CSS で `touch-action: manipulation`、`user-select: none`、`overscroll-behavior: none`、`padding: env(safe-area-inset-*)`。`index.html`：`viewport` に `maximum-scale=1, user-scalable=no, viewport-fit=cover`、`apple-mobile-web-app-capable`、`<html lang="ja">`、title `CAB電卓`。
見た目：1 枚目のスクショ準拠（白背景、淡いグレーのキー、□キーは青、= は薄い黄、全消去は薄い赤）。

- [ ] **Step 1: 失敗するテスト**（@testing-library/react、キーは `pointerDown` で押す）
  - `5 + □ × 2 = 1 5` を押す → `□ = 5` と `5 + □ × 2 = 15` と `2□ = 10` と `✓ 一致` が出る
  - `3 ÷ 4 / 5 = □` → `□ = 15/4`、切替ボタンを押す → `□ = 3.75`
  - `0 . 1 + 0 . 2 =` → `= 0.3`
  - `1 = 2 = 3` → `式が正しくありません`
- [ ] **Step 2: FAIL 確認** `npx vitest run src/App.test.tsx`
- [ ] **Step 3: 実装**
- [ ] **Step 4: PASS 確認、`npx vitest run` 全件 PASS、`npm run build` 成功**
- [ ] **Step 5: ブラウザ確認** — `npm run dev` を開き、iPhone 幅（390×844）でスクショ準拠の見た目と、上記 4 操作・`36÷□=4`・切替を手で確認
- [ ] **Step 6: Commit** `feat: add calculator screen`

### Task 8: GitHub Pages に公開

**Files:** Create `.github/workflows/deploy.yml`、`README.md`（URL と使い方 3 行）

- [ ] **Step 1: workflow** — `push` to `main` で：checkout → setup-node 22 → `npm ci` → `npx vitest run` → `npm run build` → `actions/upload-pages-artifact`（`dist`）→ `actions/deploy-pages`。`permissions: pages: write, id-token: write`。
- [ ] **Step 2: リポジトリ作成と push** — `gh repo create shoutahosoi11/multi-calculator --public --source . --push`
- [ ] **Step 3: Pages 有効化** — `gh api -X POST repos/shoutahosoi11/multi-calculator/pages -f build_type=workflow`（既に有効ならスキップ）→ `gh run watch` で成功を確認
- [ ] **Step 4: 公開 URL 確認** — `https://shoutahosoi11.github.io/multi-calculator/` をブラウザ（iPhone 幅）で開き、`32+□×0.4=8+□×4/5` → `□ = 60` を確認
- [ ] **Step 5: Commit**（workflow と README は Step 2 前にコミット済みにする）`ci: deploy to GitHub Pages`
