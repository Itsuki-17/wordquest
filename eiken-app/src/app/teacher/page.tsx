"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";

interface ProgressRecord {
  id: number;
  student_name: string;
  level: string;
  step: number;
  score: number;
  total_questions: number;
  created_at: string;
}

export default function TeacherPage() {
  const [records, setRecords] = useState<ProgressRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // データ取得
  const fetchProgress = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("learning_progress")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("データ取得エラー:", error);
    } else if (data) {
      setRecords(data as ProgressRecord[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProgress();
  }, []);

  // 日時の整形 (例: 10/16 14:30)
  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  // レベル・ステップ表示の判定関数
  const renderModeBadge = (level: string, step: number, total: number) => {
    if (level === "0" || level === 0 as any) {
      if (total === 50) {
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-black bg-purple-100 text-purple-700 border border-purple-300">
            🏆 RANDOM 50
          </span>
        );
      }
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-black bg-red-100 text-red-600 border border-red-300">
          🔥 弱点復習
        </span>
      );
    }

    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-black bg-indigo-100 text-indigo-700 border border-indigo-200">
        Level {level} - STEP {step < 0 ? "苦手克服" : step}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-6 sm:p-10">
      <div className="max-w-5xl mx-auto">
        
        {/* ヘッダー */}
        <div className="flex justify-between items-center mb-8 bg-slate-800 p-6 rounded-3xl border border-slate-700 shadow-xl">
          <div>
            <h1 className="text-3xl font-black italic text-indigo-400">Teacher Dashboard</h1>
            <p className="text-slate-400 text-xs font-bold mt-1">生徒の学習進捗・テスト結果一覧</p>
          </div>
          <button
            onClick={fetchProgress}
            className="flex items-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-2xl font-bold text-sm transition-all active:scale-95 shadow-lg"
          >
            <span>🔄</span>
            <span>更新する</span>
          </button>
        </div>

        {/* データリスト */}
        {loading ? (
          <div className="text-center py-20 text-slate-500 font-bold">読み込み中...</div>
        ) : records.length === 0 ? (
          <div className="bg-slate-800 rounded-3xl p-12 text-center text-slate-400 border border-slate-700">
            まだ回答データがありません。生徒画面でクイズを解くとここに表示されます。
          </div>
        ) : (
          <div className="bg-slate-800 rounded-3xl border border-slate-700 shadow-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900/60 border-b border-slate-700 text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <th className="p-4 sm:p-6">生徒名</th>
                    <th className="p-4 sm:p-6">モード / レベル</th>
                    <th className="p-4 sm:p-6 text-center">スコア</th>
                    <th className="p-4 sm:p-6 text-center">正答率</th>
                    <th className="p-4 sm:p-6 text-right">日時</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {records.map((r) => {
                    const percentage = Math.round((r.score / (r.total_questions || 1)) * 100);
                    const isPerfect = r.score === r.total_questions && r.total_questions > 0;

                    return (
                      <tr key={r.id} className="hover:bg-slate-700/30 transition-colors">
                        <td className="p-4 sm:p-6 font-bold text-white text-lg">
                          {r.student_name}
                        </td>
                        <td className="p-4 sm:p-6">
                          {renderModeBadge(r.level, r.step, r.total_questions)}
                        </td>
                        <td className="p-4 sm:p-6 text-center font-black text-xl">
                          <span className={isPerfect ? "text-yellow-400" : "text-white"}>
                            {r.score}
                          </span>
                          <span className="text-sm text-slate-500 font-semibold">/{r.total_questions}</span>
                          {isPerfect && <span className="ml-1 text-sm">👑</span>}
                        </td>
                        <td className="p-4 sm:p-6 text-center">
                          <span className={`inline-block px-3 py-1 rounded-lg text-xs font-bold ${
                            percentage >= 80 ? "bg-emerald-500/20 text-emerald-400" :
                            percentage >= 50 ? "bg-amber-500/20 text-amber-400" :
                            "bg-rose-500/20 text-rose-400"
                          }`}>
                            {percentage}%
                          </span>
                        </td>
                        <td className="p-4 sm:p-6 text-right text-xs font-medium text-slate-400 whitespace-nowrap">
                          {formatDate(r.created_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}