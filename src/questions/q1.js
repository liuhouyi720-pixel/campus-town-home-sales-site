import { rankCityMedians, rowsForQuestion } from "../dataRules.js";

export function highestMedianPrice(rows) {
  return rankCityMedians(rows, rowsForQuestion(rows));
}
