// 卦象列表 - 浏览全部64卦
import { useState, useEffect } from 'react';
import { api } from '../api';
import type { Hexagram } from '../types';

interface Props {
  onSelect: (hexagram: Hexagram) => void;
}

export default function HexagramList({ onSelect }: Props) {
  const [list, setList] = useState<{id:number;name:string;pinyin:string;binary:string}[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.listHexagrams()
      .then(setList)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = list.filter(h =>
    h.name.includes(search) || h.pinyin.toLowerCase().includes(search.toLowerCase())
  );

  // 渲染小卦象
  const renderMini = (binary: string) => {
    const lines = binary.split('').reverse();
    return (
      <div className="mini-hexagram">
        {lines.map((b, i) => (
          <div key={i} className={`mini-yao ${b === '1' ? 'mini-yang' : 'mini-yin'}`}>
            {b === '1' ? <div className="mini-line yang" /> : (
              <div className="mini-line yin">
                <div className="mini-half" />
                <div className="mini-half" />
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="hexagram-list">
      <div className="list-header">
        <h2>64卦全览</h2>
        <input
          className="search-input"
          placeholder="搜索卦名或拼音..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>
      {loading ? (
        <p className="loading">加载中...</p>
      ) : (
        <div className="list-grid">
          {filtered.map(h => (
            <div key={h.id} className="list-card" onClick={() => api.getHexagram(h.id).then(onSelect)}>
              {renderMini(h.binary)}
              <div className="list-card-info">
                <span className="list-card-name">第{h.id}卦 {h.name}</span>
                <span className="list-card-pinyin">{h.pinyin}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
