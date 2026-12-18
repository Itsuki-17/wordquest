"use client";

import { useState, useEffect } from "react";
import { wordData as eikenData, Stage, Word } from "../data";
import confetti from "canvas-confetti";
import { supabase } from "../lib/supabase";
import { getWrongWords, addWrongWord, removeWrongWord } from "../lib/wrongwords";

export default function TeacherPage() {
  // パスワード認証用のstateを追加
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");

  // ブラウザを開いている間は再入力不要にする
  useEffect(() => {
    if (sessionStorage.getItem("teacher_auth") === "true") {
      setIsAuthenticated(true);
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const correctPassword = process.env.NEXT_PUBLIC_TEACHER_PASSWORD;

    if (passwordInput === correctPassword) {
      setIsAuthenticated(true);
      sessionStorage.setItem("teacher_auth", "true");
      setAuthError("");
    } else {
      setAuthError("パスワードが違います");
    }
  };

  // 未認証ならパスワード入力画面だけを表示する
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white p-4">
        <form
          onSubmit={handleLogin}
          className="bg-slate-800 p-8 rounded-2xl shadow-xl w-full max-w-sm space-y-4"
        >
          <h1 className="text-xl font-bold text-center">先生用ダッシュボード</h1>
          <input
            type="password"
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            placeholder="パスワードを入力"
            className="w-full px-4 py-2 rounded-lg bg-slate-700 text-white border border-slate-600 focus:outline-none focus:border-blue-400"
          />
          {authError && (
            <p className="text-red-400 text-sm text-center">{authError}</p>
          )}
          <button
            type="submit"
            className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 font-bold transition"
          >
            ログイン
          </button>
        </form>
      </div>
    );
  }

  // 認証済みなら、ここから下に既存のダッシュボードのコードをそのまま返す
  // return ( ... );
}
export default function App() {
  const [view, setView] = useState<"grade-select" | "home" | "quiz">("grade-select");
  const [selectedGrade, setSelectedGrade] = useState<string>("Level 1");
  const [currentStage, setCurrentStage] = useState<number | "special" | "random">(0);
  
  // 名前入力の状態
  const [studentName, setStudentName] = useState<string>("");
  const [isNameEntered, setIsNameEntered] = useState(false);

  const [bestScores, setBestScores] = useState<{ [key: string]: number }>({});
  const [wrongWordIds, setWrongWordIds] = useState<number[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [options, setOptions] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null);
  const [isAnswering, setIsAnswering] = useState(false);
  const [randomQuizWords, setRandomQuizWords] = useState<Word[]>([]);
  const [reviewQuizWords, setReviewQuizWords] = useState<Word[]>([]);

  // 弱点復習モードの状態
  const [wrongCount, setWrongCount] = useState<number>(0);
  const [isReviewMode, setIsReviewMode] = useState<boolean>(false);
  // 音声ON/OFF設定（デフォルトはON = isMuted: false）
  const [isMuted, setIsMuted] = useState<boolean>(false);
  // 画面表示時・トップ画面に戻った際に弱点の件数を更新
  useEffect(() => {
    setWrongCount(getWrongWords().length);
  }, [currentStage, view, showResult]);

  // データをSupabaseに送信
  const uploadProgress = async (finalScore: number, total: number) => {
    if (!studentName) {
      console.error("名前がないため送信をスキップしました");
      return;
    }

    const { data, error } = await supabase
      .from('learning_progress')
      .insert([
        { 
          student_name: studentName,
          level: isReviewMode ? "0" : (currentStage === "random" ? "0" : selectedGrade.replace(/[^0-9]/g, "")),
          step: isReviewMode ? 0 : (currentStage === "random" ? 0 : (currentStage === "special" ? -1 : (currentStage as number) + 1)),
          score: finalScore,
          total_questions: total
        },
      ]);

    if (error) {
      alert(`送信エラーが発生しました: ${error.message} (コード: ${error.code})`);
      console.error("Supabase Insert Error Details:", {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
    } else {
      console.log("送信成功！:", data);
    }
  };

  useEffect(() => {
    if (showResult) {
      confetti({ particleCount: score === quizWords.length ? 200 : 100, spread: 70, origin: { y: 0.6 } });
      uploadProgress(score, quizWords.length);
    }
  }, [showResult]);

  const currentGradeData: Stage[] = eikenData[selectedGrade] || [];
  const allWordsInGrade: Word[] = currentGradeData.flatMap((s: Stage) => s.words || []);
  
  // 出題単語リスト（弱点復習モードを最優先）
  const quizWords = isReviewMode ? reviewQuizWords : 
                  (currentStage === "random" ? randomQuizWords : 
                  (currentStage === "special" ? allWordsInGrade.filter(w => wrongWordIds.includes(w.id)) : 
                  currentGradeData[currentStage as number]?.words || []));
                  
  const currentWord = quizWords[currentIdx];

  const startRandomTest = () => {
    setIsReviewMode(false);
    const all = Object.values(eikenData).flatMap(g => g.flatMap(s => s.words));
    setRandomQuizWords([...all].sort(() => 0.5 - Math.random()).slice(0, 50));
    setCurrentStage("random"); setCurrentIdx(0); setScore(0); setShowResult(false); setView("quiz");
  };

  // 弱点復習モード開始（最大10問ピックアップ）
  const startReviewQuiz = () => {
    const wrongList = getWrongWords();
    if (wrongList.length === 0) return;

    const selected10 = [...wrongList].sort(() => 0.5 - Math.random()).slice(0, 10);
    setReviewQuizWords(selected10);
    setIsReviewMode(true);
    setCurrentIdx(0);
    setScore(0);
    setShowResult(false);
    setView("quiz");
  };

  const generateOptions = () => {
    if (!currentWord) return;
    const choices = [currentWord.meaning];
    const allM = Object.values(eikenData).flatMap(g => g.flatMap(s => s.words.map(w => w.meaning)));
    choices.push(...allM.filter(m => m !== currentWord.meaning).sort(() => 0.5 - Math.random()).slice(0, 3));
    setOptions(choices.sort(() => 0.5 - Math.random()));
  };

  useEffect(() => { if (view === "quiz" && !showResult && quizWords.length > 0) generateOptions(); }, [view, currentIdx, showResult]);

  // 105行目付近：ここから追加 ----------------------------------
// 効果音再生関数（Web Audio API）
  const playSound = (type: "correct" | "incorrect") => {
    if (isMuted) return; // 👈 OFFの場合は音を鳴らさず終了
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === "correct") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(523.25, audioCtx.currentTime);
        osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.35);
      } else {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(140, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.4);
      }
    } catch (e) {
      console.error("Audio Play Error:", e);
    }
  };
// 英文・英単語の発音を再生する関数（Web Speech API）
  const speakWord = (text: string, rate: number = 0.85) => {
    if (isMuted) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel(); // 前の発音を停止して重なりを防止
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = rate; // 単語は0.85、例文は指定されたスピードで再生
    window.speechSynthesis.speak(utterance);
  };
// 出題時に自動で単語を発音
  useEffect(() => {
    if (view === "quiz" && currentWord?.word && !showResult) {
      speakWord(currentWord.word);
    }
  }, [view, currentIdx, showResult]);
  const handleAnswer = (selected: string) => {
    if (isAnswering) return;
    setIsAnswering(true);
    if (selected === currentWord.meaning) { 
      playSound("correct"); // 👈 正解音の再生を追加
      setScore(score + 1); 
      setFeedback("correct"); 
      if (isReviewMode) {
        removeWrongWord(currentWord);
      }
    } else { 
      playSound("incorrect"); // 👈 不正解音の再生を追加
      setFeedback("incorrect"); 
      setWrongWordIds(prev => [...new Set([...prev, currentWord.id])]); 
      addWrongWord(currentWord);
    }
    setTimeout(() => {
      setFeedback(null); setIsAnswering(false);
      if (currentIdx + 1 < quizWords.length) setCurrentIdx(currentIdx + 1);
      else {
        setShowResult(true);
        setWrongCount(getWrongWords().length);
      }
    }, 500);
  };

  // 単語の長さに合わせてフォントサイズを動的に変更する関数
  const getWordFontSize = (word: string = "") => {
    if (word.length >= 15) return "text-3xl sm:text-4xl";
    if (word.length >= 11) return "text-4xl sm:text-5xl";
    if (word.length >= 8)  return "text-5xl sm:text-6xl";
    return "text-6xl sm:text-7xl";
  };

  // 1. 名前入力画面
  if (!isNameEntered) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 p-6 text-white">
        <h1 className="text-5xl font-black mb-12 text-indigo-400 italic">WordQuest</h1>
        <div className="bg-slate-800 p-8 rounded-[2rem] w-full max-w-sm border border-slate-700 shadow-2xl">
          <input type="text" value={studentName} onChange={(e) => setStudentName(e.target.value)} placeholder="名前を入力してください"
            className="w-full p-5 rounded-2xl bg-slate-700 border-2 border-slate-600 focus:border-indigo-500 outline-none text-xl font-bold mb-6" />
          <button disabled={!studentName.trim()} onClick={() => setIsNameEntered(true)}
            className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 rounded-2xl font-black text-xl transition-all active:scale-95">START</button>
        </div>
      </div>
    );
  }

  // 2. 結果画面
  if (showResult) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-white p-6 text-center">
        <div className="text-8xl mb-4">{score === quizWords.length ? "👑" : "🎉"}</div>
        <h2 className="text-3xl font-black text-slate-800 mb-2">{studentName}さんのスコア</h2>
        <div className="text-9xl font-black text-indigo-600 mb-12">{score}<span className="text-4xl text-slate-300">/{quizWords.length}</span></div>
        <button onClick={() => { setView("grade-select"); setShowResult(false); }} className="w-full max-w-xs py-5 bg-slate-900 text-white rounded-full font-bold shadow-xl active:scale-95">トップへ戻る</button>
      </div>
    );
  }

  // 3. クイズ画面
  if (view === "quiz") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-slate-50 text-slate-800">
        {feedback && <div className="absolute inset-0 flex items-center justify-center z-50 pointer-events-none animate-ping text-[200px] font-bold">
          {feedback === "correct" ? <span className="text-green-500">〇</span> : <span className="text-red-500">×</span>}
        </div>}
        <div className="w-full max-w-md">
          <div className="flex justify-between items-center mb-8">
            <button onClick={() => setView("grade-select")} className="text-3xl text-slate-300">✕</button>
            <span className="font-black text-indigo-500 uppercase tracking-widest text-sm">
              {isReviewMode ? "🔥 弱点復習" : `${selectedGrade} STEP ${currentStage === "random" ? "R" : (currentStage as number) + 1}`}
            </span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="text-xl p-1 hover:scale-110 transition-transform"
                title={isMuted ? "音声をONにする" : "音声をOFFにする"}
              >
                {isMuted ? "🔇" : "🔊"}
              </button>
              <span className="font-bold text-slate-400">{currentIdx + 1}/{quizWords.length}</span>
            </div>
          </div>
          {/* 単語表示枠（発音再生ボタン付き） */}
          <div className="bg-white p-8 sm:p-12 min-h-[200px] flex flex-col items-center justify-center rounded-[3rem] shadow-sm border-2 border-slate-100 text-center mb-10 overflow-hidden relative">
            <div className={`font-black break-words max-w-full ${getWordFontSize(currentWord?.word)}`}>
              {currentWord?.word}
            </div>
            
            {/* 発音再生ボタン */}
            <button
              onClick={() => currentWord?.word && speakWord(currentWord.word)}
              className="mt-4 flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 font-bold text-xs transition-all active:scale-95"
            >
              <span>🔊</span>
              <span>発音を聞く</span>
            </button>
          </div>
{/* 例文・解説エリア（回答後のみ単語カードの解説として表示） */}
          {currentWord?.example && showResult && (
            <div className="bg-indigo-50/70 border border-indigo-100 p-5 rounded-2xl mb-6 text-left shadow-inner">
              <div className="flex justify-between items-start mb-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-500 bg-indigo-100 px-2 py-0.5 rounded">
                  EXAMPLE
                </span>
                <button
                  onClick={() => currentWord?.example && speakWord(currentWord.example, 0.9)}
                  className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-white px-3 py-1 rounded-full shadow-sm active:scale-95 transition-all"
                >
                  <span>🔊</span>
                  <span>例文を聞く</span>
                </button>
              </div>
              <p className="text-slate-800 font-bold text-base mb-1 leading-snug">
                {currentWord.example}
              </p>
              {currentWord.exampleMeaning && (
                <p className="text-slate-500 text-xs font-medium">
                  {currentWord.exampleMeaning}
                </p>
              )}
            </div>
          )}
          <div className="grid gap-4">{options.map((opt, i) => (
            <button key={i} disabled={isAnswering} onClick={() => handleAnswer(opt)} className="p-6 bg-white border-2 border-slate-100 rounded-2xl text-xl font-bold text-left hover:border-indigo-400 transition-all active:scale-95">{opt}</button>
          ))}</div>
        </div>
      </div>
    );
  }

  // 4. メインメニュー
  return (
    <div className="flex flex-col items-center min-h-screen p-6 bg-slate-900 text-white relative">
      
      {/* 左上に名前表示 */}
      {/* 右上に音声ON/OFF切り替えボタン */}
      <div className="absolute top-4 right-4 z-50">
        <button
          onClick={() => setIsMuted(!isMuted)}
          className={`flex items-center gap-2 px-4 py-2 rounded-full border backdrop-blur-sm transition-all shadow-lg font-bold text-xs ${
            isMuted
              ? "bg-rose-950/80 border-rose-800 text-rose-300 hover:bg-rose-900"
              : "bg-slate-800/80 border-slate-700 text-emerald-400 hover:bg-slate-700"
          }`}
        >
          <span>{isMuted ? "🔇" : "🔊"}</span>
          <span>{isMuted ? "音声: OFF" : "音声: ON"}</span>
        </button>
      </div>
      <header className="text-center mt-20 mb-12 w-full max-w-sm">
        <h1 className="text-6xl font-black italic text-indigo-400 tracking-tighter drop-shadow-md">WordQuest</h1>
        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.2em] mt-2">Vocabulary Training App</p>
      </header>

      {/* メニュー部分 */}
      <div className="grid gap-4 w-full max-w-sm mb-10">
        {view === "grade-select" ? (
          <>
            {/* 弱点復習ボタン（最大10問ずつ） */}
            <button 
              onClick={startReviewQuiz}
              disabled={wrongCount === 0}
              className={`group relative overflow-hidden p-6 rounded-[2rem] border-2 text-left active:scale-95 transition-all shadow-xl ${
                wrongCount > 0
                  ? "bg-gradient-to-br from-red-500 to-orange-600 border-red-400 text-white cursor-pointer"
                  : "bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed opacity-60"
              }`}
            >
              <span className="text-2xl font-black block">🔥 弱点復習 ({wrongCount}件)</span>
              <span className="text-xs font-bold opacity-80 uppercase tracking-widest">
                {wrongCount > 10 ? "間違えた単語から10問を集中復習" : "間違えた単語を集中トレーニング"}
              </span>
            </button>

            <button onClick={startRandomTest} className="group relative overflow-hidden bg-gradient-to-br from-indigo-600 to-purple-700 p-8 rounded-[2rem] border-2 border-indigo-400 shadow-xl text-left active:scale-95 transition-all">
              <span className="text-3xl font-black block">RANDOM 50</span>
              <span className="text-xs font-bold opacity-70 uppercase tracking-widest">実力テスト</span>
              <div className="absolute top-0 right-0 p-4 opacity-20 text-4xl">🏆</div>
            </button>
            <div className="py-2 text-slate-500 font-bold text-xs uppercase tracking-widest text-center">Select Your Level</div>
            {Object.keys(eikenData).map(g => (
              <button key={g} onClick={() => { setIsReviewMode(false); setSelectedGrade(g); setView("home"); }} className="bg-slate-800 p-8 rounded-[2rem] border-2 border-slate-700 text-left text-3xl font-black hover:border-indigo-500 transition-all active:scale-95">{g}</button>
            ))}
          </>
        ) : (
          <>
            <button onClick={() => setView("grade-select")} className="text-slate-400 font-bold mb-4 self-start">← BACK</button>
            {currentGradeData.map((s, i) => (
              <button key={i} onClick={() => { setIsReviewMode(false); setCurrentStage(i); setCurrentIdx(0); setScore(0); setView("quiz"); }} className="bg-white p-6 rounded-2xl text-slate-800 text-left border-2 border-slate-100 hover:border-indigo-400 shadow-sm active:scale-95 transition-all mb-1">
                <span className="text-xs font-black text-indigo-500 block mb-1">STEP {s.stage}</span>
                <span className="text-xl font-extrabold">{s.title}</span>
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
