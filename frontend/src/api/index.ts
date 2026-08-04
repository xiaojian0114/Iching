// API 请求封装
import type { Hexagram, ChangeInfo, DivinationResult, SearchResult, StudyLog } from '../types';

// 开发模式走 Vite proxy (/api -> 127.0.0.1:8000)
// 打包后(Electron)直接请求后端
const BASE = window.location.protocol === 'file:'
  ? 'http://127.0.0.1:8000/api'
  : '/api';

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || '请求失败');
  }
  return res.json();
}

export const api = {
  // 获取全部卦列表
  listHexagrams: () =>
    fetchJSON<{id:number;name:string;pinyin:string;binary:string}[]>(`${BASE}/hexagrams`),

  // 获取单个卦
  getHexagram: (id: number) =>
    fetchJSON<Hexagram>(`${BASE}/hexagrams/${id}`),

  // 按名获取
  getHexagramByName: (name: string) =>
    fetchJSON<Hexagram>(`${BASE}/hexagrams/name/${name}`),

  // 获取所有变卦
  getChanges: (id: number) =>
    fetchJSON<{original: Hexagram; changes: ChangeInfo[]}>(`${BASE}/hexagrams/${id}/changes`),

  // 占卜
  divine: (lines: number[], changingLines: number[]) =>
    fetchJSON<DivinationResult>(`${BASE}/divine`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lines, changing_lines: changingLines }),
    }),

  // 搜索验证
  validateHexagram: (name: string) =>
    fetchJSON<{query:string; results: SearchResult[]}>(`${BASE}/search/validate?hexagram_name=${encodeURIComponent(name)}`),

  // 搜索解读
  searchInterpretation: (name: string, lineText?: string) =>
    fetchJSON<{query:string; results: SearchResult[]}>(`${BASE}/search/interpretation?hexagram_name=${encodeURIComponent(name)}&line_text=${encodeURIComponent(lineText||'')}`),

  // 搜索背景知识
  searchContext: (keyword: string) =>
    fetchJSON<{query:string; results: SearchResult[]}>(`${BASE}/search/context?keyword=${encodeURIComponent(keyword)}`),

  // 学习记录
  getStudyLog: () =>
    fetchJSON<StudyLog[]>(`${BASE}/study/log`),

  addStudyLog: (hexagramId: number, action: string = 'view') =>
    fetchJSON<{status:string}>(`${BASE}/study/log?hexagram_id=${hexagramId}&action=${action}`, { method: 'POST' }),

  // ========== 知识库 ==========

  getLearningSteps: () =>
    fetchJSON<any[]>(`${BASE}/knowledge/steps`),

  getYinYang: () =>
    fetchJSON<any>(`${BASE}/knowledge/yin-yang`),

  getTrigramDetails: () =>
    fetchJSON<Record<string, any>>(`${BASE}/knowledge/trigrams`),

  getLinePositions: () =>
    fetchJSON<any[]>(`${BASE}/knowledge/line-positions`),

  getHexagramInterpretation: (id: number) =>
    fetchJSON<any>(`${BASE}/hexagrams/${id}/interpret`),

  // 白话翻译
  getVernacular: (id: number) =>
    fetchJSON<any>(`${BASE}/hexagrams/${id}/vernacular`),

  // 错卦/综卦/互卦
  getRelations: (id: number) =>
    fetchJSON<any>(`${BASE}/hexagrams/${id}/relations`),

  // 经典卜例
  listExamples: () =>
    fetchJSON<any[]>(`${BASE}/examples`),

  getHexagramExamples: (id: number) =>
    fetchJSON<any[]>(`${BASE}/hexagrams/${id}/examples`),

  // 每日一卦
  getDaily: () =>
    fetchJSON<any>(`${BASE}/daily`),

  // 学习进度
  getStudyProgress: () =>
    fetchJSON<any>(`${BASE}/study/progress`),

  // 测验
  getQuiz: () =>
    fetchJSON<any>(`${BASE}/quiz`),

  getQuizReverse: () =>
    fetchJSON<any>(`${BASE}/quiz/reverse`),

  // ========== 占卜历史 ==========

  saveDivinationHistory: (data: {original_id:number; changed_id:number|null; lines:number[]; changing_lines:number[]; question:string}) =>
    fetchJSON<{status:string}>(`${BASE}/divination/history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),

  listDivinationHistory: (limit: number = 50) =>
    fetchJSON<any[]>(`${BASE}/divination/history?limit=${limit}`),

  deleteDivinationHistory: (id: number) =>
    fetchJSON<{status:string}>(`${BASE}/divination/history/${id}`, { method: 'DELETE' }),

  // ========== 个人笔记 ==========

  getNote: (hexagramId: number) =>
    fetchJSON<{hexagram_id:number; content:string}>(`${BASE}/notes/${hexagramId}`),

  saveNote: (hexagramId: number, content: string) =>
    fetchJSON<{status:string}>(`${BASE}/notes/${hexagramId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    }),

  deleteNote: (hexagramId: number) =>
    fetchJSON<{status:string}>(`${BASE}/notes/${hexagramId}`, { method: 'DELETE' }),

  listAllNotes: () =>
    fetchJSON<any[]>(`${BASE}/notes`),

  // ========== 卦象搜索 ==========

  searchHexagrams: (q: string) =>
    fetchJSON<{query:string; count:number; results:any[]}>(`${BASE}/search/hexagrams?q=${encodeURIComponent(q)}`),
};
