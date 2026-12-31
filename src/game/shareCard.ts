import { drawCustomShip, loadShipCustomization, ShipCustomization } from './customization';
import { LeaderboardEntry } from './leaderboard';
import { DifficultyMode } from './types';

export const LIVE_GAME_URL = 'https://badwritten-cn.github.io/far-centaurus/';

export function getModeLabel(mode: DifficultyMode): string {
  if (mode === 'hardcore') return '极限深空 ×1.5';
  if (mode === 'endless') return '无尽星海';
  return '标准航程';
}

export interface ShareHighlight {
  nickname: string;
  mode: DifficultyMode;
  rank: number | null;
  score: number;
  arrived: boolean;
  arrivalYear: number;
  lightYears: number;
  endlessLoop: number;
  eraLevel: number;
  maxCombo: number;
  chips: string[];
}

export function buildShareText(highlight: ShareHighlight | null, mode: DifficultyMode, topEntries: LeaderboardEntry[]): string {
  const modeLabel = getModeLabel(mode);
  if (highlight) {
    const rankStr = highlight.rank ? `冲上全服第 #${highlight.rank} 名` : `创下新纪录`;
    const progressStr =
      highlight.mode === 'endless'
        ? `银河环 #${highlight.endlessLoop}（${highlight.lightYears}光年）`
        : highlight.arrived
          ? `公元 ${highlight.arrivalYear} 年抵达半人马座`
          : `飞行 ${highlight.lightYears} 光年`;
    const chipLine = highlight.chips.length > 0 ? `\n🛸 构筑流派：${highlight.chips.slice(0, 4).join(' · ')}` : '';
    return `🚀 我在《银光超车：飞向半人马座》【${modeLabel}】${rankStr}！\n⭐ 得分：${highlight.score.toLocaleString()} 分 ｜ ${progressStr} ｜ ${highlight.maxCombo} 连击${chipLine}\n「技术可以通缩，生命无法通缩」\n来挑战我的星际纪录：${LIVE_GAME_URL}`;
  }

  const top1 = topEntries[0];
  if (top1) {
    return `🚀 《银光超车：飞向半人马座》【${modeLabel}】全服榜首「${top1.nickname}」已刷出 ${top1.score.toLocaleString()} 分！\n敢来擦着黑洞弹弓、按大睡银光超车冲榜吗？\n在线开飞：${LIVE_GAME_URL}`;
  }
  return `🚀 推荐一款超带感的星际穿越小游戏《银光超车：飞向半人马座》！黑洞引力弹弓 + 大睡跨代超车过去的自己，在线直接玩：${LIVE_GAME_URL}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function generateSharePosterDataUrl(params: {
  mode: DifficultyMode;
  highlight: ShareHighlight | null;
  topEntries: LeaderboardEntry[];
  shipCustom?: ShipCustomization;
}): string {
  const { mode, highlight, topEntries } = params;
  const custom = params.shipCustom ?? loadShipCustomization();

  const W = 750;
  const H = 1040;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Deep cosmic sky gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#050a16');
  bg.addColorStop(0.5, '#0b162c');
  bg.addColorStop(1, '#060c1a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Ambient Alpha Centauri glow top-right
  const glow = ctx.createRadialGradient(W * 0.8, 170, 20, W * 0.8, 170, 340);
  glow.addColorStop(0, 'rgba(232, 194, 122, 0.24)');
  glow.addColorStop(0.5, 'rgba(114, 228, 255, 0.08)');
  glow.addColorStop(1, 'rgba(5, 10, 22, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Deterministic subtle starfield
  for (let i = 0; i < 110; i++) {
    const sx = ((i * 197 + 43) % W);
    const sy = ((i * 313 + 89) % H);
    const r = (i % 3 === 0 ? 1.6 : 0.9);
    ctx.fillStyle = i % 5 === 0 ? 'rgba(232,194,122,0.55)' : 'rgba(216,232,250,0.42)';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer celestial frame
  ctx.strokeStyle = 'rgba(232, 194, 122, 0.34)';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, W - 52, H - 52);

  // Header
  ctx.fillStyle = '#e8c27a';
  ctx.font = '600 22px "PingFang SC", system-ui, sans-serif';
  ctx.fillText(`全服星际排行榜 · ${getModeLabel(mode)}`, 56, 86);

  ctx.fillStyle = '#f2f6fd';
  ctx.font = '900 44px "Songti SC", Georgia, serif';
  ctx.fillText('银光超车：飞向半人马座', 56, 146);

  // Golden trajectory arc + Player's custom ship centerpiece!
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 194, 122, 0.34)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(68, 252);
  ctx.quadraticCurveTo(375, 182, 682, 232);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.translate(390, 224);
  ctx.scale(2.15, 2.15);
  drawCustomShip(ctx, custom, (highlight?.eraLevel ?? 3) - 1, 1.2, true, false, 1);
  ctx.restore();

  // Highlight Card (Player's score or Top #1)
  const featured: ShareHighlight | null =
    highlight ||
    (topEntries[0]
      ? {
          nickname: topEntries[0].nickname,
          mode: topEntries[0].mode,
          rank: topEntries[0].rank,
          score: topEntries[0].score,
          arrived: topEntries[0].arrived,
          arrivalYear: topEntries[0].arrivalYear,
          lightYears: topEntries[0].lightYears,
          endlessLoop: topEntries[0].endlessLoop,
          eraLevel: topEntries[0].eraLevel,
          maxCombo: topEntries[0].maxCombo,
          chips: topEntries[0].chips,
        }
      : null);

  ctx.fillStyle = 'rgba(13, 24, 46, 0.88)';
  ctx.strokeStyle = 'rgba(114, 228, 255, 0.35)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, 56, 294, W - 112, 224, 16);
  ctx.fill();
  ctx.stroke();

  if (featured) {
    ctx.fillStyle = '#72e4ff';
    ctx.font = '700 22px "PingFang SC", system-ui, sans-serif';
    ctx.fillText(
      featured.rank ? `全服排名 · 第 #${featured.rank} 名` : '星际航行战绩',
      84,
      340
    );

    ctx.fillStyle = '#f2f6fd';
    ctx.font = '800 32px "PingFang SC", system-ui, sans-serif';
    ctx.fillText(featured.nickname, 84, 388);

    ctx.fillStyle = '#e8c27a';
    ctx.font = '900 50px system-ui, sans-serif';
    const scoreStr = `${featured.score.toLocaleString()} 分`;
    const scoreW = ctx.measureText(scoreStr).width;
    ctx.fillText(scoreStr, W - 84 - scoreW, 392);

    ctx.fillStyle = '#aec2db';
    ctx.font = '500 20px "PingFang SC", system-ui, sans-serif';
    const meta =
      featured.mode === 'endless'
        ? `银河环 #${featured.endlessLoop} · 累计 ${featured.lightYears} 光年 · 最高 ${featured.maxCombo} 连击`
        : `${featured.arrived ? `公元 ${featured.arrivalYear} 年抵达` : `飞行 ${featured.lightYears} 光年`} · Gen ${featured.eraLevel} · 最高 ${featured.maxCombo} 连击`;
    ctx.fillText(meta, 84, 442);

    if (featured.chips.length > 0) {
      ctx.fillStyle = '#6ce5b1';
      ctx.font = '600 19px "PingFang SC", system-ui, sans-serif';
      ctx.fillText(`构筑流派：${featured.chips.slice(0, 4).join(' · ')}`, 84, 486);
    }
  } else {
    ctx.fillStyle = '#f2f6fd';
    ctx.font = '700 28px "PingFang SC", system-ui, sans-serif';
    ctx.fillText('虚位以待 · 快来抢占全服第一！', 84, 412);
  }

  // Top 5 Live Leaderboard Snapshot
  ctx.fillStyle = '#e8c27a';
  ctx.font = '700 22px "PingFang SC", system-ui, sans-serif';
  ctx.fillText('全服前列榜 TOP 5', 56, 574);

  const previewList = topEntries.slice(0, 5);
  if (previewList.length === 0) {
    ctx.fillStyle = '#7b91ae';
    ctx.font = '500 20px "PingFang SC", system-ui, sans-serif';
    ctx.fillText('当前榜单尚无先驱留名，扫描或访问下方链接立即开飞！', 56, 626);
  } else {
    previewList.forEach((row, idx) => {
      const y = 598 + idx * 58;
      ctx.fillStyle = idx === 0 ? 'rgba(232, 194, 122, 0.14)' : 'rgba(16, 28, 50, 0.72)';
      roundRect(ctx, 56, y, W - 112, 48, 10);
      ctx.fill();

      ctx.fillStyle = idx === 0 ? '#ffd866' : idx === 1 ? '#d9e6f5' : idx === 2 ? '#e8a26a' : '#8da2be';
      ctx.font = '800 20px system-ui, sans-serif';
      ctx.fillText(`#${row.rank}`, 76, y + 31);

      ctx.fillStyle = '#f2f6fd';
      ctx.font = '700 20px "PingFang SC", system-ui, sans-serif';
      ctx.fillText(row.nickname, 134, y + 31);

      ctx.fillStyle = '#e8c27a';
      ctx.font = '800 21px system-ui, sans-serif';
      const val = `${row.score.toLocaleString()} 分`;
      const vw = ctx.measureText(val).width;
      ctx.fillText(val, W - 76 - vw, y + 31);
    });
  }

  // Footer quote + live play URL
  ctx.fillStyle = 'rgba(232, 194, 122, 0.12)';
  roundRect(ctx, 56, 904, W - 112, 86, 12);
  ctx.fill();

  ctx.fillStyle = '#e8c27a';
  ctx.font = '700 21px "Songti SC", Georgia, serif';
  ctx.fillText('「技术可以通缩，生命无法通缩。」', 80, 940);

  ctx.fillStyle = '#8ad4ff';
  ctx.font = '500 17px system-ui, sans-serif';
  ctx.fillText(`在线挑战：${LIVE_GAME_URL}`, 80, 972);

  return canvas.toDataURL('image/png');
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function downloadPoster(dataUrl: string, filename = 'far-centaurus-rank.png') {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
