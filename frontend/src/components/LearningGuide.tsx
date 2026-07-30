// 学习流程 - 分步引导面板
import { useState, useEffect } from 'react';
import { api } from '../api';

interface LearningStep {
  step: number;
  title: string;
  subtitle: string;
  content: string;
  tips: string;
}

interface YinYangInfo {
  yang: { name: string; symbol: string; description: string; nature: string };
  yin: { name: string; symbol: string; description: string; nature: string };
  relationship: string;
}

interface TrigramDetail {
  name: string; symbol: string; nature: string; attribute: string;
  direction: string; season: string; element: string; family: string;
  description: string; animal: string; body: string;
}

interface LinePosition {
  position: string; level: string; meaning: string;
}

export default function LearningGuide() {
  const [steps, setSteps] = useState<LearningStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [yinYang, setYinYang] = useState<YinYangInfo | null>(null);
  const [trigrams, setTrigrams] = useState<Record<string, TrigramDetail>>({});
  const [linePositions, setLinePositions] = useState<LinePosition[]>([]);

  useEffect(() => {
    api.getLearningSteps().then(setSteps).catch(() => {});
    api.getYinYang().then(setYinYang).catch(() => {});
    api.getTrigramDetails().then(setTrigrams).catch(() => {});
    api.getLinePositions().then(setLinePositions).catch(() => {});
  }, []);

  if (steps.length === 0) return <div className="loading">加载中...</div>;

  const step = steps[currentStep];

  return (
    <div className="learning-guide">
      {/* 步骤导航条 */}
      <div className="step-nav">
        {steps.map((s, i) => (
          <div
            key={s.step}
            className={`step-dot ${i === currentStep ? 'active' : ''} ${i < currentStep ? 'done' : ''}`}
            onClick={() => setCurrentStep(i)}
          >
            <span className="step-num">{i < currentStep ? '✓' : s.step}</span>
            <span className="step-title-mini">{s.title}</span>
          </div>
        ))}
      </div>

      {/* 步骤内容 */}
      <div className="step-content">
        <div className="step-header">
          <span className="step-badge">第 {step.step} 步</span>
          <h2>{step.title}</h2>
          <p className="step-subtitle">{step.subtitle}</p>
        </div>

        <div className="step-body">
          <p className="step-text">{step.content}</p>
          <div className="step-tips">💡 {step.tips}</div>
        </div>

        {/* 各步骤专属内容 */}
        {currentStep === 0 && yinYang && <YinYangSection data={yinYang} />}
        {currentStep === 1 && <TrigramsSection trigrams={trigrams} />}
        {currentStep === 2 && <HexagramStructureSection />}
        {currentStep === 3 && <JudgmentKeywordsSection />}
        {currentStep === 4 && <LinePositionsSection positions={linePositions} />}
        {currentStep === 5 && <ChangingLineSection />}
        {currentStep === 6 && <ImageSection />}
        {currentStep === 7 && <DivinationRulesSection />}
        {/* 选择卦象学习 */}
        {currentStep === 7 && (
          <div className="step-cta">
            <p>学完以上内容，可以开始浏览64卦实战练习了！</p>
          </div>
        )}
      </div>

      {/* 上一步 / 下一步 */}
      <div className="step-controls">
        <button
          className="btn-secondary"
          disabled={currentStep === 0}
          onClick={() => setCurrentStep(c => c - 1)}
        >
          上一步
        </button>
        <span className="step-progress">{currentStep + 1} / {steps.length}</span>
        <button
          className="btn-primary"
          disabled={currentStep === steps.length - 1}
          onClick={() => setCurrentStep(c => c + 1)}
        >
          下一步
        </button>
      </div>
    </div>
  );
}

// ========== 阴阳爻展示 ==========
function YinYangSection({ data }: { data: YinYangInfo }) {
  return (
    <div className="sub-section">
      <div className="yinyang-display">
        <div className="yinyang-card yang-card">
          <div className="yinyang-symbol yang-symbol">⚊</div>
          <h3>{data.yang.name}</h3>
          <p>{data.yang.description}</p>
          <p className="yinyang-nature">特性：{data.yang.nature}</p>
        </div>
        <div className="yinyang-card yin-card">
          <div className="yinyang-symbol yin-symbol">⚋</div>
          <h3>{data.yin.name}</h3>
          <p>{data.yin.description}</p>
          <p className="yinyang-nature">特性：{data.yin.nature}</p>
        </div>
      </div>
      <div className="yinyang-relation">
        <h4>阴阳关系</h4>
        <p>{data.relationship}</p>
      </div>
    </div>
  );
}

// ========== 八卦展示 ==========
function TrigramsSection({ trigrams }: { trigrams: Record<string, TrigramDetail> }) {
  const order = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'];
  return (
    <div className="sub-section">
      <div className="trigrams-grid">
        {order.map(name => {
          const t = trigrams[name];
          if (!t) return null;
          return (
            <div key={name} className="trigram-detail-card">
              <div className="trigram-symbol-big">{t.symbol}</div>
              <h3>{t.name} · {t.nature}</h3>
              <p className="trigram-attr">属性：{t.attribute}</p>
              <p className="trigram-info">方位：{t.direction} | 季节：{t.season}</p>
              <p className="trigram-info">五行：{t.element} | 家族：{t.family}</p>
              <p className="trigram-info">动物：{t.animal} | 身体：{t.body}</p>
              <p className="trigram-desc">{t.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ========== 六爻结构展示 ==========
function HexagramStructureSection() {
  return (
    <div className="sub-section">
      <div className="hex-structure-demo">
        <div className="structure-hexagram">
          <div className="structure-line upper">上爻 ━━ ━━ <span>天位</span></div>
          <div className="structure-line upper">五爻 ━━━━━ <span>天位（君位）</span></div>
          <div className="structure-line upper">四爻 ━━ ━━ <span>人位</span></div>
          <div className="structure-line lower">三爻 ━━━━━ <span>人位</span></div>
          <div className="structure-line lower">二爻 ━━ ━━ <span>地位（臣位）</span></div>
          <div className="structure-line lower">初爻 ━━━━━ <span>地位</span></div>
        </div>
        <div className="structure-explain">
          <div className="explain-block">
            <h4>上卦（外卦）</h4>
            <p>上面三爻，代表外在环境、对方、结果。反映事物发展的外在条件。</p>
          </div>
          <div className="explain-block">
            <h4>下卦（内卦）</h4>
            <p>下面三爻，代表内在状态、自己、起因。反映事物发展的内在基础。</p>
          </div>
          <div className="explain-block">
            <h4>天地人三位</h4>
            <p>初二爻为地位，三四爻为人位，五上爻为天位。象征事物从地到人再到天的发展过程。</p>
          </div>
          <div className="explain-block">
            <h4>命名规则</h4>
            <p>阳爻称"九"，阴爻称"六"。如初九=第一爻阳，六五=第五爻阴。上爻称"上九"或"上六"。</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ========== 卦辞关键词 ==========
function JudgmentKeywordsSection() {
  const keywords = [
    { word: '元', meaning: '大、始。事物的开端，最初的善。', level: '吉' },
    { word: '亨', meaning: '通达、顺利。事物发展畅通无阻。', level: '吉' },
    { word: '利', meaning: '适宜、有利。适合做某事。', level: '吉' },
    { word: '贞', meaning: '正、固。坚守正道，持之以恒。', level: '吉' },
    { word: '吉', meaning: '吉利、好运。结果良好。', level: '吉' },
    { word: '凶', meaning: '凶险、不利。结果不好。', level: '凶' },
    { word: '厉', meaning: '危险。需要高度警惕。', level: '警告' },
    { word: '吝', meaning: '遗憾、小有困难。不算凶但不如意。', level: '警告' },
    { word: '悔', meaning: '懊悔、忧患。事后追悔。', level: '警告' },
    { word: '咎', meaning: '过失、灾祸。因过错导致的不良后果。', level: '凶' },
  ];
  return (
    <div className="sub-section">
      <div className="keywords-grid">
        {keywords.map(k => (
          <div key={k.word} className={`keyword-card keyword-${k.level}`}>
            <span className="keyword-word">{k.word}</span>
            <span className="keyword-level">{k.level}</span>
            <p className="keyword-meaning">{k.meaning}</p>
          </div>
        ))}
      </div>
      <div className="keyword-note">
        <p>⚠️ 卦辞中的吉凶判断不是绝对的，而是"如果这样做就会..."的条件判断。"贞"字常出现，意思是"守正则吉"。</p>
      </div>
    </div>
  );
}

// ========== 爻位含义 ==========
function LinePositionsSection({ positions }: { positions: LinePosition[] }) {
  const reversed = [...positions].reverse();
  return (
    <div className="sub-section">
      <div className="line-positions-list">
        {reversed.map((p, i) => {
          const realIdx = 5 - i;
          const isKey = realIdx === 1 || realIdx === 4;
          return (
            <div key={i} className={`line-pos-card ${isKey ? 'pos-key' : ''}`}>
              <div className="pos-header">
                <span className="pos-name">{p.position}</span>
                <span className="pos-level">{p.level}</span>
                {isKey && <span className="pos-tag">中位</span>}
              </div>
              <p className="pos-meaning">{p.meaning}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ========== 变卦原理 ==========
function ChangingLineSection() {
  return (
    <div className="sub-section">
      <div className="changing-demo">
        <div className="changing-demo-hex">
          <div className="demo-hex-label">本卦（现在）</div>
          <div className="demo-hex-lines">
            <div className="demo-yao yang">━━━━━</div>
            <div className="demo-yao yang">━━━━━</div>
            <div className="demo-yao yin">━━ ━━</div>
            <div className="demo-yao yang">━━━━━</div>
            <div className="demo-yao yang">━━━━━</div>
            <div className="demo-yao yang changing">━━━━━ ⟶ ━━ ━━</div>
          </div>
          <div className="demo-hex-name">例：乾卦</div>
        </div>
        <div className="changing-arrow">⟹</div>
        <div className="changing-demo-hex">
          <div className="demo-hex-label">变卦（未来）</div>
          <div className="demo-hex-lines">
            <div className="demo-yao yang">━━━━━</div>
            <div className="demo-yao yang">━━━━━</div>
            <div className="demo-yao yin">━━ ━━</div>
            <div className="demo-yao yang">━━━━━</div>
            <div className="demo-yao yang">━━━━━</div>
            <div className="demo-yao yin">━━ ━━</div>
          </div>
          <div className="demo-hex-name">变：姤卦</div>
        </div>
      </div>
      <div className="changing-explain">
        <h4>变爻的原理</h4>
        <p>占卦时得到的爻分为静爻和动爻（变爻）。动爻会发生阴阳转换：阳变阴，阴变阳。</p>
        <p>本卦代表当前状况和事物起因，变卦代表未来趋势和结果。变爻的爻辞是占断的核心依据。</p>
        <p>没有变爻时，只看本卦卦辞。有变爻时，根据变爻数量有不同的占断规则（见第8步）。</p>
      </div>
    </div>
  );
}

// ========== 大象传 ==========
function ImageSection() {
  const examples = [
    { hex: '乾', image: '天行健，君子以自强不息', explain: '天道运行刚健不辍，君子应效法天道，自我奋发，永不懈怠。' },
    { hex: '坤', image: '地势坤，君子以厚德载物', explain: '大地地势顺承天道，君子应效法大地，以深厚德行包容承载万物。' },
    { hex: '屯', image: '云雷屯，君子以经纶', explain: '云雷交动象征困难初生，君子应在艰难中治理经纶，建立秩序。' },
    { hex: '谦', image: '地中有山，谦。君子以裒多益寡，称物平施', explain: '高山藏于地下象征谦虚，君子应取多补少，公平施予。' },
  ];
  return (
    <div className="sub-section">
      <p className="section-intro">大象传是对卦象的哲学解读，句式通常为"君子以..."，是修身养性的指导。</p>
      <div className="image-examples">
        {examples.map(e => (
          <div key={e.hex} className="image-example-card">
            <div className="image-example-hex">{e.hex}卦</div>
            <p className="image-example-text">"{e.image}"</p>
            <p className="image-example-explain">{e.explain}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ========== 占断规则 ==========
function DivinationRulesSection() {
  const rules = [
    { count: '0个变爻', rule: '看本卦卦辞', detail: '没有变爻，以本卦整体卦辞为占断依据。' },
    { count: '1个变爻', rule: '看本卦变爻爻辞', detail: '一个爻变，以该变爻的爻辞为主要依据。' },
    { count: '2个变爻', rule: '看本卦上变爻爻辞', detail: '两个爻变，以上方变爻的爻辞为主，下方变爻为参考。' },
    { count: '3个变爻', rule: '看本卦和变卦卦辞', detail: '三个爻变，以本卦卦辞为主，变卦卦辞为辅。' },
    { count: '4个变爻', rule: '看变卦不变爻爻辞', detail: '四个爻变，以变卦中未变爻的爻辞为依据。' },
    { count: '5个变爻', rule: '看变卦不变爻爻辞', detail: '五个爻变，以变卦中唯一未变爻的爻辞为依据。' },
    { count: '6个变爻', rule: '看变卦卦辞', detail: '六爻全变，以变卦卦辞为依据。乾坤特殊：用"用九"/"用六"。' },
  ];
  return (
    <div className="sub-section">
      <div className="rules-list">
        {rules.map((r, i) => (
          <div key={i} className="rule-card">
            <div className="rule-count">{r.count}</div>
            <div className="rule-main">{r.rule}</div>
            <div className="rule-detail">{r.detail}</div>
          </div>
        ))}
      </div>
      <div className="rules-note">
        <p>📌 初学者最常用的是前两种情况（无变爻看卦辞，一个变爻看爻辞），掌握这些就够日常使用了。</p>
      </div>
    </div>
  );
}
