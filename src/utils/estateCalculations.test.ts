import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedEstateDataset } from '../data/seedEstateData';
import {
  computeAfdelingBreakdown,
  computeBelowBudgetBlocks,
  computeCostSummary,
  computeDashboardKpis,
  computeFertilizerSummary,
  computeManagementSummary,
  computeMonthlySeries,
  exportRowsToCsv,
  formatIdNumber,
} from './estateCalculations';

const dataset = createSeedEstateDataset();

test('BI Okt 2026 Estate KPIs match Kalimantan Estate operational targets', () => {
  const kpis = computeDashboardKpis(dataset, {
    period: 'BI',
    year: 2026,
    month: 10,
    afdeling: 'ALL',
  });

  assert.equal(kpis.actualTon, 3663.8);
  assert.equal(kpis.budgetTon, 4080);
  assert.equal(kpis.achievementPct, 89.8);
  assert.equal(kpis.productivityTonHa, 1.22);
  assert.equal(kpis.totalHa, 3000);
  assert.ok(kpis.bjrKgPerJjg > 10.5 && kpis.bjrKgPerJjg < 11.2);
  assert.ok(kpis.harvestKgPerHk > 1700 && kpis.harvestKgPerHk < 1850);
  assert.ok(kpis.costRpPerKg > 1500 && kpis.costRpPerKg < 1700);
});

test('SBI period accumulates Jan through selected month and exceeds BI', () => {
  const bi = computeDashboardKpis(dataset, { period: 'BI', year: 2026, month: 10, afdeling: 'ALL' });
  const sbi = computeDashboardKpis(dataset, { period: 'SBI', year: 2026, month: 10, afdeling: 'ALL' });

  assert.ok(sbi.actualTon > bi.actualTon * 8);
  assert.equal(sbi.actualTon, 35660.4);
  assert.equal(sbi.productivityTonHa, 11.89);
});

test('Afdeling filter scopes KPIs, area, and block deviation rankings', () => {
  const afd2 = computeDashboardKpis(dataset, {
    period: 'BI',
    year: 2026,
    month: 10,
    afdeling: 'AFD 2',
  });

  assert.equal(afd2.totalHa, 750);
  assert.ok(afd2.actualTon > 900 && afd2.actualTon < 960);

  const belowAfd2 = computeBelowBudgetBlocks(dataset.blocks, 'AFD 2', 5);
  assert.ok(belowAfd2.rows.length > 0);
  assert.ok(belowAfd2.rows.every((r) => r.afdeling === 'AFD 2'));
  // Strictly sorted ascending (most negative gap first)
  for (let i = 1; i < belowAfd2.rows.length; i++) {
    assert.ok(belowAfd2.rows[i - 1].gapPct <= belowAfd2.rows[i].gapPct);
  }
});

test('Afdeling breakdown shares sum to ~100% and identifies AFD 2 as top producer', () => {
  const breakdown = computeAfdelingBreakdown(dataset, {
    period: 'BI',
    year: 2026,
    month: 10,
    afdeling: 'ALL',
  });
  const totalShare = breakdown.reduce((s, a) => s + a.sharePct, 0);
  assert.ok(totalShare >= 99.8 && totalShare <= 100.2);

  const kpis = computeDashboardKpis(dataset, { period: 'BI', year: 2026, month: 10, afdeling: 'ALL' });
  const fert = computeFertilizerSummary(dataset, 'ALL');
  const summary = computeManagementSummary(kpis, breakdown, fert, {
    period: 'BI',
    year: 2026,
    month: 10,
    afdeling: 'ALL',
  });
  assert.equal(summary.topAfdeling, 'AFD 2');
  assert.equal(summary.isOnTarget, false);
});

test('Fertilizer and Cost aggregations cover all expected categories', () => {
  const fert = computeFertilizerSummary(dataset, 'ALL');
  assert.equal(fert.byType.length, 6);
  const npk = fert.byType.find((f) => f.type === 'NPK 13');
  assert.ok(npk && npk.programTon > 1000 && npk.actualTon > 700);

  const costs = computeCostSummary(dataset, 'ALL');
  assert.equal(costs.length, 5);
  const totalVariance = costs.reduce((s, c) => s + c.varianceRpJuta, 0);
  assert.ok(totalVariance < 0); // Below budget
});

test('Monthly series leaves Nov-Des 2026 actuals null rather than zero', () => {
  const series = computeMonthlySeries(dataset, 2026, 'ALL', 12);
  assert.equal(series.length, 12);
  assert.notEqual(series[9].actualTon, null);
  assert.equal(series[10].actualTon, null);
  assert.equal(series[11].actualTon, null);
});

test('Indonesian number formatting and RFC-4180 CSV escaping work cleanly', () => {
  assert.equal(formatIdNumber(3663.8, 1), '3.663,8');
  const csv = exportRowsToCsv(
    ['Blok', 'Catatan'],
    [['A4-B012', 'Gap -37%, perlu "evaluasi"']]
  );
  assert.equal(csv, 'Blok,Catatan\nA4-B012,"Gap -37%, perlu ""evaluasi"""');
});
