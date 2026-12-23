// Canvas 2D renderer, for machines without WebGL. Same input as render-gl.js, same picture; the
// glass is the light grid stretched with smoothing, which is a blur for free.
import { makeCanvas } from './glyphs.js';

export function create2DRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const light = makeCanvas(1, 1);
  const lctx = light.getContext('2d');
  const ink = makeCanvas(1, 1);
  const ictx = ink.getContext('2d');
  let img = null;

  return {
    kind: '2d',
    draw(f, glass) {
      if (canvas.width !== f.w || canvas.height !== f.h) {
        canvas.width = ink.width = f.w;
        canvas.height = ink.height = f.h;
      }
      if (ink.width !== f.w || ink.height !== f.h) {
        ink.width = f.w;
        ink.height = f.h;
      }
      if (light.width !== f.fc || light.height !== f.fr || !img) {
        light.width = f.fc;
        light.height = f.fr;
        img = lctx.createImageData(f.fc, f.fr);
      }
      ictx.globalCompositeOperation = 'source-over';
      ictx.clearRect(0, 0, f.w, f.h);
      const { meta } = f;
      const T = f.coarse.height;
      const Tf = f.fine.height;
      for (let j = 0, o = 0; j < f.fr; j++)
        for (let i = 0; i < f.fc; i++, o += 4) {
          const ch = meta[o];
          if (!ch) continue;
          if (meta[o + 2]) {
            if (i & 1 || j & 1) continue;
            ictx.drawImage(f.coarse, ch * T, 0, T, T, i * f.fd, j * f.fd, f.cd, f.cd);
          } else ictx.drawImage(f.fine, ch * Tf, 0, Tf, Tf, i * f.fd, j * f.fd, f.fd, f.fd);
        }
      // opaque copy of the light, laid over the characters
      const src = f.light;
      for (let o = 0; o < src.length; o += 4) {
        img.data[o] = src[o];
        img.data[o + 1] = src[o + 1];
        img.data[o + 2] = src[o + 2];
        img.data[o + 3] = src[o + 3] ? 255 : 0;
      }
      lctx.putImageData(img, 0, 0);
      ictx.globalCompositeOperation = 'source-in';
      ictx.imageSmoothingEnabled = false;
      ictx.drawImage(light, 0, 0, f.fc, f.fr, 0, 0, f.fc * f.fd, f.fr * f.fd);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, f.w, f.h);
      ctx.drawImage(ink, 0, 0);
      if (!glass) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      for (const p of glass.panes) {
        const d = glass.dpr;
        const w = (p.x1 - p.x0) * d;
        const h = (p.y1 - p.y0) * d;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(p.x0 * d, p.y0 * d, w, h, Math.min(glass.radius * d, w / 2, h / 2));
        ctx.clip();
        ctx.globalAlpha = p.on;
        ctx.fillStyle = 'rgba(6,6,8,.9)';
        ctx.fillRect(p.x0 * d, p.y0 * d, w, h);
        ctx.globalAlpha = 0.3 * p.on * (1.2 - glass.tint);
        ctx.drawImage(light, 0, 0, f.fc, f.fr, 0, 0, f.fc * f.fd, f.fr * f.fd);
        ctx.restore();
      }
    },
  };
}
