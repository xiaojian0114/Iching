// 卦象详情 - 卦辞、爻辞、变卦展示 + 结构化解读 + 白话翻译 + 错综互卦 + 经典卜例
import { useState, useEffect } from 'react';
import type { Hexagram, ChangeInfo } from '../types';
import { api } from '../api';
import HexagramDisplay from './HexagramDisplay';

interface Props {
  hexagram: Hexagram;
  changingLines?: number[];
}

interface Interpretation {
  hexagram: Hexagram;
  upper_trigram_detail: any;
  lower_trigram_detail: any;
  lines_analysis: any[];
  judgment_keywords: { word: string; meaning: string }[];
  summary: string;
}

export default function HexagramDetail({ hexagram, changingLines = [] }: Props) {
  const [changes, setChanges] = useState<ChangeInfo[]>([]);
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [searchResults, setSearchResults] = useState<{title:string;abstract:string;url:string}[]>([]);
  const [searching, setSearching] = useState(false);
  const [interpret, setInterpret] = useState<Interpretation | null>(null);
  const [showInterpret, setShowInterpret] = useState(false);
  const [vernacular, setVernacular] = useState<any>(null);
  const [showVernacular, setShowVernacular] = useState(false);
  const [relations, setRelations] = useState<any>(null);
  const [showRelations, setShowRelations] = useState(false);
  const [examples, setExamples] = useState<any[]>([]);

  useEffect(() => {
    api.getChanges(hexagram.id).then(data => setChanges(data.changes)).catch(() => {});
    api.addStudyLog(hexagram.id, 'view').catch(() => {});
    api.getHexagramExamples(hexagram.id).then(setExamples).catch(() => {});
    setInterpret(null);
    setShowInterpret(false);
    setVernacular(null);
    setShowVernacular(false);
    setRelations(null);
    setShowRelations(false);
  }, [hexagram.id]);

  const lineLabels = ['初', '二', '三', '四', '五', '上'];
  const lineNames = hexagram.binary.split('').map((b, i) => {
    const isYang = b === '1';
    const label = lineLabels[i];
    if (i === 0) return isYang ? '初九' : '初六';
    if (i === 5) return isYang ? '上九' : '上六';
    return isYang ? `九${label}` : `六${label}`;
  });

  const handleSearch = async (lineText: string) => {
    setSearching(true);
    try {
      const data = await api.searchInterpretation(hexagram.name, lineText);
      setSearchResults(data.results);
    } catch {
      setSearchResults([]);
    }
    setSearching(false);
  };

  const handleInterpret = async () => {
    if (interpret) { setShowInterpret(!showInterpret); return; }
    try {
      const data = await api.getHexagramInterpretation(hexagram.id);
      setInterpret(data);
      setShowInterpret(true);
    } catch { setShowInterpret(false); }
  };

  const handleVernacular = async () => {
    if (vernacular) { setShowVernacular(!showVernacular); return; }
    try {
      const data = await api.getVernacular(hexagram.id);
      setVernacular(data);
      setShowVernacular(true);
    } catch { setShowVernacular(false); }
  };

  const handleRelations = async () => {
    if (relations) { setShowRelations(!showRelations); return; }
    try {
      const data = await api.getRelations(hexagram.id);
      setRelations(data);
      setShowRelations(true);
    } catch { setShowRelations(false); }
  };

  return (
    <div className="hexagram-detail">
      <div className="detail-top">
        <HexagramDisplay hexagram={hexagram} changingLines={changingLines} animated label="本卦" />
        {changingLines.length > 0 && changes.length > 0 && (
          <div className="change-arrow-big">⟶</div>
        )}
        {changingLines.length > 0 && (() => {
          const firstChange = changes.find(c => changingLines.includes(c.changing_line));
          if (firstChange) return <HexagramDisplay hexagram={firstChange.changed_hexagram} animated label="变卦" />;
          return null;
        })()}
      </div>

      {/* 结构化解读 */}
      <div className="detail-section">
        <h3>卦象总览</h3>
        <div className="detail-btn-row">
          <button className="search-btn" onClick={handleInterpret}>
            {showInterpret ? '收起解读' : '📖 结构化解读'}
          </button>
          <button className="search-btn" onClick={handleVernacular}>
            {showVernacular ? '收起白话' : '📝 白话翻译'}
          </button>
          <button className="search-btn" onClick={handleRelations}>
            {showRelations ? '收起卦象关系' : '🔄 错综互卦'}
          </button>
        </div>

        {showInterpret && interpret && (
          <div className="interpret-panel">
            <p className="interpret-summary">{interpret.summary}</p>
            <div className="interpret-sub">
              <h4>上下卦分析</h4>
              <div className="trigram-pair">
                <div className="trigram-pair-item">
                  <span className="trigram-pair-label">下卦（内卦）</span>
                  <span className="trigram-pair-name">{interpret.lower_trigram_detail.name} · {interpret.lower_trigram_detail.nature}</span>
                  <p>{interpret.lower_trigram_detail.description}</p>
                  <p className="trigram-pair-info">属性：{interpret.lower_trigram_detail.attribute} | 五行：{interpret.lower_trigram_detail.element} | 方位：{interpret.lower_trigram_detail.direction}</p>
                </div>
                <div className="trigram-pair-item">
                  <span className="trigram-pair-label">上卦（外卦）</span>
                  <span className="trigram-pair-name">{interpret.upper_trigram_detail.name} · {interpret.upper_trigram_detail.nature}</span>
                  <p>{interpret.upper_trigram_detail.description}</p>
                  <p className="trigram-pair-info">属性：{interpret.upper_trigram_detail.attribute} | 五行：{interpret.upper_trigram_detail.element} | 方位：{interpret.upper_trigram_detail.direction}</p>
                </div>
              </div>
            </div>
            {interpret.judgment_keywords.length > 0 && (
              <div className="interpret-sub">
                <h4>卦辞关键词解析</h4>
                <div className="interpret-keywords">
                  {interpret.judgment_keywords.map((k, i) => (
                    <span key={i} className="interpret-keyword">{k.word} = {k.meaning}</span>
                  ))}
                </div>
              </div>
            )}
            <div className="interpret-sub">
              <h4>爻位中正分析</h4>
              <div className="lines-analysis">
                {interpret.lines_analysis.slice().reverse().map((la, i) => (
                  <div key={i} className={`line-analysis-row ${la.is_center && la.is_correct ? 'row-excellent' : ''}`}>
                    <span className="la-name">{la.name}</span>
                    <span className="la-pos">{la.position}</span>
                    <span className={`la-note ${la.is_center && la.is_correct ? 'note-good' : ''}`}>{la.position_note}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 白话翻译 */}
        {showVernacular && vernacular && (
          <div className="vernacular-panel">
            <div className="vernacular-block">
              <h4>卦辞白话</h4>
              <p className="judgment-text">{hexagram.judgment}</p>
              <p className="vernacular-text">{vernacular.judgment}</p>
            </div>
            <div className="vernacular-block">
              <h4>大象传白话</h4>
              <p className="image-text">{hexagram.image}</p>
              <p className="vernacular-text">{vernacular.image}</p>
            </div>
            <div className="vernacular-block">
              <h4>爻辞白话</h4>
              {hexagram.line_texts.map((text, i) => (
                <div key={i} className="vernacular-line">
                  <span className="line-name">{lineNames[i]}</span>
                  <div>
                    <p className="line-original">{text}</p>
                    <p className="vernacular-text">{vernacular.lines[i]}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 错综互卦 */}
        {showRelations && relations && (
          <div className="relations-panel">
            <div className="relations-grid">
              <div className="relation-item">
                <h4>错卦（阴阳全反）</h4>
                <p className="relation-explain">将本卦所有爻阴阳互换。代表从反面看问题。</p>
                {relations.cuogua ? (
                  <div className="relation-hex" onClick={() => window.location.reload()}>
                    <HexagramDisplay hexagram={relations.cuogua} label="错卦" />
                  </div>
                ) : <p>无</p>}
              </div>
              <div className="relation-item">
                <h4>综卦（上下颠倒）</h4>
                <p className="relation-explain">将本卦上下翻转。代表换个角度看待同一事物。</p>
                {relations.zonggua ? (
                  <HexagramDisplay hexagram={relations.zonggua} label="综卦" />
                ) : <p>无</p>}
              </div>
              <div className="relation-item">
                <h4>互卦（内在之卦）</h4>
                <p className="relation-explain">取2-3-4爻和3-4-5爻组成新卦。揭示事物内在趋势。</p>
                {relations.hugua ? (
                  <HexagramDisplay hexagram={relations.hugua} label="互卦" />
                ) : <p>无</p>}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="detail-section">
        <h3>卦辞</h3>
        <p className="judgment-text">{hexagram.judgment}</p>
        {vernacular && showVernacular && <p className="vernacular-text">{vernacular.judgment}</p>}
        <button className="search-btn" onClick={() => handleSearch('')}>🔍 联网验证卦辞</button>
      </div>

      <div className="detail-section">
        <h3>大象传</h3>
        <p className="image-text">{hexagram.image}</p>
      </div>

      <div className="detail-section">
        <h3>爻辞 {changingLines.length > 0 && <span className="badge">变爻: {changingLines.map(l => lineLabels[l]).join('、')}</span>}</h3>
        <div className="line-texts">
          {hexagram.line_texts.map((text, i) => {
            const displayIdx = 5 - i;
            const isChanging = changingLines.includes(displayIdx);
            return (
              <div
                key={i}
                className={`line-text-row ${isChanging ? 'line-changing' : ''} ${activeLine === i ? 'line-active' : ''}`}
                onClick={() => { setActiveLine(i); handleSearch(text); }}
              >
                <span className="line-name">{lineNames[i]}</span>
                <span className="line-content">{text}</span>
                {isChanging && <span className="changing-badge">变</span>}
              </div>
            );
          })}
        </div>
        <p className="hint">💡 点击任意爻辞可联网搜索解读</p>
      </div>

      {/* 变卦列表 */}
      <div className="detail-section">
        <h3>六爻变卦一览</h3>
        <div className="changes-grid">
          {changes.map((c, i) => {
            const isChanging = changingLines.includes(c.changing_line);
            return (
              <div key={i} className={`change-card ${isChanging ? 'change-active' : ''}`}>
                <div className="change-line-label">{lineLabels[c.changing_line]}爻变</div>
                <div className="change-name">{c.changed_hexagram.name}</div>
                <div className="change-judgment">{c.changed_hexagram.judgment.substring(0, 20)}...</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 经典卜例 */}
      {examples.length > 0 && (
        <div className="detail-section">
          <h3>经典卜例</h3>
          {examples.map((e, i) => (
            <div key={i} className="example-card">
              <div className="example-header">
                <span className="example-title">{e.title}</span>
                <span className="example-era">{e.era}</span>
              </div>
              <p className="example-story">{e.story}</p>
              <p className="example-lesson">💡 {e.lesson}</p>
            </div>
          ))}
        </div>
      )}

      {/* 搜索结果 */}
      {(searching || searchResults.length > 0) && (
        <div className="detail-section">
          <h3>联网验证结果</h3>
          {searching && <p className="searching">搜索中...</p>}
          {searchResults.map((r, i) => (
            <div key={i} className="search-result-item">
              <h4>{r.title}</h4>
              <p>{r.abstract}</p>
              {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer">查看原文 ⟶</a>}
            </div>
          ))}
          {searchResults.length === 0 && !searching && <p>暂无结果</p>}
        </div>
      )}
    </div>
  );
}
