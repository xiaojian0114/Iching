// 占卜历史记录
import { useState, useEffect } from 'react';
import { api } from '../api';
import type { Hexagram } from '../types';

// 简易卦象展示（仅用 binary 字符串，不需要完整 Hexagram 对象）
function SimpleHexagram({ binary }: { binary: string }) {
  const lines = binary.split('').reverse(); // 从上到下显示
  return (
    <div className="simple-hexagram">
      {lines.map((b, i) => (
        <div key={i} className={`simple-yao ${b === '1' ? 'yang' : 'yin'}`}>
          {b === '1' ? '━━━━━' : '━━ ━━'}
        </div>
      ))}
    </div>
  );
}

export default function DivinationHistory({ onSelectHexagram }: { onSelectHexagram: (h: Hexagram) => void }) {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.listDivinationHistory();
      setHistory(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id: number) => {
    try {
      await api.deleteDivinationHistory(id);
      load();
    } catch (e) { console.error(e); }
  };

  const handleClickHexagram = async (id: number) => {
    try {
      const h = await api.getHexagram(id);
      onSelectHexagram(h);
    } catch (e) { console.error(e); }
  };

  if (loading) return <div className="loading">加载中...</div>;

  return (
    <div className="divination-history">
      <div className="section-header">
        <h2>📜 占卜历史</h2>
        <button className="btn-secondary" onClick={load}>刷新</button>
      </div>

      {history.length === 0 ? (
        <div className="empty-state">
          <p>暂无占卜记录</p>
          <p className="hint">进行铜钱占卜或手动排卦后，结果会自动保存到这里</p>
        </div>
      ) : (
        <div className="history-list">
          {history.map((record) => (
            <div key={record.id} className="history-card">
              <div className="history-time">{record.created_at}</div>
              <div className="history-hexagrams">
                <div className="history-hexagram" onClick={() => handleClickHexagram(record.original_id)}>
                  <SimpleHexagram binary={record.lines.join('')} />
                  <span className="hex-label">本卦：{record.original_name}</span>
                </div>
                {record.changed_name && (
                  <>
                    <span className="history-arrow">{'->'}</span>
                    <div className="history-hexagram" onClick={() => record.changed_id && handleClickHexagram(record.changed_id)}>
                      <SimpleHexagram binary={record.lines.map((l:number,i:number) => record.changing_lines.includes(i) ? (1-l) : l).join('')} />
                      <span className="hex-label">变卦：{record.changed_name}</span>
                    </div>
                  </>
                )}
              </div>
              {record.question && <div className="history-question">问：{record.question}</div>}
              {record.changing_lines.length > 0 && (
                <div className="history-changing">变爻：第{record.changing_lines.map((n:number) => n+1).join('、')}爻</div>
              )}
              <button className="btn-delete" onClick={() => handleDelete(record.id)}>删除</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
