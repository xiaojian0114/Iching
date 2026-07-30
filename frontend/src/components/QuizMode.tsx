// 测验模式 - 看卦象猜卦名 / 看卦名猜卦象
import { useState, useEffect } from 'react';
import { api } from '../api';

export default function QuizMode() {
  const [quiz, setQuiz] = useState<any>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [mode, setMode] = useState<'guess_name' | 'guess_binary'>('guess_name');

  const loadQuiz = (m: 'guess_name' | 'guess_binary') => {
    setSelected(null);
    if (m === 'guess_name') {
      api.getQuiz().then(setQuiz).catch(() => {});
    } else {
      api.getQuizReverse().then(setQuiz).catch(() => {});
    }
  };

  useEffect(() => {
    loadQuiz(mode);
  }, [mode]);

  const handleAnswer = (option: string) => {
    if (selected) return;
    setSelected(option);
    const isCorrect = mode === 'guess_name'
      ? option === quiz.answer_name
      : option === quiz.answer_binary;
    setScore(s => ({
      correct: s.correct + (isCorrect ? 1 : 0),
      total: s.total + 1,
    }));
  };

  const nextQuestion = () => loadQuiz(mode);

  if (!quiz) return <div className="loading">加载中...</div>;

  const isAnswered = selected !== null;
  const isCorrect = isAnswered && (
    mode === 'guess_name' ? selected === quiz.answer_name : selected === quiz.answer_binary
  );

  // 渲染小卦象
  const renderMini = (binary: string) => {
    const lines = binary.split('').reverse();
    return (
      <div className="quiz-mini-hex">
        {lines.map((b, i) => (
          <div key={i} className={`quiz-mini-yao ${b === '1' ? 'yang' : 'yin'}`}>
            {b === '1' ? '━━━━━' : '━━ ━━'}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="quiz-mode">
      <div className="quiz-header">
        <h2>测验模式</h2>
        <div className="quiz-mode-switch">
          <button className={mode === 'guess_name' ? 'tab active' : 'tab'} onClick={() => setMode('guess_name')}>
            看卦象猜卦名
          </button>
          <button className={mode === 'guess_binary' ? 'tab active' : 'tab'} onClick={() => setMode('guess_binary')}>
            看卦名猜卦象
          </button>
        </div>
        <div className="quiz-score">
          得分：{score.correct} / {score.total}
        </div>
      </div>

      <div className="quiz-question">
        {mode === 'guess_name' ? (
          <>
            <p className="quiz-prompt">这个卦象是哪一卦？</p>
            <div className="quiz-display">{renderMini(quiz.binary)}</div>
          </>
        ) : (
          <>
            <p className="quiz-prompt">「{quiz.name}」卦的卦象是哪个？</p>
          </>
        )}

        <div className="quiz-options">
          {quiz.options.map((opt: string, i: number) => {
            let cls = 'quiz-option';
            if (isAnswered) {
              const correctAnswer = mode === 'guess_name' ? quiz.answer_name : quiz.answer_binary;
              if (opt === correctAnswer) cls += ' correct';
              else if (opt === selected) cls += ' wrong';
            }
            return (
              <button
                key={i}
                className={cls}
                onClick={() => handleAnswer(opt)}
                disabled={isAnswered}
              >
                {mode === 'guess_binary' ? renderMini(opt) : opt}
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div className={`quiz-feedback ${isCorrect ? 'fb-correct' : 'fb-wrong'}`}>
            {isCorrect ? '✓ 回答正确！' : `✗ 正确答案：${mode === 'guess_name' ? quiz.answer_name : '见上方高亮'}`}
            <button className="btn-primary" onClick={nextQuestion} style={{ marginLeft: 16 }}>下一题 →</button>
          </div>
        )}
      </div>
    </div>
  );
}
