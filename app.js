import { sizes, roster } from "./fleet.js?v=8";
import { ico } from "./icons.js?v=8";
import { gigs, finishes, jobRun } from "./dispatch.js?v=8";
const $ = (s) => document.getElementById(s),
  all = (s) => [...document.querySelectorAll(s)];
const starCount = innerWidth < 730 ? 6 : 32;
all("#home [data-i],dialog [data-i]").forEach((b) =>
  b.insertAdjacentHTML("afterbegin", ico(b.dataset.i)),
);
const areas = [
  ["梅田", "UMEDA", 65, "#e4b7ff"],
  ["中之島", "NAKANOSHIMA", 673, "#fff3ce"],
  ["淀屋橋", "YODOYABASHI", 965, "#ffc854"],
  ["本町", "HOMMACHI", 2080, "#6afafe"],
  ["心斎橋", "SHINSAIBASHI", 2901, "#a7acff"],
  ["なんば", "NAMBA", 3697, "#9586ff"],
];
let index = 4,
  playing = false,
  engine,
  loading = false,
  mode = "",
  timer,
  photoMode = false,
  auto = false,
  zoom = 1;
const panel = $("panel"),
  box = $("content"),
  reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
const saved = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem("mido:" + k)) ?? d;
  } catch {
    return d;
  }
};
const save = (k, v) => {
  try {
    localStorage.setItem("mido:" + k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
};
const heroes = ["紅葉", "雪乃", "蓮"],
  spells = ["星弾", "光環"];
let driving = false,
  lastCar = null,
  firstView = false;
const prevGems = saved("gems", []);
const scores = gigs.map((_, i) => {
  const record = saved("route8-" + i, null);
  return record &&
    [1, 2, 3].includes(record.rating) &&
    Number.isFinite(record.points)
    ? record
    : null;
});
let pigment = Number(saved("coat8", 0));
if (!scores[pigment - 1]) pigment = 0;
const session = {
  response,
  job: null,
  paint: finishes[pigment][2],
  index: [0, 1, 2].includes(saved("player", 0)) ? saved("player", 0) : 0,
  spell: 0,
  vehicle: roster.includes(saved("kind", "patrol"))
    ? saved("kind", "patrol")
    : "patrol",
  beacon: saved("beacon", !reduced) === true,
  earned: new Set(
    Array.isArray(prevGems)
      ? prevGems.filter((n) => Number.isInteger(n) && n >= 0 && n < 18)
      : [],
  ),
  sfx,
  status,
  transition(m, car, progress) {
    const panel = $("boarding"),
      active = !!m;
    if (active && panel.hidden) {
      clearTimeout(timer);
      $("toast").classList.remove("open");
      $("boardTitle").textContent =
        heroes[session.index] + "　／　" + sizes[car.kind].label;
      $("world").focus({ preventScroll: true });
      motor(null);
    }
    panel.hidden = !active;
    $("hud").hidden = active || photoMode;
    if (active) {
      const tag = m.brake ? "停車中" : m.enter ? "乗車中" : "降車中";
      if ($("boardLabel").textContent !== tag)
        $("boardLabel").textContent = tag;
      $("boardLine").style.transform = "scaleX(" + progress + ")";
    } else if (playing) $("world").focus({ preventScroll: true });
  },
};
const config = saved("prefs", {});
const prefs = {
  quality: ["auto", "low", "high", "ultra"].includes(config.quality)
    ? config.quality
    : "ultra",
  // True until the player picks a quality: slow devices may then step down.
  adapt: config.quality ? config.adapt === true : true,
  lower: () => {
    const from = prefs.quality;
    prefs.quality = from === "ultra" ? "high" : "auto";
    save("prefs", prefs);
    engine?.refresh();
    report("quality-lowered", { from, to: prefs.quality });
  },
  sensitivity: Number.isFinite(config.sensitivity)
    ? Math.max(0.3, Math.min(2, config.sensitivity))
    : 1,
  bloom: Number.isFinite(config.bloom)
    ? Math.max(0, Math.min(2, config.bloom))
    : 1,
  invert: config.invert === true,
  rain: [0, 0.45, 1, 2].includes(config.rain) ? config.rain : 0,
  wet: Number.isFinite(config.wet)
    ? Math.max(0, Math.min(1, config.wet))
    : 0.28,
};
const progress = saved("marks", []);
const marks = areas
    .map((a, i) => i)
    .filter((i) => Array.isArray(progress) && progress.includes(i)),
  pics = [];
function toast(t) {
  $("toast").textContent = t;
  $("toast").classList.add("open");
  clearTimeout(timer);
  timer = setTimeout(() => $("toast").classList.remove("open"), 2800);
}
function choose(i) {
  index = (i + areas.length) % areas.length;
  $("district").innerHTML = ico("pin") + areas[index][0];
  $("latin").textContent = areas[index][1];
  $("district").parentElement.setAttribute(
    "aria-label",
    areas[index][0] + " " + areas[index][1] + " エリアマップ",
  );
  $("portrait").media = index === 4 ? "(max-aspect-ratio:3/4)" : "not all";
  $("scene").src =
    "assets/" + (index === 4 ? "shinsaibashi" : "view" + index) + ".webp";
  $("scene").alt = areas[index][0] + "のイルミネーション";
  if (!reduced)
    $("scene").animate(
      [
        { opacity: 0.54, transform: "scale(1.022)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: 720, easing: "ease-out" },
    );
}
let db;
function photoDB() {
  if (db) return db;
  return (db = new Promise((resolve) => {
    try {
      const op = indexedDB.open("midosuji26", 1);
      op.onupgradeneeded = () =>
        op.result.createObjectStore("album", { keyPath: "id" });
      op.onerror = () => resolve(null);
      op.onsuccess = () => {
        const db = op.result,
          req = db.transaction("album").objectStore("album").getAll();
        req.onsuccess = () => {
          pics.push(...req.result.reverse());
          resolve(db);
        };
        req.onerror = () => resolve(null);
      };
    } catch {
      resolve(null);
    }
  }));
}
let albums = [];
async function album() {
  await photoDB();
  albums = pics.map((p) => ({
    ...p,
    url: p.url ?? (p.url = URL.createObjectURL(p.blob)),
  }));
  openDialog(
    "album",
    "アルバム",
    "PHOTO ALBUM　/　" + marks.length + " OF 6",
    '<div class="tabs"><button class="on" data-do="snaps">撮影した写真</button><button data-do="views">御堂筋の風景</button></div><div id="photos"></div>',
  );
  snapshots(false);
}
function snapshots(view) {
  all(".tabs button").forEach((b, i) => b.classList.toggle("on", i === +view));
  const a = view
    ? areas.map((v, i) => ({ index: i, url: "assets/view" + i + ".webp" }))
    : albums;
  $("photos").innerHTML = a.length
    ? '<div class="photos">' +
      a
        .map(
          (p, i) =>
            '<button data-do="' +
            (view ? "view" : "pic") +
            '" data-n="' +
            i +
            '"><img src="' +
            p.url +
            '" alt=""><span>' +
            areas[p.index][0] +
            "</span></button>",
        )
        .join("") +
      "</div>"
    : '<div class="empty">' +
      ico("camera") +
      "<p>まだ写真がありません</p><span>散策中にカメラを開いて、最初の一枚を撮りましょう。</span></div>";
}
function viewPicture(n, view) {
  let p = view ? { index: n, url: "assets/view" + n + ".webp" } : albums[n];
  openDialog(
    "picture",
    areas[p.index][0],
    view ? "OSAKA  /  STREET VIEW" : "PHOTO ALBUM",
    '<img class="bigpic" alt="御堂筋の夜景" src="' +
      p.url +
      '"><div class="tabs"><button data-do="' +
      (view ? "toViews" : "album") +
      '">' +
      ico("left") +
      "一覧へ</button>" +
      (view
        ? ""
        : '<a href="' +
          p.url +
          '" download="midosuji-' +
          p.id +
          '.jpg">' +
          ico("down") +
          "写真を保存</a>") +
      "</div>",
  );
}
function setAuto(on) {
  auto = on;
  engine?.automatic(on);
  const b = all("[data-do=auto]")[0];
  b.classList.toggle("on", on);
  b.innerHTML = ico("foot") + (on ? "歩行を停止" : "自動歩行");
  b.setAttribute("aria-pressed", on);
}
function camera(on) {
  photoMode = on;
  $("hud").hidden = on;
  if (on) motor(null);
  $("lens").hidden = !on;
  setAuto(false);
  zoom = 1;
  setZoom(0);
  engine?.camera(on);
  if (playing) $("world").focus({ preventScroll: true });
}
function setZoom(n) {
  zoom = Math.min(3, Math.max(1, zoom + n * 0.25));
  $("zoom").textContent = zoom.toFixed(2).replace(/0$/, "") + "×";
  engine?.zoom(zoom);
}
let near = false,
  shooting = false;
function update(i, d, screen) {
  index = i;
  near = d <= 15;
  $("area").textContent = areas[i][0];
  $("gName").textContent = areas[i][1];
  $("tally").innerHTML = ico("spark") + marks.length + " / 6";
  $("mission").textContent = driving
    ? "エリアマップ"
    : marks.includes(i)
      ? marks.length === 6
        ? "全エリア撮影達成"
        : "撮影済み　次のエリアへ"
      : near
        ? "撮影スポットに到着"
        : "撮影スポット　" + Math.ceil(d) + " m";
  $("lensHint").textContent = near
    ? "撮影スポット  •  " + areas[i][0]
    : "自由撮影";
  const b = $("beacon");
  const job = session.job;
  $("dispatchHUD").hidden = !job;
  $("goal").hidden = !!job;
  if (job) {
    $("objective").textContent = job.notice + "　" + Math.ceil(d) + " m";
    const left = Math.max(0, job.info.limit - job.t);
    $("remain").textContent =
      Math.floor(left / 60) +
      ":" +
      String(Math.floor(left % 60)).padStart(2, "0");
    $("remain").style.color = left < 10 ? "#ff947d" : "#ffe6b4";
    $("taskProgress").style.transform =
      "scaleX(" + Math.min(1, job.segment) + ")";
  }
  b.hidden = job
    ? !screen || d < 4
    : driving || near || marks.includes(i) || !screen;
  if (!b.hidden) {
    b.style.left = screen[0] + "%";
    b.style.top = screen[1] + "%";
    b.firstElementChild.textContent = Math.ceil(d) + " m";
  }
}
async function shoot() {
  if (shooting || !photoMode) return;
  shooting = true;
  try {
    const pending = engine.capture();
    const i = index,
      ok = engine.inPhotoRange(i);
    if (!reduced)
      $("flash").animate([{ opacity: 0.8 }, { opacity: 0 }], { duration: 240 });
    chime(880, 0, 0.07, 0.22);
    chime(1318, 0.09, 0.05, 0.4);
    const blob = await pending;
    if (!blob) throw Error();
    const store = await photoDB(),
      item = { blob, index: i, id: Date.now() };
    pics.unshift(item);
    let wrote = false;
    if (store)
      wrote = await new Promise((resolve) => {
        let t = store.transaction("album", "readwrite");
        t.oncomplete = () => resolve(true);
        t.onabort = () => resolve(false);
        t.objectStore("album").put(item);
      });
    let msg = "アルバムに保存しました";
    if (ok && !marks.includes(i)) {
      marks.push(i);
      save("marks", marks);
      msg =
        marks.length === 6
          ? "全6エリアの撮影を達成しました！"
          : areas[i][0] + "を撮影しました　" + marks.length + " / 6";
      chime(1568, 0.3, 0.06);
      chime(1975, 0.5, 0.04);
    }
    toast(
      wrote
        ? msg
        : "このセッションに保存しました。アルバムからダウンロードできます。",
    );
  } catch {
    toast("撮影できませんでした。描画品質を下げてお試しください。");
  } finally {
    shooting = false;
  }
}
let gameIcons = false;
async function start(i, car = false, boarding = false, task = -1) {
  clearTimeout(timer);
  $("toast").classList.remove("open");
  $("toast").textContent = "";
  if (loading) return;
  loading = true;
  closeDialog();
  $("loading").hidden = false;
  if (!gameIcons) {
    all("#game [data-i]").forEach((b) => {
      if (!b.querySelector("svg"))
        b.insertAdjacentHTML("afterbegin", ico(b.dataset.i));
    });
    gameIcons = true;
  }
  try {
    if (!engine) {
      const [mod, d] = await Promise.all([import("./world.js?v=8"), data()]);
      engine = await mod.create(
        $("world"),
        $("mini"),
        d,
        areas,
        prefs,
        update,
        () => setAuto(false),
        toast,
        session,
      );
    }
    playing = true;
    crumb("start area " + i + " " + prefs.quality + (car ? " car" : " walk"));
    if (!renderer)
      try {
        const g = $("world").getContext("webgl2"),
          x = g.getExtension("WEBGL_debug_renderer_info");
        renderer = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : "?";
        report("session", {}, false);
      } catch {}
    $("game").hidden = false;
    $("home").hidden = true;
    index = i;
    near = false;
    camera(false);
    session.job = task >= 0 ? jobRun(task, engine.axis) : null;
    $("goal").hidden = !!session.job;
    $("dispatchHUD").hidden = !session.job;
    engine.spawn(i, car, boarding);
    if (session.job)
      toast(
        task === 2
          ? "先導車の後方6〜40mを走行"
          : "アクセルで計測開始　／　" + gigs[task].title,
      );
    engine.pause(false);
    chime(740);
  } catch (e) {
    console.error(e);
    report("start-failed", { message: String(e?.message ?? e), stack: String(e?.stack ?? "").slice(0, 1500) });
    playing = false;
    $("game").hidden = true;
    $("home").hidden = false;
    openDialog(
      "error",
      "散策を開始できません",
      "3D VIEW",
      (/WebGL2 required/.test(e?.message)
        ? "<p>ブラウザが3D表示を一時的に止めています。このタブを閉じて開き直すか、ブラウザを再起動してからお試しください。</p>"
        : "<p>WebGL 2を有効にしたブラウザで、ネットワーク接続を確認してお試しください。</p>") +
        '<button class="outline wide" data-do="toViews">御堂筋の風景を見る</button>',
    );
  } finally {
    $("loading").hidden = true;
    loading = false;
  }
}
function home() {
  abandon();
  clearTimeout(timer);
  $("toast").classList.remove("open");
  engine.pause(true);
  engine.cancel();
  motor(null);
  playing = false;
  camera(false);
  $("game").hidden = true;
  $("home").hidden = false;
  choose(index);
  all("[data-do=start]")[0].focus({ preventScroll: true });
}
function garage() {
  if (session.job) return jobs();
  openDialog(
    "garage",
    "車両を選択",
    "OSAKA　/　GARAGE",
    '<div class="fleetGrid">' +
      roster
        .map((kind, i) => {
          const spec = sizes[kind];
          const file = {
            patrol: "assets/fleet8-patrol.webp",
            fire: "assets/fleet8-fire.webp",
            ambulance: "assets/fleet8-ambulance.webp",
            ride: "assets/fleet8-ride.webp",
          }[kind];
          return (
            '<button data-do="drive" data-n="' +
            i +
            '" class="fleetTile ' +
            (kind === session.vehicle ? "current" : "") +
            '">' +
            '<img width="1200" height="675" src="' +
            file +
            '" alt=""><span class="fleetInfo"><small>' +
            spec.dept +
            "</small><strong>" +
            spec.label +
            "</strong>" +
            ico("right") +
            "</span></button>"
          );
        })
        .join("") +
      "</div>" +
      coats() +
      '<p class="note">車両を選ぶと' +
      (playing ? "現在地付近" : areas[index][0]) +
      "で乗り込みます。乗降中は「スキップ」で先に進めます。</p>",
  );
}
function abandon() {
  session.job = null;
  $("dispatchHUD").hidden = true;
  $("goal").hidden = false;
  $("beacon").hidden = true;
}
function coats() {
  return (
    '<div class="finishes"><span>クーペ　／　' +
    finishes[pigment][0] +
    "</span><div>" +
    finishes
      .map(([name, color], k) => {
        const locked = k > 0 && !scores[k - 1],
          title = locked ? gigs[k - 1].title + "で解放" : name;
        return (
          '<button data-do="paint" data-n="' +
          k +
          '" style="--hue:' +
          color +
          '" aria-pressed="' +
          (k === pigment) +
          '" aria-label="' +
          title +
          '" title="' +
          title +
          '" ' +
          (locked ? "disabled" : "") +
          ">" +
          (locked ? ico("jobs") : k === pigment ? "✓" : "") +
          "</button>"
        );
      })
      .join("") +
    "</div></div>"
  );
}
function jobs() {
  const run = session.job;
  if (run) {
    openDialog(
      "jobs",
      "ミッション進行中",
      run.info.tag,
      "<p>" +
        run.info.title +
        "　／　" +
        run.info.note +
        '</p><button class="primary wide" data-do="close">運転に戻る</button><button class="outline wide" data-do="begin" data-n="' +
        run.number +
        '">もう一度挑戦</button><button class="outline wide" data-do="leave">中断して自由走行</button>',
    );
    return;
  }
  const cards = gigs
    .map((j, i) => {
      const rec = scores[i];
      return (
        '<button data-do="begin" data-n="' +
        i +
        '" class="jobCard" style="--hue:' +
        finishes[i + 1][1] +
        '"><span class="cardText"><small>0' +
        (i + 1) +
        "　/　" +
        j.from +
        " · " +
        sizes[j.kind].label +
        "</small><strong>" +
        j.title +
        "</strong><span>" +
        j.note +
        '</span></span><span class="award"><b>' +
        j.limit +
        "秒</b><i></i>" +
        (rec
          ? "★".repeat(rec.rating) + "<br>" + rec.points + " pt"
          : finishes[i + 1][0]) +
        "</span></button>"
      );
    })
    .join("");
  openDialog(
    "jobs",
    "夜のミッション",
    "NIGHT DRIVE　/　" + scores.filter(Boolean).length + " OF 4",
    '<p class="intro">依頼を選ぶと現地から運転開始。達成するとクーペの限定色を獲得します。</p><div class="jobList">' +
      cards +
      '</div><button class="outline wide" data-do="garage">ガレージを開く</button>',
  );
}
function response(step) {
  if (step === "passed") {
    chime(1108);
    chime(1568, 0.13);
    toast("通過　／　次は" + session.job.next.name);
    return;
  }
  if (step !== "result") {
    abandon();
    return;
  }
  const j = session.job,
    n = j.number,
    rec = scores[n];
  const reward = j.win && !rec;
  let persisted = true;
  if (j.win && (!rec || j.points > rec.points || j.rating > rec.rating)) {
    scores[n] = {
      rating: Math.max(rec?.rating || 0, j.rating),
      points: Math.max(j.points, rec?.points || 0),
    };
    persisted = save("route8-" + n, scores[n]);
  }
  abandon();
  if (j.win) {
    chime(880);
    chime(1175, 0.13);
    chime(1760, 0.29);
  } else chime(196, 0, 0.05, 0.55);
  openDialog(
    "jobs",
    j.win ? "ミッション達成" : "ミッション終了",
    j.info.tag,
    (persisted
      ? ""
      : "<p>保存できなかったため、記録と報酬はこの画面を開いている間だけ有効です。</p>") +
      '<div class="results"><strong>' +
      j.reason +
      "</strong>" +
      (j.win
        ? '<div class="rating">' +
          "★".repeat(j.rating) +
          "☆".repeat(3 - j.rating) +
          "</div><b>" +
          j.points +
          " pt</b>"
        : "") +
      "<p>走行 " +
      j.t.toFixed(1) +
      "秒　／　損傷 " +
      j.damage +
      "％</p>" +
      (reward
        ? '<p class="earned">クーペの新色「' +
          finishes[n + 1][0] +
          "」を獲得</p>"
        : "") +
      "</div>" +
      (j.win
        ? '<button class="primary wide" data-do="equip" data-n="' +
          (n + 1) +
          '">「' +
          finishes[n + 1][0] +
          "」のクーペで走る</button>"
        : "") +
      '<button class="outline wide" data-do="begin" data-n="' +
      n +
      '">もう一度挑戦</button><button class="outline wide" data-do="jobs">別のミッションを選ぶ</button><button class="outline wide" data-do="close">自由走行へ</button>',
  );
}
function applyPaint(k) {
  if (k && !scores[k - 1]) return;
  pigment = k;
  session.paint = finishes[k][2];
  if (!save("coat8", k)) toast("このセッションにのみ塗装を適用しました");
}
const actions = {
  jobs,
  radio: changeStation,
  begin: (n) => {
    if (!gigs[n]) return;
    session.vehicle = gigs[n].kind;
    return start(gigs[n].area, true, false, n);
  },
  leave: () => {
    abandon();
    closeDialog();
    toast("自由走行に戻りました");
  },
  paint: (k) => {
    applyPaint(k);
    garage();
    box.querySelector('[data-do=paint][data-n="' + k + '"]')?.focus();
  },
  equip: (k) => {
    applyPaint(k);
    actions.drive(3);
  },
  garage,
  light: () => {
    if (!driving || session.vehicle === "ride") return;
    session.beacon = !session.beacon;
    save("beacon", session.beacon);
    labels();
    toast(session.beacon ? "赤色灯　オン" : "赤色灯　オフ");
  },
  settings,
  about,
  help,
  map: () => (session.job ? jobs() : areaMap()),
  album,
  home,
  sound,
  shoot,
  start: () => start(index),
  jump: (n) => start(n, playing && driving),
  drive: (n) => {
    session.vehicle = roster[n] || session.vehicle;
    save("kind", session.vehicle);
    if (playing) {
      closeDialog();
      engine.board(true, true);
      $("world").focus({ preventScroll: true });
    } else return start(index, true, true);
  },
  ride: () => (session.job ? jobs() : engine.board(!driving)),
  skip: () => engine.skip(),
  pov: () => {
    engine.pov();
    toast(firstView ? "三人称視点" : "一人称視点");
  },
  repair: () => {
    if (session.job) return jobs();
    if (driving) {
      engine.ride(true);
      toast("車両を復旧しました");
    }
  },
  who: () => {
    session.index = (session.index + 1) % 3;
    save("player", session.index);
    if (firstView) engine.pov();
    toast(
      heroes[session.index] +
        "　/　" +
        ["くれは", "ゆきの", "れん"][session.index],
    );
    labels();
  },
  swap: () => {
    session.spell = 1 - session.spell;
    labels();
    toast(
      session.spell
        ? "光環　周囲の結晶をまとめて解放"
        : "星弾　前方の結晶に光を送る",
    );
  },
  cast: () => engine.cast(),
  clearGems: () => {
    session.earned.clear();
    save("gems", []);
    labels();
    closeDialog();
    toast("結晶を再配置しました");
  },
  prev: () => choose(index - 1),
  next: () => choose(index + 1),
  close: closeDialog,
  full: async () => {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement)
        await (document.exitFullscreen || document.webkitExitFullscreen).call(
          document,
        );
      else
        await (full.requestFullscreen || full.webkitRequestFullscreen).call(
          full,
        );
    } catch {
      toast("この画面では全画面表示を利用できません");
    }
  },
  auto: () => {
    if (!driving) setAuto(!auto);
  },
  camera: () => camera(!photoMode),
  out: () => setZoom(-1),
  in: () => setZoom(1),
  snaps: () => snapshots(false),
  views: () => snapshots(true),
  toViews: async () => {
    await album();
    snapshots(true);
  },
  pic: (n) => viewPicture(n, false),
  view: (n) => viewPicture(n, true),
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-do]");
  if (!b || loading) return;
  if (!$("boarding").hidden && b.dataset.do !== "skip") return;
  chime(740, 0, 0.035, 0.33);
  actions[b.dataset.do](+b.dataset.n);
});
window.addEventListener("keydown", (e) => {
  if (panel.open || loading || e.ctrlKey || e.metaKey || e.altKey || e.repeat)
    return;
  if (playing && !$("boarding").hidden) {
    if (
      e.code === "Enter" ||
      e.code === "NumpadEnter" ||
      (e.code === "Space" && e.target === $("boardSkip"))
    ) {
      e.preventDefault();
      engine.skip();
    } else if (e.code === "Escape") {
      e.preventDefault();
      home();
    }
    return;
  }
  if (e.code === "KeyJ" && !photoMode) return jobs();
  if (e.code === "KeyG" && !photoMode) {
    garage();
    return;
  }
  if (!playing) {
    if (e.key === "ArrowLeft") choose(index - 1);
    if (e.key === "ArrowRight") choose(index + 1);
    if (e.code === "Enter" && !e.target.closest("button,a")) start(index);
    return;
  }
  const k = e.code;
  if (k === "Escape") photoMode ? camera(false) : home();
  if (k === "KeyC") camera(!photoMode);
  if (!photoMode) {
    if (k === "KeyN") changeStation();
    if (k === "KeyM") actions.map();
    if (k === "KeyR") actions.auto();
    if (k === "KeyE") actions.ride();
    if (k === "KeyL") actions.light();
    if (k === "KeyV" && !driving) actions.who();
    if (k === "KeyT" && driving) actions.repair();
    if (k === "KeyQ" && !driving) actions.swap();
    if (k === "KeyF") actions.pov();
    if (k === "Space") {
      e.preventDefault();
      if (!driving) actions.cast();
    }
    if (k === "KeyH") help();
  } else {
    if (k === "Space") {
      e.preventDefault();
      shoot();
    }
    if (k === "Equal") setZoom(1);
    if (k === "Minus") setZoom(-1);
  }
});
if (!reduced) {
  const sky = document.createDocumentFragment();
  for (let i = 0; i < starCount; i++) {
    let s = document.createElement("i"),
      x = 35 + 65 * Math.random();
    s.style.cssText =
      "--s:" +
      (7 + Math.random() * 19) +
      "px;left:" +
      x +
      "%;top:" +
      Math.random() * (x > 60 ? 62 : 38) +
      "%;animation-duration:" +
      (4 + Math.random() * 6) +
      "s;animation-delay:-" +
      Math.random() * 10 +
      "s";
    sky.append(s);
  }
  $("stars").append(sky);
}
let voices;
function motor(car) {
  if (!ac || muted) return;
  if (!voices && car) {
    voices = [1, 1.51, 3.01].map((r, i) => {
      const osc = ac.createOscillator(),
        g = ac.createGain();
      osc.type = i === 1 ? "sine" : "triangle";
      g.gain.value = 0;
      osc.connect(g).connect(master);
      osc.start();
      return { osc, g, r };
    });
  }
  for (const { osc, g, r } of voices || []) {
    const speed = car ? Math.abs(car.speed) : 0;
    const pitch =
      36 + Math.min(3, Math.floor(speed / 11)) * 7 + (speed % 11) * 4.65;
    osc.frequency.setTargetAtTime(pitch * r, ac.currentTime, 0.063);
    g.gain.setTargetAtTime(
      !car || car.dead || photoMode
        ? 0
        : (0.037 + 0.047 * Math.min(1, speed / 17)) / r,
      ac.currentTime,
      0.08,
    );
  }
}
function sfx(type, value) {
  if (type === "gem") {
    save("gems", [...session.earned]);
    labels();
  }
  if (!ac || muted) return;
  if (type === "cast" || type === "gem") {
    const tone = type === "cast" ? [554, 880][value] : 740 + value * 143;
    [1, 1.5, 2].forEach((s, i) => chime(s * tone, i * 0.079, 0.053, 0.55));
    return;
  }
  const accent = type === "unlatch" || type === "shut" || type === "step";
  if (accent) {
    const shut = type === "shut",
      soft = type === "step";
    const length = shut ? 0.24 : soft ? 0.095 : 0.12,
      buf = ac.createBuffer(
        1,
        Math.ceil(length * ac.sampleRate),
        ac.sampleRate,
      ),
      samples = buf.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const t = i / ac.sampleRate,
        u = t / length;
      samples[i] =
        ((Math.random() * 2 - 1) * 0.82 +
          0.3 * Math.sin(6.283 * t * (shut ? 92 : 360))) *
        ((1 - u) ** 5 +
          (soft ? 0 : Math.exp(-Math.abs(t - 0.047) * 155) * 0.54));
    }
    const noise = ac.createBufferSource(),
      cut = ac.createBiquadFilter(),
      gain = ac.createGain();
    noise.buffer = buf;
    cut.type = "lowpass";
    cut.frequency.value = soft ? 420 : shut ? 1110 : 2230;
    cut.frequency.exponentialRampToValueAtTime(145, ac.currentTime + length);
    gain.gain.value = 0.55 * value;
    noise.connect(cut).connect(gain).connect(master);
    noise.start();
    if (shut) chime(69, 0.02, 0.095, 0.19);
    return;
  }
  const blast = type === "explosion",
    dur = blast ? 1.55 : 0.45;
  const buf = ac.createBuffer(
      1,
      Math.round(ac.sampleRate * dur),
      ac.sampleRate,
    ),
    sample = buf.getChannelData(0);
  for (let i = 0; i < sample.length; i++)
    sample[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sample.length, 3);
  const node = ac.createBufferSource(),
    filter = ac.createBiquadFilter(),
    g = ac.createGain();
  node.buffer = buf;
  filter.type = "lowpass";
  filter.frequency.value = blast ? 540 : 1750;
  filter.frequency.exponentialRampToValueAtTime(62, ac.currentTime + dur);
  g.gain.value = 0.7 * value;
  node.connect(filter).connect(g).connect(master);
  node.start();
  chime(blast ? 46 : 82, 0, 0.18 * value, dur);
}
function labels() {
  $("who").innerHTML = ico("person") + heroes[session.index];
  $("spell").innerHTML =
    spells[session.spell] + "<span>" + session.earned.size + " / 18</span>";
  $("cast").innerHTML = ico(session.spell ? "orbit" : "gem");
  $("cast").classList.toggle("warm", !!session.spell);
  $("ride").innerHTML =
    ico(driving ? "foot" : "car") + (driving ? "降車" : "乗車");
  $("vehicleName").textContent = sizes[session.vehicle].label;
  $("garage").hidden = !driving;
  $("beaconSwitch").hidden = !driving || session.vehicle === "ride";
  $("beaconSwitch").setAttribute("aria-pressed", String(session.beacon));
  $("who").hidden = driving;
  all("[data-do=auto]")[0].hidden = driving;
  all("[data-do=repair]")[0].hidden = !driving;
  $("meter").hidden = $("brake").hidden = !driving;
  $("spell").hidden = $("cast").hidden = driving;
}
function status(car, next, first, z) {
  firstView = first;
  if (driving !== !!car || lastCar === null || (car && !next && z == null)) {
    driving = !!car;
    labels();
  }
  lastCar = car || false;
  $("wreck").hidden = !car?.dead;
  if (car) {
    $("velocity").textContent = Math.round(Math.abs(car.speed) * 3.6);
    $("gear").textContent = car.dead
      ? "×"
      : car.speed < -0.05
        ? "R"
        : car.braking
          ? "B"
          : "D";
    $("dlabel").textContent = car.dead
      ? "走行不能"
      : "損傷　" + Math.floor(car.damage * 100) + "%";
    $("damage").style.width = 100 * (1 - car.damage) + "%";
    $("damage").style.background = car.damage > 0.5 ? "#ff896d" : "#ffd890";
    $("crossing").textContent = next
      ? next.name + "　" + Math.ceil(Math.abs(next.z - z)) + " m"
      : "御堂筋";
  }
  motor(car);
}
$("brake").onpointerdown = (e) => {
  e.preventDefault();
  $("brake").setPointerCapture(e.pointerId);
  engine.brake(true);
};
$("brake").onpointerup =
  $("brake").onpointercancel =
  $("brake").onlostpointercapture =
    () => engine.brake(false);
let ac,
  master,
  music,
  beat = 0,
  muted = true;
function chime(f, t = 0, v = 0.055, d = 2, musicNote = false) {
  if (!ac || muted) return;
  const o = ac.createOscillator(),
    g = ac.createGain(),
    start = ac.currentTime + t;
  o.frequency.value = f;
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(v, start + 0.035);
  g.gain.exponentialRampToValueAtTime(0.0001, start + d);
  o.connect(g).connect(musicNote ? radioBus : master);
  o.start(start);
  o.stop(start + d + 0.05);
}
function loop() {
  const a = [
    [146.83, 220, 277.18, 329.63],
    [123.47, 185, 220, 293.66],
    [98, 146.83, 220, 246.94],
    [110, 164.81, 220, 277.18],
  ][beat % 4];
  a.forEach((f, i) => {
    chime(f, 0.12 * i, 0.046, 6, true);
    chime(f * 2, 1 + i * 0.48, 0.026, 3, true);
  });
  chime(a[(beat % 3) + 1] * 4, 0.2, 0.021, 4, true);
  beat++;
}
const channels = [
  "御堂筋の夜　・　Ambient",
  "南船場 FM　・　Synth",
  "音楽オフ",
];
let channel = [0, 1, 2].includes(saved("station", 0)) ? saved("station", 0) : 0;
let radioBus;
function playStation() {
  clearInterval(music);
  if (radioBus) {
    const old = radioBus;
    old.gain.setTargetAtTime(0, ac.currentTime, 0.044);
    setTimeout(() => old.disconnect(), 400);
  }
  if (muted || channel === 2) return;
  radioBus = ac.createGain();
  radioBus.connect(master);
  const beatSeconds = 60 / 105;
  let bar = 0,
    next = ac.currentTime + 0.055;
  const phrase = () => {
    // Original eight-beat synth phrases. Schedule ahead on the audio clock.
    if (ac.state !== "running" || muted) return;
    if (next < ac.currentTime) next = ac.currentTime + 0.055;
    if (next > ac.currentTime + 0.33) return;
    const root = [110, 87.307, 130.813, 97.999][bar % 4];
    const chord = [0, bar % 4 === 0 ? 3 : 4, 7, 14];
    const note = (hz, at, d, amp, wave, drop = 1) => {
      const time = next + at * beatSeconds,
        osc = ac.createOscillator(),
        env = ac.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(hz, time);
      if (drop !== 1)
        osc.frequency.exponentialRampToValueAtTime(hz * drop, time + d * 0.72);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.exponentialRampToValueAtTime(amp, time + 0.009);
      env.gain.exponentialRampToValueAtTime(0.0001, time + d);
      osc.connect(env).connect(radioBus);
      osc.start(time);
      osc.stop(time + d + 0.01);
    };
    for (let tick = 0; tick < 8; tick++) {
      note(122, tick, 0.24, 0.14, "sine", 0.36);
      note(
        root * (tick % 4 === 3 ? 0.75 : 0.5),
        tick + 0.08,
        0.48,
        0.069,
        "triangle",
      );
      if (tick % 2) note(185, tick, 0.15, 0.027, "triangle", 0.63);
      const idx = [0, 2, 3, 1, 2, 3, 2, 1][tick];
      note(
        root * 2 * Math.pow(2, chord[idx] / 12),
        tick + 0.51,
        0.63,
        0.037,
        "triangle",
      );
      if (tick === 0 || tick === 4)
        for (const d of chord)
          note(root * Math.pow(2, d / 12), tick + 0.23, 2.3, 0.025, "sine");
    }
    next += 8 * beatSeconds;
    bar++;
  };
  if (channel === 0) {
    loop();
    music = setInterval(loop, 4500);
  } else {
    phrase();
    music = setInterval(phrase, 110);
  }
}
async function changeStation() {
  channel = (channel + 1) % 3;
  save("station", channel);
  if (muted && channel !== 2) await sound();
  else if (ac) playStation();
  if ($("stations"))
    $("stations").textContent = "ラジオ　／　" + channels[channel];
  if (!panel.open) toast(channels[channel]);
}
async function sound() {
  try {
    if (!ac) {
      ac = new AudioContext();
      master = ac.createGain();
      master.connect(ac.destination);
    }
    await ac.resume();
    if (!muted) motor(null);
    muted = !muted;
    save("sound", !muted);
    master.gain.setTargetAtTime(muted ? 0 : 0.83, ac.currentTime, 0.06);
    playStation();
    all("[data-do=sound]").forEach((b) => {
      b.innerHTML = ico(muted ? "mute" : "sound");
      b.setAttribute("aria-label", "サウンドを" + (muted ? "オン" : "オフ"));
    });
  } catch {
    toast("この端末では音声を再生できません");
  }
}
// Sound is on by default. Browsers only start audio from a user gesture, so
// the first click or key press turns it on unless the player switched it off.
if (saved("sound", true)) {
  const wake = (e) => {
    if (/^(Shift|Control|Alt|Meta)$/.test(e.key)) return;
    removeEventListener("click", wake, true);
    removeEventListener("keydown", wake, true);
    if (muted && !e.target.closest?.("[data-do=sound]")) sound();
  };
  addEventListener("click", wake, true);
  addEventListener("keydown", wake, true);
}
document.addEventListener("visibilitychange", () => {
  if (ac && !muted) document.hidden ? ac.suspend() : ac.resume();
});
const full = document.documentElement;
if (!full.requestFullscreen && !full.webkitRequestFullscreen)
  all("[data-do=full]").forEach((b) => (b.hidden = true));
function syncFull() {
  const on = !!(document.fullscreenElement || document.webkitFullscreenElement);
  all("[data-do=full]").forEach((b) => {
    b.setAttribute("aria-label", on ? "全画面を解除" : "全画面表示");
    b.innerHTML = ico(on ? "shrink" : "expand");
  });
}
document.addEventListener("fullscreenchange", syncFull);
// Phones: the first tap enters fullscreen and locks landscape. Browsers only
// allow both from a user gesture, and iPhone Safari offers neither.
if (matchMedia("(pointer:coarse) and (hover:none)").matches) {
  const request = full.requestFullscreen || full.webkitRequestFullscreen;
  addEventListener(
    "click",
    async () => {
      try {
        if (!request) throw 0;
        if (!(document.fullscreenElement || document.webkitFullscreenElement))
          await request.call(full, { navigationUI: "hide" });
        await screen.orientation.lock("landscape");
      } catch {
        if (innerHeight > innerWidth)
          toast("端末を横向きにすると広い画面で遊べます");
      }
    },
    { once: true, capture: true },
  );
}
document.addEventListener("webkitfullscreenchange", syncFull);
function openDialog(k, title, sub, html) {
  mode = k;
  $("panelTitle").textContent = title;
  $("panelSub").textContent = sub;
  panel.className = k;
  box.innerHTML = html;
  if (!panel.open) panel.showModal();
  box.scrollTop = 0;
  engine?.pause(true);
  motor(null);
}
function closeDialog() {
  if (panel.open) panel.close();
  mode = "";
  if (playing) engine?.pause(false);
}
panel.addEventListener("cancel", (e) => {
  e.preventDefault();
  closeDialog();
});
panel.addEventListener("click", (e) => {
  if (e.target === panel) {
    let r = panel.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY > r.bottom ||
      e.clientY < r.top
    )
      closeDialog();
  }
});
function help() {
  openDialog(
    "help",
    "操作方法",
    "HOW TO PLAY",
    "<p>「夜のミッション」から依頼を受け、限定のクーペ塗装を集めましょう。走行中は画面上部の残り時間か J で再挑戦・中断できます。ミッション中は乗降、復旧、マップ、車両選択も同じメニューを開きます。</p><p>設定で天候を選べます。雨の日に運転席へ切り替えるとワイパーが動きます。「雨の引き継ぎ」の間は雨が降り続きます。</p><p>6つのエリアで、金色の目印から15m以内に近づいて撮影しましょう。徒歩では紫の結晶を見つけ、光の武器で解放できます。星弾は前方に届き、光環は自分を中心に広がります。各地区に3個、全部で18個です。</p><p>タイトルの「車両を選んで運転」または運転中の「車両」で4台から選べます。E または「乗車」でドアを開けて乗り込みます。走行中の降車は、自動で停車してから始まります。Wで加速、Sで減速・後退、A・Dで旋回。衝突で車が大破したら「復旧」を押してください。</p>" +
      [
        ["ミッション", "J", "設定・残り時間"],
        ["ラジオ", "N", "設定・ラジオ"],
        ["車両を選ぶ", "G", "車両ボタン"],
        ["赤色灯", "L", "警光灯ボタン"],
        ["乗車・降車", "E", "車・足跡ボタン"],
        ["乗降をスキップ", "Enter", "スキップ"],
        ["運転", "W A S D", "左スティック"],
        ["ブレーキ", "Space", "ブレーキを長押し"],
        ["車両の復旧", "T", "復旧ボタン"],
        ["人物の変更", "V", "人物名"],
        ["魔法を使う", "Space", "結晶ボタン"],
        ["武器の変更", "Q", "星弾・光環の名前"],
        ["視点切替", "F", "目のボタン"],
        ["移動", "W A S D", "左下のスティック"],
        ["視点", "ドラッグ", "画面をスワイプ"],
        ["走る", "Shift", "スティックを大きく倒す"],
        ["自動歩行", "R", "自動歩行ボタン"],
        ["マップ", "M", "ミニマップ"],
        ["フォトモード", "C", "カメラボタン"],
        ["撮影", "Space", "シャッターボタン"],
        ["戻る", "Esc", "閉じるボタン"],
      ]
        .map(
          ([a, b, c]) =>
            '<div class="guide"><span>' +
            a +
            "</span><kbd>" +
            b +
            "</kbd><span>" +
            c +
            "</span></div>",
        )
        .join("") +
      '<p class="note">矢印キーで視点を動かせます。撮影中は＋／−でズーム。自由撮影の写真もアルバムに保存されます。保存先はこのブラウザのみです。大切な写真は個別にダウンロードしてください。</p>',
  );
}
function settings() {
  openDialog(
    "settings",
    "設定",
    "SETTINGS",
    '<label>天候<select id="rain">' +
      [
        [0, "晴れ"],
        [0.45, "小雨"],
        [1, "雨"],
        [2, "移り雨"],
      ]
        .map(
          ([v, word]) =>
            '<option value="' +
            v +
            '" ' +
            (prefs.rain === v ? "selected" : "") +
            ">" +
            word +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      '<label>描画品質<select id="quality">' +
      [
        ["auto", "自動"],
        ["low", "軽量"],
        ["high", "高画質"],
        ["ultra", "最高画質"],
      ]
        .map(
          ([v, n]) =>
            '<option value="' +
            v +
            '" ' +
            (v === prefs.quality ? "selected" : "") +
            ">" +
            n +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      '<label>光のにじみ<input type="range" min="0" max="2" step=".1" id="bloom" value="' +
      prefs.bloom +
      '"></label>' +
      '<label>路面の濡れ具合<input type="range" min="0" max="1" step=".01" id="wet" value="' +
      prefs.wet +
      '"></label>' +
      '<label>視点の感度<input type="range" min=".3" max="2" step=".1" id="sensitivity" value="' +
      prefs.sensitivity +
      '"></label>' +
      '<label>上下操作を反転<input type="checkbox" id="invert" ' +
      (prefs.invert ? "checked" : "") +
      '></label><p class="note">「最高画質」は長辺最大3,840pxで撮影できます。動きが重い場合は「軽量」をお試しください。</p>' +
      (session.earned.size === 18
        ? '<button class="outline wide" data-do="clearGems">結晶をもう一度集める</button>'
        : "") +
      '<button class="outline wide" id="stations" data-do="radio">ラジオ　／　' +
      channels[channel] +
      "</button>" +
      '<button class="outline wide" data-do="jobs">夜のミッション　J</button>' +
      '<button class="outline wide" data-do="about">作品情報</button>',
  );
}
box.addEventListener("input", (e) => {
  const t = e.target;
  if (!Object.hasOwn(prefs, t.id)) return;
  prefs[t.id] =
    t.type === "checkbox" ? t.checked : t.id === "quality" ? t.value : +t.value;
  if (t.id === "quality") prefs.adapt = false;
  save("prefs", prefs);
  engine?.refresh();
});
function about() {
  openDialog(
    "about",
    "作品情報",
    "CREDITS",
    '<p>御堂筋イルミネーション 2026</p><p>提供映像を参考にした散策とドライブのゲームです。緊急車両は大阪市消防局と大阪府警察の公開写真を参考にしたゲーム用の近似モデルです。車両番号は架空です。各機関の公式作品ではありません。タイトルの心斎橋は生成イメージ、エリア写真は提供映像の一場面です。店舗のディスプレイは架空です。建物の高さ・外観や植栽、照明、撮影地点は演出を含みます。測量や道案内には使えません。</p><p>路面と樹皮の素材は <a href="https://polyhaven.com/" target="_blank" rel="noopener">Poly Haven</a>（CC0）を使用しています。</p><p>建物高さの一部は国土交通省 <a href="https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025" target="_blank" rel="noopener">3D都市モデル大阪市（2025年度）</a>を加工して使用しました。</p><p>地図・建物データ © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> ・ <a href="assets/osaka.json?v=8" download>ODbL 抽出データ</a></p><p><a href="assets/font.txt" target="_blank" rel="noopener">Noto Serif CJK JP ・ SIL OFL 1.1</a></p><p><a href="quality.html" target="_blank" rel="noopener">心斎橋の高精細版と提供映像を見比べる</a></p><p><a href="download.html" target="_blank" rel="noopener">オフライン版とBlenderデータ</a></p><button data-do="settings" class="outline wide">設定に戻る</button>',
  );
}
let dataRequest;
function data() {
  return (dataRequest ??= fetch("assets/osaka.json?v=8")
    .then((r) => r.json())
    .catch((e) => {
      dataRequest = null;
      throw e;
    }));
}
async function areaMap() {
  openDialog(
    "map",
    "エリアマップ",
    "OSAKA  /  MIDOSUJI",
    '<div class="mapWrap"><div class="chart"><canvas id="chart" width="520" height="1030" aria-label="梅田からなんばまでの御堂筋"></canvas><a class="copy" target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></div><div class="places">' +
      areas
        .map(
          ([name, en, z, c], i) =>
            '<button class="row ' +
            (i === index ? "active" : "") +
            '" data-do="jump" data-n="' +
            i +
            '"><img src="assets/view' +
            i +
            '.webp" alt=""><span>' +
            name +
            "<small>" +
            en +
            "</small></span>" +
            ico(marks.includes(i) ? "check" : "right") +
            "</button>",
        )
        .join("") +
      '</div></div><p class="note">エリアを選ぶと、その場所から散策できます。　撮影済み ' +
      marks.length +
      " / 6</p>",
  );
  try {
    const d = await data();
    if (mode === "map")
      drawMap($("chart"), d, areas, index, playing ? engine.position() : null);
  } catch {
    toast("地図を読み込めませんでした");
  }
}
function drawMap(canvas, d, areas, idx, pos) {
  const narrow = innerWidth < 630;
  canvas.width = narrow ? 248 : 520;
  let c = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  const scale = 0.218,
    xy = (x, z) => [
      w * 0.5 + (narrow ? (x - 55) * 0.12 : x * scale),
      (z + 450) * scale,
    ];
  c.fillStyle = "#10182a";
  c.fillRect(0, 0, w, h);
  function line(a, col, l, start = 0) {
    c.strokeStyle = col;
    c.lineWidth = l;
    c.beginPath();
    for (let i = start; i < a.length; i += 2) c.lineTo(...xy(a[i], a[i + 1]));
    c.stroke();
  }
  d.streets.forEach((p) => line(p, "#354257", p[0] * 0.19, 1));
  for (let p of d.water) {
    line(p, "#29536e", 1);
    c.fillStyle = "#29536e";
    c.fill();
  }
  const route = d.route.flat();
  line(route, "#bc884a", 9);
  line(route, "#ffe1a5", 4);
  c.font = "23px Georgia";
  c.fillStyle = "#fbe1b2";
  c.fillText("N ↑", 34, 62);
  areas.forEach(([name, en, z, color], i) => {
    const [x, y] = xy(d.route.find((p) => p[1] >= z)[0], z);
    c.fillStyle = i === idx ? "#ffe7b3" : "#fff";
    c.font = narrow ? "24px sans-serif" : "26px sans-serif";
    c.textAlign = i % 2 ? "right" : "left";
    c.fillText(name, x + (i % 2 ? -20 : 20), y + 8);
    c.beginPath();
    c.arc(x, y, i === idx ? 15 : 11, 0, 7);
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = "#121425";
    c.lineWidth = 4;
    c.stroke();
  });
  if (pos) {
    c.fillStyle = "#6dfae9";
    c.beginPath();
    c.arc(...xy(pos.x, pos.z), 10, 0, 7);
    c.fill();
    c.strokeStyle = "#fff";
    c.lineWidth = 3;
    c.stroke();
  }
}

// Error reports go to a small collector so crashes on real devices can be
// diagnosed. They carry device and renderer details, never personal data.
let reports = 0,
  frames = 0,
  fps = 0,
  renderer = "";
const trail = [];
const crumb = (what) => {
  trail.push(Math.round((Date.now() - began) / 100) / 10 + "s " + what);
  if (trail.length > 25) trail.shift();
};
const began = Date.now();
function gpuInfo() {
  try {
    const g = document.createElement("canvas").getContext("webgl2");
    if (!g) return { webgl2: false };
    const e = g.getExtension("WEBGL_debug_renderer_info");
    const out = {
      webgl2: true,
      renderer: e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "",
      maxTexture: g.getParameter(g.MAX_TEXTURE_SIZE),
      float: !!g.getExtension("EXT_color_buffer_float"),
      halfFloat: !!g.getExtension("EXT_color_buffer_half_float"),
    };
    g.getExtension("WEBGL_lose_context")?.loseContext();
    return out;
  } catch (e) {
    return { webgl2: "error " + e };
  }
}
function report(kind, detail = {}, gpu = true) {
  if (reports++ >= 8 || !/github\.io$|^localhost$/.test(location.hostname)) return;
  try {
    const body = JSON.stringify({
      kind,
      ...detail,
      quality: prefs.quality,
      adapt: prefs.adapt,
      playing,
      driving,
      area: index,
      fps,
      seconds: Math.round((Date.now() - began) / 1000),
      view: [innerWidth, innerHeight, devicePixelRatio],
      canvas: [$("world").width, $("world").height],
      screen: [screen.width, screen.height],
      fullscreen: !!document.fullscreenElement,
      memory: navigator.deviceMemory,
      cores: navigator.hardwareConcurrency,
      heap: performance.memory
        ? Math.round(performance.memory.usedJSHeapSize / 1048576)
        : undefined,
      online: navigator.onLine,
      ua: navigator.userAgent,
      renderer,
      trail,
      gpu: gpu ? gpuInfo() : undefined,
    });
    fetch("https://midosuji-errors.6j.workers.dev/e", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {}
}
addEventListener("error", (e) =>
  report("error", {
    message: String(e.message),
    source: String(e.filename).split("/").pop() + ":" + e.lineno + ":" + e.colno,
    stack: String(e.error?.stack ?? "").slice(0, 1500),
  }),
);
addEventListener("unhandledrejection", (e) =>
  report("rejection", {
    message: String(e.reason?.message ?? e.reason),
    stack: String(e.reason?.stack ?? "").slice(0, 1500),
  }),
);
$("world").addEventListener("webglcontextlost", (e) => {
  crumb("context lost " + (e.statusMessage || ""));
  // Creating a probe context here could itself fail, so skip the GPU probe.
  report("context-lost", {}, false);
  // Step down even when the player picked the quality: it did not survive.
  if (/high|ultra/.test(prefs.quality)) {
    prefs.quality = prefs.quality === "ultra" ? "high" : "auto";
    save("prefs", prefs);
    save("note", "描画が中断されたため、画質を1段階下げました");
  }
});
$("world").addEventListener("webglcontextrestored", () => crumb("context restored"));
addEventListener("resize", () => crumb("resize " + innerWidth + "x" + innerHeight));
document.addEventListener("fullscreenchange", () => crumb("fullscreen " + !!document.fullscreenElement));
document.addEventListener("visibilitychange", () => crumb(document.hidden ? "hidden" : "visible"));
const note = saved("note", "");
if (note) {
  save("note", "");
  setTimeout(() => toast(note), 1200);
}
// A session that was playing and never reached a clean exit most likely had
// its tab killed. Report it on the next visit and step the quality down.
const last = saved("run", null);
if (last && last.state === "playing") {
  const before = prefs.quality;
  if (prefs.adapt && /high|ultra/.test(before)) {
    prefs.quality = before === "ultra" ? "high" : "auto";
    save("prefs", prefs);
    setTimeout(() => toast("前回は異常終了したため、画質を1段階下げました"), 1200);
  }
  report("abnormal-end", { last, before });
}
save("run", null);
(function beat() {
  frames++;
  requestAnimationFrame(beat);
})();
setInterval(() => {
  fps = Math.round(frames / 3);
  frames = 0;
  if (playing && !document.hidden)
    save("run", {
      state: "playing",
      at: Date.now(),
      seconds: Math.round((Date.now() - began) / 1000),
      quality: prefs.quality,
      area: index,
      driving,
      fps,
      view: [innerWidth, innerHeight, devicePixelRatio],
      canvas: [$("world").width, $("world").height],
    });
}, 3000);
const rest = () => save("run", null);
addEventListener("pagehide", rest);
document.addEventListener("visibilitychange", () => document.hidden && rest());
