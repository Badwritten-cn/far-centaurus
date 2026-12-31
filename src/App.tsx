import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Globe,
  Heart,
  Home,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Send,
  Share2,
  Shield,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { LeaderboardModal } from './components/LeaderboardModal';
import { ShipCustomizerModal } from './components/ShipCustomizerModal';
import { sound } from './engine/sound';
import { loadShipCustomization, saveShipCustomization, ShipCustomization } from './game/customization';
import {
  createWorld,
  getHudSnapshot,
  InputState,
  pickUpgradeCard,
  stepWorld,
  triggerBigSleep,
} from './game/engine';
import { loadSavedNickname, submitScore } from './game/leaderboard';
import { HangarRecords, loadRecords } from './game/records';
import { renderWorld } from './game/renderer';
import { ShareHighlight } from './game/shareCard';
import { DifficultyMode, ERAS, HudSnapshot, TOTAL_LIGHT_YEARS, WorldState } from './game/types';
import { UPGRADE_POOL } from './game/upgrades';

function computeRank(score: number, arrived: boolean): string {
  if (!arrived) return '深空先驱';
  if (score >= 16000) return 'S+ · 半人马座传奇统帅';
  if (score >= 10000) return 'S · 银光超车大师';
  if (score >= 6000) return 'A · 星际引路人';
  return 'B · 抵达新世界';
}

const MODES: { id: DifficultyMode; label: string }[] = [
  { id: 'standard', label: '标准航程' },
  { id: 'hardcore', label: '极限深空 ×1.5' },
  { id: 'endless', label: '无尽星海' },
];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [difficulty, setDifficulty] = useState<DifficultyMode>('standard');
  const [showRecords, setShowRecords] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [openShareDirectly, setOpenShareDirectly] = useState(false);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [shipCustom, setShipCustom] = useState<ShipCustomization>(() => loadShipCustomization());
  const [records, setRecords] = useState<HangarRecords>(() => loadRecords());
  const [nickname, setNickname] = useState<string>(() => loadSavedNickname());
  const [submitState, setSubmitState] = useState<{
    status: 'idle' | 'submitting' | 'done' | 'error';
    rank: number | null;
    message?: string;
  }>({ status: 'idle', rank: null });

  const worldRef = useRef<WorldState>(createWorld('title', 'standard'));
  const inputRef = useRef<InputState>({
    up: false,
    down: false,
    left: false,
    right: false,
    boost: false,
    touchBoost: false,
    pointerActive: false,
    pointerScreenX: 0,
    pointerScreenY: 0,
    mouseBoostDown: false,
    touchDragPendingY: 0,
    touchDragPendingX: 0,
  });
  const activeTouchRef = useRef<{ id: number; lastX: number; lastY: number } | null>(null);
  const [touchBoostPressed, setTouchBoostPressed] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>(() => getHudSnapshot(worldRef.current));
  const [soundOn, setSoundOn] = useState(true);

  const handleUpdateShipCustom = useCallback((next: ShipCustomization) => {
    setShipCustom(next);
    saveShipCustomization(next);
    worldRef.current.shipCustom = next;
  }, []);

  const startRun = useCallback(
    (modeOverride?: DifficultyMode) => {
      const m = modeOverride ?? difficulty;
      sound.unlock();
      sound.playSlingshot();
      setSubmitState({ status: 'idle', rank: null });
      setShowLeaderboard(false);
      setShowCustomizer(false);
      worldRef.current = createWorld('playing', m, shipCustom);
      setHud(getHudSnapshot(worldRef.current));
    },
    [difficulty, shipCustom]
  );

  const handleSubmitLeaderboard = async () => {
    if (submitState.status === 'submitting' || submitState.status === 'done') return;
    setSubmitState({ status: 'submitting', rank: null });
    const res = await submitScore({
      nickname: nickname.trim() || '匿名先驱',
      mode: hud.difficulty,
      score: hud.score,
      grade: computeRank(hud.score, hud.phase === 'arrived'),
      arrived: hud.phase === 'arrived',
      arrivalYear: hud.worldYear,
      lightYears: hud.difficulty === 'endless' ? hud.totalEndlessLy : hud.lightYears,
      endlessLoop: hud.loopNumber,
      eraLevel: hud.eraIndex + 1,
      maxCombo: hud.maxCombo,
      bossesDefeated: hud.bossesDefeated,
      chips: hud.pickedUpgrades.map((u) => u.name),
    });
    if (res.ok) {
      sound.playUpgradeSelect();
      setSubmitState({
        status: 'done',
        rank: res.rank,
        message: res.rank ? `已上榜！当前位列全服第 #${res.rank} 名` : '成绩已同步至云端',
      });
    } else {
      setSubmitState({ status: 'error', rank: null, message: res.error || '提交失败' });
    }
  };

  const returnToTitle = useCallback(() => {
    setRecords(loadRecords());
    worldRef.current = createWorld('title', difficulty, shipCustom);
    setHud(getHudSnapshot(worldRef.current));
  }, [difficulty, shipCustom]);

  const togglePause = useCallback(() => {
    const w = worldRef.current;
    if (w.phase === 'playing') {
      w.phase = 'paused';
      setHud(getHudSnapshot(w));
    } else if (w.phase === 'paused') {
      w.phase = 'playing';
      setHud(getHudSnapshot(w));
    }
  }, []);

  const handleBigSleep = useCallback(() => {
    sound.unlock();
    if (triggerBigSleep(worldRef.current)) {
      setHud(getHudSnapshot(worldRef.current));
    }
  }, []);

  const handlePickUpgrade = useCallback((cardId: string) => {
    if (pickUpgradeCard(worldRef.current, cardId)) {
      setHud(getHudSnapshot(worldRef.current));
    }
  }, []);

  const handleToggleAutoFire = useCallback(() => {
    worldRef.current.autoFire = !worldRef.current.autoFire;
    setHud(getHudSnapshot(worldRef.current));
  }, []);

  const handleToggleSound = () => {
    const next = sound.toggle();
    setSoundOn(next);
  };

  // Sync hangar records whenever a run finishes
  useEffect(() => {
    if (hud.phase === 'arrived' || hud.phase === 'destroyed') {
      setRecords(loadRecords());
    }
  }, [hud.phase]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
        return;
      }
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }

      if (key === 'escape' || key === 'p') {
        if (worldRef.current.phase === 'playing' || worldRef.current.phase === 'paused') {
          togglePause();
        }
        return;
      }

      if (worldRef.current.phase === 'draft') {
        const idx = key === '1' ? 0 : key === '2' ? 1 : key === '3' ? 2 : -1;
        if (idx >= 0 && worldRef.current.draftChoices[idx]) {
          handlePickUpgrade(worldRef.current.draftChoices[idx].id);
        }
        return;
      }

      if (key === 'w' || key === 'arrowup') {
        inputRef.current.up = true;
        inputRef.current.pointerActive = false;
      }
      if (key === 's' || key === 'arrowdown') {
        inputRef.current.down = true;
        inputRef.current.pointerActive = false;
      }
      if (key === 'a' || key === 'arrowleft') {
        inputRef.current.left = true;
        inputRef.current.pointerActive = false;
      }
      if (key === 'd' || key === 'arrowright') {
        inputRef.current.right = true;
        inputRef.current.pointerActive = false;
      }
      if (key === 'shift') {
        inputRef.current.boost = true;
      }
      if (key === 'f' && worldRef.current.phase === 'playing') {
        handleToggleAutoFire();
      }
      if (key === ' ') {
        if (worldRef.current.phase === 'title') {
          startRun();
        } else if (worldRef.current.phase === 'playing') {
          handleBigSleep();
        }
      }
      if (key === 'enter' && (worldRef.current.phase === 'title' || worldRef.current.phase === 'arrived' || worldRef.current.phase === 'destroyed')) {
        startRun();
      }
      if (key === 'r' && worldRef.current.phase !== 'title') {
        startRun();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'w' || key === 'arrowup') inputRef.current.up = false;
      if (key === 's' || key === 'arrowdown') inputRef.current.down = false;
      if (key === 'a' || key === 'arrowleft') inputRef.current.left = false;
      if (key === 'd' || key === 'arrowright') inputRef.current.right = false;
      if (key === 'shift') inputRef.current.boost = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [startRun, handleBigSleep, handlePickUpgrade, handleToggleAutoFire, togglePause]);

  // 60fps Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vw = canvas.clientWidth;
      const vh = canvas.clientHeight;
      if (canvas.width !== Math.floor(vw * dpr) || canvas.height !== Math.floor(vh * dpr)) {
        canvas.width = Math.floor(vw * dpr);
        canvas.height = Math.floor(vh * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      stepWorld(worldRef.current, dt, inputRef.current, vw, vh);
      renderWorld(ctx, worldRef.current, vw, vh);

      hudTimer += dt;
      if (hudTimer >= 0.075) {
        hudTimer = 0;
        setHud(getHudSnapshot(worldRef.current));
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const currentEra = ERAS[hud.eraIndex];
  const nextEra = hud.eraIndex < ERAS.length - 1 ? ERAS[hud.eraIndex + 1] : null;
  const inRun = hud.phase === 'playing' || hud.phase === 'draft' || hud.phase === 'paused';

  return (
    <div className="game-stage">
      <canvas
        ref={canvasRef}
        className="game-canvas"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          if (e.pointerType === 'touch') {
            if (activeTouchRef.current && activeTouchRef.current.id === e.pointerId) {
              const dx = e.clientX - activeTouchRef.current.lastX;
              const dy = e.clientY - activeTouchRef.current.lastY;
              inputRef.current.touchDragPendingX += dx;
              inputRef.current.touchDragPendingY += dy;
              activeTouchRef.current.lastX = e.clientX;
              activeTouchRef.current.lastY = e.clientY;
            }
          } else {
            inputRef.current.pointerActive = true;
            inputRef.current.pointerScreenX = e.clientX - rect.left;
            inputRef.current.pointerScreenY = e.clientY - rect.top;
          }
        }}
        onPointerDown={(e) => {
          sound.unlock();
          const rect = e.currentTarget.getBoundingClientRect();
          if (e.pointerType === 'touch') {
            if (!activeTouchRef.current) {
              activeTouchRef.current = { id: e.pointerId, lastX: e.clientX, lastY: e.clientY };
              inputRef.current.pointerActive = false;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }
          } else {
            inputRef.current.pointerActive = true;
            inputRef.current.mouseBoostDown = true;
            inputRef.current.pointerScreenX = e.clientX - rect.left;
            inputRef.current.pointerScreenY = e.clientY - rect.top;
          }
        }}
        onPointerUp={(e) => {
          if (e.pointerType === 'touch') {
            if (activeTouchRef.current && activeTouchRef.current.id === e.pointerId) {
              activeTouchRef.current = null;
            }
          } else {
            inputRef.current.mouseBoostDown = false;
          }
        }}
        onPointerCancel={(e) => {
          if (activeTouchRef.current && activeTouchRef.current.id === e.pointerId) {
            activeTouchRef.current = null;
          }
          inputRef.current.mouseBoostDown = false;
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'touch') {
            inputRef.current.mouseBoostDown = false;
          }
        }}
      />

      {/* Top HUD */}
      {inRun && (
        <div className="hud-top">
          <div className="hud-group">
            <div className="hud-hearts" aria-label="船体耐久">
              {Array.from({ length: hud.maxHp }).map((_, i) => (
                <Heart
                  key={i}
                  size={16}
                  fill={i < hud.hp ? '#ff7a7a' : 'transparent'}
                  color={i < hud.hp ? '#ff7a7a' : 'rgba(255,122,122,0.28)'}
                />
              ))}
              {hud.hasShield && <Shield size={16} color="#6ce5b1" fill="rgba(108,229,177,0.35)" />}
            </div>
            <div className="hud-stat">
              <span className="hud-stat-label">生命</span>
              <span className={`hud-stat-value tabular ${hud.lifeLeft <= 20 ? 'rose' : 'gold'}`}>
                {hud.lifeLeft}年{hud.lifeDepleted ? '!' : ''}
              </span>
            </div>
            <div className="hud-stat desktop-only">
              <span className="hud-stat-label">{hud.zoneName.split(' · ')[0]}</span>
              <span className="hud-stat-value tabular">
                {hud.worldYear} 年{hud.legacyMult > 1 ? ` · ×${hud.legacyMult}` : ''}
              </span>
            </div>
          </div>

          <div className="ly-bar-wrap">
            <div className="ly-bar-head tabular">
              <span>{hud.difficulty === 'endless' ? `银河环 #${hud.loopNumber}` : '地球'}</span>
              <span style={{ color: '#e8c27a' }}>
                {hud.difficulty === 'endless'
                  ? `累计 ${hud.totalEndlessLy.toFixed(2)} 光年（${hud.progressPct}%）`
                  : `${hud.lightYears.toFixed(2)} / ${TOTAL_LIGHT_YEARS} 光年（${hud.progressPct}%）`}
              </span>
              <span>{hud.difficulty === 'endless' ? '跃迁门' : '半人马座'}</span>
            </div>
            <div className="ly-track">
              <div className="ly-fill" style={{ width: `${hud.progressPct}%` }} />
              {hud.ghostPips.map((g, idx) => (
                <div
                  key={`g-${idx}`}
                  className="ly-ghost-pip"
                  style={{ left: `${g.pct}%`, opacity: g.overtaken ? 0.45 : 0.95 }}
                  title="旧船先驱残影"
                />
              ))}
              {hud.bossPips.map((b, idx) => (
                <div
                  key={`b-${idx}`}
                  className={`ly-boss-pip ${b.defeated ? 'defeated' : ''}`}
                  style={{ left: `${b.pct}%` }}
                  title="星域首领位置"
                />
              ))}
              <div className="ly-ship-pip" style={{ left: `${hud.progressPct}%` }} />
            </div>
          </div>

          <div className="hud-group right">
            {hud.comboMult > 1 && (
              <span className="combo-chip tabular">连击 ×{hud.comboMult.toFixed(1)}</span>
            )}
            <div className="hud-stat" style={{ textAlign: 'right' }}>
              <span className="hud-stat-label">
                {currentEra.shortName}
                <span className="desktop-weapon-name"> · {currentEra.weaponName}</span>
              </span>
              <span className="hud-stat-value cyan tabular">{hud.score.toLocaleString()} 分</span>
            </div>
            <button
              type="button"
              className={`hud-icon-btn ${hud.autoFire ? 'active' : ''}`}
              onClick={handleToggleAutoFire}
              title="开关主炮自动射击 [F]"
            >
              <Crosshair size={14} />
              <span className="desktop-only">{hud.autoFire ? '火控开' : '火控关'}</span>
            </button>
            <button
              type="button"
              className="hud-icon-btn"
              onClick={togglePause}
              title="暂停 / 菜单 [Esc]"
              aria-label="暂停"
            >
              <Pause size={14} />
            </button>
            <button
              type="button"
              className="hud-icon-btn desktop-only"
              onClick={handleToggleSound}
              aria-label="切换音效"
            >
              {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
          </div>
        </div>
      )}

      {/* Active Boss Health Bar */}
      {hud.phase === 'playing' && hud.activeBoss && (
        <div className={`boss-bar-panel ${hud.activeBoss.enraged ? 'enraged' : ''}`}>
          <div className="boss-bar-head tabular">
            <span>
              {hud.activeBoss.name}
              {hud.activeBoss.enraged
                ? ' · 二阶段狂暴'
                : hud.activeBoss.shielded
                  ? ' · 晶盾减伤中'
                  : ' · 核心暴露'}
            </span>
            <span>{hud.activeBoss.hpPct}%</span>
          </div>
          <div className="boss-hp-track">
            <div className="boss-hp-fill" style={{ width: `${hud.activeBoss.hpPct}%` }} />
          </div>
        </div>
      )}

      {/* Event Banner */}
      {hud.phase === 'playing' && hud.bannerText && (
        <div className={`flight-banner ${hud.activeBoss ? 'under-boss' : ''}`}>{hud.bannerText}</div>
      )}

      {/* Bottom Controls Dock */}
      {inRun && (
        <div className="hud-bottom">
          <button
            type="button"
            className={`mobile-boost-btn ${touchBoostPressed ? 'active' : ''}`}
            disabled={hud.phase !== 'playing'}
            onPointerDown={(e) => {
              e.stopPropagation();
              sound.unlock();
              inputRef.current.touchBoost = true;
              setTouchBoostPressed(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              inputRef.current.touchBoost = false;
              setTouchBoostPressed(false);
            }}
            onPointerCancel={() => {
              inputRef.current.touchBoost = false;
              setTouchBoostPressed(false);
            }}
            onPointerLeave={() => {
              inputRef.current.touchBoost = false;
              setTouchBoostPressed(false);
            }}
          >
            <Zap size={16} />
            <span>冲刺</span>
          </button>

          <div className="bottom-left-stack">
            {hud.pickedUpgrades.length > 0 && (
              <div className="upgrade-tray desktop-only">
                {hud.pickedUpgrades.map((u) => (
                  <span
                    key={u.id}
                    className="upgrade-pill"
                    style={{ color: u.color, borderColor: `${u.color}55` }}
                  >
                    {u.name} Lv.{u.stacks}
                  </span>
                ))}
              </div>
            )}
            <div className="boost-meter">
              <div className="boost-label-row tabular">
                <span>
                  <Zap size={13} style={{ verticalAlign: '-2px', marginRight: 3, color: '#ffe38f' }} />
                  <span className="desktop-only">
                    曲率冲刺 · 左键/Shift{hud.eraIndex >= 1 ? ' · 可碎岩' : ''}
                  </span>
                  <span className="mobile-only">冲刺能量</span>
                </span>
                <span style={{ color: '#ffe38f', fontWeight: 700 }}>{hud.boostEnergy}%</span>
              </div>
              <div className="boost-track">
                <div className="boost-fill" style={{ width: `${hud.boostEnergy}%` }} />
              </div>
            </div>
          </div>

          <button
            type="button"
            className={`sleep-trigger ${hud.canBigSleep ? 'ready' : ''}`}
            disabled={!hud.canBigSleep || hud.phase !== 'playing'}
            onClick={handleBigSleep}
          >
            <Moon size={17} />
            {nextEra ? (
              <>
                <span className="desktop-only">
                  {hud.sleepCooldown > 0
                    ? `休眠舱充能 ${hud.sleepCooldown.toFixed(1)}s`
                    : !hud.canBigSleep
                      ? '生命刻度不足'
                      : `大睡 +${nextEra.yearJump} 年 → 「${nextEra.shortName}」`}
                </span>
                <span className="mobile-only">
                  {hud.sleepCooldown > 0
                    ? `充能 ${hud.sleepCooldown.toFixed(0)}s`
                    : !hud.canBigSleep
                      ? '生命不足'
                      : `大睡→${nextEra.shortName}`}
                </span>
              </>
            ) : (
              <span>已达 3 小时极速</span>
            )}
            <span className="keycap desktop-only">SPACE</span>
          </button>
        </div>
      )}

      {/* Title Screen */}
      {hud.phase === 'title' && (
        <div className="center-overlay">
          <div className="overlay-card">
            <h1 className="title-h1">银光超车：飞向半人马座</h1>
            <p className="title-sub">
              穿越三大星域、黑洞弹弓、亚空间虫洞与二阶段星域首领。随时按下空格「大睡升级」，三选一构筑流派，从几百年前的自己身旁呼啸超车。
            </p>

            <div className="mode-switch" role="tablist" aria-label="选择航程模式">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={difficulty === m.id}
                  className={`mode-tab ${difficulty === m.id ? 'active' : ''}`}
                  onClick={() => setDifficulty(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="controls-grid">
              <div className="control-box">
                <div className="control-key">
                  <span className="desktop-only">WASD / 鼠标移动</span>
                  <span className="mobile-only">单指任意处滑屏走位</span>
                </div>
                <div className="control-desc">
                  <span className="desktop-only">灵活走位躲耀斑与首领弹幕，擦黑洞金环弹弓加速，钻虫洞跃迁</span>
                  <span className="mobile-only">相对拖动不挡飞船，擦黑洞金环加速，钻虫洞跃迁</span>
                </div>
              </div>
              <div className="control-box">
                <div className="control-key">
                  <span className="desktop-only">长按左键 / Shift · 自动火控</span>
                  <span className="mobile-only">按住左下「冲刺」· 自动开火</span>
                </div>
                <div className="control-desc">
                  <span className="desktop-only">主炮自动轰碎陨石与晶盾；低代舰点亮航标永久叠加先驱总分倍率</span>
                  <span className="mobile-only">主炮全程自动射击，2 代舰起按住冲刺可直接撞碎陨石</span>
                </div>
              </div>
              <div className="control-box">
                <div className="control-key cyan">
                  <span className="desktop-only">SPACE · 大睡三选一构筑</span>
                  <span className="mobile-only">点右下「大睡」跨代升级</span>
                </div>
                <div className="control-desc">留下一艘旧船残影，升级主炮与三选一芯片，银光超车过去的自己</div>
              </div>
            </div>

            <div className="btn-row">
              <button type="button" className="btn-launch" onClick={() => startRun()}>
                <Play size={18} fill="currentColor" />
                立即启航（最高 {records.bestScore.toLocaleString()} 分）
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ width: 'auto', padding: '12px 15px' }}
                onClick={() => setShowCustomizer(true)}
              >
                <Sparkles size={16} color="#e8c27a" />
                星舰装扮
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ width: 'auto', padding: '12px 15px' }}
                onClick={() => {
                  setOpenShareDirectly(false);
                  setShowLeaderboard(true);
                }}
              >
                <Globe size={16} color="#72e4ff" />
                全服榜
              </button>
            </div>

            <button
              type="button"
              className="records-toggle"
              onClick={() => setShowRecords((v) => !v)}
            >
              <Trophy size={15} />
              {showRecords ? '收起航行战绩与芯片图鉴' : `查看航行战绩 · 已解锁芯片 ${records.unlockedChipIds.length}/${UPGRADE_POOL.length}`}
            </button>

            {showRecords && (
              <div className="records-drawer tabular">
                <div>
                  <div className="result-cell-label">历史最高分</div>
                  <div className="result-cell-val" style={{ color: '#e8c27a' }}>
                    {records.bestScore.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="result-cell-label">最高连击 / 击破首领</div>
                  <div className="result-cell-val" style={{ color: '#72e4ff' }}>
                    {records.bestCombo} 连 / {records.totalBossesDefeated} 座
                  </div>
                </div>
                <div>
                  <div className="result-cell-label">最快抵达 / 无尽最高环</div>
                  <div className="result-cell-val" style={{ color: '#6ce5b1' }}>
                    {records.fastestArrivalYear ? `${records.fastestArrivalYear}年` : '未通关'} / 环{records.bestEndlessLoop}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && (
        <div className="center-overlay">
          <div className="overlay-card pause-card">
            <h2 className="title-h1" style={{ fontSize: '1.65rem' }}>航行已暂停</h2>
            <p className="title-sub" style={{ marginBottom: 20 }}>
              {hud.zoneName} · {hud.lightYears.toFixed(2)} 光年 · 先驱倍率 ×{hud.legacyMult}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button type="button" className="btn-launch" onClick={togglePause}>
                <Play size={17} fill="currentColor" /> 继续航行 [Esc]
              </button>
              <button type="button" className="btn-secondary" onClick={handleToggleSound}>
                {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
                {soundOn ? '关闭宇宙音效' : '开启宇宙音效'}
              </button>
              <button type="button" className="btn-secondary" onClick={() => startRun()}>
                <RotateCcw size={16} /> 重新开始本模式 [R]
              </button>
              <button type="button" className="btn-secondary" onClick={returnToTitle}>
                <Home size={16} /> 返回主菜单切换模式
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3-Card Roguelite Tech Upgrade Draft Modal */}
      {hud.phase === 'draft' && (
        <div className="center-overlay">
          <div className="overlay-card draft-card">
            <h2 className="title-h1" style={{ fontSize: 'clamp(1.35rem, 2.6vw, 1.9rem)', color: '#72e4ff' }}>
              {hud.draftTitle}
            </h2>
            <p className="title-sub" style={{ marginBottom: 4 }}>
              {hud.draftSubtitle}
            </p>

            <div className="draft-grid">
              {hud.draftChoices.map((card, idx) => (
                <button
                  key={card.id}
                  type="button"
                  className="draft-option"
                  onClick={() => handlePickUpgrade(card.id)}
                >
                  <div>
                    <div className="draft-head">
                      <span className="draft-tag" style={{ color: card.color }}>
                        {card.tag}
                      </span>
                      <span className="draft-level tabular">
                        {card.currentLevel === 0
                          ? '新芯片'
                          : `Lv.${card.currentLevel} → Lv.${card.nextLevel}`}
                      </span>
                      <span className="keycap desktop-only">{idx + 1}</span>
                    </div>
                    <h3 className="draft-name" style={{ color: card.color }}>
                      {card.name}
                    </h3>
                    <p className="draft-desc">{card.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Arrival / Destroyed Finale */}
      {(hud.phase === 'arrived' || hud.phase === 'destroyed') && (
        <div className="center-overlay">
          <div className="overlay-card">
            <h1 className="title-h1" style={{ fontSize: 'clamp(1.65rem, 3.3vw, 2.35rem)' }}>
              {hud.phase === 'arrived' ? '抵达半人马座 α' : '休眠船陨落于深空'}
            </h1>
            <p className="title-sub" style={{ marginBottom: 14 }}>
              {hud.phase === 'arrived'
                ? `${computeRank(hud.score, true)} · 公元 ${hud.worldYear} 年抵达 · 先驱倍率 ×${hud.legacyMult}`
                : `在 ${hud.lightYears.toFixed(2)} 光年处解体（${hud.zoneName}）`}
            </p>

            <div className="result-grid tabular">
              <div className="result-cell">
                <div className="result-cell-label">本局总分 / 历史最高</div>
                <div className="result-cell-val" style={{ color: '#e8c27a' }}>
                  {hud.score.toLocaleString()} / {hud.bestScore.toLocaleString()}
                </div>
              </div>
              <div className="result-cell">
                <div className="result-cell-label">银光超车 / 黑洞弹弓</div>
                <div className="result-cell-val" style={{ color: '#72e4ff' }}>
                  {hud.overtakeCount} 次 / {hud.slingshotCount} 次
                </div>
              </div>
              <div className="result-cell">
                <div className="result-cell-label">击破首领 / 虫洞跃迁</div>
                <div className="result-cell-val" style={{ color: '#ff9ec4' }}>
                  {hud.bossesDefeated} 座 / {hud.wormholesUsed} 次
                </div>
              </div>
              <div className="result-cell">
                <div className="result-cell-label">点亮航标 / 摧毁陨石</div>
                <div className="result-cell-val" style={{ color: '#6ce5b1' }}>
                  {hud.beaconsLit} 座 / {hud.smashedCount} 颗
                </div>
              </div>
            </div>

            {hud.pickedUpgrades.length > 0 && (
              <div className="upgrade-tray" style={{ justifyContent: 'center', marginBottom: 14 }}>
                {hud.pickedUpgrades.map((u) => (
                  <span
                    key={u.id}
                    className="upgrade-pill"
                    style={{ color: u.color, borderColor: `${u.color}55` }}
                  >
                    {u.name} Lv.{u.stacks}
                  </span>
                ))}
              </div>
            )}

            <div className="finale-quote">
              {hud.phase === 'arrived'
                ? '190 亿地球后裔早已在 3 小时航线里繁衍生息，可这四颗行星的名字依然叫 Renfrew、Pelham、Blake 与 Endicott。技术可以通缩，生命无法通缩。'
                : '你的船体化作了星尘，但你在暗区里点亮的航标与构筑的航道依然闪耀，指引后来者以银光疾驰而过。'}
            </div>

            {/* Cloud Leaderboard Submit & Share Bar */}
            <div className="lb-submit-bar">
              {submitState.status === 'done' ? (
                <div className="lb-submit-done">
                  <span style={{ color: '#6ce5b1', fontWeight: 700 }}>{submitState.message}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="hud-icon-btn active"
                      onClick={() => {
                        setOpenShareDirectly(true);
                        setShowLeaderboard(true);
                      }}
                    >
                      <Share2 size={14} /> 分享战绩
                    </button>
                    <button
                      type="button"
                      className="hud-icon-btn"
                      onClick={() => {
                        setOpenShareDirectly(false);
                        setShowLeaderboard(true);
                      }}
                    >
                      <Globe size={14} /> 榜单
                    </button>
                  </div>
                </div>
              ) : (
                <div className="lb-submit-form">
                  <input
                    type="text"
                    className="lb-input"
                    maxLength={16}
                    placeholder="输入昵称冲榜（如：比尔舰长）"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleSubmitLeaderboard();
                    }}
                  />
                  <button
                    type="button"
                    className="lb-submit-btn"
                    disabled={submitState.status === 'submitting' || hud.score < 10}
                    onClick={() => void handleSubmitLeaderboard()}
                  >
                    <Send size={14} />
                    {submitState.status === 'submitting' ? '上传中…' : '提交全服榜'}
                  </button>
                  <button
                    type="button"
                    className="hud-icon-btn"
                    title="生成战绩海报分享"
                    onClick={() => {
                      setOpenShareDirectly(true);
                      setShowLeaderboard(true);
                    }}
                  >
                    <Share2 size={14} />
                  </button>
                </div>
              )}
              {submitState.status === 'error' && (
                <div style={{ fontSize: '0.78rem', color: '#ff7a7a', marginTop: 6 }}>
                  {submitState.message}
                </div>
              )}
            </div>

            <div className="btn-row">
              <button type="button" className="btn-launch" onClick={() => startRun()}>
                <RotateCcw size={17} /> 再来一局 [R]
              </button>
              <button type="button" className="btn-secondary" onClick={returnToTitle}>
                <Home size={17} /> 返回主菜单
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Leaderboard & Share Poster Modal */}
      {showLeaderboard && (
        <LeaderboardModal
          initialMode={hud.phase === 'title' ? difficulty : hud.difficulty}
          shipCustom={shipCustom}
          openShareDirectly={openShareDirectly}
          initialShareHighlight={
            hud.phase === 'arrived' || hud.phase === 'destroyed'
              ? ({
                  nickname: nickname.trim() || '匿名先驱',
                  mode: hud.difficulty,
                  rank: submitState.rank,
                  score: hud.score,
                  arrived: hud.phase === 'arrived',
                  arrivalYear: hud.worldYear,
                  lightYears: hud.difficulty === 'endless' ? hud.totalEndlessLy : hud.lightYears,
                  endlessLoop: hud.loopNumber,
                  eraLevel: hud.eraIndex + 1,
                  maxCombo: hud.maxCombo,
                  chips: hud.pickedUpgrades.map((u) => u.name),
                } satisfies ShareHighlight)
              : null
          }
          onClose={() => {
            setShowLeaderboard(false);
            setOpenShareDirectly(false);
          }}
        />
      )}

      {/* Ship Hangar Customizer Modal */}
      {showCustomizer && (
        <ShipCustomizerModal
          value={shipCustom}
          onChange={handleUpdateShipCustom}
          onClose={() => setShowCustomizer(false)}
        />
      )}
    </div>
  );
}
