// 占卜面板 - 手动选择6爻 + 变爻，得到本卦和变卦
import { useState } from 'react';
import type { DivinationResult } from '../types';
import { api } from '../api';
import HexagramDisplay from './HexagramDisplay';
import HexagramDetail from './HexagramDetail';

const LINE_LABELS = ['初', '二', '三', '四', '五', '上'];

export default function DivinationPanel() {
  // 6个爻，从下到上，0=阴 1=阳
  const [lines, setLines] = useState<number[]>([1, 1, 1, 1, 1, 1]);
  // 变爻位置 0-5
  const [changingLines, setChangingLines] = useState<number[]>([]);
  const [result, setResult] = useState<DivinationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [question, setQuestion] = useState('');

  const toggleLine = (i: number) => {
    const newLines = [...lines];
    newLines[i] = newLines[i] === 1 ? 0 : 1;
    setLines(newLines);
    setResult(null);
  };

  const toggleChanging = (i: number) => {
    setChangingLines(prev =>
      prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]
    );
    setResult(null);
  };

  const handleDivine = async () => {
    setLoading(true);
    setError('');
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
    } catch (e: any) {
      setError(e.message || '占卜失败');
    }
    setLoading(false);
  };

  const handleRandom = () => {
    // 模拟三爻占卜法
    const newLines = Array.from({ length: 6 }, () => Math.random() > 0.5 ? 1 : 0);
    const newChanging = Array.from({ length: 6 }, (_, i) =>
      Math.random() < 0.25 ? i : -1
    ).filter(i => i >= 0);
    setLines(newLines);
    setChangingLines(newChanging);
    setResult(null);
  };

  // 展示用（从上到下排列）
  const displayLines = [...lines].reverse().map((v, i) => ({ value: v, originalIndex: 5 - i }));

  return (
    <div className="divination-panel">
      <div className="divine-controls">
        <h2>手动排卦</h2>
        <p className="hint">点击爻线切换阴阳，点击右侧按钮标记变爻</p>

        {!result && (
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

        <div className="divine-lines">
          {displayLines.map(({ value, originalIndex }, i) => (
            <div key={i} className="divine-line-row">
              <span className="line-label-tag">{LINE_LABELS[originalIndex]}爻</span>
              <div
                className={`divine-yao ${value === 1 ? 'yang' : 'yin'} ${changingLines.includes(originalIndex) ? 'changing' : ''}`}
                onClick={() => toggleLine(originalIndex)}
              >
                {value === 1 ? (
                  <div className="divine-yao-line yang" />
                ) : (
                  <div className="divine-yao-line yin">
                    <div className="yin-half" />
                    <div className="yin-gap" />
                    <div className="yin-half" />
                  </div>
                )}
              </div>
              <button
                className={`changing-btn ${changingLines.includes(originalIndex) ? 'active' : ''}`}
                onClick={() => toggleChanging(originalIndex)}
              >
                {changingLines.includes(originalIndex) ? '✓ 变' : '变爻'}
              </button>
            </div>
          ))}
        </div>

        <div className="divine-actions">
          <button className="btn-primary" onClick={handleDivine} disabled={loading}>
            {loading ? '排卦中...' : '开始排卦'}
          </button>
          <button className="btn-secondary" onClick={handleRandom}>
            🎲 随机起卦
          </button>
        </div>
        {error && <p className="error">{error}</p>}
      </div>

      {result && (
        <div className="divine-result">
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
