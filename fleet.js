export const roster = ["patrol", "fire", "ambulance", "ride"];
export const sizes = {
  fire: {
    length: 6.095,
    width: 2.05,
    height: 2.863,
    radius: 0.384,
    track: 0.861,
    label: "ポンプ消防車",
    dept: "大阪市消防局",
    en: "FIRE ENGINE",
  },
  ambulance: {
    length: 5.676,
    width: 1.894,
    height: 2.49,
    radius: 0.346,
    track: 0.825,
    label: "高規格救急車",
    dept: "大阪市消防局",
    en: "AMBULANCE",
  },
  patrol: {
    length: 4.9,
    width: 1.8,
    height: 1.7,
    radius: 0.337,
    track: 0.772,
    label: "クラウンパトカー",
    dept: "大阪府警察",
    en: "CROWN PATROL",
  },
  ride: {
    length: 4.58,
    width: 1.96,
    height: 1.42,
    radius: 0.343,
    track: 0.867,
    label: "スポーツクーペ",
    dept: "グランドツアラー",
    en: "SPORT COUPÉ",
  },
  car: { length: 4.58, width: 1.88, height: 1.44, radius: 0.343, track: 0.821 },
  taxi: {
    length: 4.58,
    width: 1.88,
    height: 1.52,
    radius: 0.343,
    track: 0.821,
  },
};
export function fleetType(lane, i) {
  // The same identifiers feed the vehicle renderer and the contact solver.
  if (lane === 1 && (i - 59) % 12 === 0) return "patrol";
  if (lane === 3 && (i - 34) % 10 === 0) return "fire";
  if (lane === 2 && (i - 46) % 11 === 0) return "ambulance";
  return (i + lane) % 5 === 0 ? "taxi" : "car";
}
