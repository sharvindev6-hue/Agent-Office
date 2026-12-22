import { useLayoutEffect, useRef } from "react";

type Surface = HTMLCanvasElement;

function brushes(canvas: Surface) {
  const context = canvas.getContext("2d")!;
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    context.fillStyle = color;
    context.fillRect(
      Math.round(x),
      Math.round(y),
      Math.round(w),
      Math.round(h),
    );
  };
  function ellipse(
    x: number,
    y: number,
    rx: number,
    ry: number,
    color: string,
  ) {
    const height = Math.round(ry);
    if (!height) return;
    for (let i = -height; i <= height; i++) {
      const half = Math.round(rx * Math.sqrt(1 - (i / height) ** 2));
      rect(x - half, y + i, half * 2 + 1, 1, color);
    }
  }
  function stroke(
    x: number,
    y: number,
    endX: number,
    endY: number,
    color: string,
    width = 1,
  ) {
    const steps = Math.ceil(Math.max(Math.abs(endX - x), Math.abs(endY - y)));
    for (let i = 0; i <= steps; i++)
      rect(
        x + ((endX - x) * i) / steps,
        y + ((endY - y) * i) / steps,
        width,
        width,
        color,
      );
  }
  return { rect, ellipse, stroke };
}

function drawLandscape(canvas: Surface, clouds: Surface, stageWidth: number) {
  const w = canvas.width,
    h = canvas.height;
  const { rect, ellipse, stroke } = brushes(canvas);
  let state = 834;
  function random(limit: number) {
    state = (state * 48271) % 2147483647;
    return Math.floor((state / 2147483647) * limit);
  }
  const sky = brushes(clouds);
  function cloud(x: number, y: number, size: number) {
    const lobes = [
      [0, 0, 16, 3],
      [12, -4, 12, 6],
      [23, -8, 13, 10],
      [32, -6, 14, 9],
      [30, -16, 10, 9],
      [39, -10, 11, 10],
      [49, -8, 12, 7],
      [56, -3, 12, 5],
      [68, 0, 14, 3],
    ];
    for (const [offset, color] of [
      [4, "#a1d9ec"],
      [2, "#d0edf1"],
      [0, "#fff7e4"],
    ] as const) {
      for (const [dx, dy, a, b] of lobes) {
        sky.ellipse(
          x + size * dx,
          y + size * (dy + offset),
          a * size,
          b * size,
          color,
        );
      }
      sky.rect(
        x - 10 * size,
        y,
        76 * size,
        Math.ceil(size * (offset + 2)),
        color,
      );
    }
    for (let i = 0; i < 24; i++) {
      const dx = random(89) - 14;
      sky.rect(
        x + dx * size,
        y + (random(7) + 1) * size,
        (3 + random(12)) * size,
        1,
        i % 3 ? "#c4e9f4" : "#fff8e6",
      );
    }
  }
  const scale = Math.min(h / 265, stageWidth / 335);
  cloud(-28, h * 0.24, 1.5 * scale);
  cloud(stageWidth * 0.24, h * 0.14, 0.73 * scale);
  cloud(stageWidth * 0.69, h * 0.26, 1.55 * scale);
  cloud(stageWidth * 0.8, h * 0.095, 0.8 * scale);
  cloud(stageWidth * 0.9, h * 0.32, 1.3 * scale);
  cloud(-16, h * 0.42, 1.1 * scale);
  cloud(stageWidth * 0.39, h * 0.35, 1.35 * scale);
  cloud(stageWidth * 0.13, h * 0.47, 1.35 * scale);
  for (let i = 0; i < 48; i++) {
    const x = random(w),
      y = random(h * 0.44);
    sky.rect(x, y, random(15) + 3, 1, "#fffef560");
    sky.rect(x + 4, y - 1, 4, 1, "#fffef548");
  }
  // Each ridge uses smaller steps in the distance.
  function ridge(
    base: number,
    amplitude: number,
    frequency: number,
    phase: number,
    top: string,
    shade: string,
  ) {
    for (let x = 0; x < w; x++) {
      const t = (x / stageWidth) * frequency + phase;
      const curve =
        Math.sin(t) * 0.47 +
        Math.sin(t * 2.16) * 0.29 +
        Math.sin(t * 5 + 0.6) * 0.14 +
        Math.sin(t * 9.5) * 0.052;
      const y = Math.round((base + amplitude * curve) * h) + random(2);
      rect(x, y, 1, h - y, top);
      rect(x, y + 3 + Math.sin(t * 6) * 3 + random(4), 1, h - y, shade);
    }
  }
  ridge(0.485, 0.115, 11, 3.4, "#a3cdda", "#99c3d5");
  ridge(0.536, 0.097, 14, 3.5, "#91c8c3", "#76b4ba");
  ridge(0.596, 0.09, 10, 4, "#8ec2a0", "#61a9a1");
  const distant = ["#8bb2b9", "#90b7c5", "#8fbbc0", "#9eBDC0"];
  for (let x = -4; x < w; x += 4 + random(7)) {
    const y = h * 0.654 + Math.sin(x / 16) * 6 - random(23);
    const width = 6 + random(8);
    rect(x, y, width, 50, distant[random(4)]);
    rect(x, y - 2, width, 2, "#779eb3");
    for (let floor = 4; floor < 22; floor += 6) {
      for (let j = 1; j < width - 2; j += 4)
        rect(x + j, y + floor, 2, 3, random(3) ? "#739caf" : "#c8d6c2");
    }
  }

  function house(
    x: number,
    y: number,
    width: number,
    height: number,
    roofHeight: number,
    blue = false,
  ) {
    const roof = blue
      ? ["#426589", "#5483a0", "#6f9bb1"]
      : ["#af6763", "#d67655", "#ffad70"];
    const body = ["#f8d998", "#f2cb98", "#ffe8af", "#e2b089"][random(4)];
    const shadow = "#ad7361";
    rect(x, y, width, height, body);
    rect(x, y, width * 0.32, height, shadow);
    rect(x, y, width, 3, "#865b62");
    for (let j = 6; j < height - 3; j += 9) {
      for (let u = width * 0.34 + 2; u < width - 4; u += 6) {
        rect(x + u, y + j, 3, 5, "#57647b");
        rect(x + u, y + j, 2, 2, "#8cb6c0");
        rect(x + u - 1, y + j + 5, 5, 1, "#d79462");
      }
    }
    const chimney = x + width * 0.67;
    rect(chimney, y - roofHeight - 4, 4, 9, "#a87867");
    rect(chimney - 1, y - roofHeight - 5, 6, 2, "#75556a");
    for (let row = 0; row < roofHeight; row++) {
      const inset = Math.round((roofHeight - row) * 0.74);
      rect(
        x + inset - 2,
        y - roofHeight + row,
        width + 4 - inset * 2,
        1,
        roof[row % 3 === 0 ? 0 : 1],
      );
      rect(x - 2 + inset, y - roofHeight + row, 4 + row * 0.8, 1, roof[0]);
      if (row % 3 === 1)
        rect(
          x + inset + 5,
          y - roofHeight + row,
          width - inset * 2 - 7,
          1,
          roof[2],
        );
    }
    rect(x - 2, y, width + 4, 2, "#785067");
    rect(x + 3, y - 1, width - 3, 1, roof[2]);
  }
  for (let x = -8; x < w; x += 14 + random(12)) {
    house(
      x,
      h * 0.706 + random(17),
      23 + random(13),
      42,
      7 + random(4),
      random(4) === 1,
    );
  }
  function tower(x: number, y: number) {
    rect(x - 9, y, 19, 76, "#98716b");
    rect(x - 3, y, 13, 76, "#ffe0a8");
    rect(x - 10, y + 19, 21, 3, "#895d67");
    rect(x - 8, y + 19, 19, 1, "#f2b77d");
    for (let i = 0; i < 3; i++) rect(x - 1 + i * 4, y + 24, 2, 11, "#6c6773");
    ellipse(x + 3, y + 10, 6, 6, "#8d5c55");
    ellipse(x + 3, y + 10, 5, 5, "#fff4d1");
    stroke(x + 3, y + 10, x + 3, y + 6, "#66536c");
    stroke(x + 3, y + 10, x + 6, y + 11, "#66536c");
    rect(x, y - 42, 1, 15, "#64566c");
    rect(x - 1, y - 43, 3, 2, "#ffc564");
    for (let i = 0; i < 29; i++) {
      const half = Math.round((i * i) / 83) + 1;
      rect(x - half, y - 28 + i, half * 2 + 1, 1, "#395c73");
      rect(x, y - 28 + i, half, 1, "#59869a");
      rect(x + half - 1, y - 28 + i, 1, 1, "#f7cca3");
    }
    rect(x - 12, y, 25, 2, "#5d4d5b");
  }
  tower(stageWidth * 0.066, h * 0.58);
  // Windmill on the far ridge.
  const millX = Math.round(stageWidth * 0.935),
    millY = Math.round(h * 0.62);
  for (let row = 0; row < 52; row++) {
    const width = 7 + Math.floor(row / 10);
    rect(millX - width, millY + row, width * 2, 1, "#b57b65");
    rect(millX - 3, millY + row, width + 3, 1, "#ffdfaf");
  }
  ellipse(millX, millY, 9, 6, "#a1544f");
  rect(millX - 10, millY, 20, 2, "#704659");
  for (let floor = 14; floor < 43; floor += 13)
    rect(millX, millY + floor, 3, 6, "#5d6978");
  function leaves(x: number, y: number, size: number, palette: string[]) {
    const [dark, mid, lit, bright] = palette;
    ellipse(x, y, size, size * 0.76, dark);
    for (let i = 0; i < 35; i++) {
      const dx = random(size * 2) - size;
      const dy = -Math.sqrt(size * size - dx * dx) * 0.66 + random(size * 0.74);
      const radius = 2 + random(size * 0.36);
      ellipse(x + dx, y + dy, radius, radius * 0.78, mid);
      ellipse(x + dx + 1, y + dy - 1, radius * 0.84, radius * 0.6, lit);
      if (i % 2 === 0) rect(x + dx, y + dy - 2, 2 + random(3), 2, bright);
    }
  }
  const farLeaves = ["#367b79", "#4e9681", "#74ac75", "#aecf76"];
  const nearLeaves = ["#205159", "#33755e", "#60a055", "#b7cf53"];
  const flowers = ["#fffbc2", "#ffb685", "#ff7760", "#ffe04f"];
  for (let x = 0; x < w; x += 9 + random(10))
    leaves(x, h * 0.785 + random(13), 10 + random(8), farLeaves);
  rect(0, h * 0.81, w, h * 0.19, "#98bd5b");
  for (let i = 0; i < w * 2; i++) {
    rect(
      random(w),
      h * 0.81 + random(h * 0.2),
      random(9) + 1,
      1,
      ["#74aa50", "#bad463", "#d6da74"][random(3)],
    );
  }
  for (let i = 0; i < 3; i++) {
    rect(0, h * 0.876 - i * 7, w, 4, "#825c51");
    rect(0, h * 0.876 - i * 7, w, 2, "#d89a68");
    rect(0, h * 0.876 - i * 7, w, 1, "#ffe09d");
  }
  for (let x = 2; x < w; x += 25) {
    rect(x, h * 0.876 - 19, 6, 25, "#714f47");
    rect(x + 1, h * 0.876 - 20, 4, 23, "#e8ad70");
    rect(x + 1, h * 0.876 - 20, 5, 2, "#ffe5a7");
    rect(x, h * 0.876 - 18, 2, 22, "#ae7158");
  }
  for (let x = 0; x < w; x += 12)
    leaves(x, h * 0.94 + random(7), 13 + random(7), nearLeaves);
  for (let i = 0; i < 2; i++) {
    const x = i ? stageWidth - 5 : 5;
    for (let j = 0; j < 7; j++)
      leaves(
        x + (i ? -j : j) * 5,
        h * 0.805 + j * 6,
        15 + random(8),
        nearLeaves,
      );
  }
  rect(0, h * 0.978, w, h * 0.022, "#235552");
  for (let i = 0; i < w; i++) {
    const x = random(w),
      y = Math.round(h * 0.91) + random(h * 0.09);
    rect(x, y, 1, 3, random(2) ? "#6eaa43" : "#4d9144");
    if (i % 5 === 0) {
      const color = flowers[random(4)];
      rect(x - 1, y, 3, 1, color);
      rect(x, y - 1, 1, 3, color);
      rect(x, y, 1, 1, "#e89446");
    }
  }
}

function drawBreeze(canvas: Surface, stageWidth: number, time: number) {
  const { rect, ellipse, stroke } = brushes(canvas);
  const h = canvas.height;
  const millX = Math.round(stageWidth * 0.935),
    millY = Math.round(h * 0.62);
  for (let blade = 0; blade < 4; blade++) {
    const angle = (blade * Math.PI) / 2 + 0.56 + (time * Math.PI) / 16;
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    for (let j = 0; j < 6; j++) {
      const color = j === 0 || j === 5 ? "#8a6558" : "#fff6d5";
      stroke(
        millX + dx * (j === 0 ? 0 : 7) - dy * j,
        millY + 3 + dy * (j === 0 ? 0 : 7) + dx * j,
        millX + dx * 25 - dy * j,
        millY + 3 + dy * 25 + dx * j,
        color,
      );
    }
  }
  ellipse(millX, millY + 3, 3, 3, "#754455");
  rect(millX, millY + 2, 2, 2, "#ffc47b");

  const pole = Math.round(stageWidth * 0.066),
    top = Math.round(h * 0.58) - 41;
  for (let x = 1; x <= 14; x++) {
    const wave = Math.sin(x * 0.56 - time * 3.1);
    const y = top + Math.round(wave * x * 0.14);
    const height = x > 10 ? 6 - Math.min(x - 10, 3) : 6;
    rect(pole + x, y, 1, height, wave < -0.35 ? "#d95043" : "#ff7351");
    rect(pole + x, y, 1, 1, "#ffb668");
    rect(pole + x, y + height, 1, 1, "#ab4751");
    if (x < 7) rect(pole + x, y + 2, 1, 1, "#fff0af");
  }

  // The flock crosses the sky in a loose V, with short glides between wingbeats.
  for (const [offset, altitude, speed, size] of [
    [0.82, 0.155, 26, 2],
    [0.23, 0.29, 39, 1],
  ]) {
    const span = stageWidth + 80;
    const lead = span - 40 - (((time / speed + 1 - offset) * span) % span);
    for (let i = 0; i < 5; i++) {
      const rank = Math.ceil(i / 2);
      const x = lead + rank * size * 7;
      const y =
        h * altitude +
        Math.sin(time * 0.67 + i * 0.3) * 4 +
        rank * (i % 2 ? 1 : -1) * size * 4;
      const phase = time * 2.6 + i * 1.7;
      const flap =
        Math.sin(phase) > 0.45 ? 0 : Math.round(Math.sin(phase * 3) * size);
      for (const side of [-1, 1]) {
        rect(x + side * size, y - 1 + flap, size, 1, "#3e617c");
        rect(x + side * size * 2, y - 1 + flap * 1.5, size, 1, "#3e617c");
      }
      rect(x, y, size, 1, "#354f69");
    }
  }

  // Short shoots bend together as gusts pass along the hedge.
  for (let i = 0; i < canvas.width; i += 6) {
    const edge = Math.min(i, Math.abs(stageWidth - i));
    const y = edge < 26 ? h * 0.81 + edge * 0.94 : h * 0.912;
    const base = y + Math.sin(i * 12) * 3;
    const sway =
      Math.sin(time * 1.9 - i * 0.08) + 0.65 * Math.sin(time * 3.4 + i * 0.32);
    const tip = i + sway * 1.5;
    stroke(i, base + 4, tip, base - 2, "#387353");
    ellipse(tip, base - 2, 3, 2, "#57984e");
    rect(tip, base - 4, 3, 1, "#b3d965");
    rect(tip - 3, base - 2, 3, 1, "#94c352");
    if (i % 24 === 0) {
      rect(tip, base - 6, 1, 4, "#518549");
      rect(tip - 1, base - 6, 3, 1, "#ff9972");
      rect(tip, base - 7, 1, 3, "#ffe39a");
    }
  }
}

function drawBalloon(canvas: Surface) {
  const { rect, ellipse, stroke } = brushes(canvas);
  const outline = "#894854";
  stroke(10, 24, 15, 35, outline);
  stroke(24, 24, 19, 35, outline);
  rect(14, 34, 7, 5, "#674952");
  rect(15, 35, 5, 3, "#bb7551");
  rect(14, 34, 7, 1, "#ffda85");
  for (const [radius, fill] of [
    [14, outline],
    [13, "#ef724e"],
    [10, "#fff0bf"],
    [6, "#ee614c"],
  ] as const) {
    ellipse(17, 15, radius, 14, fill);
    for (let i = 0; i <= 12; i++) {
      const half = Math.round(radius * (1 - i / 16));
      rect(17 - half, 16 + i, half * 2 + 1, 1, fill);
    }
  }
  rect(14, 28, 7, 3, outline);
  rect(15, 28, 5, 2, "#f9ae61");
  rect(7, 8, 4, 2, "#fff7dc");
  rect(9, 6, 5, 2, "#fff7dc");
  rect(6, 13, 21, 1, "#ffd689");
  rect(11, 19, 2, 2, "#ffd689");
  rect(21, 19, 2, 2, "#ffd689");
}

export function Rooftop() {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const { rect, stroke, ellipse } = brushes(ref.current!);
    const outline = "#382e44";
    // Copper roof with staggered rows of blue ceramic tiles.
    for (let row = 0; row < 19; row++) {
      const x = 20 - row;
      rect(x, 22 + row, 384 - x * 2, 1, outline);
      rect(
        x + 3,
        22 + row,
        378 - x * 2,
        1,
        ["#8abdb4", "#5a928e", "#508481", "#3f6771", "#315367"][row % 5],
      );
      for (
        let col = x + 6 + (Math.floor(row / 5) % 2) * 6;
        col < 380 - x;
        col += 12
      )
        rect(col, 22 + row, 1, 1, "#325665");
    }
    rect(18, 20, 348, 3, outline);
    rect(19, 20, 346, 1, "#8ac1b6");
    rect(0, 41, 384, 4, outline);
    rect(2, 41, 380, 2, "#d68051");
    rect(4, 41, 376, 1, "#ffb76c");
    for (const x of [52, 128, 207, 287]) {
      rect(x, 18, 33, 19, outline);
      rect(x + 2, 19, 29, 16, "#be765c");
      rect(x + 4, 21, 25, 12, "#754153");
      for (let j = 0; j < 3; j++) {
        rect(x + 5 + j * 8, 22, 7, 10, "#ffb866");
        rect(x + 5 + j * 8, 22, 7, 4, "#ffecaa");
      }
      rect(x - 1, 34, 35, 2, "#ffc787");
      for (let j = 0; j < 8; j++) {
        rect(x + 5 - j, 12 + j, 23 + 2 * j, 1, outline);
        if (j > 0)
          rect(
            x + 7 - j,
            12 + j,
            19 + 2 * j,
            1,
            j % 3 === 1 ? "#92bbb0" : "#4a7e81",
          );
      }
    }
    const x = 338;
    for (let y = 0; y < 2; y++) rect(x - 8 + y * 16, 15, 2, 8, outline);
    rect(x - 10, 6, 22, 12, outline);
    rect(x - 9, 6, 20, 11, "#b36b51");
    for (let j = 0; j < 5; j++) rect(x - 8 + j * 4, 6, 2, 10, "#e49b62");
    rect(x - 10, 13, 22, 2, outline);
    for (let j = 0; j < 6; j++) rect(x - 2 * j, 1 + j, j * 4 + 2, 1, "#473e59");
    rect(105, 1, 1, 20, outline);
    rect(95, 4, 21, 1, outline);
    rect(99, 8, 13, 1, outline);
    for (const x of [18, 25, 31, 173, 182, 245, 253, 362, 369]) {
      const y = 37 + (x % 4);
      ellipse(x, y, 7, 5, "#205e55");
      ellipse(x, y - 2, 6, 3, "#559848");
      rect(x - 3, y - 5, 4, 2, "#9dc44c");
      rect(x + 2, y - 3, 2, 2, "#ffdb61");
      rect(x - 2, y - 1, 2, 2, "#ff8c70");
    }
  }, []);
  return (
    <canvas
      width={384}
      height={45}
      className="roofTiles"
      aria-hidden="true"
      ref={ref}
    />
  );
}

export function Neighborhood() {
  const landscape = useRef<HTMLCanvasElement>(null);
  const clouds = useRef<HTMLCanvasElement>(null);
  const balloon = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = landscape.current!,
      sky = clouds.current!;
    const stage = canvas.parentElement!.querySelector("section")!;
    drawBalloon(balloon.current!);
    const still = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let stageWidth = 0,
      frame = 0,
      last = 0;
    function paint(now: number) {
      if (stageWidth && (motion.matches || now - last >= 65)) {
        last = now;
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(still, 0, 0);
        drawBreeze(canvas, stageWidth, motion.matches ? 0 : now / 1000);
      }
      if (!motion.matches) frame = requestAnimationFrame(paint);
    }
    function restart() {
      cancelAnimationFrame(frame);
      last = -100;
      paint(performance.now());
    }
    motion.addEventListener("change", restart);
    const resize = new ResizeObserver(() => {
      const scale = Math.max(2, Math.round(stage.clientHeight / 300));
      canvas.width = sky.width = Math.round(canvas.clientWidth / scale);
      canvas.height = sky.height = Math.round(canvas.clientHeight / scale);
      still.width = canvas.width;
      still.height = canvas.height;
      stageWidth = stage.clientWidth / scale;
      drawLandscape(still, sky, stageWidth);
      restart();
    });
    resize.observe(canvas);
    resize.observe(stage);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", restart);
    };
  }, []);
  return (
    <>
      <canvas
        ref={clouds}
        className="neighborhood cloudLayer"
        aria-hidden="true"
      />
      <canvas ref={landscape} className="neighborhood" aria-hidden="true" />
      <div className="skyDetails" aria-hidden="true">
        <canvas ref={balloon} width={35} height={40} className="balloon" />
      </div>
    </>
  );
}
