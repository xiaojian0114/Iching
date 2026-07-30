// 每日一卦 + 学习进度
import { useState, useEffect } from 'react';
import { api } from '../api';
import type { Hexagram } from '../types';
import HexagramDisplay from './HexagramDisplay';

interface Props {
  onSelectHexagram: (h: Hexagram) => void;
}

export default function DailyHexagram({ onSelectHexagram }: Props) {
  const [daily, setDaily] = useState<any>(null);
  const [progress, setProgress] = useState<any>(null);

  useEffect(() => {
    api.getDaily().then(setDaily).catch(() => {});
    api.getStudyProgress().then(setProgress).catch(() => {});
  }, []);

  if (!daily) return <div className="loading">加载中...</div>;

  return (
    <div className="daily-section">
      {/* 每日一卦 */}
      <div className="daily-card">
        <div className="daily-header">
          <h2>每日一卦</h2>
          <span className="daily-date">{daily.date}</span>
        </div>
        {daily.hexagram && (
          <div className="daily-content" onClick={() => onSelectHexagram(daily.hexagram)}>
            <HexagramDisplay hexagram={daily.hexagram} animated label={`第${daily.hexagram.id}卦`} />
            <div className="daily-vernacular">
              <h4>白话卦辞</h4>
              <p>{daily.vernacular?.judgment || '暂无翻译'}</p>
            </div>
            <p className="hint">点击查看详情 →</p>
          </div>
        )}
      </div>

      {/* 学习进度 */}
      {progress && (
        <div className="progress-card">
          <h2>学习进度</h2>
          <div className="progress-bar-container">
            <div className="progress-bar" style={{ width: `${progress.progress_percent}%` }} />
            <span className="progress-text">{progress.progress_percent}%</span>
          </div>
          <div className="progress-stats">
            <div className="stat-item">
              <span className="stat-num">{progress.viewed_count}</span>
              <span className="stat-label">已浏览</span>
            </div>
            <div className="stat-item">
              <span className="stat-num">{progress.divined_count}</span>
              <span className="stat-label">已占卜</span>
            </div>
            <div className="stat-item">
              <span className="stat-num">{64 - progress.viewed_count}</span>
              <span className="stat-label">未浏览</span>
            </div>
            <div className="stat-item">
              <span className="stat-num">{progress.total_logs}</span>
              <span className="stat-label">总记录</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
