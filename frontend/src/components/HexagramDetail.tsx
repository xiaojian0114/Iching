// 卦象详情 - 折叠面板 + 错综互卦跳转 + 笔记
import { useState, useEffect } from 'react';
import type { Hexagram, ChangeInfo } from '../types';
import { api } from '../api';
import HexagramDisplay from './HexagramDisplay';

interface Props {
  hexagram: Hexagram;
  changingLines?: number[];
  onSelectHexagram?: (h: Hexagram) => void;
}

interface Interpretation {
  hexagram: Hexagram;
  upper_trigram_detail: any;
  lower_trigram_detail: any;
  lines_analysis: any[];
  judgment_keywords: { word: string; meaning: string }[];
  summary: string;
}

// 可折叠区块
function Collapsible({ title, badge, defaultOpen, children }: { title: string; badge?: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="detail-section collapsible">
      <div className="collapse-header" onClick={() => setOpen(!open)}>
        <h3>{title} {badge && <span className="badge">{badge}</span>}</h3>
        <span className={`collapse-arrow ${open ? 'open' : ''}`}>{open ? '▼' : '▶'}</span>
      </div>
      {open && <div className="collapse-body">{children}</div>}
    </div>
  );
}

export default function HexagramDetail({ hexagram, changingLines = [], onSelectHexagram }: Props) {
  const [changes, setChanges] = useState<ChangeInfo[]>([]);
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [searchResults, setSearchResults] = useState<{title:string;abstract:string;url:string}[]>([]);
  const [searching, setSearching] = useState(false);
  const [interpret, setInterpret] = useState<Interpretation | null>(null);
  const [vernacular, setVernacular] = useState<any>(null);
  const [relations, setRelations] = useState<any>(null);
  const [examples, setExamples] = useState<any[]>([]);
  const [noteContent, setNoteContent] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  useEffect(() => {
    api.getChanges(hexagram.id).then(data => setChanges(data.changes)).catch(() => {});
    api.addStudyLog(hexagram.id, 'view').catch(() => {});
    api.getHexagramExamples(hexagram.id).then(setExamples).catch(() => {});
    api.getNote(hexagram.id).then(data => { setNoteContent(data.content || ''); setNoteSaved(false); }).catch(() => {});
    setInterpret(null);
    setVernacular(null);
    setRelations(null);
    setSearchResults([]);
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
    } catch { setSearchResults([]); }
    setSearching(false);
  };

  const handleInterpret = async () => {
    if (interpret) return;
    try { setInterpret(await api.getHexagramInterpretation(hexagram.id)); } catch {}
  };

  const handleVernacular = async () => {
    if (vernacular) return;
    try { setVernacular(await api.getVernacular(hexagram.id)); } catch {}
  };

  const handleRelations = async () => {
    if (relations) return;
    try { setRelations(await api.getRelations(hexagram.id)); } catch {}
  };

  const handleSaveNote = async () => {
    try {
      await api.saveNote(hexagram.id, noteContent);
      setNoteSaved(true);
      setTimeout(() => setNoteSaved(false), 2000);
    } catch (e) { console.error(e); }
  };

  const handleDeleteNote = async () => {
    try {
      await api.deleteNote(hexagram.id);
      setNoteContent('');
      setNoteSaved(false);
    } catch (e) { console.error(e); }
  };

  const jumpToHexagram = async (id: number) => {
    if (!onSelectHexagram) return;
    try {
      const h = await api.getHexagram(id);
      onSelectHexagram(h);
    } catch (e) { console.error(e); }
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

      <Collapsible title="卦辞" defaultOpen>
        <p className="judgment-text">{hexagram.judgment}</p>
        <button className="search-btn" onClick={() => handleSearch('')}>🔍 联网验证卦辞</button>
      </Collapsible>

      <Collapsible title="大象传" defaultOpen>
        <p className="image-text">{hexagram.image}</p>
      </Collapsible>

      <Collapsible title="爻辞" badge={changingLines.length > 0 ? `变爻: ${changingLines.map(l => lineLabels[l]).join('、')}` : undefined} defaultOpen>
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
      </Collapsible>

      <Collapsible title="结构化解读" defaultOpen={false}>
        <div className="detail-btn-row">
          <button className="search-btn" onClick={handleInterpret}>📖 加载解读</button>
          <button className="search-btn" onClick={handleVernacular}>📝 加载白话</button>
        </div>
        {interpret && (
          <div className="interpret-panel">
            <p className="interpret-summary">{interpret.summary}</p>
            <div className="interpret-sub">
              <h4>上下卦分析</h4>
              <div className="trigram-pair">
                <div className="trigram-pair-item">
                  <span className="trigram-pair-label">下卦（内卦）</span>
                  <span className="trigram-pair-name">{interpret.lower_trigram_detail.name} · {interpret.lower_trigram_detail.nature}</span>
                  <p>{interpret.lower_trigram_detail.description}</p>
                </div>
                <div className="trigram-pair-item">
                  <span className="trigram-pair-label">上卦（外卦）</span>
                  <span className="trigram-pair-name">{interpret.upper_trigram_detail.name} · {interpret.upper_trigram_detail.nature}</span>
                  <p>{interpret.upper_trigram_detail.description}</p>
                </div>
              </div>
            </div>
            {interpret.judgment_keywords.length > 0 && (
              <div className="interpret-sub">
                <h4>卦辞关键词</h4>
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
        {vernacular && (
          <div className="vernacular-panel">
            <div className="vernacular-block">
              <h4>卦辞白话</h4>
              <p className="judgment-text">{hexagram.judgment}</p>
              <p className="vernacular-text">{vernacular.judgment}</p>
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
      </Collapsible>

      <Collapsible title="错综互卦" defaultOpen={false}>
        <div className="detail-btn-row">
          <button className="search-btn" onClick={handleRelations}>🔄 加载卦象关系</button>
        </div>
        {relations && (
          <div className="relations-panel">
            <div className="relations-grid">
              <div className="relation-item">
                <h4>错卦（阴阳全反）</h4>
                <p className="relation-explain">将本卦所有爻阴阳互换。代表从反面看问题。</p>
                {relations.cuogua ? (
                  <div className="relation-hex clickable" onClick={() => jumpToHexagram(relations.cuogua.id)}>
                    <HexagramDisplay hexagram={relations.cuogua} label="错卦" />
                  </div>
                ) : <p>无</p>}
              </div>
              <div className="relation-item">
                <h4>综卦（上下颠倒）</h4>
                <p className="relation-explain">将本卦上下翻转。代表换个角度看待同一事物。</p>
                {relations.zonggua ? (
                  <div className="relation-hex clickable" onClick={() => jumpToHexagram(relations.zonggua.id)}>
                    <HexagramDisplay hexagram={relations.zonggua} label="综卦" />
                  </div>
                ) : <p>无</p>}
              </div>
              <div className="relation-item">
                <h4>互卦（内在之卦）</h4>
                <p className="relation-explain">取2-3-4爻和3-4-5爻组成新卦。揭示事物内在趋势。</p>
                {relations.hugua ? (
                  <div className="relation-hex clickable" onClick={() => jumpToHexagram(relations.hugua.id)}>
                    <HexagramDisplay hexagram={relations.hugua} label="互卦" />
                  </div>
                ) : <p>无</p>}
              </div>
            </div>
          </div>
        )}
      </Collapsible>

      <Collapsible title="六爻变卦一览" defaultOpen={false}>
        <div className="changes-grid">
          {changes.map((c, i) => {
            const isChanging = changingLines.includes(c.changing_line);
            return (
              <div key={i} className={`change-card ${isChanging ? 'change-active' : ''}`} onClick={() => jumpToHexagram(c.changed_hexagram.id)} style={{cursor: 'pointer'}}>
                <div className="change-line-label">{lineLabels[c.changing_line]}爻变</div>
                <div className="change-name">{c.changed_hexagram.name}</div>
                <div className="change-judgment">{c.changed_hexagram.judgment.substring(0, 20)}...</div>
              </div>
            );
          })}
        </div>
      </Collapsible>

      {examples.length > 0 && (
        <Collapsible title="经典卜例" defaultOpen={false}>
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
        </Collapsible>
      )}

      <Collapsible title="📒 个人笔记" defaultOpen>
        <p className="hint">记录你对此卦的理解和感悟，保存后下次打开还在</p>
        <textarea
          className="note-textarea"
          placeholder={`写下你对${hexagram.name}卦的理解...`}
          value={noteContent}
          onChange={(e) => setNoteContent(e.target.value)}
          rows={4}
        />
        <div className="note-actions">
          <button className="btn-primary" onClick={handleSaveNote}>
            {noteSaved ? '✅ 已保存' : '保存笔记'}
          </button>
          {noteContent && (
            <button className="btn-delete" onClick={handleDeleteNote}>删除</button>
          )}
        </div>
      </Collapsible>

      {(searching || searchResults.length > 0) && (
        <Collapsible title="联网验证结果" defaultOpen>
          {searching && <p className="searching">搜索中...</p>}
          {searchResults.map((r, i) => (
            <div key={i} className="search-result-item">
              <h4>{r.title}</h4>
              <p>{r.abstract}</p>
              {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer">查看原文 ⟶</a>}
            </div>
          ))}
          {searchResults.length === 0 && !searching && <p>暂无结果</p>}
        </Collapsible>
      )}
    </div>
  );
}
