import { useEffect, useState } from 'react';
import { Crown, RefreshCw, Trophy, X } from 'lucide-react';
import { fetchLeaderboard, getOrCreateClientId, LeaderboardEntry } from '../game/leaderboard';
import { DifficultyMode } from '../game/types';

interface LeaderboardModalProps {
  initialMode: DifficultyMode;
  onClose: () => void;
}

const TABS: { id: DifficultyMode; label: string }[] = [
  { id: 'standard', label: '标准航程' },
  { id: 'hardcore', label: '极限深空 ×1.5' },
  { id: 'endless', label: '无尽星海' },
];

export function LeaderboardModal({ initialMode, onClose }: LeaderboardModalProps) {
  const [mode, setMode] = useState<DifficultyMode>(initialMode);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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

  return (
    <div className="center-overlay" onClick={onClose}>
      <div className="overlay-card leaderboard-card" onClick={(e) => e.stopPropagation()}>
        <div className="lb-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Trophy size={20} color="#e8c27a" />
            <h2 className="lb-title">全服星际排行榜</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="hud-icon-btn"
              onClick={() => void load(mode)}
              disabled={loading}
              aria-label="刷新排行榜"
            >
              <RefreshCw size={14} />
            </button>
            <button type="button" className="hud-icon-btn" onClick={onClose} aria-label="关闭排行榜">
              <X size={15} />
            </button>
          </div>
        </div>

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
                      <div className="lb-chips">
                        {item.chips.slice(0, 4).join(' · ')}
                      </div>
                    )}
                  </div>
                  <div className="lb-score-col tabular">
                    <div className="lb-score">{item.score.toLocaleString()}</div>
                    <div className="lb-sub">{item.maxCombo} 连击</div>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
