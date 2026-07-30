// 卦象展示组件 - 动态爻线
import { useEffect, useState } from 'react';
import type { Hexagram } from '../types';

interface Props {
  hexagram: Hexagram;
  changingLines?: number[]; // 变爻位置 0-5
  animated?: boolean; // 是否播放变卦动画
  label?: string; // 标签：本卦/变卦
}

// 单个爻线渲染
function Yao({ value, isChanging, index, animate }: {
  value: number; isChanging: boolean; index: number; animate: boolean;
}) {
  const isYang = value === 1;
  const delay = index * 0.12;

  return (
    <div
      className={`yao ${isYang ? 'yao-yang' : 'yao-yin'} ${isChanging ? 'yao-changing' : ''} ${animate ? 'yao-animate' : ''}`}
      style={{ animationDelay: `${delay}s` }}
    >
      {isYang ? (
        <div className="yao-line yang-line" />
      ) : (
        <div className="yao-line yin-line">
          <div className="yin-half left" />
          <div className="yin-gap" />
          <div className="yin-half right" />
        </div>
      )}
      {isChanging && (
        <div className="changing-indicator">
          <span className="changing-arrow">⟿</span>
          <span className="changing-text">{isYang ? '阳变阴' : '阴变阳'}</span>
        </div>
      )}
    </div>
  );
}

export default function HexagramDisplay({ hexagram, changingLines = [], animated = false, label }: Props) {
  const lines = hexagram.binary.split('').map(Number);
  // 爻从下到上展示，但DOM从上到下，所以反转
  const displayLines = [...lines].reverse();
  const displayChanging = [...changingLines].reverse();

  const [showAnimation, setShowAnimation] = useState(false);

  useEffect(() => {
    if (animated) {
      setShowAnimation(false);
      const timer = setTimeout(() => setShowAnimation(true), 50);
      return () => clearTimeout(timer);
    }
  }, [hexagram.id, animated]);

  return (
    <div className="hexagram-display">
      {label && <div className="hexagram-label">{label}</div>}
      <div className="hexagram-name">{hexagram.name}</div>
      <div className="hexagram-pinyin">{hexagram.pinyin}</div>
      <div className="hexagram-lines">
        {displayLines.map((val, i) => (
          <Yao
            key={i}
            value={val}
            isChanging={displayChanging.includes(i)}
            index={i}
            animate={showAnimation}
          />
        ))}
      </div>
      <div className="hexagram-trigrams">
        <span className="trigram-label">上卦: {hexagram.upper_trigram}</span>
        <span className="trigram-label">下卦: {hexagram.lower_trigram}</span>
      </div>
    </div>
  );
}
