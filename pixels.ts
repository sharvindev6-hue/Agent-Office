// Orthographic pixel renderer. The three world axes advance (1, ½), (-1, ½), (0, -1).
export const W = 384,
  H = 298;
type C = CanvasRenderingContext2D;
const ink = "#201631",
  white = "#fff4cb";
const themes = [
  {
    rim: "#ab5862",
    wall: "#7a465f",
    shadow: "#483052",
    floor: "#d58158",
    wood: "#bc6243",
    sky: ["#5f58b7", "#ed7d9f", "#ffca79"],
    glow: "#ff9243",
    trim: "#ffa467",
    rug: "#b84352",
  },
  {
    rim: "#467c76",
    wall: "#476769",
    shadow: "#233b51",
    floor: "#b58f60",
    wood: "#91503f",
    sky: ["#487cb1", "#77d2bb", "#ffe89e"],
    glow: "#ffe264",
    trim: "#91ffb9",
    rug: "#298b82",
  },
  {
    rim: "#7554ac",
    wall: "#493b79",
    shadow: "#2e2958",
    floor: "#7c648e",
    wood: "#584879",
    sky: ["#161b4c", "#6359d0", "#ec79ca"],
    glow: "#ec72ff",
    trim: "#72eaff",
    rug: "#415bbb",
  },
];
export const project = (x: number, y: number, z = 0) => [
  192 + x - y,
  102 + (x + y) / 2 - z,
];
const shades = new Map<string, string>();
function tone(c: string, n: number) {
  const key = c + n;
  if (!shades.has(key))
    shades.set(
      key,
      "#" +
        [1, 3, 5]
          .map((i) =>
            Math.max(0, Math.min(255, parseInt(c.slice(i, i + 2), 16) + n))
              .toString(16)
              .padStart(2, "0"),
          )
          .join(""),
    );
  return shades.get(key)!;
}
function pen(ctx: C) {
  function r(x: number, y: number, w: number, h: number, c: string) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function line(x: number, y: number, u: number, v: number, c: string, n = 1) {
    const l = Math.max(
      1,
      Math.ceil(Math.max(Math.abs(x - u), Math.abs(y - v))),
    );
    for (let i = 0; i <= l; i++)
      r(x + ((u - x) * i) / l, y + ((v - y) * i) / l, n, n, c);
  }
  function circle(x: number, y: number, a: number, b: number, c: string) {
    for (let i = -b; i <= b; i++) {
      const w = Math.round(a * Math.sqrt(1 - (i * i) / (b * b)));
      r(x - w, y + i, 2 * w + 1, 1, c);
    }
  }
  function glow(x: number, y: number, size: number, c: string) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, c + "a0");
    g.addColorStop(1, c + "00");
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = g;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
    ctx.globalCompositeOperation = "source-over";
  }
  return { r, line, circle, glow };
}
export function studio(style: number, result?: string, editing = false) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!,
    { r, line, circle, glow } = pen(ctx);
  const t = themes[style],
    wood = t.wood,
    light = t.trim;
  let seed = 713;
  function rand(n: number) {
    seed = (seed * 16807) % 2147483647;
    return seed % n;
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    c: string,
    edge = true,
  ) {
    const [a, b] = project(x, y, z + h);
    for (let i = -d; i < w; i++) {
      const top = Math.floor(Math.abs(i) / 2),
        bottom = Math.floor(Math.min(2 * w - i, 2 * d + i) / 2);
      r(a + i, b + top, 1, bottom - top + 1, c);
      if (h)
        r(a + i, b + bottom + 1, 1, h, i < w - d ? tone(c, -35) : tone(c, -63));
      if (edge) {
        r(a + i, b + top, 1, 1, tone(c, -76));
        r(a + i, b + bottom, 1, 1, tone(c, 22));
        r(a + i, b + bottom + h, 1, 1, ink);
      }
    }
    if (edge && h) {
      r(a - d, b + d / 2, 1, h, ink);
      r(a + w - 1, b + w / 2, 1, h, ink);
      r(a + w - d, b + (d + w) / 2, 1, h, tone(c, -76));
    }
  }
  function face(
    left: boolean,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    c: string,
  ) {
    const [a, b] = project(x, y, z);
    for (let i = 0; i < w; i++)
      r(a + (left ? -i : i), b + Math.floor(i / 2) - h, 1, h, c);
  }
  function plant(x: number, y: number, z: number, s = 1) {
    const [a, b] = project(x, y, z);
    circle(a, b, Math.round(10 * s), Math.round(3 * s), "#26133777");
    const f = (u: number, v: number, w: number, h: number, c: string) =>
      r(a + u * s, b + v * s, w * s, h * s, c);
    f(-6, -11, 12, 11, ink);
    f(-5, -10, 10, 9, "#cc6949");
    f(-4, -10, 5, 8, "#ffb36b");
    f(-7, -12, 14, 4, ink);
    f(-6, -11, 12, 2, "#ffdf98");
    f(-4, -6, 9, 1, "#ffe393");
    f(3, -8, 2, 7, "#994043");
    for (let i = 0; i < 10; i++) {
      const u = rand(22) - 11,
        v = -15 - rand(14);
      line(a, b - 12 * s, a + u * s, b + v * s, "#184549", 2);
      f(u - 3, v - 3, 7, 6, "#163d44");
      f(u - 2, v - 4, 5, 8, "#163d44");
      f(u - 2, v - 2, 5, 5, ["#33915f", "#5db759", "#7ec949"][i % 3]);
      f(u - 1, v - 3, 3, 3, "#c5e76c");
    }
  }
  function bookcase(y: number) {
    box(4, y, 0, 21, 56, 58, wood);
    for (let j = 0; j < 3; j++) {
      const z = 4 + 17 * j;
      face(true, 26, y + 2, z, 52, 14, "#301f3a");
      face(true, 26, y + 1, z - 2, 54, 1, tone(wood, 46));
      for (let i = 0; i < 10; i++) {
        const h = 8 + rand(6),
          c = [light, "#ae4751", "#629598", "#f2b54b", "#916bb3"][rand(5)];
        face(true, 27, y + 3 + i * 5, z, 4, h, c);
        face(true, 28, y + 3 + i * 5, z + 2, 3, 1, white);
        face(true, 27, y + 3 + i * 5, z, 1, h, tone(c, -35));
        if (i % 3 !== 0)
          face(true, 27, y + 4 + i * 5, z + h - 3, 2, 1, tone(c, 55));
      }
    }
    box(3, y - 1, 57, 24, 58, 4, tone(wood, 32));
    plant(14, y + 42, 61, 0.77);
    for (let i = 0; i < 3; i++)
      box(9, y + 6, 61 + i * 3, 11, 16, 3, ["#778db9", light, "#c05164"][i]);
  }
  // A stepped wooden plinth, with a brass lip below the floorboards.
  box(-4, -4, -13, 184, 184, 12, "#593957");
  box(-4, -4, -10, 184, 184, 6, "#814158");
  box(-4, -4, -7, 184, 184, 2, tone(wood, 12));
  for (let i = 1; i < 176; i += 18) {
    for (const left of [false, true]) {
      const [x, y] = project(left ? 180 : i, left ? i : 180, -6);
      r(x, y, 2, 2, "#ffbe6e");
    }
  }
  box(-3, -3, -5, 182, 182, 5, wood);
  for (let j = 0; j < 16; j++) {
    for (let x = 0; x < 176;) {
      const w = Math.min(176 - x, 30 + rand(49));
      box(x, j * 11, 0, w, 11, 0, tone(t.floor, rand(17) - 8), false);
      for (let k = 0; k < 5; k++) {
        let u = rand(w),
          v = rand(10);
        const [a, b] = project(x + u, j * 11 + v);
        let l = Math.min(w - u, rand(10));
        line(a, b, a + l, b + l / 2, tone(t.floor, rand(27) - 15));
      }
      let [a, b] = project(x, j * 11);
      line(a, b, a + w, b + w / 2, tone(t.floor, -38));
      line(a, b, a - 11, b + 5, tone(t.floor, -30));
      x += w;
    }
  }
  for (let i = 0; i < 13; i++) {
    const color = i < 5 ? "#461a3850" : "#461a3822";
    box(0, i, 0, 176, 1, 0, color, false);
    box(i, 0, 0, 1, 176, 0, color, false);
  }
  box(-4, 0, 0, 6, 178, 91, t.rim);
  box(-4, -4, 0, 182, 6, 91, t.shadow);
  face(true, 3, 0, 0, 176, 89, t.wall);
  face(false, 2, 3, 0, 174, 89, t.shadow);
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 176; i += 16)
      face(
        !!j,
        j ? 4 : i,
        j ? i : 4,
        2,
        1,
        86,
        j ? tone(t.wall, -8) : tone(t.shadow, -6),
      );
    for (let z of [0, 85]) box(0, 0, z, j ? 6 : 178, j ? 178 : 6, 6, t.rim);
  }
  for (const [x, y] of [
    [0, 0],
    [0, 172],
    [172, 0],
  ])
    box(x, y, 0, 6, 6, 92, t.rim);
  // Wainscoting and molding along both walls.
  for (const left of [true, false]) {
    face(left, 6, 6, 0, 165, 20, tone(wood, -39));
    for (let i = 8; i < 170; i += 10) {
      face(left, left ? 7 : i, left ? i : 7, 1, 2, 18, tone(wood, -64));
      face(left, left ? 8 : i, left ? i : 8, 1, 1, 18, tone(wood, -14));
    }
    for (const z of [2, 18, 81]) {
      box(3, 3, z, left ? 6 : 172, left ? 172 : 6, 3, z === 81 ? t.rim : wood);
    }
  }
  // Hand-pixelled skyline in the left wall
  ctx.save();
  if (style === 1) ctx.translate(-68, 34);
  box(5, 13, 24, 4, 85, 57, wood);
  for (let i = 0; i < 78; i++) {
    const [x, y] = project(10, 16 + i, 78);
    for (let j = 0; j < 50; j++) {
      let k = (Math.floor(j / 3) * 3) / 25,
        m = Math.min(1, Math.floor(k)),
        p = k - m;
      const color =
        "#" +
        [1, 3, 5]
          .map((n) =>
            Math.round(
              parseInt(t.sky[m].slice(n, n + 2), 16) * (1 - p) +
                parseInt(t.sky[m + 1].slice(n, n + 2), 16) * p,
            )
              .toString(16)
              .padStart(2, "0"),
          )
          .join("");
      r(x, y + j, 1, 1, (i - 27) ** 2 + (j - 26) ** 2 < 84 ? white : color);
    }
    if (i % 6 === 0) r(x, y + rand(17), 1, 1, white);
  }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 77; i += 7) {
      const h = 7 + rand(15) + j * 5;
      face(true, 11, 16 + i, 28, 7, h, j ? "#49386b" : "#9c5685");
      for (let k = 0; k < h - 3; k += 4)
        if (rand(3)) face(true, 12, 17 + i, 29 + k, 3, 2, "#ffba72");
    }
  for (const y of [15, 41, 68, 94]) box(10, y, 26, 2, 2, 54, t.shadow);
  box(10, 14, 61, 2, 83, 2, t.shadow);
  box(5, 10, 22, 10, 91, 5, tone(wood, 40));
  glow(162, 86, 53, t.glow);
  for (let i = 0; i < 4; i++)
    box(
      16,
      19 + i * 21,
      1,
      59,
      17,
      0,
      style === 2 ? "#9075aa" : "#ffc477",
      false,
    );
  ctx.restore();
  // Trailing ivy frames the window.
  function ivy(x: number, y: number, length: number) {
    for (let i = 0; i < length; i++) {
      const u = x + Math.round(Math.sin(i * 0.61) * 2);
      r(u, y + i * 3, 1, 4, "#234444");
      if (i % 3 === 2) continue;
      const offset = i % 2 === 1 ? -4 : 1;
      r(u + offset, y + i * 3, 4, 4, "#1d4146");
      r(u + offset + 1, y + i * 3 + 3, 2, 2, "#1d4146");
      r(u + offset, y + i * 3, 3, 3, i % 3 ? "#61a446" : "#409155");
      r(u + offset, y + i * 3, 2, 1, "#b1cf61");
    }
  }
  for (const [i, length] of [
    [0, 12],
    [7, 7],
    [14, 10],
    [21, 5],
    [28, 4],
  ]) {
    ivy(33 + i, 94 - Math.round(i / 2), length);
  }
  if (style !== 1) {
    const [clockX, clockY] = project(8, 120, 71);
    circle(clockX, clockY, 11, 12, ink);
    circle(clockX + 1, clockY, 10, 11, "#cc8658");
    circle(clockX + 1, clockY, 8, 10, "#fff2ba");
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      r(
        clockX + 1 + Math.cos(angle) * 7,
        clockY + Math.sin(angle) * 8,
        1,
        1,
        "#97544b",
      );
    }
    line(clockX + 1, clockY, clockX - 3, clockY - 2, ink);
    line(clockX + 1, clockY, clockX + 4, clockY - 6, ink);
    r(clockX, clockY - 1, 3, 3, "#be4740");
  }
  const sx = style === 1 ? 14 : 112,
    deskY = style === 1 ? 111 : 21;
  // Framed landscape, pegboard and illuminated code sign
  for (let i = 0; i < 2; i++) {
    const x = 19 + i * 29;
    face(false, x, 6, 44, 25, 32, ink);
    face(false, x + 2, 7, 46, 21, 28, white);
    face(false, x + 3, 8, 48, 19, 24, i ? light : "#986596");
    for (let k = 0; k < 19; k++)
      face(
        false,
        x + 3 + k,
        9,
        48,
        1,
        Math.round(9 + 5 * Math.sin(k * 0.32 + i)),
        i ? "#4a436e" : "#ed906a",
      );
    for (let col = 0; col < 19; col++) {
      const peak =
        4 + Math.round((i ? Math.cos(col * 0.39) : Math.sin(col * 0.32)) * 2);
      face(false, x + 3 + col, 9, 48, 1, peak, i ? "#28675a" : "#61405c");
    }
    face(false, x + 10, 10, 64, 5, 5, white);
    face(false, x + 11, 10, 63, 3, 7, white);
    face(false, x + 5, 10, 62, 6, 1, "#ffceb0");
    face(false, x + 14, 10, 67, 6, 1, "#ffdeb4");
  }
  face(false, 103, 6, 32, 60, 35, ink);
  face(false, 105, 7, 34, 56, 31, tone(t.wall, -20));
  for (let x = 108; x < 160; x += 5)
    for (let z = 37; z < 65; z += 5) face(false, x, 8, z, 1, 1, ink);
  for (let i = 0; i < 4; i++)
    face(
      false,
      111 + i * 11,
      9,
      44 + rand(10),
      9,
      9,
      [white, "#ff9880", "#8fdcd4", light][i],
    );
  for (let j = 0; j < 4; j++) {
    const noteX = 114 + j * 11;
    face(false, noteX, 10, 55 - (j % 2) * 4, 2, 2, ink);
  }
  // Pinboard trim.
  box(103, 6, 30, 60, 5, 2, wood);
  for (let i = 0; i < 24; i++) {
    let x = 199 + i * 7,
      y = 20 + i * 3.5 + Math.floor(9 * Math.abs(Math.sin(i * 0.27)));
    if (i)
      line(
        x - 7,
        20 + (i - 1) * 3.5 + Math.floor(9 * Math.abs(Math.sin((i - 1) * 0.27))),
        x,
        y,
        ink,
      );
    if (i % 2) {
      r(x - 1, y, 3, 4, ink);
      r(x - 1, y + 3, 3, 3, white);
      glow(x, y + 5, 10, t.glow);
    }
  }
  const [nx, ny] = project(89, 7, 59);
  glow(nx, ny, 26, t.glow);
  for (const [x, y, u, v] of [
    [-8, -11, -16, -8],
    [-16, -8, -8, 1],
    [3, -7, -3, 7],
    [8, -1, 16, 8],
    [16, 8, 8, 11],
  ])
    line(nx + x, ny + y, nx + u, ny + v, light, 3);
  if (style !== 2) {
    for (let i = 0; i < 8; i++) {
      const x = 342 + i * 3;
      ivy(x, 91 + Math.floor(i * 1.5), 4 + Math.round(2 * Math.sin(i)));
    }
  }
  // Cast shadows anchor the workstations and sofa to the parquet.
  for (const [x, y, w, d] of [
    [5, sx, 23, 57],
    [14, deskY, 36, 62],
    [style === 2 ? 77 : 107, 9, 59, 26],
    [146, 78, 24, 64],
    [122, 144, 25, 18],
  ]) {
    for (let step = 3; step >= 1; step--) {
      box(x + step * 2, y + step * 2, 0, w, d, 0, "#44213b33", false);
    }
  }
  box(56, 56, 0, 94, 85, 0, "#3a233f50", false);
  for (let i = 0; i < 30; i++)
    for (const edge of [51, 147])
      box(edge, 55 + i * 2.8, 1, 4, 1, 0, "#ffcea1", false);
  box(54, 54, 1, 93, 85, 1, t.rug);
  for (const k of [4, 7, 33, 36]) {
    for (const [x, y, w, d] of [
      [54 + k, 54 + k, 93 - k * 2, 1],
      [54 + k, 139 - k, 93 - k * 2, 1],
      [54 + k, 54 + k, 1, 85 - k * 2],
      [147 - k, 54 + k, 1, 85 - k * 2],
    ])
      box(x, y, 2, w, d, 0, k % 2 ? light : tone(t.rug, -32), false);
  }
  for (let i = 0; i < 8; i++)
    for (const y of [67, 125]) box(66 + 9 * i, y, 2, 4, 4, 0, light, false);
  for (const x of [65, 132])
    for (let j = 0; j < 5; j++) {
      box(x, 77 + j * 9, 2, 3, 3, 0, light, false);
    }
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const a = 77 + i * 13,
        b = 76 + j * 12;
      box(a, b, 2, 4, 4, 0, tone(t.rug, 20), false);
      box(a + 1, b + 1, 2, 2, 2, 0, tone(t.rug, 50), false);
    }
  }
  plant(20, 16, 1, 1.4);
  bookcase(sx);
  // Writing desk
  const dy = deskY;
  for (const y of [dy, dy + 49]) box(16, y, 0, 32, 11, 22, wood);
  box(13, dy - 2, 22, 39, 65, 5, tone(wood, 41));
  for (let i = 0; i < 3; i++) {
    face(true, 49, dy + 51, 3 + i * 6, 9, 5, tone(wood, -22));
    face(true, 50, dy + 53, 5 + i * 6, 4, 1, "#ffc982");
  }
  box(24, dy + 14, 27, 22, 31, 1, ink);
  box(23, dy + 14, 28, 3, 31, 21, ink);
  face(true, 27, dy + 16, 31, 27, 16, "#29244b");
  for (let i = 0; i < 5; i++)
    face(
      true,
      28,
      dy + 42 - rand(9) - 13,
      32 + i * 3,
      9 + rand(6),
      1,
      [light, "#63fbee", "#f892c5"][i % 3],
    );
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 9; i++)
      box(32 + j * 3, dy + 17 + i * 3, 29, 2, 2, 0, "#ada6be", false);
  box(33, dy + 51, 28, 7, 7, 8, white);
  box(34, dy + 52, 36, 5, 5, 0, ink);
  plant(25, dy + 6, 27, 0.55);
  const [lx, ly] = project(23, dy + 54, 27);
  r(lx - 5, ly - 2, 10, 3, ink);
  line(lx, ly, lx, ly - 19, ink, 2);
  line(lx, ly - 19, lx + 10, ly - 24, ink, 2);
  circle(lx + 11, ly - 23, 6, 5, "#ff8544");
  r(lx + 5, ly - 21, 13, 3, white);
  glow(lx + 11, ly - 18, editing ? 33 : 16, "#ffaf40");
  if (editing) {
    const [screenX, screenY] = project(28, dy + 28, 39);
    glow(screenX, screenY, 24, "#64f2e4");
    const [deskX, deskLightY] = project(38, dy + 39, 29);
    glow(deskX, deskLightY, 18, "#ffbd67");
  }
  if (style !== 2) {
    ctx.save();
    if (style === 1) ctx.translate(-68, 34);
    // The window lights the desktop through three panes.
    const shafts = ctx.createLinearGradient(144, 71, 180, 133);
    shafts.addColorStop(0, "#fff4ab49");
    shafts.addColorStop(1, "#ffda7100");
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = shafts;
    for (let band = 0; band < 3; band++) {
      const left = 109 + band * 26;
      const top = 79 - band * 13;
      for (let dy = 0; dy < 82; dy++) {
        const width = 15 + Math.floor(dy / 8);
        ctx.fillRect(left + Math.round(dy * 0.69), top + dy, width, 1);
      }
    }
    ctx.restore();
  }
  // testing station
  const tx = style === 2 ? 77 : 107;
  box(tx, 9, 0, 59, 24, 23, wood);
  for (let j = 0; j < 3; j++) {
    face(false, tx + 2, 34, 2 + j * 7, 54, 6, tone(wood, -12));
    face(false, tx + 24, 35, 4 + j * 7, 11, 1, light);
  }
  box(tx - 2, 7, 23, 64, 29, 4, tone(wood, 48));
  const color =
    result === "failed" ? "#ff4459" : result === "passed" ? "#52ffc3" : light;
  for (let j = 0; j < (style === 2 ? 2 : 1); j++) {
    const x = tx + 5 + j * 25;
    box(x + 11, 16, 27, 5, 6, 9, ink);
    box(x, 14, 33, 26, 5, 20, ink);
    face(false, x + 2, 20, 35, 22, 16, "#19172f");
    for (let i = 0; i < 4; i++)
      face(false, x + 5, 21, 37 + i * 3, 6 + rand(10), 1, color);
    const [a, b] = project(x + 12, 22, 42);
    glow(a, b, 18, color);
  }
  // A small tower with vents and test indicators.
  if (style !== 2) {
    box(tx + 34, 12, 27, 9, 13, 18, tone(t.shadow, 10));
    face(false, tx + 35, 26, 28, 7, 15, ink);
    for (let i = 0; i < 4; i++)
      face(false, tx + 36, 27, 31 + i * 2, 5, 1, "#6c607c");
    face(false, tx + 36, 27, 39, 2, 2, color);
  }
  box(tx + 7, 25, 27, 27, 8, 2, ink);
  for (let i = 0; i < 8; i++)
    box(tx + 8 + i * 3, 27, 29, 2, 4, 0, "#a38eaa", false);
  if (style !== 2) plant(tx + 49, 19, 27, 0.77);
  if (style === 1) {
    for (let i = 0; i < 3; i++) {
      box(47 + i * 16, 10, 0, 14, 14, 14, wood);
      plant(54 + i * 16, 17, 14, 1 + rand(5) / 10);
    }
    for (let j = 0; j < 8; j++) {
      let x = 213 + j * 17,
        y = 28 + j * 8;
      for (let k = 0; k < rand(14) + 4; k++) {
        r(x, y + 3 * k, 1, 4, "#24594e");
        r(x + (k % 2 ? -3 : 0), y + 3 * k, 4, 3, k % 2 ? "#6ac76a" : "#449452");
      }
    }
  } else if (style === 2) {
    for (let x of [142, 157]) {
      box(x, 12, 0, 14, 22, 51, "#464467");
      for (let j = 0; j < 6; j++) {
        face(false, x + 1, 35, 3 + j * 8, 12, 6, ink);
        face(false, x + 3, 36, 5 + j * 8, 6, 1, j % 2 ? light : "#ff68ac");
      }
    }
  } else plant(77, 19, 1, 1.52);
  if (style !== 1) {
    box(12, 148, 1, 22, 21, 12, wood);
    plant(23, 158, 13, 1.15);
  }
  // Lounge with piping, a throw pillow and a stack of magazines
  const couch = style === 1 ? "#df9768" : style === 2 ? "#ca559d" : "#517886";
  box(148, 78, 0, 22, 64, 11, couch);
  box(166, 78, 9, 6, 64, 18, couch);
  for (let j = 0; j < 2; j++)
    box(146, 82 + j * 28, 10, 20, 27, 5, tone(couch, 24));
  for (let y of [77, 136]) box(145, y, 9, 27, 6, 12, couch);
  for (let i = 0; i < 3; i++)
    box(151, 121 + i * 4, 15, 13, 2, 1, tone(couch, 48));
  box(154, 117, 15, 8, 14, 11, light);
  if (style === 0) {
    // A curled-up ginger cat on the couch.
    const [catX, catY] = project(156, 98, 16);
    circle(catX, catY, 13, 5, "#24334388");
    circle(catX, catY - 3, 10, 6, "#652f36");
    circle(catX, catY - 4, 9, 5, "#ee8c42");
    circle(catX + 2, catY - 5, 6, 3, "#ffc665");
    for (let i = 0; i < 3; i++) r(catX + i * 3, catY - 8 + i, 1, 3, "#bd5b37");
    for (const dx of [-12, -5]) {
      r(catX + dx, catY - 11, 3, 6, "#71363b");
      r(catX + dx + 1, catY - 10, 1, 4, "#ffaf69");
    }
    circle(catX - 7, catY - 5, 6, 4, "#71363b");
    circle(catX - 7, catY - 5, 5, 3, "#ffa550");
    r(catX - 11, catY - 6, 2, 1, ink);
    r(catX - 6, catY - 6, 2, 1, ink);
    r(catX - 10, catY - 4, 6, 2, "#fff1cb");
    r(catX - 8, catY - 5, 1, 1, "#673437");
    r(catX - 5, catY - 1, 12, 2, "#ffd088");
    r(catX - 5, catY - 1, 4, 2, white);
  }
  box(123, 144, 0, 23, 18, 12, wood);
  for (let i = 0; i < 3; i++)
    box(127 + i, 146 + i, 12 + i * 2, 12, 10, 2, [white, light, t.rug][i]);
  plant(161, 159, 1, 1.12);
  return canvas;
}

export function drawBot(
  ctx: C,
  style: number,
  x: number,
  y: number,
  phase: number,
  sitting: boolean,
  accent?: string,
  typing = 0,
) {
  const { r, circle, glow } = pen(ctx);
  const colors = [
    accent || ["#ff863e", "#64dc99", "#ad88ff"][style],
    style === 0 ? "#ffe8ae" : style === 1 ? "#e5ffcd" : "#e4e2ff",
    style === 2 ? "#ff97db" : "#5efff3",
  ];
  const [shell, cap, eye] = colors;
  circle(x, y, 17, 5, "#20173588");
  x = Math.round(x);
  y = Math.round(y - Math.abs(phase) * 3);
  if (style === 2) {
    for (const s of [-1, 1]) {
      r(x + 15 * s - 4, y - 37, 8, 18, ink);
      r(x + 15 * s - 2, y - 35, 4, 12, shell);
      r(x + 15 * s - 1, y - 23, 2, 6, eye);
    }
    circle(x, y - 28, 16, 16, ink);
    circle(x, y - 29, 14, 14, cap);
    circle(x, y - 28, 13, 11, shell);
    circle(x, y - 28, 11, 9, ink);
    circle(x - 2, y - 28, 6, 6, eye);
    circle(x - 2, y - 28, 4, 4, "#5d278c");
    r(x - 6, y - 32, 4, 4, white);
    r(x - 7, y - 14, 14, 5, ink);
    r(x - 5, y - 13, 10, 3, "#8d62fe");
    r(x - 3, y - 10, 6, 5, "#65ecff");
    r(x - 1, y - 9, 2, 6, white);
    glow(x, y - 7, 10, "#459bff");
    return;
  }
  if (sitting) {
    r(x + 8, y - 25, 12, 20, ink);
    r(x + 10, y - 23, 8, 16, "#54788a");
    r(x - 10, y - 8, 29, 6, ink);
    r(x - 8, y - 7, 25, 3, "#6fa5ad");
    r(x + 1, y - 3, 5, 5, ink);
    r(x - 7, y + 1, 22, 2, ink);
  }
  for (const s of [-1, 1]) {
    const f = y + Math.round(s * phase * 3);
    r(x + s * 7 - 5, f - 10, 10, 10, ink);
    r(x + s * 7 - 3, f - 7, 6, 4, shell);
  }
  if (sitting) y -= 4;
  function block(a: number, b: number, w: number, h: number, c: string) {
    r(x + a + 2, y + b, w - 4, h, ink);
    r(x + a, y + b + 2, w, h - 4, ink);
    r(x + a + 2, y + b + 2, w - 4, h - 4, c);
    r(x + a + 3, y + b + 2, w - 6, 2, tone(c, 35));
    r(x + a + 3, y + b + h - 5, w - 6, 3, tone(c, -41));
  }
  block(-11, -21, 22, 16, shell);
  r(x - 6, y - 16, 10, 6, ink);
  r(x - 5, y - 15, 6, 2, eye);
  for (const s of [-1, 1])
    block(s * 12 - 4, -20 + Math.round(s * phase * 3), 9, 13, cap);
  if (style === 0) {
    r(x - 1, y - 47, 3, 8, ink);
    block(-4, -53, 9, 9, shell);
    glow(x, y - 49, 7, shell);
  }
  if (style === 1)
    for (const s of [-1, 1]) {
      block(s * 10 - 4, -52, 9, 17, shell);
      r(x + s * 10 - 1, y - 49, 3, 9, cap);
    }

  block(-17, -42, 34, 26, style === 1 ? shell : cap);
  block(sitting ? -17 : -15, -38, 27, 19, ink);
  for (const s of [-1, 1]) {
    block(s * 17 - 4, -35, 8, 13, shell);
    {
      r(x - 2 + s * 6 - 2, y - 32, 4, 8, eye);
      r(x - 2 + s * 6 - 2, y - 32, 4, 2, white);
    }
  }
  for (const side of [-1, 1]) {
    r(x + side * 17 - 1, y - 32, 2, 6, "#ffe2ad");
    r(x + side * 17 - 1, y - 26, 2, 2, "#8c4d4c");
    r(x + side * 8 - 3, y - 23, 3, 1, "#ff9576");
  }
  r(x - 9, y - 40, 13, 1, "#fffade");
  if (style === 1) {
    r(x - 5, y - 25, 6, 2, white);
    r(x - 3, y - 23, 2, 2, white);
  }
  if (sitting) {
    const hand = Math.round(typing * 2);
    block(-21, -19 + hand, 11, 9, cap);
    r(x - 18, y - 17 + hand, 4, 3, white);
  }
}
export function drawAction(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  walking: boolean,
  age: number,
  kind?: string,
  status?: string,
  typing = 0,
) {
  const { r, line } = pen(ctx);
  if (walking) {
    const step = Math.floor(age * 12);
    r(x - 17 + (step % 3) * 5, y + 2, 3, 2, "#ffe3a4");
    r(x + 14 - (step % 3) * 4, y + 3, 2, 2, "#fff1c2");
  }
  if (kind === "edit" && typing !== 0) {
    const beat = Math.floor(age * 9);
    for (let i = 0; i < 3; i++) {
      r(x - 20 - i * 4, y - 24 - ((beat + i * 3) % 8), 2, 2, "#a2fff3");
    }
  }
  if (kind === "read" && !walking && age < 2.8) {
    const turn = Math.floor(age * 7) % 3;
    const pageX = x - 24,
      pageY = y - 23;
    r(pageX, pageY - 1, 24, 12, ink);
    r(pageX + 1, pageY, 10, 9, "#ffe8af");
    r(pageX + 12, pageY, 11, 9, white);
    r(pageX + 3, pageY + 3, 5, 1, "#997958");
    r(pageX + 15, pageY + turn + 2, 5, 1, "#997958");
    r(pageX + 10, pageY - turn, 2, 8, "#fff9e3");
  }
  if (kind === "test" && status && age < 1.4) {
    const badgeX = x + 24,
      badgeY = y - 33 - Math.round(age * 9);
    const pass = status === "passed";
    r(badgeX, badgeY, 15, 15, ink);
    r(badgeX + 1, badgeY + 1, 13, 13, pass ? "#318765" : "#c64354");
    if (pass) {
      line(badgeX + 4, badgeY + 7, badgeX + 6, badgeY + 9, white, 2);
      line(badgeX + 6, badgeY + 9, badgeX + 10, badgeY + 4, white, 2);
    } else {
      line(badgeX + 4, badgeY + 4, badgeX + 9, badgeY + 9, white, 2);
      line(badgeX + 9, badgeY + 4, badgeX + 4, badgeY + 9, white, 2);
    }
  }
}
