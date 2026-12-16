// The four jobs run in simulation time. A menu, hidden tab or photo pause
// must not spend the player's time. Coordinates use the same south axis as traffic.
import { trafficZ, flights } from "./drive.js?v=8";
import { fleetType } from "./fleet.js?v=8";
const pigments = [
  ["夕映え", "#ff762e", null],
  ["氷河", "#3ca7f0", [0.026, 0.349, 0.98]],
  ["白銀", "#e7e8fa", [0.85, 0.899, 0.977]],
  ["翡翠", "#44ceaa", [0.017, 0.548, 0.352]],
  ["紫苑", "#ab70ea", [0.461, 0.088, 0.827]],
];
export const finishes = pigments;
export const gigs = [
  {
    kind: "ride",
    title: "光のリレー",
    area: 4,
    from: "心斎橋",
    limit: 60,
    tag: "TIME TRIAL",
    note: "道頓堀橋まで、金色のゲートを3か所通過。速さと車体の無傷度で採点。",
    marks: [
      [3024.894, "清水町"],
      [3204.408, "八幡町"],
      [3393.984, "道頓堀橋"],
    ],
  },
  {
    kind: "ambulance",
    title: "雨の引き継ぎ",
    area: 1,
    from: "中之島",
    limit: 65,
    tag: "TRANSPORT",
    note: "雨の中、淀屋橋を抜けて北浜へ。緑の範囲内で2秒停車。損傷50％以上で中断。",
    marks: [
      [828.873, "淀屋橋"],
      [941.305, "北浜3"],
    ],
    rain: 0.83,
  },
  {
    kind: "patrol",
    title: "先導車を追って",
    area: 3,
    from: "本町",
    limit: 55,
    tag: "CONVOY",
    note: "◇印の先導車を追い、後方6〜40mを合計6秒走行。接触に注意。",
    marks: [],
  },
  {
    kind: "fire",
    title: "点灯前の巡回",
    area: 0,
    from: "梅田",
    limit: 85,
    tag: "PATROL",
    note: "梅田新道と梅新南の2か所を巡回。緑の範囲内でそれぞれ1秒停車。",
    marks: [
      [205.274, "梅田新道"],
      [426.693, "梅新南"],
    ],
  },
];
export function jobRun(number, axis) {
  const info = gigs[number];
  if (!info) throw Error("unknown job");
  const r = {
    number,
    info,
    t: 0,
    part: 0,
    hold: 0,
    guide: null,
    start: false,
    done: false,
    next: null,
    notice: "出発待ち",
    segment: 0,
  };
  function finish(win, why, car) {
    r.done = true;
    r.win = win;
    r.reason = why;
    r.rating = win
      ? 1 + Number(r.t < info.limit * 0.73) + Number(car.damage < 0.09)
      : 0;
    r.damage = Math.round(Math.min(1, car.damage) * 100);
    r.points = win
      ? Math.round((2000 + (info.limit - r.t) * 50) * (1 - car.damage * 0.5))
      : 0;
    return "result";
  }
  function marker(car, time) {
    if (number === 2) {
      // Bind to a real, collidable lead vehicle on one of the four lanes.
      if (!r.guide) {
        let best = Infinity;
        for (const [l, gap, speed] of [
          [0, 57, 8.1],
          [1, 49, 10.4],
          [2, 63, 11.9],
          [3, 85, 7.3],
        ]) {
          const n = Math.ceil((car.z + 15 - speed * time - l * 5) / gap);
          const dz = n * gap + time * speed + l * 5 - car.z;
          const cost =
            Math.abs(dz - 30) +
            (fleetType(l, n) === "car" ? 0 : 4) +
            Math.abs(car.x - axis(car.z) - (3.6 * l - 5.4));
          if (cost < best) {
            best = cost;
            r.guide = { l, gap, speed, n };
          }
        }
      }
      const { l, gap, speed, n } = r.guide;
      const z = trafficZ(car, l, n, time, n * gap + time * speed + l * 5);
      return { x: axis(z) + l * 3.6 - 5.4, z, name: "先導車", rad: 3, wait: 6 };
    }
    const [z, name] = info.marks[r.part];
    const wait = number === 3 ? 1 : number === 1 && r.part === 1 ? 2 : 0;
    return { z, x: axis(z), name, rad: wait ? 15 : 8, wait };
  }
  r.step = (dt, car, time, throttle = false) => {
    if (r.done) return;
    if (!car || car.kind !== info.kind) return "abandon";
    const point = (r.next = marker(car, time));
    const dx = point.x - car.x,
      dz = point.z - car.z;
    r.distance = Math.hypot(dx, dz);
    const pace = Math.abs(car.speed);
    if (!r.start && (throttle || pace > 0.65 || number === 2)) r.start = true;
    if (r.start) r.t += dt;
    if (car.dead) return finish(false, "車両が走行不能になりました", car);
    if (number === 1 && car.damage >= 0.5)
      return finish(false, "車両の損傷が50％に達しました", car);
    if (r.t >= info.limit) return finish(false, "制限時間を過ぎました", car);
    let pass = false;
    r.behind = dz < -1;
    if (number === 2) {
      const { l, n } = r.guide;
      if (flights(car).some((o) => o.id === "v:" + l + ":" + n))
        return finish(false, "先導車と接触しました", car);
      if (Math.abs(dz) > 137) return finish(false, "先導車を見失いました", car);
      const tracking =
        dz >= 6 && r.distance <= 40 && car.speed > 1.5 && car.z > r.prevZ;
      if (tracking) r.hold += dt;
      r.notice =
        (tracking ? "追走中" : dz < 6 ? "後ろへ" : "追走") +
        " " +
        Math.min(6, r.hold).toFixed(1) +
        "/6秒";
      pass = r.hold >= 6 - 1e-6;
    } else {
      const inZone = r.distance <= point.rad;
      if (point.wait) {
        if (inZone && pace < 0.22) r.hold += dt;
        else r.hold = 0;
        r.notice = inZone
          ? pace >= 0.22
            ? "停車する"
            : "停車 " + Math.max(0, point.wait - r.hold).toFixed(1) + "秒"
          : r.behind
            ? "戻って停車"
            : point.name + " 停車";
        pass = r.hold >= point.wait - 1e-6;
      } else {
        pass =
          inZone ||
          (r.prevZ <= point.z && car.z >= point.z && Math.abs(dx) <= point.rad);
        r.notice =
          (r.behind ? "戻る " : "") +
          point.name +
          " " +
          (r.part + 1) +
          "/" +
          info.marks.length;
      }
    }
    r.prevZ = car.z;
    r.segment =
      number === 2
        ? r.hold / 6
        : (r.part + (point.wait ? r.hold / point.wait : 0)) / info.marks.length;
    if (pass) {
      r.part++;
      r.hold = 0;
      if (number === 2 || r.part === info.marks.length)
        return finish(true, info.title + "　完了", car);
      r.next = marker(car, time);
      return "passed";
    }
  };
  return r;
}
