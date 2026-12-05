import { groupBy, rankCityMedians, rowsForQuestion } from "../dataRules.js?v=2";

export function bedroomChoices(rows) {
  const byBedrooms = groupBy(rows.filter(row => Number.isInteger(row.beds)), row => row.beds);
  const choices = [...byBedrooms.keys()].sort((a, b) => a - b);
  const defaultBedrooms = choices.reduce((mostCommon, bedrooms) =>
    byBedrooms.get(bedrooms).length > byBedrooms.get(mostCommon).length ? bedrooms : mostCommon, choices[0]);
  return { choices, defaultBedrooms };
}

export function medianPricesByBedrooms(rows, selectedBedrooms) {
  const eligible = Number.isInteger(selectedBedrooms)
    ? rowsForQuestion(rows).filter(row => row.beds === selectedBedrooms)
    : [];
  return rankCityMedians(rows, eligible, { ascending: true });
}
