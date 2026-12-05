# Evidence-Based Systematic Trading Strategies for Gold and Their Backtested Performance

Labels used: **[PEER-REVIEWED/ACADEMIC]**, **[INDUSTRY RESEARCH]** (WGC, RBC, PIMCO), **[QUANT BLOG]** (Quantpedia, QuantifiedStrategies, CXO, StatOasis), **[AUTOMATED/LOW-QUALITY]** (auto-generated backtest pages, SEO blogs). The research covered 18 tool calls. Several pages were paywalled or showed results only as images, and the Gaps sections list these.

## 1. Trend following / moving averages (50/200, 200-day, 10/12-month SMA) vs buy-and-hold

### Takeaway
The most rigorous evidence is Bartsch, Baur, Dichtl & Drobetz, which tested more than 4,000 gold timing rules over 1990-2015. After a data-snooping correction, only a few trend-following (MA / time-series momentum) rules significantly beat buy-and-hold. They added value mostly by exiting gold during long downtrends. Practitioner backtests agree on the shape of the result: trend filters on gold usually **cut max drawdown by about 7-16 percentage points**, but over the GLD era (2004/05 onward) they often **lag buy-and-hold CAGR** because gold's bull runs were long and whipsaws were costly.

### Cited Findings
- [PEER-REVIEWED/ACADEMIC] Bartsch, Baur, Dichtl & Drobetz, "Investing in the Gold Market: Market Timing or Buy-and-Hold?" (SSRN 3202658). The sample runs Jan 1990 to Dec 2015. The paper tests 4,095 monthly seasonal strategies, 18 technical strategies (10 moving-average and 8 time-series momentum) and 15 fundamental forecasting strategies against buy-and-hold, using Hansen's (2005) SPA test. Key findings:
  - Only a limited number of technical strategies show statistically significant outperformance after the data-snooping correction. No seasonal or fundamental strategy did.
  - The winning rules outperform because they exit gold after prolonged negative returns. The macro or market regime does not explain this.
  - The authors attribute the trends to underreaction followed by delayed overreaction.
  - Exact returns and Sharpe ratios are in an image table that I could not read.
  - Source: [Quantpedia summary](https://quantpedia.com/an-extensive-test-of-market-timing-strategies-in-the-gold-market/)
- [QUANT BLOG] CXO Advisory, Jan 1973 to Apr 2016, tested standard SMA regimes on gold:
  - The 200-day SMA separates gold's average daily returns over the full sample, but this is "driven entirely by early data." It does not separate returns since 1990 or since 2000.
  - The 50/200 combination separates returns well early in the sample but less so in recent subperiods.
  - Neither rule consistently identifies volatility regimes, though the bear regime tends to be less volatile.
  - The 10-month SMA gives "similar" results.
  - No CAGR, Sharpe or drawdown figures are given, and frictions are ignored.
  - Source: [CXO Advisory](https://www.cxoadvisory.com/technical-trading/use-standard-smas-to-identify-gold-market-regimes/)
- [AUTOMATED/LOW-QUALITY] 50/200 golden cross on **GLD from 2005**: strategy CAGR 8.27% vs 11.16% for buy-and-hold; max drawdown -38.87% vs -45.55%. Source: [FinzData GLD](https://data.finzdata.com/s/gld-50-200-moving-average-trend-3fa4e0)
- [AUTOMATED/LOW-QUALITY] 50/200 crossover on **gold futures (/GC) from 2009**: strategy CAGR 5.75% vs 6.55%; max drawdown -37.28% vs -45.59%. Source: [FinzData /GC](https://data.finzdata.com/s/gc-50-200-moving-average-trend-364d2a)
- [AUTOMATED/LOW-QUALITY] 200-day MA on gold, 1980-2024: strategy 8.9% annual return and -26.4% max drawdown, vs 6.8% and -42.3% for buy-and-hold. The same page contains other, inconsistent tables, so this is unreliable. Source: [Discovery Alert](https://discoveryalert.com.au/200-day-moving-average-gold-price-analysis-2026/)
- [QUANT BLOG] QuantifiedStrategies tested a 12-month (about 250-day) SMA on gold using monthly prices, long when price is above the SMA and in cash otherwise. The summary claims it beats buy-and-hold since 1971. The rules and figures are behind a paywall or shown only as images. Source: [QuantifiedStrategies](https://quantifiedstrategies.substack.com/p/gold-moving-average-strategy-best)
- [QUANT BLOG] Quantpedia "Cross-Asset Price-Based Regimes for Gold", 31 Dec 1969 to 30 Sep 2025, monthly, reconstructed GLD/IEF history:
  - Rule: long GLD only when both trailing 12-month GLD and 12-month IEF (Treasury) returns are positive; otherwise hold cash at Fed Funds.
  - The best joint state is GLD up / IEF up. The worst is GLD down / IEF down.
  - Holding cash when out of the market raises return and Sharpe and slightly lowers volatility, but leaves drawdown "meaningfully unchanged."
  - Buy-and-hold GLD has "substantial realized volatility and episodic, deep capital losses."
  - The numeric tables are images and could not be extracted.
  - Source: [Quantpedia](https://quantpedia.com/cross-asset-price-based-regimes-for-gold/)
- [QUANT BLOG] A GLD 12-month momentum rule with a cash fallback returned about 6% annualized vs about 10% for buy-and-hold since GLD's inception, per the author's own figures. Source: [QuantifiedStrategies "A Gold Strategy"](https://quantifiedstrategies.substack.com/p/a-gold-strategy)

### Inferences
- Over 2005-2025, a single-asset gold trend filter mainly acts as **drawdown insurance**. Expect lower CAGR than buy-and-hold in strong secular bull markets, and about 15-30% less drawdown.
- The pre-1990 edge (the 1980-2001 bear market) explains much of any long-sample outperformance. The CXO finding that the 200-day SMA's power is "driven by early data" is a warning against citing 1970s-start backtests at face value.

### Gaps
- I found no reliable, peer-reviewed figures for Faber's 10-month SMA applied specifically to gold or GLD, with CAGR, Sharpe and max drawdown. Faber's own paper tested GSCI commodities, not gold alone, and I did not verify it here.
- I could not read the exact Sharpe and drawdown numbers in Bartsch et al. or in the Quantpedia tables.

## 2. Time-series momentum (Moskowitz, Ooi & Pedersen 2012; Hurst, Ooi & Pedersen)

### Takeaway
Gold is one of the 58 futures in the MOP (2012) sample. All 58 contracts showed positive 12-month TSMOM returns over 1985-2009, and 52 were significant at the 5% level. The diversified portfolio had a Sharpe ratio of about 1.1 to over 1.0. Gold's own Sharpe ratio appears only in a bar chart (Fig. 2) that I could not read. A single-instrument gold TSMOM should be expected to have a much lower Sharpe than the diversified portfolio.

### Cited Findings
- [PEER-REVIEWED/ACADEMIC] Moskowitz, Ooi & Pedersen, *Journal of Financial Economics* 104 (2012) 228-250. Source: [paper PDF](https://w4.stern.nyu.edu/facdir/lpederse/papers/TimeSeriesMomentum.pdf)
  - Every one of 58 liquid futures showed positive 12-month TSMOM returns over Jan 1985 to Dec 2009, and 52 were statistically significant at 5%.
  - The diversified TSMOM portfolio had an annualized Sharpe ratio of about 1.1, roughly 2.5 times the equity market's.
  - Table 1 gives **gold futures summary statistics**: data start Dec 1969; buy-and-hold annualized mean excess return 5.36% and volatility 21.37% through Dec 2009. This implies a passive gold Sharpe of about 0.25 (my calculation).
  - Silver: data start Jan 1965, mean 3.17%, volatility 31.11%.
  - Copper: data start Jan 1977, mean 8.90%, volatility 27.39%.
- [PEER-REVIEWED/ACADEMIC] Sharpe ratio and illiquidity are only weakly related across contracts (correlation -0.16). Source: [search summary of MOP](https://research.cbs.dk/files/58851003/time_series_momentum_lasse_heje.pdf)
- [PEER-REVIEWED/ACADEMIC] Szakmary, Shen & Sharma (Journal of Banking & Finance, 2010) found that trend rules, including channel breakouts, earned significant positive returns in the large majority of 28 commodity futures markets. I did not verify gold-specific numbers. Source: [cited via StatOasis summary](https://statoasis.com/overfit/research/donchian-channel)

### Inferences
- TSMOM on gold works best as **one sleeve of a diversified, volatility-scaled trend portfolio**. As a stand-alone rule its Sharpe ratio is likely well below 1, consistent with the GLD-only results in Section 1.

### Gaps
- I could not extract gold's own TSMOM Sharpe ratio from MOP Fig. 2.
- I did not retrieve per-asset gold results from Hurst, Ooi & Pedersen, "A Century of Evidence on Trend-Following" (AQR, 1880-2016 data). That paper reports diversified results, and gold-specific figures were not found.

## 3. Donchian / turtle-style breakout

### Takeaway
On gold, 20/10 Donchian breakouts have a **low win rate (about 37-39%) and a profit factor above 1**. Profits come from a handful of long trends. Without the Turtles' volatility sizing and stops, the edge over random entry is not robust across markets.

### Cited Findings
- [QUANT BLOG] StatOasis tested 900 Donchian variants across 15 markets.
  - Gold futures (GC), long side, 20/10 rule: 92 trades, 39.1% win rate, $130,470 net profit, profit factor 1.65.
  - Across markets, the 20/10 rule beat a random-entry benchmark on only 8 of 30 market-sides.
  - The test excluded Turtle volatility sizing, pyramiding and stops.
  - Source: [StatOasis](https://statoasis.com/overfit/research/donchian-channel)
- [QUANT BLOG] A 20/10 breakout on **GLD, 2006-2026**: 164 completed trades with a 37.2% win rate. Results came from a few long trends. Long and short breakouts performed about equally (56.1% vs 55.9% on the author's metric). Source: [Kagels Trading](https://kagels-trading.com/blog/donchian-channel/)
- [AUTOMATED/LOW-QUALITY] The often-quoted 29% and 57% CAGR figures for Turtle Systems 1 and 2 could not be confirmed as gold-specific or as coming from a primary source. Source: [ThinkMarkets](https://www.thinkmarkets.com/en/trading-academy/indicators-and-patterns/how-to-use-the-donchian-channel-indicator-for-breakouts/)

### Inferences
- Breakout systems on gold should be judged on payoff ratio and trend capture, not on win rate. Drawdowns between trends can be long.

### Gaps
- I found no source giving CAGR, Sharpe or max drawdown for a gold-only Turtle system with full Turtle sizing.

## 4. Mean reversion (RSI(2), Connors, Bollinger) on GLD/gold

### Takeaway
Evidence is weak. I found **no rigorous RSI(2) backtest on GLD**. One blog test on spot gold, 2008-2025, shows a high win rate (about 67%) but a modest Sharpe (0.57) and a 30% max drawdown. Short-term mean reversion is much better documented on equity indices than on gold, which historically trends.

### Cited Findings
- [QUANT BLOG] Connors-style RSI(2) on **XAUUSD daily, 2008-2025**, entering when RSI(2) is below 5 with price above the 100-day SMA: 148 trades, 66.89% win rate, Sharpe 0.566, max drawdown 30.35%. This is spot gold, not GLD, and is a documentation example. Source: [Backtrader docs](https://backtrader.readthedocs.io/en/latest/strategies-series/en/02-mean-reversion.html)
- [QUANT BLOG] QuantifiedStrategies tested a 5-day RSI momentum rule on the gold/silver ratio: buy when RSI rises above 75, sell when it falls below 50. It did not perform well on GLD. Source: [QuantifiedStrategies](https://quantifiedstrategies.substack.com/p/gold-silver-chart-ratio-strategy)
- [QUANT BLOG] A QuantifiedStrategies GLD trend/TSI test: 232 trades, average gain 0.77% per trade, 40% win rate. Source: [QuantifiedStrategies](https://quantifiedstrategies.substack.com/p/3-technical-indicator-strategies)
- [QUANT BLOG] For comparison, an RSI(2) rebuild on the S&P 1500 over 2015-2026 had a 63% win rate across 8,261 trades and a frictionless Sharpe of 0.56. The edge weakens under multiple-testing corrections and costs. Source: [Quant for Free](https://quant4free.com/analysis/rsi2-mean-reversion/)

### Inferences
- If mean reversion is used on GLD, it should carry a trend filter (price above a long MA), as in the Backtrader test. Expect a high win rate with occasional large losers, and treat it as unproven on GLD.

### Gaps
- I found no GLD-specific RSI(2) or Bollinger backtest with CAGR or drawdown from a reputable source. The QuantifiedStrategies "Gold Trading Strategy (Rules & Backtest)" page was not readable.

## 5. Seasonality and intraday/overnight patterns

### Takeaway
January is the most consistently strong month for gold, with late summer (August-September) also often cited. However, Bartsch et al. found **no seasonal strategy survives data-snooping correction**. GLD's return has historically accrued overnight rather than intraday (peer-reviewed), but the effect has weakened and is likely not tradable after costs.

### Cited Findings
- [INDUSTRY RESEARCH] WGC: January's average return on LBMA gold since 1971 is 1.79%, nearly three times the long-term monthly average. Source: [WGC "January effect"](https://gold.org/goldhub/gold-focus/2023/12/you-asked-we-answered-is-there-a-january-effect-for-gold)
- [INDUSTRY RESEARCH] WGC data for Jan 2000 to Dec 2022 name January and August as the historically strongest months. Source: [WGC July 2023 commentary](https://www.gold.org/goldhub/research/gold-market-commentary-july-2023)
- [INDUSTRY RESEARCH] Perth Mint: gold has typically been strongest in USD from November through end-February, with no guarantee this repeats. Source: [Perth Mint](https://www.perthmint.com/news/investor/investor-knowledge/does-gold-perform-stronger-at-certain-times-of-the-year/)
- [AUTOMATED/LOW-QUALITY] Over 55 years of World Bank data, January rose in 36 of 55 years (about 65%). On a detrended basis, July, September and December were weakest. Source: [Bullion Trading LLC](https://bulliontradingllc.com/blog/best-month-to-buy-gold/)
- [PEER-REVIEWED/ACADEMIC] Bartsch et al. (1990-2015) tested 4,095 monthly seasonal strategies, and none showed significant outperformance after the SPA test. Source: [Quantpedia](https://quantpedia.com/an-extensive-test-of-market-timing-strategies-in-the-gold-market/)
- [PEER-REVIEWED/ACADEMIC] Blose & Gondhalekar (Applied Economics Letters, 2014): GLD overnight returns are significantly greater than day returns, and the asymmetry has weakened substantially over time. Source: [IDEAS/RePEc](https://ideas.repec.org/a/taf/apeclt/v21y2014i18p1269-1272.html)
- [PEER-REVIEWED/ACADEMIC] Blose, Gondhalekar & Kort (Journal of Economics and Finance, 2018): overnight returns are significantly positive and day returns significantly negative across COMEX gold futures, the London fix, miners, and gold closed-end funds and ETFs. Source: [IDEAS/RePEc](https://ideas.repec.org/a/spr/jecfin/v42y2018i3d10.1007_s12197-017-9403-0.html)
- [QUANT BLOG] Quantpedia: GLD's intraday performance over the past 20 years is negligible. In GDX, an apparent overnight return above 30% annualized "diminished significantly" when tested with realistic 9:31 AM fills, which points to an OHLC data artifact. Source: [Quantpedia](https://quantpedia.com/dangers-of-relying-on-ohlc-prices-the-case-of-overnight-drift-in-gdx-etf/)
- [QUANT BLOG] QuantifiedStrategies: the raw overnight edge in gold is small and noisy, and probably not tradable alone after costs. Source: [QuantifiedStrategies](https://quantifiedstrategies.substack.com/p/a-quantitative-look-at-the-gold-overnight)

### Inferences
- Seasonality and overnight effects are best used as weak tilts or timing aids, not stand-alone strategies.

### Gaps
- I found no net-of-cost CAGR or drawdown figures for a GLD overnight-only strategy through 2025.

## 6. Macro drivers as filters (real yields, USD, inflation, risk-off, central banks)

### Takeaway
Before 2022, the 10-year TIPS real yield was gold's dominant driver: correlation about 0.84 over 2005-2021, with a 100bp rise in real yields linked to about an 18% fall in real gold. **The relationship broke in 2022-2024** (correlation about 0.03-0.07). Central bank buying above 1,000 t/yr and geopolitical demand drove the break. Bartsch et al. also found **fundamental/macro forecasting strategies did not beat buy-and-hold** after data-snooping correction over 1990-2015. Macro filters are therefore regime-dependent and unstable.

### Cited Findings
- [INDUSTRY RESEARCH] RBC Wealth Management: the gold-real yield correlation (as reported) was 84% over 2005-2021, about 3% in 2022-2023 and about 7% since 2024. Central banks bought an average of 473 t/yr over 2010-2021, then more than 1,000 t/yr in each of 2022, 2023 and 2024. Source: [RBC "Gold's regime change?"](https://www.rbcwealthmanagement.com/en-us/insights/golds-regime-change)
- [INDUSTRY RESEARCH] PIMCO: a regression over 2004-2025 shows a 100bp rise in 10-year real yields historically linked to an 18% fall in inflation-adjusted gold. PIMCO also cites a "sticky" safe-haven bid, for example after Russia's 2022 invasion of Ukraine. Source: [PIMCO](https://www.pimco.com/kr/en/resources/education/understanding-gold-prices)
- [INDUSTRY RESEARCH] Swissquote and WGC: since March 2022, gold has traded well above what the real-yield model implies, even with positive real yields. Source: [Swissquote](https://www.swissquote.com/en-ch/private/inspire/blog/finance-basics/why-can-gold-prices-rise-despite-higher-real-yields)
- [INDUSTRY RESEARCH] WGC's attribution of gold's 2025 performance: the risk/geopolitical environment contributed about 12 percentage points, and a weaker USD plus lower rates about 10 points. Central bank buying and options activity were also factors. Source: [WGC Gold Outlook 2026](https://www.gold.org/goldhub/research/gold-outlook-2026)
- [PEER-REVIEWED/ACADEMIC] In Bartsch et al. (1990-2015), 15 fundamental forecast strategies (single predictors, mean forecast, kitchen sink) were not significant against buy-and-hold after the SPA test. Source: [Quantpedia](https://quantpedia.com/an-extensive-test-of-market-timing-strategies-in-the-gold-market/)
- [QUANT BLOG] A cross-asset price filter (12-month IEF Treasury momentum positive together with 12-month gold momentum positive) improves Sharpe over 1969-2025, according to Quantpedia's summary. It is a price-based proxy for falling yields. Source: [Quantpedia](https://quantpedia.com/cross-asset-price-based-regimes-for-gold/)
- [AUTOMATED/LOW-QUALITY] Reports from Nov 2026 attribute gold's late-2026 decline to "a stronger dollar and expectations of rising US interest rates," which suggests rate sensitivity may have reasserted itself. Sources: [Canadian Mining Report](https://www.canadianminingreport.com/blog/gold-price-forecast-for-december-2026-can-gold-recover-after-november-s-sharp-correction); [GoldSilver.com](https://goldsilver.com/industry-news/article/gold-price-outlook-november-2026/)

### Inferences
- A real-yield or DXY filter fitted on 2005-2021 data would have kept a trader **out of much of the 2022-2025 rally**. Price-based filters (trend, or the cross-asset momentum proxy) adapt to regime change better than fixed macro-level rules.
- The real-yield link may return in rate-hike regimes, as the 2026 commentary suggests. That makes macro inputs useful context but fragile as hard rules.

### Gaps
- I found no peer-reviewed out-of-sample test of a TIPS-yield or DXY filter on gold covering 2022-2026.
- I did not obtain WGC's official 2025 full-year central bank purchase tonnage.

## 7. Gold's behaviour in 2024-2026 and implications for strategy choice

### Takeaway
2025 was an exceptional trend year: about +60-67%, with over 50 all-time highs, ideal for trend following and buy-and-hold. It was followed by a blow-off peak around $5,590-5,630/oz in late January 2026. Gold then fell about 9% in one day (Jan 30, 2026), and on secondary-source figures it was roughly 35-39% off the peak by late Nov 2026. That pattern rewards trend filters with drawdown control and punishes mean-reversion "buy-the-dip" rules and long-only buy-and-hold.

### Cited Findings
- [INDUSTRY RESEARCH] WGC: through late November 2025, gold was up about 60.6%, the fourth-strongest year since 1971, with over 50 all-time highs. Source: [WGC Gold Outlook 2026](https://www.gold.org/goldhub/research/gold-outlook-2026)
- [INDUSTRY RESEARCH] WGC December 2025 commentary: full-year 2025 return of about 67%. Source: [WGC Dec 2025 commentary](https://www.gold.org/goldhub/research/gold-market-commentary-december-2025)
- [AUTOMATED/LOW-QUALITY] 53 new all-time highs in 2025, the last on Dec 23. Source: [NST](https://www.nst.com.my/amp/news/nation/2025/12/1330382/gold-soars-over-60pct-2025-sets-more-50-record-highs)
- [INDUSTRY RESEARCH] The WGC 2026 base case was a range-bound year (about -5% to +5%), with alternative scenarios. Source: [goldinvest.de summary of WGC](https://goldinvest.de/en/world-gold-council-gold-outlook-2026-between-uncertainty-interest-rates-and-the-dollar/)
- [AUTOMATED/LOW-QUALITY] Record high: spot $5,589.38 on Jan 28, 2026; April futures $5,626.80 on Jan 29. Gold fell more than 9% on Jan 30, 2026, settling at $4,745.10. A "worst day since 1980" claim appears in only one source and is unverified. Sources: [Bullion Trading LLC](https://bulliontradingllc.com/blog/gold-and-silver-price-crash-january-2026/); [London Gold Exchange](https://londongoldexchange.co.uk/blog/gold-price-crash-january-2026)
- [AUTOMATED/LOW-QUALITY] Late 2026 levels and the drawdown:
  - Q2 2026 reportedly had a more-than-20% decline, the worst quarter since 2013.
  - Spot gold hit $3,426.35 on Nov 25, 2026 (lowest since Aug 2025) and was about $3,662 around Nov 30. Gold was down about 5.7% for November, a third straight monthly decline.
  - Drawdown figures of 36-37% from the peak are reported.
  - These pages claim to cite Reuters but disagree with each other on exact levels.
  - Sources: [Canadian Mining Report](https://www.canadianminingreport.com/blog/gold-price-forecast-for-december-2026-can-gold-recover-after-november-s-sharp-correction); [originalpricing.com](https://originalpricing.com/gold-price-november-2026/); [BigGo Finance](https://finance.biggo.com/news/671aac46-db27-4164-bc22-f883a8a63df1); [Fortune](https://fortune.com/article/current-price-of-gold-11-20-2026/)

### Inferences
- Under any of the Section 1 rules (200-day SMA, 10/12-month SMA, 12-month TSMOM), a trend-following gold strategy would have captured most of 2025. It would probably have exited during H1 2026 (the timing depends on the rule) and avoided a large share of the drawdown of about 35-39%. This matches the Bartsch et al. mechanism of exiting after prolonged negative returns. It is an inference, not a backtested figure.
- Volatility in 2026 was far above gold's long-run level of about 21% annualized (MOP Table 1). Volatility-scaled position sizing, as used in TSMOM, would have cut exposure automatically.
- Mean-reversion long entries ("buy oversold") in Feb-Nov 2026 would have repeatedly bought into a falling trend. A long-term trend filter is essential.

### Gaps
- The 2026 price path rests on secondary, partly conflicting sources. It should be verified against LBMA, CME or Reuters data.
- I found no published backtest of trend or mean-reversion rules covering 2025-2026 specifically.
