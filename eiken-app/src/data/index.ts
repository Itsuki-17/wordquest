import { level1Data } from "./level1";
import { level2Data } from "./level2";
import { level3Data } from "./level3";
import { highSchoolData } from "./highschool";

export interface Word {
  id: number;
  word: string;
  meaning: string;
  example?: string;
  exampleMeaning?: string;
}

export type Stage = {
  stage: number;
  title: string;
  words: Word[];
};

export const wordData: Record<string, Stage[]> = {
  "Level 1": level1Data,
  "Level 2": level2Data,
  "Level 3": level3Data,
  "高校入門編": highSchoolData,

};