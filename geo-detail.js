// © OpenStreetMap contributors, ODbL 1.0. See ../junctions.md.
// z is the corresponding crossing in the bundled Midosuji geometry, in metres.
// OSM IDs identify named junctions, not the physical posts. Row order is UV order.
export const junctions = [
  { z: -199.817, name: "阪神前", en: "Hanshin-mae" }, // w959779317
  { z: 205.274, name: "梅田新道", en: "Umedashimmichi" }, // w959779316
  { z: 426.693, name: "梅新南", en: "Umeshinminami" }, // n258765072
  { z: 527.939, name: "大江橋北詰", en: "Oebashi Kitazume" }, // n1842726700
  { z: 635.612, name: "大江橋南詰", en: "Oebashi-minamizume" }, // n258765078
  { z: 739.947, name: "淀屋橋北詰", en: "Yodoyabashi-kitazume" }, // n417252601
  { z: 828.873, name: "淀屋橋", en: "Yodoyabashi" }, // n419608572
  { z: 941.305, name: "北浜3", en: "Kitahama-3" }, // n517700846
  { z: 1275.985, name: "道修町３", en: "Doshomachi-3" }, // n258765086
  { z: 1360.673, name: "平野町３", en: "Hiranomachi-3" }, // n258765088
  { z: 1450.896, name: "淡路町３", en: "Awajimachi-3" }, // n258765091
  { z: 1543.382, name: "瓦町３", en: "Kawaramachi-3" }, // n421565872
  { z: 1632.319, name: "備後町３", en: "Bingomachi-3" }, // n517700972
  { z: 1819.91, name: "本町3", en: "Hommachi-3" }, // n421565870
  { z: 1991.737, name: "船場中央3", en: "Senbachuo-3" }, // w901163386
  { z: 2032.96, name: "久太郎町3", en: "Kyutaromachi-3" }, // w901163394
  { z: 2217.234, name: "北久宝寺町3", en: "Kita-Kyuhojimachi-3" }, // w905084535
  { z: 2306.825, name: "南久宝寺町3", en: "Minami-Kyuhojimachi-3" }, // w905084551
  { z: 2392.067, name: "博労町3", en: "Bakuromachi-3" }, // w909691121
  { z: 2485.829, name: "南船場3北", en: "Minamisemba-3 Kita" }, // w909698753
  { z: 2750.463, name: "新橋", en: "Shinbashi" }, // n266608434
  { z: 2936.445, name: "御堂筋大丸前", en: "Midosuji Daimaru-mae" }, // n560070474
  { z: 3024.894, name: "御堂筋清水町", en: "Midosuji-Shimizumachi" }, // w897564789
  { z: 3112.787, name: "御堂筋周防町", en: "Midosuji-Suomachi" }, // w895664712
  { z: 3204.408, name: "御堂筋八幡町", en: "Midosuji-Hachimancho" }, // w895650667
  { z: 3287.476, name: "御堂筋三津寺町", en: "Midosuji-Mitsuderacho" }, // w896257622
  { z: 3393.984, name: "道頓堀橋北詰", en: "Dotonboribashi-kitazume" }, // w902027558
  { z: 3470.628, name: "道頓堀橋南詰", en: "Dotonboribashi-minamizume" }, // n258765135
  { z: 3634.556, name: "難波", en: "Namba" }, // w890122695
  { z: 3744.825, name: "難波 3丁目", en: "Namba 3" }, // n2290026087
  { z: 3905.569, name: "難波西口", en: "Namba Nishiguchi" }, // n266608454
];

const mast = [0.137, 0.16, 0.198],
  seam = [0.043, 0.053, 0.07],
  trim = [0.438, 0.469, 0.514],
  bolt = [0.34, 0.359, 0.386],
  diffuser = [0.83, 0.91, 1.0],
  white = [1, 1, 1];

// Each sign belongs to exactly one half-open 80 m city chunk.
// Local u runs from the west curb toward the carriageway. +v points south.
export function signs(mesh, axis, startZ) {
  for (let i = 0; i < junctions.length; i++) {
    const { z } = junctions[i];
    if (z < startZ || z >= startZ + 80) continue;
    const x = axis(z) - 13.47;
    const heading = Math.atan((axis(z + 6) - axis(z - 6)) / 12);
    const c = Math.cos(heading),
      s = Math.sin(heading);
    const p = (u, y, v = 0) => [x + u * c + v * s, y, z - u * s + v * c];
    const tube = (a, b, r, R, color, sides = 12, material = 10) => {
      const begin = mesh.tri.length;
      mesh.tube(p(...a), p(...b), r, R, color, sides);
      for (let j = begin + 8; j < mesh.tri.length; j += 9)
        mesh.tri[j] = material;
    };
    const box = (u, y, v, w, h, depth, color, material = 10) => {
      const left = u - w * 0.5,
        right = u + w * 0.5;
      const lower = y - h * 0.5,
        upper = y + h * 0.5;
      const front = v - depth * 0.5,
        back = v + depth * 0.5;
      const a = p(left, lower, front),
        b = p(right, lower, front),
        c = p(right, upper, front),
        d = p(left, upper, front),
        e = p(left, lower, back),
        f = p(right, lower, back),
        g = p(right, upper, back),
        h1 = p(left, upper, back);
      mesh.face(a, d, c, b, color, material);
      mesh.face(e, f, g, h1, color, material);
      mesh.face(a, e, h1, d, color, material);
      mesh.face(f, b, c, g, color, material);
      mesh.face(d, h1, g, c, color, material);
      mesh.face(a, b, f, e, color, material);
    };
    // Square anchor plate, tapered steel shaft, weather seals and top cap.
    box(0, 0.037, 0, 0.422, 0.074, 0.422, mast);
    for (const u of [-0.16, 0.16])
      for (const v of [-0.16, 0.16]) {
        tube([u, 0.074, v], [u, 0.103, v], 0.025, 0.025, bolt, 6, 8);
        tube([u, 0.103, v], [u, 0.109, v], 0.025, 0.0005, bolt, 6);
      }
    tube([0, 0.074], [0, 0.19], 0.16, 0.123, mast, 16);
    tube([0, 0.19], [0, 5.955], 0.123, 0.076, mast, 16);
    tube([0, 5.955], [0, 5.994], 0.076, 0.009, trim, 16, 8);
    for (const [y, r] of [
      [0.23, 0.13],
      [1.14, 0.123],
      [4.16, 0.104],
      [5.78, 0.097],
    ])
      tube([0, y], [0, y + 0.054], r, r, bolt, 16, 8);
    // A recessed service cover and a narrow reflective strip facing the footway.
    box(-0.112, 0.634, 0, 0.031, 0.399, 0.136, seam);
    box(-0.132, 0.634, 0, 0.01, 0.359, 0.113, mast);
    tube([0, 1.288], [0, 1.352], 0.119, 0.118, trim, 16);
    // Drain edge and neoprene gasket below the footing. Fasteners on
    // the service panel are barrel-headed, with a darker recess in each.
    box(0, 0.005, 0, 0.435, 0.01, 0.435, seam, 0);
    tube([0, 0.076], [0, 0.092], 0.168, 0.159, seam, 16, 0);
    for (const y of [0.493, 0.775])
      for (const v of [-0.039, 0.039]) {
        tube([-0.136, y, v], [-0.143, y, v], 0.007, 0.007, trim, 6, 8);
        tube([-0.143, y, v], [-0.144, y, v], 0.007, 0.0005, bolt, 6, 8);
      }
    // Braced cantilever. Bracket and wire stay above or to the side of the text.
    tube([0, 5.806], [3.85, 5.806], 0.079, 0.048, mast);
    tube([3.85, 5.806], [3.866, 5.806], 0.048, 0.001, bolt);
    tube([0, 4.18], [0.412, 5.806], 0.039, 0.037, mast);
    tube([0.108, 4.55, 0.025], [0.11, 5.702, 0.025], 0.014, 0.014, seam, 6);
    tube([0.11, 5.702, 0.025], [0.712, 5.702, 0.025], 0.014, 0.014, seam, 6);
    for (const u of [0.715, 3.425]) {
      const r = 0.091 - u * 0.008;
      tube([u - 0.046, 5.806], [u + 0.046, 5.806], r, r, bolt, 12, 8);
      box(u, 5.67, 0, 0.056, 0.26, 0.051, mast);
      box(u, 5.57, 0, 0.19, 0.035, 0.209, bolt, 8);
    }
    // The power lead drops from the steel arm to the cap on its
    // sheltered side. A compression gland sits above the weather seal.
    let last = [0.709, 5.702, 0.025];
    for (let j = 1; j <= 6; j++) {
      const t = j / 6;
      const next = [
        0.709 + t * 0.377,
        5.702 - 0.123 * t - 0.075 * t * (1 - t),
        0.025 + 0.035 * Math.sin(t * Math.PI),
      ];
      tube(last, next, 0.008, 0.008, seam, 5, 0);
      last = next;
    }
    tube([1.086, 5.574, 0.025], [1.086, 5.605, 0.025], 0.024, 0.012, mast, 8);
    // Spring clips prevent the flex dropping below the cantilever.
    // Metal sleeves stop at the lower compression gland.
    for (const u of [0.24, 0.51]) {
      box(u, 5.718, 0.025, 0.021, 0.06, 0.05, bolt, 8);
      tube(
        [u - 0.016, 5.702, 0.025],
        [u + 0.016, 5.702, 0.025],
        0.019,
        0.019,
        trim,
        8,
        8,
      );
    }
    // Double-sided light box. The inset panels are physically separate from
    // the metal case so the plate never z-fights with the texture underneath.
    const center = 2.07;
    box(center, 5.072, 0, 3.202, 0.963, 0.154, mast);
    box(center, 5.56, 0, 3.233, 0.035, 0.233, trim, 8);
    box(center, 4.596, 0, 3.217, 0.038, 0.196, bolt, 8);
    // Galvanised end caps wrap around the sign, clear of the UV panel.
    for (const u of [0.463, 3.677]) {
      box(u, 5.071, 0, 0.016, 0.909, 0.182, trim, 8);
      for (const y of [4.706, 5.438])
        box(u, y, 0, 0.026, 0.058, 0.189, bolt, 8);
    }
    for (const side of [-1, 1]) {
      const v = 0.092 * side;
      for (const y of [4.617, 5.527])
        box(center, y, v, 3.169, 0.022, 0.035, trim, 8);
      for (const u of [0.496, 3.644]) {
        box(u, 5.072, v, 0.021, 0.91, 0.026, bolt, 8);
        for (const y of [4.657, 5.491])
          tube([u, y, v], [u, y, 0.113 * side], 0.008, 0.007, trim, 6, 8);
      }
      box(center, 5.543, side * 0.105, 3.102, 0.006, 0.012, diffuser, 11);
      // The corner seals and the folded lip stand just outside the
      // luminous panel. Keep every edge clear of its double-sided UVs.
      for (const y of [4.623, 5.521]) {
        box(center, y, 0.107 * side, 3.135, 0.007, 0.006, seam, 0);
        for (const u of [0.817, 2.07, 3.314]) {
          box(u, y, 0.114 * side, 0.048, 0.014, 0.007, trim, 8);
          tube(
            [u, y, 0.116 * side],
            [u, y, 0.124 * side],
            0.0059,
            0.0039,
            mast,
            6,
            8,
          );
        }
      }
      // With +Z ahead, screen-left is +X. The order reverses on the back.
      const left = center - 1.56 * side,
        right = center + 1.56 * side;
      mesh.face(
        p(left, 5.512, v),
        p(right, 5.512, v),
        p(right, 4.632, v),
        p(left, 4.632, v),
        white,
        16,
        1,
        i + 1,
        0,
        i,
      );
    }
  }
}
