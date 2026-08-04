import { useState } from 'react';
import HexagramList from './components/HexagramList';
import HexagramDetail from './components/HexagramDetail';
import DivinationPanel from './components/DivinationPanel';
import CoinDivination from './components/CoinDivination';
import LearningGuide from './components/LearningGuide';
import DailyHexagram from './components/DailyHexagram';
import QuizMode from './components/QuizMode';
import DivinationHistory from './components/DivinationHistory';
import SearchPanel from './components/SearchPanel';
import type { Hexagram } from './types';

type Tab = 'daily' | 'guide' | 'browse' | 'divine' | 'history' | 'quiz' | 'learn';
type DivineMode = 'manual' | 'coin';

export default function App() {
  const [tab, setTab] = useState<Tab>('daily');
  const [selected, setSelected] = useState<Hexagram | null>(null);
  const [divineMode, setDivineMode] = useState<DivineMode>('coin');
  const [browseView, setBrowseView] = useState<'list' | 'search'>('list');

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
          <button className={tab === 'browse' ? 'tab active' : 'tab'} onClick={() => setTab('browse')}>浏览搜索</button>
          <button className={tab === 'divine' ? 'tab active' : 'tab'} onClick={() => setTab('divine')}>占卜</button>
          <button className={tab === 'history' ? 'tab active' : 'tab'} onClick={() => setTab('history')}>占卜历史</button>
          <button className={tab === 'quiz' ? 'tab active' : 'tab'} onClick={() => setTab('quiz')}>测验</button>
          {selected && <button className={tab === 'learn' ? 'tab active' : 'tab'} onClick={() => setTab('learn')}>卦象详解</button>}
        </nav>
      </header>

      <main className="app-main">
        {tab === 'daily' && <DailyHexagram onSelectHexagram={selectHexagram} />}
        {tab === 'guide' && <LearningGuide />}
        {tab === 'browse' && (
          <>
            <div className="sub-tabs">
              <button className={browseView === 'list' ? 'sub-tab active' : 'sub-tab'} onClick={() => setBrowseView('list')}>卦象列表</button>
              <button className={browseView === 'search' ? 'sub-tab active' : 'sub-tab'} onClick={() => setBrowseView('search')}>搜索</button>
            </div>
            {browseView === 'list' && <HexagramList onSelect={selectHexagram} />}
            {browseView === 'search' && <SearchPanel onSelectHexagram={selectHexagram} />}
          </>
        )}
        {tab === 'divine' && (
          <>
            <div className="sub-tabs">
              <button className={divineMode === 'coin' ? 'sub-tab active' : 'sub-tab'} onClick={() => setDivineMode('coin')}>铜钱占卜</button>
              <button className={divineMode === 'manual' ? 'sub-tab active' : 'sub-tab'} onClick={() => setDivineMode('manual')}>手动排卦</button>
            </div>
            {divineMode === 'coin' && <CoinDivination />}
            {divineMode === 'manual' && <DivinationPanel />}
          </>
        )}
        {tab === 'history' && <DivinationHistory onSelectHexagram={selectHexagram} />}
        {tab === 'quiz' && <QuizMode />}
        {tab === 'learn' && selected && <HexagramDetail hexagram={selected} onSelectHexagram={selectHexagram} />}
        {tab === 'learn' && !selected && (
          <div className="empty-state">
            <h2>请先从"浏览搜索"选择一个卦</h2>
            <button className="btn-primary" onClick={() => setTab('browse')}>去浏览</button>
          </div>
        )}
      </main>

      <footer className="app-footer">
        <p>周易64卦学习工具 v1.0.1 | 本卦 · 变卦 · 白话 · 错综互卦 · 占卜历史 · 笔记 · 搜索</p>
      </footer>
    </div>
  );
}
