import { useEffect, useRef, useState } from 'react';
import { Check, Sparkles, X, Zap } from 'lucide-react';
import {
  drawCustomShip,
  getPaintOption,
  HULL_OPTIONS,
  PAINT_OPTIONS,
  ShipCustomization,
  TRAIL_OPTIONS,
} from '../game/customization';

interface ShipCustomizerModalProps {
  value: ShipCustomization;
  onChange: (next: ShipCustomization) => void;
  onClose: () => void;
}

export function ShipCustomizerModal({ value, onChange, onClose }: ShipCustomizerModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewBoost, setPreviewBoost] = useState(false);
  const valueRef = useRef(value);
  const boostRef = useRef(previewBoost);
  valueRef.current = value;
  boostRef.current = previewBoost;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const stars = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.2,
      sp: 0.08 + Math.random() * 0.25,
    }));

    const start = performance.now();
    const render = (now: number) => {
      const t = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.fillStyle = '#060c1a';
      ctx.fillRect(0, 0, w, h);

      const cur = valueRef.current;
      const boost = boostRef.current;
      const paint = getPaintOption(cur.paint);

      // Drifting subtle stars
      for (const s of stars) {
        const sx = (((s.x - t * s.sp * (boost ? 1.8 : 0.7)) % 1) + 1) % 1;
        const px = sx * w;
        const py = s.y * h;
        ctx.fillStyle = 'rgba(216, 232, 250, 0.55)';
        if (boost) {
          ctx.strokeStyle = 'rgba(200, 224, 250, 0.45)';
          ctx.lineWidth = s.r;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - 14 * s.sp * 4, py);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const cx = w * 0.54;
      const cy = h * 0.5 + Math.sin(t * 2.2) * 5;

      // Preview custom engine trail behind ship
      ctx.save();
      const tailLen = boost ? 165 : 120;
      if (cur.trail === 'ribbon') {
        const grad = ctx.createLinearGradient(cx - 22, cy, cx - 22 - tailLen, cy);
        grad.addColorStop(0, paint.exhaustColor);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = boost ? 8 : 5.5;
        ctx.beginPath();
        ctx.moveTo(cx - 22, cy);
        ctx.lineTo(cx - 22 - tailLen, cy);
        ctx.stroke();
      } else if (cur.trail === 'stardust') {
        for (let i = 0; i < 20; i++) {
          const p = (i / 20 + t * (boost ? 1.2 : 0.65)) % 1;
          const dx = cx - 24 - p * tailLen;
          const dy = cy + Math.sin(i * 2.3 + t * 5) * p * 14;
          ctx.fillStyle = paint.exhaustColor;
          ctx.globalAlpha = (1 - p) * 0.72;
          ctx.beginPath();
          ctx.arc(dx, dy, 1.5 + (1 - p) * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        for (let i = 0; i < 6; i++) {
          const p = (i / 6 + t * (boost ? 1.3 : 0.75)) % 1;
          const dx = cx - 24 - p * tailLen;
          ctx.strokeStyle = paint.exhaustColor;
          ctx.globalAlpha = (1 - p) * 0.6;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(dx, cy, 3 + p * 4, 6 + p * 13, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Draw custom ship enlarged 2.15x for crisp aerospace detail inspection
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(2.15, 2.15);
      drawCustomShip(ctx, cur, boost ? 3 : 1, t, boost, false, 1);
      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="center-overlay" onClick={onClose}>
      <div className="overlay-card customizer-card" onClick={(e) => e.stopPropagation()}>
        <div className="lb-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Sparkles size={19} color="#e8c27a" />
            <h2 className="lb-title">星舰外观机库</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className={`hud-icon-btn ${previewBoost ? 'active' : ''}`}
              onClick={() => setPreviewBoost((v) => !v)}
            >
              <Zap size={13} />
              <span>{previewBoost ? '冲刺预览中' : '预览冲刺'}</span>
            </button>
            <button type="button" className="hud-icon-btn" onClick={onClose} aria-label="关闭机库">
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="hangar-preview-box">
          <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
        </div>

        <div className="custom-section">
          <div className="custom-label">船体构型</div>
          <div className="custom-grid-2">
            {HULL_OPTIONS.map((h) => {
              const active = value.hull === h.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  className={`custom-choice ${active ? 'active' : ''}`}
                  onClick={() => onChange({ ...value, hull: h.id })}
                >
                  <div className="custom-choice-top">
                    <span>{h.name}</span>
                    {active && <Check size={14} color="#e8c27a" />}
                  </div>
                  <div className="custom-choice-desc">{h.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="custom-section">
          <div className="custom-label">低眩光涂装</div>
          <div className="paint-row">
            {PAINT_OPTIONS.map((p) => {
              const active = value.paint === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`paint-chip ${active ? 'active' : ''}`}
                  onClick={() => onChange({ ...value, paint: p.id })}
                >
                  <span
                    className="paint-swatch"
                    style={{
                      background: `linear-gradient(135deg, ${p.hullHighlight} 0%, ${p.hullMain} 55%, ${p.exhaustColor} 100%)`,
                    }}
                  />
                  <span>{p.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="custom-section" style={{ marginBottom: 16 }}>
          <div className="custom-label">引擎尾焰</div>
          <div className="custom-grid-3">
            {TRAIL_OPTIONS.map((tr) => {
              const active = value.trail === tr.id;
              return (
                <button
                  key={tr.id}
                  type="button"
                  className={`custom-choice ${active ? 'active' : ''}`}
                  onClick={() => onChange({ ...value, trail: tr.id })}
                >
                  <div className="custom-choice-top">
                    <span>{tr.name}</span>
                    {active && <Check size={14} color="#72e4ff" />}
                  </div>
                  <div className="custom-choice-desc">{tr.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        <button type="button" className="btn-launch" onClick={onClose}>
          确认装扮并返回
        </button>
      </div>
    </div>
  );
}
