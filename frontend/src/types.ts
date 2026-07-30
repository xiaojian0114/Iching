// 卦象数据类型定义

export interface Trigram {
  name: string;
  symbol: string;
  nature: string;
  attribute: string;
  binary: string;
}

export interface Hexagram {
  id: number;
  name: string;
  pinyin: string;
  upper_trigram: string;
  lower_trigram: string;
  binary: string;
  judgment: string;
  image: string;
  line_texts: string[];
}

export interface ChangeInfo {
  changing_line: number;
  changed_hexagram: Hexagram;
}

export interface DivinationResult {
  original: Hexagram;
  changing_lines: number[];
  changed: Hexagram | null;
}

export interface SearchResult {
  title: string;
  abstract: string;
  url: string;
}

export interface StudyLog {
  id: number;
  hexagram_id: number;
  hexagram_name: string;
  action: string;
  detail: string;
  created_at: string;
}
