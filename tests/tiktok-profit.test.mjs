import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

function extract(name) {
    const start = html.indexOf(`    function ${name}(`);
    assert.notEqual(start, -1, `missing function ${name}`);
    const end = html.indexOf('\n    function ', start + 1);
    return html.slice(start, end === -1 ? undefined : end);
}

const marketsSource = html.match(/const TK_MARKETS = Object\.freeze\(([\s\S]*?\r?\n    \})\);/)?.[1];
assert.ok(marketsSource, 'missing TikTok market rate card');
const TK_MARKETS = vm.runInNewContext(`(${marketsSource})`);
const src = [extract('tkBillWeight'), extract('tkCrossCost'), extract('tkCalculate'), 'tkCalculate'].join('\n');
const calculate = vm.runInNewContext(src, {
    TK_MARKETS,
    tkNumber: value => {
        const number = Number(value);
        return Number.isFinite(number) ? number : 0;
    }
});

test('TikTok profit workspace is available behind the platform switch', () => {
    assert.match(html, /id="profitPlatformTk"[^>]*onclick="setProfitPlatform\('tk'\)"/);
    assert.match(html, /id="profitTkWorkspace"[^>]*hidden/);
    assert.match(html, /id="freightTkWorkspace"[^>]*hidden/);
    assert.match(html, /id="tkDimensions"[^>]*value="200×100×100"/);
    assert.match(html, /id="tkFreeShipping"[^>]*checked/);
    assert.match(html, /id="tkAffiliateShare"/);
    assert.match(html, /id="tkCreatorAdsRate"[^>]*value="5"/);
    assert.match(html, /id="tkAdRate"/);
    assert.match(html, /id="tkAffiliateValue"/);
    assert.match(html, /id="tkCreatorAdsValue"/);
    assert.match(html, /id="tkAdsValue"/);
    assert.doesNotMatch(html, /id="tkMarketingCostValue"/);
    assert.match(html, /id="tkBuyerShippingDisplay"[^>]*readonly/);
    assert.doesNotMatch(html, /id="tkBuyerShipping"/);
    assert.match(html, /id="tkReturnRate"[^>]*value="2"/);
    assert.match(html, /id="tkResultCurrency"/);
    assert.match(html, /id="tkCalcCheck"/);
    assert.match(html, /国内操作成本\/件/);
    const tkWorkspaceStart = html.indexOf('id="profitTkWorkspace"');
    const tkResultStart = html.indexOf('profit-result-bars', tkWorkspaceStart);
    const tkResultBlock = html.slice(tkResultStart, html.indexOf('tkFeeStatus', tkResultStart));
    assert.ok(tkResultBlock.indexOf('退货/税费/其他') < tkResultBlock.indexOf('仓储/件'));
    assert.match(html, /profit-bar-stack\.is-tk-bar \.profit-bar-stack-row \{[^}]*background: var\(--series-track\)/s);
    assert.match(html, /onclick="applyTkTargetPrice\(\)"/);
    assert.match(html, /onclick="applyTkBreakEvenPrice\(\)"/);
    assert.match(html, /onclick="copyTkResult\(\)"/);
    assert.match(html, /onclick="resetTkMarket\(\)"/);
    assert.match(html, /采购\/件[\s\S]{0,300}会从利润中扣除/);
    assert.match(html, /id="tkAcosValue"/);
    assert.match(html, /id="tkSettlementResultValue"/);
    assert.doesNotMatch(html, /id="tkOrderMarginValue"/);
    assert.doesNotMatch(html, /id="tkAcoasValue"/);
    assert.match(html, />ACoAS ↗<\/a>/);
    assert.match(html, /id="tkRoiValue"/);
    assert.match(html, /id="tkPackDomestic"[^>]*value="1\.5"/);
    assert.doesNotMatch(html, /id="tkPlatformProductSubsidy"/);
    assert.doesNotMatch(html, /id="tkSample"/);
    assert.match(html, /公开样例（TK）/);
    assert.match(html, /id="tkActualWeightG"/);
    assert.match(html, /id="tkStorageFee"/);
    assert.match(html, /href="https:\/\/www\.tiktokshopglobalselling\.com/);
    assert.ok((html.match(/class="fee-rule-link"/g) ?? []).length >= 8);
    assert.match(html, /id="tkCategory"/);
    assert.match(html, /id="tkProcessCross"/);
    assert.match(html, /id="tkFreightCompare"/);
    assert.match(html, /initTk\(\);/);
    assert.doesNotMatch(html, /id="tkCountry"/);
    assert.doesNotMatch(html, /id="tkFxField"/);
    assert.doesNotMatch(html, /运费与仓储输入（来自上方 TK 模块）/);
    assert.doesNotMatch(html, /onclick="exportTkCurrent\(\)"/);
    assert.match(html, /onclick="exportProjects\(\)"/);
    assert.match(extract('exportProjects'), /currentProfitPlatform === 'tk'/);
    assert.match(html, /\['tkProfitValue', 'tkProfitRatio'/);
    assert.doesNotMatch(extract('syncTkWeightFromCargo'), /cargoDimensionInput|cargoWeightInput/);
    assert.match(extract('tkValue'), /id === 'tkFx'/);
    assert.match(extract('tkCalculate'), /const adRateCost = revenue \* adRate \/ 100/);
    assert.match(html, /metric\.is-highlighted/);
    assert.match(extract('installTermTips'), /classList\.add\('is-highlighted'\)/);
    assert.match(extract('tkReadForm'), /values\.tkFx = tkValue\('tkFx'\)/);
    assert.match(extract('loadTkMarket'), /tkSetValue\('tkFx', values\.tkFx \?\? m\.fx\)/);
    assert.doesNotMatch(html, /TK 物流与仓储/);
    assert.match(html, /<details class="cargo-notes">[\s\S]{0,120}展开查看运费计算过程/);
    assert.match(html, /\.tk-fields \{ display: grid; grid-template-columns: repeat\(6, minmax\(0, 1fr\)\);/);
    assert.match(html, /is-tk-bar/);
    assert.match(extract('setProfitBarMetric'), /stack\.innerHTML = .*<i/);
    assert.doesNotMatch(extract('setProfitBarMetric'), /<b>/);
    assert.doesNotMatch(extract('installTermTips'), /node\.title =/);
    assert.match(extract('installTermTips'), /node\.setAttribute\('aria-label', node\.dataset\.tip\)/);
    assert.doesNotMatch(html, /id="tkMarginValue"/);
    assert.match(html, /id="tkProfitDetail"/);
    assert.match(html, /id="tkCommissionValue"/);
    assert.match(html, /id="tkGrowthValue"/);
    assert.match(html, /id="tkTransactionValue"/);
    assert.match(html, /id="tkInfraValue"/);
    assert.match(html, /@media \(max-width: 760px\)/);
    assert.match(html, /\.profit-result-bars \.metric \{ grid-template-columns: minmax\(0, 1fr\) 60px;/);
});

test('TikTok billable weight rounds up to the next 10g with a 10g floor', () => {
    const bill = vm.runInNewContext(extract('tkBillWeight') + ';tkBillWeight', {});
    assert.equal(bill(0), 0);
    assert.equal(bill(5), 10);
    assert.equal(bill(10), 10);
    assert.equal(bill(35), 40);
    assert.equal(bill(1121), 1130);
});

test('embedded Southeast Asia rate card matches the freight workbook', () => {
    const cross = vm.runInNewContext(extract('tkCrossCost') + ';tkCrossCost', {});
    const samples = [
        ['TH', 300, 12],
        ['VN', 300, 15000],
        ['MY', 1121, 13.38],
        ['PH', 300, 138.5],
        ['SG', 1121, 17.33]
    ];
    for (const [code, rawWeight, expected] of samples) {
        const m = TK_MARKETS[code];
        const billed = Math.max(10, Math.ceil(rawWeight / 10) * 10);
        const value = cross(billed, m.baseWeight, m.baseFreight, m.stepWeight, m.stepFreight);
        assert.ok(Math.abs(value - expected) < 1e-9, `${code} ${rawWeight}g expected ${expected}, got ${value}`);
    }
    assert.equal(TK_MARKETS.MY.sst, 6);
    assert.equal(TK_MARKETS.MY.fxDate, '2026-11-30');
    assert.equal(TK_MARKETS.MY.fx, 1.623667);
    assert.equal(TK_MARKETS.TH.fx, 5.0817);
    assert.equal(TK_MARKETS.TH.weightMode, 'actual');
    assert.equal(TK_MARKETS.SG.weightMode, 'actual');
    assert.equal(TK_MARKETS.MY.divisor, 5000);
    assert.equal(TK_MARKETS.PH.divisor, 3500);
    assert.equal(TK_MARKETS.VN.divisor, 6000);
    assert.equal(TK_MARKETS.TH.infraFee, 1.07);
    const transactionRatesSource = html.match(/const TK_TRANSACTION_RATES = Object\.freeze\((\{[^}]*\})\);/)?.[1];
    const transactionRates = vm.runInNewContext(`(${transactionRatesSource})`);
    assert.equal(transactionRates.TH, 0);
    assert.equal(transactionRates.PH, 2.24);
    assert.equal(transactionRates.MY, 3.78);
    assert.equal(transactionRates.VN, 6.0);
    assert.equal(transactionRates.SG, 3.27);
    assert.equal(TK_MARKETS.PH.infraFee, 5);
    assert.equal(TK_MARKETS.MY.infraFee, 0.54);
    assert.equal(TK_MARKETS.VN.infraFee, 3000);
    assert.equal(TK_MARKETS.SG.infraFee, 0);
    assert.equal(TK_MARKETS.MY.sst, 6);
    assert.equal(TK_MARKETS.PH.infraFee, 5);
    assert.deepEqual(Array.from(TK_MARKETS.PH.regions, region => region[1]), [40, 60]);
});

test('TikTok calculation applies SST, shipping offsets and price targets', () => {
    const values = {
        tkWeight: '100', tkBaseWeight: '10', tkBaseFreight: '0.4', tkStepWeight: '10', tkStepFreight: '0.4',
        tkLocalDeliveryCost: '23', tkLocalSstRate: '0', tkBuyerShipping: '23', tkFreightSubsidy: '0',
        tkSalePrice: '118', tkSellerDiscount: '0', tkPlatformProductSubsidy: '0', tkOtherProductCost: '0',
        tkPurchaseCny: '4.5', tkFx: '5.08665', tkPackDomestic: '1', tkTargetProfit: '20',
        tkCommissionRate: '0', tkGrowthRate: '0', tkTransactionRate: '0', tkInfraFee: '0',
        tkAffiliateRate: '0', tkAdsPerOrder: '0', tkReturnReserve: '0', tkTaxReserve: '0', tkOtherOrderCost: '0'
    };
    const result = calculate('TH', values);
    assert.equal(result.cross, 4);
    assert.equal(result.localTotal, 23);
    assert.equal(result.netFreight, 4);
    assert.equal(result.revenue, 141);
    assert.ok(Math.abs(result.profit - 86.023425) < 1e-6);
    assert.ok(Math.abs(result.breakEven - 31.976575) < 1e-6);
    assert.ok(Math.abs(result.targetPrice - 51.976575) < 1e-6);

    const malaysia = {...values, tkLocalDeliveryCost: '4.9', tkLocalSstRate: '6'};
    assert.ok(Math.abs(calculate('MY', malaysia).localTotal - 5.194) < 1e-9);

    const withStorage = {...values, tkStorageFee: '2', tkStorageMonths: '3'};
    assert.equal(calculate('TH', withStorage).storage, 6);
    assert.ok(Math.abs(calculate('TH', withStorage).profit - (result.profit - 6)) < 1e-9);

    const freeShipping = {...values, tkFreeShipping: true};
    const free = calculate('TH', freeShipping);
    assert.equal(free.buyerShip, 0);
    assert.ok(Math.abs(free.grossFreight - (free.cross + free.localTotal)) < 1e-9);
    assert.ok(Math.abs(free.netFreight - free.grossFreight) < 1e-9);
    const noFree = calculate('TH', {...values, tkFreeShipping: false});
    assert.ok(Math.abs(noFree.grossFreight - (noFree.cross + noFree.localTotal)) < 1e-9);
    assert.ok(Math.abs(noFree.buyerShip - noFree.localTotal) < 1e-9);

    const affiliate = {...values, tkAffiliateRate: '10', tkAffiliateShare: '30', tkCreatorAdsRate: '5'};
    const affiliateResult = calculate('TH', affiliate);
    assert.ok(Math.abs(affiliateResult.affiliate - 3.54) < 1e-9);
    assert.ok(Math.abs(affiliateResult.creatorAds - 1.77) < 1e-9);

    const returns = {...values, tkReturnRate: '2'};
    const returnResult = calculate('TH', returns);
    assert.ok(Math.abs(returnResult.returnRateCost - 2.36) < 1e-9);
    assert.ok(Math.abs(returnResult.breakEven - 31.976575 / 0.98) < 1e-6);

    const expensive = {...values, tkPurchaseCny: '5.5'};
    assert.ok(Math.abs(calculate('TH', expensive).profit - (result.profit - 5.08665)) < 1e-9);

    const thFee = calculate('TH', {...values, tkTransactionRate: '3.21', tkBuyerShipping: '23'});
    assert.ok(Math.abs(thFee.transactionBase - 118) < 1e-9);
    assert.ok(Math.abs(thFee.transaction - 3.7878) < 1e-9);
    const myFee = calculate('MY', {...values, tkLocalDeliveryCost: '4.9', tkLocalSstRate: '6', tkTransactionRate: '3.78'});
    assert.ok(Math.abs(myFee.transactionBase - (myFee.settlement + myFee.buyerShip)) < 1e-9);
    const cappedGrowth = calculate('TH', {...values, tkSalePrice: '10000', tkGrowthRate: '8.03'});
    assert.equal(cappedGrowth.growth, 199);

    const adRate = {...values, tkAdRate: '10'};
    assert.ok(Math.abs(calculate('TH', adRate).ads - 14.1) < 1e-9);

    const ads = {...values, tkAdsPerOrder: '5.9'};
    const adResult = calculate('TH', ads);
    assert.ok(Math.abs(adResult.acos - 5) < 1e-9);
    assert.ok(Math.abs(adResult.acoas - (5.9 / adResult.revenue * 100)) < 1e-9);
});
