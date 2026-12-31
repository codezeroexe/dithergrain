import { LOOKS } from '../looks.js';
import { rgb } from '../math.js';
import { MID, outline } from '../tide-mark.js';

// ---- Ripple: the Nihilum mark and its outline repeated round it, in characters ------------------
export default function (F) {
  const line = outline();
  return {
    noFill: true,
    gain: 1.1,
    step(dt, t) {
      const { opt, W, H, ent } = F;
      const { knob, palettes } = LOOKS.ripple;
      const [lines, ground, mark] = opt.own ? opt.own.split(',').map(rgb) : palettes[opt.palette] || palettes.Ink;
      // the ground stays black here, so on Red the lines are red
      const css = (c) => `rgb(${c.map((v) => v * 255).join(' ')})`;
      const color = css(!opt.own && ground[0] > 0.25 ? ground : lines);
      const s = (Math.max(W, H) / 420) * (0.4 + (opt.knob ?? knob.def) * 2.4);
      const gap = Math.max(14 * 2 ** (1 - 2 * opt.density), (F.c * 1.6) / s);
      const x = F.paint();
      x.save();
      x.translate(F.focusX() * W, H / 2);
      x.scale(s, s);
      x.translate(-MID, -MID);
      x.lineJoin = 'round';
      x.beginPath();
      for (let i = 0; i < line.length; i += 2) x.lineTo(line[i], line[i + 1]);
      x.closePath();
      // from the farthest line in: each is a wide stroke with a narrower one cut out of it
      const far = (Math.hypot(W, H) / s) * Math.min(1, ent * 1.05);
      const from = (((t * 0.25) % 1) + 0.5) * gap;
      x.strokeStyle = x.fillStyle = color;
      for (let d = from + Math.floor(far / gap) * gap; d > -gap / 2; d -= gap) {
        for (const [r, how] of [
          [d + gap / 4, 'source-over'],
          [d - gap / 4, 'destination-out'],
        ]) {
          if (r <= 0) continue;
          x.globalCompositeOperation = how;
          x.lineWidth = r * 2;
          x.stroke();
        }
      }
      x.globalCompositeOperation = 'destination-out';
      x.fill();
      x.globalCompositeOperation = 'source-over';
      x.fillStyle = css(mark[0] + mark[1] + mark[2] < 0.3 ? ground : mark);
      x.globalAlpha = Math.min(1, ent * 4);
      x.fill();
      x.restore();
    },
  };
}
