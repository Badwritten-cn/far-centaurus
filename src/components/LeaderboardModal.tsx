import { useEffect, useState } from 'react';
import { Check, Copy, Crown, Download, RefreshCw, Share2, Trophy, X } from 'lucide-react';
import { ShipCustomization } from '../game/customization';
import { fetchLeaderboard, getOrCreateClientId, LeaderboardEntry } from '../game/leaderboard';
import {
  buildShareText,
  copyTextToClipboard,
  downloadPoster,
  generateSharePosterDataUrl,
  ShareHighlight,
} from '../game/shareCard';
import { DifficultyMode } from '../game/types';

interface LeaderboardModalProps {
  initialMode: DifficultyMode;
  shipCustom: ShipCustomization;
  initialShareHighlight?: ShareHighlight | null;
  openShareDirectly?: boolean;
  onClose: () => void;
}

const TABS: { id: DifficultyMode; label: string }[] = [
  { id: 'standard', label: '标准航程' },
  { id: 'hardcore', label: '极限深空 ×1.5' },
  { id: 'endless', label: '无尽星海' },
];

export function LeaderboardModal({
  initialMode,
  shipCustom,
  initialShareHighlight = null,
  openShareDirectly = false,
  onClose,
}: LeaderboardModalProps) {
  const [mode, setMode] = useState<DifficultyMode>(initialMode);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(openShareDirectly);
  const [shareHighlight, setShareHighlight] = useState<ShareHighlight | null>(initialShareHighlight);
  const [posterUrl, setPosterUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const myClientId = getOrCreateClientId();

  const load = async (targetMode: DifficultyMode) => {
    setLoading(true);
    setError(null);
    const res = await fetchLeaderboard(targetMode);
    if (res.ok) {
      setEntries(res.entries);
    } else {
      setEntries([]);
      setError(res.error || '加载失败');
    }
    setLoading(false);
  };

  useEffect(() => {
    void load(mode);
  }, [mode]);

  // Regenerate share poster whenever share panel is opened or leaderboard finishes loading
  useEffect(() => {
    if (!shareOpen) return;
    const myRow = entries.find((e) => e.clientId === myClientId);
    const effectiveHighlight: ShareHighlight | null =
      shareHighlight ||
      (myRow
        ? {
            nickname: myRow.nickname,
            mode: myRow.mode,
            rank: myRow.rank,
            score: myRow.score,
            arrived: myRow.arrived,
            arrivalYear: myRow.arrivalYear,
            lightYears: myRow.lightYears,
            endlessLoop: myRow.endlessLoop,
            eraLevel: myRow.eraLevel,
            maxCombo: myRow.maxCombo,
            chips: myRow.chips,
          }
        : null);

    setPosterUrl(
      generateSharePosterDataUrl({
        mode,
        highlight: effectiveHighlight,
        topEntries: entries,
        shipCustom,
      })
    );
  }, [shareOpen, entries, mode, shareHighlight, shipCustom, myClientId]);

  const handleOpenShare = (row?: LeaderboardEntry) => {
    if (row) {
      setShareHighlight({
        nickname: row.nickname,
        mode: row.mode,
        rank: row.rank,
        score: row.score,
        arrived: row.arrived,
        arrivalYear: row.arrivalYear,
        lightYears: row.lightYears,
        endlessLoop: row.endlessLoop,
        eraLevel: row.eraLevel,
        maxCombo: row.maxCombo,
        chips: row.chips,
      });
    } else {
      setShareHighlight(initialShareHighlight);
    }
    setCopied(false);
    setShareOpen(true);
  };

  const handleCopyShareText = async () => {
    const myRow = entries.find((e) => e.clientId === myClientId);
    const target =
      shareHighlight ||
      (myRow
        ? {
            nickname: myRow.nickname,
            mode: myRow.mode,
            rank: myRow.rank,
            score: myRow.score,
            arrived: myRow.arrived,
            arrivalYear: myRow.arrivalYear,
            lightYears: myRow.lightYears,
            endlessLoop: myRow.endlessLoop,
            eraLevel: myRow.eraLevel,
            maxCombo: myRow.maxCombo,
            chips: myRow.chips,
          }
        : null);
    const text = buildShareText(target, mode, entries);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleNativeShare = async () => {
    const text = buildShareText(shareHighlight, mode, entries);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: '银光超车：飞向半人马座 · 全服战绩',
          text,
        });
      } catch {
        // user cancelled
      }
    }
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div className="center-overlay" onClick={onClose}>
      <div className="overlay-card leaderboard-card" onClick={(e) => e.stopPropagation()}>
        <div className="lb-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Trophy size={20} color="#e8c27a" />
            <h2 className="lb-title">{shareOpen ? '分享战绩海报' : '全服星际排行榜'}</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            {!shareOpen ? (
              <>
                <button
                  type="button"
                  className="hud-icon-btn active"
                  onClick={() => handleOpenShare()}
                >
                  <Share2 size={14} />
                  <span>分享榜单</span>
                </button>
                <button
                  type="button"
                  className="hud-icon-btn"
                  onClick={() => void load(mode)}
                  disabled={loading}
                  aria-label="刷新排行榜"
                >
                  <RefreshCw size={14} />
                </button>
              </>
            ) : (
              <button
                type="button"
                className="hud-icon-btn"
                onClick={() => setShareOpen(false)}
              >
                返回榜单
              </button>
            )}
            <button type="button" className="hud-icon-btn" onClick={onClose} aria-label="关闭排行榜">
              <X size={15} />
            </button>
          </div>
        </div>

        {shareOpen ? (
          <div className="share-panel">
            {posterUrl && (
              <div className="share-poster-wrap">
                <img src={posterUrl} alt="全服战绩分享海报" className="share-poster-img" />
              </div>
            )}
            <p className="share-hint">
              手机端可长按上方海报直接保存转发微信群 / 朋友圈，或一键复制战绩口令发给好友挑战
            </p>
            <div className="share-actions">
              <button type="button" className="btn-launch" onClick={() => void handleCopyShareText()}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? '已复制战绩口令！' : '复制战绩口令与链接'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => posterUrl && downloadPoster(posterUrl, `far-centaurus-${mode}.png`)}
              >
                <Download size={16} />
                保存海报 PNG
              </button>
              {canNativeShare && (
                <button type="button" className="btn-secondary" onClick={() => void handleNativeShare()}>
                  <Share2 size={16} />
                  系统分享
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="mode-switch" style={{ marginBottom: 14 }}>
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`mode-tab ${mode === t.id ? 'active' : ''}`}
                  onClick={() => setMode(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="lb-list">
              {loading && <div className="lb-empty">正在连接云端星图……</div>}
              {!loading && error && <div className="lb-empty rose">{error}</div>}
              {!loading && !error && entries.length === 0 && (
                <div className="lb-empty">该模式还没有先驱留名，快来打一局抢占全服第一！</div>
              )}
              {!loading &&
                !error &&
                entries.map((item) => {
                  const isMe = item.clientId === myClientId;
                  const rankColor =
                    item.rank === 1
                      ? '#ffd866'
                      : item.rank === 2
                        ? '#d9e6f5'
                        : item.rank === 3
                          ? '#e8a26a'
                          : '#7b91ae';
                  return (
                    <div key={item.id} className={`lb-row ${isMe ? 'me' : ''}`}>
                      <div className="lb-rank tabular" style={{ color: rankColor }}>
                        {item.rank === 1 ? <Crown size={16} color="#ffd866" /> : `#${item.rank}`}
                      </div>
                      <div className="lb-main">
                        <div className="lb-name-line">
                          <span className="lb-name">{item.nickname}</span>
                          {isMe && <span className="lb-me-tag">我</span>}
                          <span className="lb-meta tabular">
                            {item.mode === 'endless'
                              ? `银河环 #${item.endlessLoop} · ${item.lightYears}光年`
                              : item.arrived
                                ? `${item.arrivalYear}年抵达 · Gen ${item.eraLevel}`
                                : `${item.lightYears}光年 · Gen ${item.eraLevel}`}
                          </span>
                        </div>
                        {item.chips.length > 0 && (
                          <div className="lb-chips">{item.chips.slice(0, 4).join(' · ')}</div>
                        )}
                      </div>
                      <div className="lb-score-col tabular">
                        <div className="lb-score">{item.score.toLocaleString()}</div>
                        <div className="lb-sub">
                          {item.maxCombo} 连击
                          <button
                            type="button"
                            className="lb-row-share"
                            title="生成该战绩分享海报"
                            onClick={() => handleOpenShare(item)}
                          >
                            <Share2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
