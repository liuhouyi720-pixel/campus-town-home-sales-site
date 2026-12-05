import { campusKey, compareRatios, groupBy, hasValidAnnualTax, rankBy, rowsForQuestion, sumDecimalAmounts } from "../dataRules.js";

export function campusTaxBurden(rows) {
  const eligible = rowsForQuestion(rows).filter(hasValidAnnualTax);
  const byCampus = groupBy(eligible, campusKey);
  const campuses = [...new Set(rows.map(campusKey))].sort().map(label => {
    const sales = byCampus.get(label) ?? [];
    const tax = sumDecimalAmounts(sales.map(row => row.tax_annual_amount));
    const totalPrice = sales.reduce((total, row) => total + row.sale_price, 0);
    const ratio = sales.length ? {
      numerator: tax.units,
      denominator: BigInt(totalPrice) * tax.scale,
      fraction: tax.value / totalPrice
    } : null;
    return { label, count: sales.length, totalTax: tax.value, totalPrice, tax_burden_pct: ratio?.fraction ?? null, ratio };
  });

  return {
    count: eligible.length,
    ranking: rankBy(campuses, campus => campus.ratio, { compare: compareRatios }),
    unranked: campuses.filter(campus => campus.ratio === null)
  };
}
