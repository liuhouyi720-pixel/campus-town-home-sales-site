import { rankCityMedians, rowsForQuestion } from "../dataRules.js?v=2";

export function highestMedianPrice(rows) {
  return rankCityMedians(rows, rowsForQuestion(rows));
}
