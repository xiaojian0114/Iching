import { useState } from 'react';
import HexagramList from './components/HexagramList';
import HexagramDetail from './components/HexagramDetail';
import DivinationPanel from './components/DivinationPanel';
import CoinDivination from './components/CoinDivination';
import LearningGuide from './components/LearningGuide';
import DailyHexagram from './components/DailyHexagram';
import QuizMode from './components/QuizMode';
import type { Hexagram } from './types';

type Tab = 'daily' | 'guide' | 'browse' | 'divine' | 'coin' | 'learn' | 'quiz';

export default function App() {
  const [tab, setTab] = useState<Tab>('daily');
  const [selected, setSelected] = useState<Hexagram | null>(null);

  const selectHexagram = (h: Hexagram) => {
    setSelected(h);
    setTab('learn');
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>☰ 周易64卦学习 ☷</h1>
        <nav className="tabs">
          <button className={tab === 'daily' ? 'tab active' : 'tab'} onClick={() => setTab('daily')}>每日一卦</button>
          <button className={tab === 'guide' ? 'tab active' : 'tab'} onClick={() => setTab('guide')}>入门引导</button>
          <button className={tab === 'browse' ? 'tab active' : 'tab'} onClick={() => setTab('browse')}>浏览卦象</button>
          <button className={tab === 'divine' ? 'tab active' : 'tab'} onClick={() => setTab('divine')}>手动排卦</button>
          <button className={tab === 'coin' ? 'tab active' : 'tab'} onClick={() => setTab('coin')}>铜钱占卜</button>
          <button className={tab === 'quiz' ? 'tab active' : 'tab'} onClick={() => setTab('quiz')}>测验模式</button>
          <button className={tab === 'learn' ? 'tab active' : 'tab'} onClick={() => setTab('learn')}>卦象详解</button>
        </nav>
      </header>

      <main className="app-main">
        {tab === 'daily' && <DailyHexagram onSelectHexagram={selectHexagram} />}
        {tab === 'guide' && <LearningGuide />}
        {tab === 'browse' && <HexagramList onSelect={selectHexagram} />}
        {tab === 'divine' && <DivinationPanel />}
        {tab === 'coin' && <CoinDivination />}
        {tab === 'quiz' && <QuizMode />}
        {tab === 'learn' && selected && <HexagramDetail hexagram={selected} />}
        {tab === 'learn' && !selected && (
          <div className="empty-state">
            <h2>请先从"浏览卦象"选择一个卦</h2>
            <button className="btn-primary" onClick={() => setTab('browse')}>去浏览</button>
          </div>
        )}
      </main>

      <footer className="app-footer">
        <p>周易64卦学习工具 | 本卦 · 变卦 · 白话 · 错综互卦 · 经典卜例 · 测验</p>
      </footer>
    </div>
  );
}
