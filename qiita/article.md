![御堂筋をスポーツクーペで走る様子](https://github30.github.io/midosuji2026/qiita/drive.webp)

御堂筋イルミネーションを、ブラウザで歩いて、走れるゲームにしました。歩いて光の結晶を探したり、消防車・救急車・パトカーに乗り込んで夜の御堂筋を走ったりできます。

**▶ 今すぐ遊べます： https://github30.github.io/midosuji2026/**

インストールもログインも不要です。

制作には GPT-6.3 Astra を使いました。この記事では制作過程ではなく、**出来上がったコードの中身**を紹介します。Three.js を使わずに WebGL 2 を直接書いていること、241バイトのWebAssembly、OpenStreetMap と PLATEAU の突き合わせなど、読んでいて面白い実装がいくつもありました。

:::note info
**動作環境**：WebGL 2 と WebAssembly が動くブラウザ。音は初期状態で消音なので、右上のスピーカーで有効にしてください。
**ソースコード**：https://github.com/GitHub30/midosuji2026
:::

:::note warn
御堂筋イルミネーションの主催者、大阪市消防局、大阪府警察とは関係のない、非公式の個人制作です。緊急車両は公開写真を参考にしたゲーム用の近似モデルで、車両番号は架空です。地図は梅田〜なんばの約4.2kmを収録していますが、ゲーム内で移動できるのはその一部です。測量や道案内には使えません。
:::

## 数字で見る

| 項目 | 値 |
|---|---|
| ゲームエンジン・3Dライブラリ | **なし**（WebGL 2 を直接呼ぶ） |
| JavaScript / CSS / HTML | 35ファイル・約2.9万行 |
| 配信サイズ | 約35MB（画像・動画・地図を含む） |
| 地図の道路線形 | 4,186.6m（梅田〜なんば） |
| 地図の建物 | 5,304件（うち3D描画候補3,000棟） |
| WebAssembly | **241バイト**（手書きWAT 33行） |
| 外部APIキー | 不要 |

## どんなゲーム？

![タイトル画面](https://github30.github.io/midosuji2026/qiita/title.webp)
*タイトル画面。背景の心斎橋は生成画像で、ゲーム内の3D描画ではありません*

タイトルから3つの遊び方を選べます。

| モード | 内容 |
|---|---|
| 散策をはじめる | 徒歩で御堂筋を歩く。各地区の撮影スポットと、紫色の「光の結晶」を探す |
| 車両を選んで運転 | 緊急車両3台とスポーツクーペから選んで運転する |
| 夜のミッション | 4つの依頼をタイムと車両の損傷で採点し、星3つまで評価する |

出発地点は梅田・中之島・淀屋橋・本町・心斎橋・なんばの6地区から選べます。

### 歩く：光の結晶を魔法で解放する

![心斎橋を歩いて光の結晶に魔法を使う](https://github30.github.io/midosuji2026/qiita/magic.webp)
*心斎橋。星弾で結晶を解放したところ*

1地区につき3個、全部で18個の結晶が隠れています。「星弾」は前方の1個に、「光環」は半径13m以内の複数に届きます。操作キャラクターは紅葉・雪乃・蓮の3人から切り替えられ（`V` キー）、`F` で一人称視点にもなります。

![雪乃に切り替えたところ](https://github30.github.io/midosuji2026/qiita/chara.webp)
*操作キャラクターを雪乃に切り替えたところ*

カメラボタンでフォトモードに入ると、街の動きが止まります。撮った写真はブラウザのIndexedDBに保存され、アルバムからJPEGで書き出せます。

### 乗る：ドアを開けて運転席へ

![車両選択画面](https://github30.github.io/midosuji2026/qiita/garage.webp)
*車両の選択画面*

選べるのは、消防車・救急車・パトカーの3台とスポーツクーペです。

車を選んでも、すぐに運転が始まるわけではありません。人物が車の横まで歩き、ドアを開けて乗り込みます。

![消防車に乗り込む](https://github30.github.io/midosuji2026/qiita/board.webp)
*消防車に乗り込むところ*

ドアの蝶番、取っ手の軌道、シートと床の高さは車種ごとに違います。座るときは腰を下げながら足を順に引き込み、降りるときはその動きを逆に再生します。

![赤色灯を点けて消防車で走る](https://github30.github.io/midosuji2026/qiita/fire.webp)
*赤色灯を点けて走る消防車*

`L` キーで赤色灯が点きます。車同士がぶつかると、当たった場所と速度に応じて車体が跳ねたり回ったりし、車体も変形します。損傷が100％になると走れなくなります。

### 夜のミッション

![夜のミッション一覧](https://github30.github.io/midosuji2026/qiita/missions.webp)
*夜のミッションの依頼一覧*

| 依頼 | 出発地点 | 車種 | 達成条件 |
|---|---|---|---|
| 光のリレー | 心斎橋 | クーペ | 60秒以内に清水町、八幡町、道頓堀橋の3地点を通過 |
| 雨の引き継ぎ | 中之島 | 救急車 | 65秒以内に淀屋橋を抜け、北浜3で2秒停車。損傷50％未満 |
| 先導車を追って | 本町 | パトカー | 55秒以内に先導車の後方6〜40mを合計6秒前進 |
| 点灯前の巡回 | 梅田 | 消防車 | 85秒以内に梅田新道と梅新南で各1秒停車 |

完了で星1つ、制限時間の73％未満でもう1つ、損傷9％未満でさらに1つもらえます。達成すると、クーペの限定色が解放されます。

![雨の中之島を救急車で走る「雨の引き継ぎ」](https://github30.github.io/midosuji2026/qiita/rain.webp)
*「雨の引き継ぎ」。雨の中之島を救急車で走る*

「雨の引き継ぎ」は雨天に固定されます。天候は晴れ・小雨・雨・移り雨の4通りで、雨の日に一人称視点にすると、フロントガラスの水滴とワイパーが見えます。

![スポーツクーペ](https://github30.github.io/midosuji2026/qiita/coupe.webp)
*スポーツクーペ*

## 技術的なポイント

### 1. Three.jsを使わず WebGL 2 を直接書いている

描画は `getContext("webgl2")` から始まり、シェーダーのコンパイルからインスタンス描画まで自前で書いています。

```js:gpu.js
export async function createGPU(canvas) {
  const g = canvas.getContext("webgl2", {
    antialias: false,
    alpha: false,
    depth: true,
    stencil: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: false,
  });
  if (!g) throw Error("WebGL2 required");
```

雨粒のように同じ形をたくさん描くものは、`gl_InstanceID` を使ったインスタンス描画で処理しています。

### 2. 地図は OpenStreetMap と PLATEAU から作っている

御堂筋の線形と周辺の街路・建物輪郭は OpenStreetMap から取っています。北緯34.7度、東経135.5度を原点に、緯度経度を地球中心座標（EPSG:4978）経由で局所接平面へ投影しています。東をX、南をZとするメートル単位です。

座標は小数第3位（1mm単位）で保存しています。変換と保存で生じる誤差は、平均0.367mm、最大0.630mmです。

建物の高さは、出所に優先順位をつけて決めています。

| 出所 | 3D描画候補 |
|---|---:|
| OSMに登録済みのPLATEAU由来の高さ | 1,279 |
| その他のOSMの高さ | 46 |
| PLATEAUから今回追加 | 939 |
| 階数×3.55mで推定 | 153 |
| 記録なし（仮の高さ） | 583 |

PLATEAU（国土交通省の3D都市モデル）の高さを使うのは、OSMの輪郭と形が合う建物だけです。LOD1の屋根を水平面に投影し、OSMの輪郭との重なり比（交差面積÷合併面積）が0.80以上の場合だけ採用しています。

:::note warn
上の誤差は、座標を変換・保存するときの誤差だけです。OSMの原図や実際の建物位置とのずれは含みません。現地の測量結果とも照合していません。また、歩道との間隔を確保するため、3,000棟のうち43棟はゲーム内で位置を動かしています。
:::

### 3. 241バイトのWebAssemblyで視錐台カリング

個人的に一番好きなのがここです。建物・街路樹・街路設備などの中から「いま画面に映るもの」を選ぶ処理が、手書きのWAT（WebAssemblyのテキスト形式）33行だけでできています。

```wat:cull.wat
(module
 ;; Per-object [x,z,radius,visible radius] -> compact visible object list.
 ;; All coordinates are local metres. Also reused for nearby collision candidates.
 (memory (export "memory") 4)
 (func (export "visible") (param $n i32) (param $x f32) (param $z f32)
    (param $fx f32) (param $fz f32) (param $tan f32) (param $sec f32) (param $limit f32) (result i32)
```

各物体を `[x, z, 半径, 見える距離]` の4つのfloatとしてメモリに並べます。カメラからの距離、前後、視野角の左右の順に判定して、通ったものの番号だけを書き出します。

面白いのは、同じ関数を**衝突判定の候補探し**にも使っていることです。

```js:city.js
    const n = wasm.visible(
      objects.length + collision.length,
      x,
      z,
      0,
      0,
      1,
      1,
      0.06,
    );
```

4・5番目の引数（向きベクトル）を `(0, 0)` にすると、前後と左右の判定が常に通ります。その結果、「半径＋0.06m以内にある物体」の一覧が返ってきます。描画用に作ったデータを、そのまま当たり判定にも使い回しているわけです。

ソースの `cull.wat` は、WABT の `wat2wasm` で `cull.wasm` に変換できます。

### 4. フレーム時間を見て解像度を自動で調整する

画質を「自動」にしておくと、直近45フレームの平均時間を見て描画解像度を変えます。平均が33msを超えたら解像度を0.9倍、19msを切ったら1.04倍にします。

```js:world.js
if (ticks >= 45) {
  if (prefs.quality === "auto") {
    res = clamp(
      res *
        (total / ticks > 0.033 ? 0.9 : total / ticks < 0.019 ? 1.04 : 1),
      soft ? 0.59 : 0.61,
      1,
    );
    if (res < 0.78) light = true;
  }
  ticks = total = 0;
}
```

`WEBGL_debug_renderer_info` で SwiftShader などのソフトウェア描画を見分け、その場合は最初から解像度を0.75倍に下げています。

### 5. 車の挙動は「二輪モデル」

運転の手触りは、前後輪のタイヤ力を別々に計算する二輪モデル（bicycle model）で作られています。ブレーキで前に荷重が移るとグリップの配分が変わります。ハンドブレーキを引くと後輪のグリップが11％まで落ちて、後ろが滑ります。

```js:drive.js（抜粋）
// Dynamic bicycle model. Front and rear forces saturate independently;
// longitudinal loading shifts their grip and a locked rear axle slides.
const transfer = clamp(car.pitch * 2.3, -0.17, 0.17);
const gf = 10.5 * (0.51 - transfer) * (stopping ? 0.79 : 1);
const gr = 10.5 * (0.49 + transfer) * (hand ? 0.11 : 1);
// ...
const ff = -gf * Math.tanh((af * 74) / gf),
  fr = -gr * Math.tanh((ar * 76) / gr);
```

タイヤ力を `tanh` で飽和させるので、滑り角が大きくなってもタイヤ力は一定以上に増えません。時速約15km（4.2m/s）を下回ると、タイヤ力のモデルから幾何学的な旋回（キネマティック）に少しずつ切り替えます。

### 6. BGMと効果音はブラウザ内で合成

音声ファイルは1つも読み込んでいません。`AudioContext` のオシレーター、フィルター、生成したノイズで、BGMのほか、足音やドアのラッチ音も作っています。BGMはアンビエントとシンセの2種類で、`N` キーで切り替えます。

## 手元で動かす

地図とWebAssemblyを `fetch` で読み込むため、HTMLファイルを直接開いても動きません。静的サーバーで配信してください。

```bash
git clone https://github.com/GitHub30/midosuji2026.git
cd midosuji2026
python3 -m http.server 8000
```

ブラウザで http://localhost:8000/ を開きます。

## Blenderでも作っている

ゲームのモデルは Blender のシーンにも書き出しました。Blenderファイルは今のところ公開していないので、レンダリング結果だけ紹介します。

![Blender Cycles でレンダリングした心斎橋の街角](https://github30.github.io/midosuji2026/qiita/blender-shinsaibashi.webp)
*心斎橋の街角。インスタンスを含め2,605,392三角形、LED 127,446個*

![緊急車両3台](https://github30.github.io/midosuji2026/qiita/blender-fleet.webp)
*緊急車両3台。ドアの開閉にキーフレームを付けている*

![スポーツクーペと人物3体](https://github30.github.io/midosuji2026/qiita/blender-showroom.webp)
*クーペと、紅葉・雪乃・蓮の3人*

## 版の移り変わり

手元に残っている配布ZIPの日時とファイル数は次のとおりです。

| 版 | ZIPの日時 | ファイル数 |
|---|---|---:|
| game | 12/14 10:01 | 36 |
| hd | 12/14 10:31 | 54 |
| V3 | 12/14 14:04 | 70 |
| V4 | 12/14 15:32 | 88 |
| V5 | 12/14 16:22 | 109 |
| V6 | 12/14 16:45 | 131 |
| V7 | 12/15 09:19 | 148 |
| V8 | 12/15 14:22 | 172 |

ファイル構成を見ると、V3で心斎橋の街角のBlenderシーン、V4でクーペと人物のBlenderシーン、V5で緊急車両のBlenderシーン、V6で乗降（`boarding.js`）、V8で夜のミッション（`dispatch.js`）と天候（`weather.js`）が加わっています。

## 正直なところ、再現していないもの

- 店舗の内部、周辺道路の全体、地形の高低差、すべての交通規則
- 衝突はゲーム向けの簡易物理。道路幅や街路樹の配置は近似
- 乗降時、車種と場所によっては腕や衣服が車体にめり込むことがある
- 写真と達成状況は端末内にだけ保存され、ブラウザ間で同期しない

## まとめ：コードから持ち帰れること

- **重い繰り返し処理だけを小さなWebAssemblyにする**：33行のWATでも、カリングと衝突候補探しの両方に使える
- **オープンデータは突き合わせてから使う**：PLATEAUの高さは、OSMの輪郭との重なり比0.80以上のときだけ採用する
- **タイヤ力は `tanh` で飽和させる**：数行で「滑り」が出せる
- **画質は自動で下げる**：45フレームごとの平均時間を見て、解像度を0.9倍・1.04倍に調整する

## 素材と出典

- 地図：© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。加工した地図データ（`assets/osaka.json`）は [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) で提供しています
- 建物の高さ：[3D都市モデル（Project PLATEAU）大阪市 2025年度](https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025)を加工して使用（[利用条件](https://www.mlit.go.jp/plateau/faq/)）
- テクスチャー：Poly Haven の [Asphalt 03](https://polyhaven.com/a/asphalt_03)、[Bark Brown 02](https://polyhaven.com/a/bark_brown_02)、[Granite Tile 04](https://polyhaven.com/a/granite_tile_04)（CC0）
- タイトルの明朝体：Noto Serif CJK JP のサブセット（SIL Open Font License）
- Blenderの工程：[el4cteo/blender-skills](https://github.com/el4cteo/blender-skills)、[arjun988/blender-skills](https://github.com/arjun988/blender-skills) の手順を参照
- タイトル画面の背景、反射用の夜景と店舗のテクスチャーは生成画像です。店舗ディスプレイは架空です

## おわりに

夜の御堂筋を、家から歩いて、走れます。

**▶ https://github30.github.io/midosuji2026/**

感想やバグ報告はコメントでお待ちしています。
