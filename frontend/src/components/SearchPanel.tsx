// 卦象搜索
import { useState } from 'react';
import { api } from '../api';
import type { Hexagram } from '../types';

export default function SearchPanel({ onSelectHexagram }: { onSelectHexagram: (h: Hexagram) => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const data = await api.searchHexagrams(query.trim());
      setResults(data.results);
      setSearched(true);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const handleResultClick = async (id: number) => {
    try {
      const h = await api.getHexagram(id);
      onSelectHexagram(h);
    } catch (e) { console.error(e); }
  };

  return (
    <div className="search-panel">
      <div className="section-header">
        <h2>🔍 卦象搜索</h2>
      </div>

      <div className="search-box">
        <input
          type="text"
          placeholder="搜索卦名、卦辞、爻辞..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          className="search-input"
        />
        <button className="btn-primary" onClick={handleSearch} disabled={loading}>
          {loading ? '搜索中...' : '搜索'}
        </button>
      </div>

      {searched && (
        <div className="search-results">
          <p className="search-count">找到 {results.length} 条结果</p>
          {results.length === 0 ? (
            <div className="empty-state"><p>未找到匹配的卦</p></div>
          ) : (
            results.map((r) => (
              <div key={r.id} className="search-result-card" onClick={() => handleResultClick(r.id)}>
                <div className="result-header">
                  <span className="result-name">{r.name}</span>
                  <span className="result-pinyin">{r.pinyin}</span>
                </div>
                <div className="result-judgment">{r.judgment?.substring(0, 60)}...</div>
                <div className="result-matched">
                  {r.matched?.map((m: string, i: number) => (
                    <span key={i} className="match-tag">{m}</span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
