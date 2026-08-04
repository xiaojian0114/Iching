// 铜钱占卜法 - 三次抛掷得一爻，六次得一卦
import { useState, useRef } from 'react';
import type { DivinationResult } from '../types';
import { api } from '../api';
import HexagramDisplay from './HexagramDisplay';
import HexagramDetail from './HexagramDetail';

const LINE_LABELS = ['初', '二', '三', '四', '五', '上'];

interface CoinThrow {
  coins: number[]; // 三枚铜钱，1=正面(字)，0=反面
  value: number;   // 2少阳 3少阴 6老阴 9老阳
  isChanging: boolean;
  lineType: string; // 'yang' | 'yin' | 'changing-yang' | 'changing-yin'
}

export default function CoinDivination() {
  const [throws, setThrows] = useState<CoinThrow[]>([]);
  const [result, setResult] = useState<DivinationResult | null>(null);
  const [throwing, setThrowing] = useState(false);
  const [currentCoins, setCurrentCoins] = useState<number[]>([0, 0, 0]);
  const [question, setQuestion] = useState('');

  const throwCoins = () => {
    if (throwing || throws.length >= 6) return;
    setThrowing(true);

    // 模拟三枚铜钱
    const coins = [Math.random() > 0.5 ? 1 : 0, Math.random() > 0.5 ? 1 : 0, Math.random() > 0.5 ? 1 : 0];
    setCurrentCoins(coins);

    // 正面数(字面)：3个正面=老阳(9), 2个正面=少阴(7), 1个正面=少阳(8), 0个正面=老阴(6)
    const heads = coins.filter(c => c === 1).length;
    let value: number;
    let isChanging = false;
    let lineType: string;

    if (heads === 3) {
      value = 9; isChanging = true; lineType = 'changing-yang'; // 老阳
    } else if (heads === 2) {
      value = 7; lineType = 'yang'; // 少阳
    } else if (heads === 1) {
      value = 8; lineType = 'yin'; // 少阴
    } else {
      value = 6; isChanging = true; lineType = 'changing-yin'; // 老阴
    }

    const newThrow: CoinThrow = { coins, value, isChanging, lineType };

    setTimeout(() => {
      setThrows(prev => [...prev, newThrow]);
      setThrowing(false);

      // 6次完成
      if (throws.length + 1 === 6) {
        finishDivination([...throws, newThrow]);
      }
    }, 800);
  };

  const finishDivination = async (allThrows: CoinThrow[]) => {
    // 从下到上构建爻
    const lines = allThrows.map(t => (t.value === 9 || t.value === 7) ? 1 : 0);
    const changingLines = allThrows.map((t, i) => t.isChanging ? i : -1).filter(i => i >= 0);

    try {
      const res = await api.divine(lines, changingLines);
      setResult(res);
      // 保存到占卜历史
      api.saveDivinationHistory({
        original_id: res.original.id,
        changed_id: res.changed?.id ?? null,
        lines,
        changing_lines: changingLines,
        question,
      }).catch(() => {});
    } catch (e) {
      console.error(e);
    }
  };

  const reset = () => {
    setThrows([]);
    setResult(null);
    setCurrentCoins([0, 0, 0]);
  };

  const currentStep = throws.length;

  return (
    <div className="coin-divination">
      <div className="coin-panel">
        <h2>铜钱占卜法</h2>
        <p className="hint">三枚铜钱同时抛掷，看正面(字)数量：<br/>
          ☰ 三正面 = 老阳（变爻）&nbsp; ☱ 两正面 = 少阴 &nbsp; ☱ 一正面 = 少阳 &nbsp; ☰ 零正面 = 老阴（变爻）</p>

        {throws.length === 0 && !result && (
          <div className="question-input-row">
            <input
              type="text"
              className="search-input"
              placeholder="所占之事（可选，记录在历史中方便回看）"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
          </div>
        )}

        {/* 铜钱动画区 */}
        <div className="coin-area">
          <div className={`coins ${throwing ? 'throwing' : ''}`}>
            {currentCoins.map((c, i) => (
              <div key={i} className={`coin ${c === 1 ? 'heads' : 'tails'}`} style={{ animationDelay: `${i * 0.1}s` }}>
                <span className="coin-face">{c === 1 ? '字' : '背'}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 正在构建的卦象 */}
        <div className="building-hexagram">
          {throws.length > 0 && <div className="building-label">已得 {throws.length} 爻</div>}
          <div className="building-lines">
            {/* 从上到下显示，但数组从下到上 */}
            {[0,1,2,3,4,5].map(i => {
              const throwIdx = 5 - i; // 显示从上到下，但数据从下到上
              const t = throws[throwIdx];
              if (!t) return <div key={i} className="building-yao empty">- - -</div>;
              return (
                <div key={i} className={`building-yao ${t.lineType}`}>
                  {t.value === 9 || t.value === 7 ? '━━━━━' : '━━ ━━'}
                  {t.isChanging && <span className="changing-mark"> ◆变</span>}
                  <span className="yao-throw-label">{LINE_LABELS[throwIdx]}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="coin-actions">
          {throws.length < 6 && !result && (
            <button className="btn-primary" onClick={throwCoins} disabled={throwing}>
              {throwing ? '抛掷中...' : `抛掷第 ${currentStep + 1} 次`}
            </button>
          )}
          {throws.length >= 6 && !result && <p className="loading">排卦中...</p>}
          {result && <button className="btn-secondary" onClick={reset}>重新占卜</button>}
        </div>
      </div>

      {/* 结果 */}
      {result && (
        <div className="coin-result">
          <div className="result-display">
            <HexagramDisplay hexagram={result.original} changingLines={result.changing_lines} animated label="本卦" />
            {result.changed && (
              <>
                <div className="change-arrow-big animated-arrow">⟶</div>
                <HexagramDisplay hexagram={result.changed} animated label="变卦" />
              </>
            )}
          </div>
          <HexagramDetail hexagram={result.original} changingLines={result.changing_lines} />
          {result.changed && (
            <div className="changed-detail">
              <h3>变卦详情: {result.changed.name}</h3>
              <HexagramDetail hexagram={result.changed} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
