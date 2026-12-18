// src/lib/wrongwords.ts

import type { Word } from "../data";

const STORAGE_KEY = "wordquest_wrong_words";

// 弱点単語の一覧を取得する
export const getWrongWords = (): Word[] => {
  if (typeof window === "undefined") return [];
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

// 間違えた単語を保存する（重複防止）
export const addWrongWord = (word: Word) => {
  const current = getWrongWords();
  const exists = current.some((w) => w.id === word.id);
  if (!exists) {
    const updated = [...current, word];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }
};

// 克服した（正解した）単語をリストから削除する
export const removeWrongWord = (targetWord: Word) => {
  const current = getWrongWords();
  const updated = current.filter((w) => w.id !== targetWord.id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
};