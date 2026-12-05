# Evidence-based intraday (flat-by-close) systematic strategies and their applicability to gold (GLD, GLDM, IAU, GC, GDX)

Source-type labels: **[PR]** = peer-reviewed journal; **[WP]** = working paper (SSRN / SFI / university repository, not peer-reviewed); **[Blog]** = blog, practitioner or vendor write-up; **[Thesis]** = student thesis.
Concretum/Zarattini papers are working papers written by practitioners. Concretum and Bear Bull Traders sell trading education and services, which is a conflict of interest.

---

## 1. Opening range breakout (ORB): rules, results, replications, gold/commodity tests

### Takeaway
The authors' own backtests of the 5-minute ORB on QQQ/TQQQ and "Stocks in Play" look very strong, but they assume tiny costs. An independent replication found the edge is roughly equal to realistic spread and slippage. No published ORB test on GLD, GC or GDX was found. Treat ORB on gold ETFs as unproven.

### Cited Findings
- **Zarattini & Aziz (2023), "Can Day Trading Really Be Profitable?", SSRN 4416622 [WP].** Rules for the QQQ base case:
  - The opening range is the first 5-minute bar (9:30–9:35 ET). Go long if that bar closed up and short if it closed down; skip the day if open is roughly equal to close.
  - Entry is at the 9:35 open. The stop sits at the first bar's low for longs and its high for shorts. The profit target is 10x the entry-to-stop distance. Otherwise exit at the 16:00 close.
  - Each trade is sized so that a stop-out loses 1% of capital, with leverage capped at 4x.
  - The TQQQ variant puts the stop at 5% of the 14-day ATR, has no profit target, and exits at the close.
  - The test ran from 1 Jan 2016 to 17 Feb 2023 with $25k starting capital and a commission of $0.0005/share. It assumed no bid-ask spread and no slippage.
  - — [CXO Advisory summary](https://www.cxoadvisory.com/technical-trading/day-trading-with-an-opening-range-breakout-strategy)
- Reported QQQ ORB results were a CAGR of 33.2% vs 14.9% for buy-and-hold QQQ, over 1,795 trades from Jan 2016 to Feb 2023 with zero slippage. — [CXO Advisory](https://www.cxoadvisory.com/technical-trading/day-trading-with-an-opening-range-breakout-strategy)
- A secondary summary reports totals of 1,484% for TQQQ vs 169% for QQQ buy-and-hold over 2016–2023. I could not verify the TQQQ Sharpe and max drawdown from the primary source because SSRN returned 403. — [search summary of Concretum / QuantInsti pages](https://concretumgroup.com/can-day-trading-really-be-profitable/)
- **Zarattini, Barbon & Aziz (16 Feb 2024), "A Profitable Day Trading Strategy for the U.S. Equity Market" [WP]** applies ORB to "Stocks in Play". I read this from the PDF. Rules:
  - Universe: more than 7,000 US stocks over 2016–2023. Filters: 14-day ATR above $0.50 and 14-day average volume above 1M shares, plus top-20 relative volume in the first 5 minutes (relative volume at least 100%).
  - Place a stop-entry at the high (low) of the first 5-minute bar, in the direction of that bar.
  - The stop loss is 10% of the 14-day ATR from entry. If not stopped, exit at the close.
  - Each trade risks 1% of capital, with leverage capped at 4x. Starting capital was $25k and commission $0.0035/share.
  - — [alexandria.unisg.ch PDF](https://www.alexandria.unisg.ch/server/api/core/bitstreams/3c2989c4-688d-4d78-8a71-f02690990d51/content)
- Results from that 2024 paper, all reported net of commission only:
  - Top-20 Stocks in Play with the 5-minute ORB: total return 1,637%, IRR 41.6%, volatility 14.8%, Sharpe 2.81, hit rate 48.4%, max drawdown 12%, alpha 35.8%, beta 0.00.
  - The same 5-minute ORB on all eligible stocks without the relative-volume filter returned Sharpe 0.48, against 0.78 for the S&P 500.
  - Longer opening ranges did worse. The 15-minute ORB on Stocks in Play had Sharpe 1.43 and max drawdown 11%. The 30-minute ORB had Sharpe 0.21 and the 60-minute ORB 0.40.
  - — [alexandria.unisg.ch PDF](https://www.alexandria.unisg.ch/server/api/core/bitstreams/3c2989c4-688d-4d78-8a71-f02690990d51/content)
- **Independent replication (MQL5 blog, 2026) [Blog].** The author ran the paper's QQQ rule unchanged on CFDs for NQ, SPX, Dow, DAX and FTSE, over Jan 2015 to Jun 2026 (about 2,900 sessions each). The target was 10R or the close.
  - Gross average R: NQ +0.131 (t = 2.9, hit rate 23.2%), SPX +0.119, DAX +0.116, Dow +0.048, FTSE +0.050. NQ matches the paper's roughly +0.13R and 24% hit rate.
  - Net of spread and slippage: NQ +0.002, SPX −0.081, Dow −0.081, DAX −0.038, FTSE −0.079. None is distinguishable from zero.
  - Against a random-direction bracket benchmark, the rule was better by about +0.10 to +0.13R in NQ, DAX and FTSE (|t| ≥ 2). So the first candle carries a small directional signal, about the size of trading costs.
  - The rule was negative in every market during 2015–2017. Out of sample (2021–2026), NQ reached only about +0.06R.
  - The author also sells products.
  - — [MQL5 blog replication](https://www.mql5.com/en/blogs/post/776235)
- The 2023 Zarattini & Aziz paper covers only QQQ and TQQQ, and the 2024 paper covers only US stocks. Neither covers gold or commodities. A targeted search found no GLD, GC or GDX ORB backtest. — [search, see section 7 sources](https://concretumgroup.com/can-day-trading-really-be-profitable/)

### Inferences
- ORB's documented edge seems to come from *selection*: high relative volume, news-driven stocks. A plain index or ETF ORB has a thin edge that realistic costs erase. GLD and IAU are liquid ETFs where the spread is about 1 cent on roughly $200–$400 (low in basis points), so costs may be smaller than for CFDs. But the gross edge on a macro asset is likely closer to the index case than to Stocks in Play.
- If ORB is tried on gold, the "opening range" probably should be anchored to the COMEX open (8:20 ET, see section 5) as well as the 9:30 equity open. GLD trades from 9:30 ET, but gold price discovery is already under way in futures.

### Gaps
- I could not access primary SSRN tables, so the TQQQ Sharpe, max drawdown and alpha for the 2023 paper are unverified. CXO mentions "1.33 Sharpe, -25% max…", but it is truncated and unattributed to a variant, so I did not report it.
- I found no published ORB test on gold, GLD, GC or GDX.

---

## 2. Intraday momentum (first half-hour predicts last half-hour) and gold

### Takeaway
On SPY the effect is well established in peer-reviewed work (Gao et al., JFE 2018). For gold the evidence conflicts. Gao et al. find no first-half-hour predictability in gold futures (2005–2014, sessions defined around the clock). Baltussen et al. (JFE 2021) find a significant effect in COMEX gold (GC) when the session is the 8:20–13:30 ET pit session, though R² is tiny (0.23%). Silver and platinum show stronger effects than gold.

### Cited Findings
- **Gao, Han, Li & Zhou (2018), "Market intraday momentum", JFE [PR]** (read from the Dec 2015 working-paper draft). Data: SPY from Feb 1993 to Dec 2013. — [working-paper PDF](https://c.mql5.com/forextsd/forum/173/intraday_momentum_-_the_first_half-hour_return_predicts_the_last_half-hour_return.pdf)
  - Predictive power: the first half-hour return (r1; previous close to 10:00 ET) predicts the last half-hour return (r13; 15:30–16:00) with in-sample R² of 1.6% and out-of-sample R² of 1.2%. Adding the 12th half-hour return (15:00–15:30) lifts OOS R² to 1.8%.
  - Predictability is stronger on high-volatility days, high-volume days, recession periods and macro-news days.
  - Timing rule: take a long (short) position in the last half-hour if r1 > 0 (< 0).
  - Returns: 6.67% per year, standard deviation 6.19%, Sharpe 1.08, skew 0.90. Benchmarks: always-long in the last half-hour returned −1.11% per year, random timing −0.68%, and buy-and-hold 6.04% (Sharpe 0.29).
  - After costs (post-2001, buying at the 15:30 ask or selling at the bid, with the close as exit): return falls to 4.46% per year. The combined r1 + r12 signal returns 4.30% per year after costs. SPY's proportional spread was about 1.2 bp after 2005.
  - The effect is significant in 10 other US ETFs and in FTSE 100 and EuroStoxx 50 futures.
- **Gao et al. on gold, from the same paper.** They used front-month gold and crude futures from Sep 2005 to Dec 2014 and concluded that "intraday momentum does not appear to exist in currency markets or commodity futures markets". In-sample R² is "essentially zero" with r1 alone.
  - Gold results from Table 14, with r1 alone: average return −0.20% per year (t = −0.15), standard deviation 3.31%, in-sample R² 0.05%, OOS R² −0.20%.
  - With r1 + r12: 2.54% per year (t = 2.03), in-sample R² 3.33%, OOS R² 2.82%, certainty-equivalent return 3.45%.
  - The authors attribute the null r1 result to the unclear daily open and close of around-the-clock markets.
  - — [working-paper PDF](https://c.mql5.com/forextsd/forum/173/intraday_momentum_-_the_first_half-hour_return_predicts_the_last_half-hour_return.pdf)
- **Baltussen, Da, Lammers & Martens (2021), "Hedging demand and market intraday momentum", JFE 142(1):377–403 [PR].**
  - Coverage: more than 60 futures on equities, bonds, commodities and currencies from 1974 to 2020. Each market's session was defined from its volume plots. For COMEX gold (GC) the session is **08:20–13:30 ET** (sample 5 Jan 1984 to 1 May 2020, 9,044 days).
  - The paper attributes intraday momentum to gamma-hedging and leveraged-ETF rebalancing flows.
  - — [paper PDF (nd.edu)](https://www3.nd.edu/~zda/intramom.pdf); [JFE record](https://ideas.repec.org/a/eee/jfinec/v142y2021i1p377-403.html)
- Baltussen et al. Table B3 regresses the last half-hour on the first half-hour (rONFH, overnight plus first half-hour):

  | Contract | βONFH | t | R² | OOS R² | βROD (rest of day) | t | R² | OOS R² |
  |---|---|---|---|---|---|---|---|---|
  | GC (gold) | 1.43*** | 2.98 | 0.23% | 0.18%*** | 1.09*** | 2.95 | 0.25% | 0.08%** |
  | SV (silver) | 3.17*** | 4.14 | 0.84% | 0.73%*** | 2.93*** | 5.44 | 1.42% | 1.01%*** |
  | PL (platinum) | 2.34*** | 3.35 | 0.95% | 1.02%*** | 1.79*** | 3.27 | 0.79% | 0.96%*** |
  | Pooled metals | 1.60*** | 4.76 | 0.28% | 0.21% | 1.19*** | 4.50 | 0.26% | 0.31% |

  The source is the [paper PDF](https://www3.nd.edu/~zda/intramom.pdf). Commodity results are "slightly weaker" than equities and bonds. For about 40–50% of commodity and currency contracts, rROD has a positive, significant OOS R². — [paper PDF](https://www3.nd.edu/~zda/intramom.pdf)
- Baltussen et al. cite Todorov (2019): leveraged-ETF rebalancing demand substantially influences price changes in VIX, natural gas, silver, gold and oil futures. — [paper PDF](https://www3.nd.edu/~zda/intramom.pdf)
- **Xu, Bouri, Saeed & Wen (2020), "Intraday return predictability: Evidence from commodity ETFs and their related volatility indices", Resources Policy 69 [PR].**
  - They find intraday momentum in crude oil, gold and silver ETFs, but the predictive half-hour differs by market and is not always the first.
  - Predictability is stronger on high-volatility days and jump days. A market-timing strategy gives "substantial economic value" in all markets.
  - Specific gold numbers and the sample period are not in the abstract.
  - — [IDEAS/RePEc abstract](https://ideas.repec.org/a/eee/jrpoli/v69y2020ics030142072030862x.html)
- **Jin, Kearney, Li & Yang (2020), "Intraday time-series momentum: Evidence from China", J. Futures Markets 40(4) [PR].** The first half-hour predicts the last half-hour in Chinese copper, steel, soybean and soybean-meal futures. In metals the effect is strongest on high-volume or high-volatility days, and the timing strategy beats always-long and buy-and-hold. Gold was not tested. — [IDEAS/RePEc](https://ideas.repec.org/a/wly/jfutmk/v40y2020i4p632-650.html)

### Inferences
- Gao and Baltussen disagree on gold mainly because of how they define the session. Anchoring "the day" to the COMEX 8:20–13:30 ET pit session (Baltussen) gives a significant if tiny signal. An around-the-clock definition does not (Gao). For a bot trading GLD during 9:30–16:00 ET, the relevant "last half-hour" is ambiguous. It could be 13:00–13:30 ET (old COMEX pit close and settlement window) or 15:30–16:00 ET (GLD/NYSE close). This should be tested empirically.
- An R² of about 0.2% for gold is roughly 7x smaller than SPY's 1.6%. Gold last-half-hour timing alone is unlikely to cover costs unless filtered to high-volatility or high-volume days, where predictability is reported to concentrate.

### Gaps
- I found no published Sharpe or after-cost P&L for a gold-only last-half-hour timing strategy. Xu et al. (2020) might have one, but the full text is paywalled.
- I found no study of intraday momentum in GDX.

---

## 3. "Noise area" volatility-band intraday momentum (Zarattini, Aziz & Barbon 2024)

### Takeaway
This is the best-documented full-session intraday trend model. On SPY over 2007–2024 it shows Sharpe 1.33 net of realistic retail costs. The authors also report it is positive in 31 of 33 futures markets, 21 of them commodities, but the asset names in that table are masked. Whether gold works is therefore unknown from public sources. It is still the strongest candidate to port to GLD.

### Cited Findings
- **Zarattini, Aziz & Barbon, "Beat the Market: An Effective Intraday Momentum Strategy for S&P500 ETF (SPY)" [WP]** (SFI Research Paper 24-97). First version 10 May 2024, this version 3 Feb 2025. 4th place at the Quantpedia Awards 2025. I read these rules from the PDF. — [alexandria.unisg.ch PDF](https://alexandria.unisg.ch/server/api/core/bitstreams/a99aba00-f967-49b3-aceb-f544dc386e0b/content); [SFI listing](https://www.sfi.ch/de/publications/n-24-97-beat-the-market-an-effective-intraday-momentum-strategy-for-s-p500-etf-spy); [Quantpedia Award news](https://fsi.unisg.ch/de/newsdetail/news/quantpedia-awards-2025-fsis-barbon-and-team-secure-4th-place-with-intraday-momentum-strategy/)
  1. For each of the previous 14 days and each minute HH:MM, compute the absolute move from the open: |Close(HH:MM) / Open(9:30) − 1|. Average across the 14 days to get σ(HH:MM), a time-of-day-dependent band.
  2. Upper band = max(Open today, Close yesterday) × (1 + σ). Lower band = min(Open today, Close yesterday) × (1 − σ). This adjusts for the overnight gap.
  3. Check only at HH:00 and HH:30. Go long if price is above the upper band and short if below the lower band. If price crosses the opposite band, reverse.
  4. Trailing stop: exit when price crosses the current band or VWAP. For longs the stop is max(upper band, VWAP), and the mirror for shorts. VWAP uses regular-hours data only. Stops are checked only on the half-hours.
  5. Close every position at 16:00.
  6. Sizing: shares = AUM × min(4, 2% / σ_SPY,14d) / Open, where σ_SPY is the 14-day standard deviation of daily returns. This targets 2% daily volatility with leverage capped at 4x.
  7. Costs: commission $0.0035/share (Interactive Brokers entry tier) plus slippage $0.001/share. The slippage figure came from more than 1,000 live trades on more than $50M notional (mean about $0.001, median $0.0005).
- Results, 2007 to early 2024, SPY (Tables 2–3):

  | Variant | Total return | IRR | Vol | Sharpe | Hit rate | MDD | Alpha | Beta |
  |---|---|---|---|---|---|---|---|---|
  | Opposite-band stop, 100% sizing | 178% | 6.2% | 10.9% | 0.61 | 54% | 21% | 7.1% | −0.05 |
  | Current band + VWAP stop, 100% sizing | 380% | 9.7% | 7.7% | 1.24 | 43% | 12% | 9.9% | −0.03 |
  | Current band + VWAP stop, volatility-targeted sizing | 1,985% | 19.6% | 14.3% | 1.33 | 43% | 25% | 19.6% | −0.07 |
  | SPY buy-and-hold | 227% | 7.2% | 20.2% | 0.45 | 54% | 56% | — | — |

  The best trade was +9.1% and the worst −2.9%. The base model's worst day was −10.33%, with negative skew, before the VWAP stop was added. — [PDF](https://alexandria.unisg.ch/server/api/core/bitstreams/a99aba00-f967-49b3-aceb-f544dc386e0b/content)
- Robustness checks, all from the [PDF](https://alexandria.unisg.ch/server/api/core/bitstreams/a99aba00-f967-49b3-aceb-f544dc386e0b/content):
  - Lookbacks of 5 to 60 days give Sharpe 1.23–1.35 and MDD 21–25%. A 90-day lookback gives Sharpe 1.50, and a band multiplier of 1.5 gives Sharpe 1.55.
  - Sharpe is higher on high-VIX days: about 3.5 when VIX at the open is above 40.
  - The model performs best after NR4 (narrow-range-4) days: average 22 bp per day, t = 5.14, Sharpe 3.2.
- **Futures extension (paper FAQ Q13).** The authors applied "the same rules" to 33 futures markets (21 commodities, 12 equity indices) from Jan 2007 to Sep 2024. — [PDF](https://alexandria.unisg.ch/server/api/core/bitstreams/a99aba00-f967-49b3-aceb-f544dc386e0b/content)
  - Only 2 of the 33 had negative total return. The average Sharpe was 0.60, and a diversified portfolio of all 33 reached Sharpe 1.65.
  - Commodity rows: individual Sharpes range from −0.30 to 1.11, with MDD of 15–59% and hit rates of 36–44%. Skew is positive throughout (0.6–2.8).
  - **The commodity names are replaced by "\*\*\*"**, so the gold row cannot be identified. Named equity rows are S&P 500 (Sharpe 1.32), Nasdaq (1.23), MidCap (0.80) and Russell (0.45).
- FAQ Q12 claims the strategy works on "some well-known ETFs" and liquid stocks from 2018 to Aug 2024, with a diversified portfolio Sharpe above 2. The chart is not in the extracted text, and GLD is not named in the text. — [PDF](https://alexandria.unisg.ch/server/api/core/bitstreams/a99aba00-f967-49b3-aceb-f544dc386e0b/content)
- I found no independent 2024–2025 out-of-sample performance update with numbers. A secondary blog says the authors claim continued OOS performance, without figures. — [search summary](https://quantifiedstrategies.substack.com/p/systematic-intraday-trend-following)

### Inferences
- The rules carry over mechanically to GLD/IAU/GLDM: use 9:30 ET as the open, regular-hours VWAP and a 14-day band. With 21 commodities averaging moderate Sharpe and 19 of 21 apparently positive, gold futures were probably among the positives, but this cannot be confirmed from the masked table.
- The model works best in high-volatility, trending sessions. Gold's macro-announcement days (CPI, NFP, FOMC; see section 5) are natural candidates for strong intraday trends.
- GLD costs per share are similar to SPY's ($0.0035 commission plus about $0.001 slippage), and GLD's price level is comparable, so the cost drag in basis points should be similar. GLDM and IAU have lower prices, so per-share commission is a larger share of notional. Per-share costs favour GLD; IAU and GLDM would need tiered or percentage pricing.

### Gaps
- I found no public gold-specific noise-area backtest, and the paper's gold futures row is anonymised.

---

## 4. VWAP trend, intraday mean reversion (gap fade, short-term RSI) and gold

### Takeaway
VWAP-trend evidence comes from one practitioner paper on QQQ, which reports Sharpe 2.1. Third-party QuantConnect replications reportedly got much weaker results. VWAP works better as a trailing stop inside the noise-area model, where it doubled Sharpe from 0.61 to 1.24. I found no credible published evidence for intraday mean reversion (gap fade, 5-minute RSI) on gold. Indirect evidence points the other way for GLD: its returns have come overnight, while intraday open-to-close returns were roughly flat.

### Cited Findings
- **Zarattini & Aziz, "Volume Weighted Average Price (VWAP): The Holy Grail for Day Trading Systems" [WP].** Go long when price is above VWAP and short when below. The test ran on QQQ and TQQQ from 2 Jan 2018 to 28 Sep 2023.
  - QQQ results: $25k grew to $192,656 net of commissions (+671%), with max drawdown 9.4% and Sharpe 2.1.
  - QQQ buy-and-hold over the same period: +126%, MDD 37%, Sharpe 0.7.
  - — [Concretum page](https://concretumgroup.com/volume-weighted-average-price-vwap-the-holy-grail-for-day-trading-systems/)
- A QuantConnect forum thread titled "Bear Bull Traders' paper on 'The Holy Grail': not so fast" reports far lower results in public replications. I saw no specific figures. — [QuantConnect forum](https://www.quantconnect.com/forum/discussion/16706/bear-bull-traders-039-paper-on-quot-the-holy-grail-quot-not-so-fast/)
- Adding the VWAP trailing stop to the noise-area model raised Sharpe from 0.61 to 1.24 and cut MDD from 21% to 12% (SPY, 2007–2024). — [Beat the Market PDF](https://alexandria.unisg.ch/server/api/core/bitstreams/a99aba00-f967-49b3-aceb-f544dc386e0b/content)
- **GLD overnight vs intraday (QuantifiedStrategies) [Blog].** Close-to-open returned about 11.4% per year (about 0.04% per trade) against about 11.8% for buy-and-hold. Open-to-close was "essentially flat" even though GLD rose more than 976% over the test period, which the author does not date. The author judges the raw overnight edge probably untradable after costs. — [QuantifiedStrategies Substack](https://quantifiedstrategies.substack.com/p/a-quantitative-look-at-the-gold-overnight)
- **Blose, Gondhalekar & Kort (2018), Journal of Economics and Finance [PR].** Overnight returns are significantly positive and day returns significantly negative in COMEX gold front futures and the London-fix spot market. — [Springer](https://link.springer.com/10.1007/s12197-017-9403-0)

### Inferences
- If GLD's open-to-close drift is about zero or negative, a long-biased intraday bot has no free drift to harvest. Edge must come from directional timing (momentum or breakout) or from shorting, not from carrying long exposure. This modestly favours symmetric long/short trend rules over always-long dip-buying.
- I found no evidence base for gap-fade or 5-minute-RSI mean reversion on gold. A bot using them would be relying on untested hypotheses.

### Gaps
- I found no peer-reviewed or reproducible tests of intraday mean reversion (gap fade, short-horizon RSI or Bollinger) on GLD, GC or GDX.
- I could not verify the QuantifiedStrategies GLD test period or costs.

---

## 5. Time-of-day and macro-announcement effects in gold

### Takeaway
Gold's intraday pattern differs by session. Returns tend to be positive in Asian/overnight hours and flat to negative during Western/US day hours. COMEX gold's "day" is conventionally 8:20–13:30 ET, and US 8:30 ET releases (NFP, CPI) are the biggest scheduled volatility events. FOMC moves persist for more than 5 minutes. For a US-hours bot, the useful windows are 8:20–10:00 ET (COMEX open plus data releases plus the US equity open) and announcement days.

### Cited Findings
- **Session definition.** Baltussen et al. define the GC trading day as **08:20–13:30 ET** based on volume plots (COMEX pit hours). — [JFE paper PDF](https://www3.nd.edu/~zda/intramom.pdf)
- **Day vs overnight.** Overnight returns are significantly positive and day returns significantly negative in COMEX front-month gold futures and London-fix spot. — [Blose, Gondhalekar & Kort, J. Economics & Finance 2018 [PR]](https://link.springer.com/10.1007/s12197-017-9403-0)
- **"Hat-shaped" seasonality [Thesis].** Gold appreciates robustly during Eastern (Asian) hours and depreciates for the rest of the day. In years of alleged manipulation, prices dropped around the London fixing times. This is a CBS master's thesis by Donati & Jung and is not peer-reviewed. — [CBS thesis PDF](https://research-api.cbs.dk/ws/portalfiles/portal/59803241/651553_Thesis_Contract_13383.pdf); [CBS record](https://research.cbs.dk/en/studentProjects/gold-price-dynamics-around-the-clock/)
- **London vs New York price discovery.** Hauptfleisch, Putniņš & Lucey (J. Futures Markets) use 1997–2014 intraday London spot and US futures data. The two markets' relative importance shifts during the day, and a NY platform upgrade reduced noise in US price discovery. — [UTS PDF](https://opus.lib.uts.edu.au/bitstream/10453/41414/4/GoldILS%20JFutMkt%20Forthcoming.pdf)
- **Macro announcements.**
  - Cai, Cheung & Wong (2001), "What moves the gold market?", J. Futures Markets 21(3) [PR]. Using 5-minute COMEX gold returns from 1994 to 1997, they find that of 23 US announcements, employment reports, GDP, CPI and personal income have the largest impact. The effect is much smaller for gold than for Treasury futures. — [IDEAS/RePEc](https://ideas.repec.org/a/wly/jfutmk/v21y2001i3p257-278.html)
  - A study of gold, silver and copper futures finds the response to economic news surprises is swift and significant, especially for the 8:30 am releases (nonfarm payrolls, durable goods). — [Mountain Scholar](https://mountainscholar.org/bitstreams/21623442-a01d-45a6-879d-d645e781e52a/download)
  - Awartani, Hussain & Virk (2024), Int. Review of Financial Analysis [PR]. Gold's 5-minute return and volatility are more sensitive to looser than to tighter FOMC surprises, and the price and volatility adjustment continues beyond 5 minutes. — [search-result attribution, MMU repository](https://e-space.mmu.ac.uk/635429). The URL-to-paper mapping came from a search summary and was not fetched.
  - Smales studies COMEX gold around scheduled US announcements at 30-second intervals in a VAR-GARCH framework. — [Curtin PDF](https://espace.curtin.edu.au/bitstream/handle/20.500.11937/28039/227202_227202.pdf?sequence=2)
- **Intraday momentum is stronger on news days.** For SPY, Gao et al. find predictability is stronger on macro-news days, high-volatility days and high-volume days. In Baltussen et al., momentum is larger when the earlier move is big. — [Gao et al. WP](https://c.mql5.com/forextsd/forum/173/intraday_momentum_-_the_first_half-hour_return_predicts_the_last_half-hour_return.pdf); [Baltussen et al.](https://www3.nd.edu/~zda/intramom.pdf)

### Inferences
- The 8:30 ET releases come before GLD's 9:30 open, so GLD's opening gap and first half-hour already contain the news shock. This is exactly the setup where momentum rules (ORB, noise-area breakout) are reported to work best. FOMC (14:00 ET) falls inside GLD hours, and the persistence beyond 5 minutes suggests post-FOMC trend-following is plausible.
- The negative day-session drift suggests a short bias during US hours, or at least no long bias. This is weak evidence and partly comes from a manipulation-era sample.

### Gaps
- I found no peer-reviewed quantification of a "London PM fix (~10:00 ET)" return effect for recent years. After the 2015 move to the electronic LBMA auction, the evidence is sparse.
- I found no source isolating gold returns at 9:30 ET (US equity open) or 15:00–16:00 ET specifically.
- Caminschi's silver-fix study (10–12 bp downward bias around the fix) was mentioned in a search summary, but I did not locate the URL, so it is not cited as fact.

---

## 6. Which looks most promising for a long/short day-trading bot on GLD/GLDM/GDX during US hours?

### Takeaway
The most promising candidate is the Zarattini–Aziz–Barbon noise-area breakout. It trades long and short, with time-of-day bands, a VWAP/band trailing stop, volatility-targeted sizing, half-hourly checks and a flat close. It has the most complete rules, realistic cost modelling, positive results on most commodity futures, and a mechanism (trend continuation on news and high-volatility days) that fits gold's event-driven US-session behaviour. A gold-specific last-half-hour momentum filter has peer-reviewed support in GC but tiny R². Plain ORB and mean reversion lack gold evidence and are fragile after costs.

### Cited Findings
- Noise-area model: SPY Sharpe 1.33 net of $0.0035 + $0.001/share costs (2007–2024); average Sharpe 0.60 across 33 futures including 21 commodities, with 31 of 33 positive (2007–2024). — [Beat the Market PDF](https://alexandria.unisg.ch/server/api/core/bitstreams/a99aba00-f967-49b3-aceb-f544dc386e0b/content)
- GC intraday momentum is significant but small: β = 1.43 (t = 2.98), R² 0.23%, OOS R² 0.18% (1984–2020, 8:20–13:30 ET session). — [Baltussen et al. JFE 2021](https://www3.nd.edu/~zda/intramom.pdf)
- First-half-hour momentum fails for gold when the session is defined globally (2005–2014). — [Gao et al.](https://c.mql5.com/forextsd/forum/173/intraday_momentum_-_the_first_half-hour_return_predicts_the_last_half-hour_return.pdf)
- ORB edge is roughly equal to costs on indices outside the authors' sample. — [MQL5 replication](https://www.mql5.com/en/blogs/post/776235)
- GLD open-to-close drift is about flat, and gold day-session returns are negative. — [QuantifiedStrategies](https://quantifiedstrategies.substack.com/p/a-quantitative-look-at-the-gold-overnight); [Blose et al.](https://link.springer.com/10.1007/s12197-017-9403-0)
- A 2025 arXiv preprint on gold futures (Singha, Aguilera-Toste & Lahiri) reports OOS Sharpe 2.88 and MDD 0.52% net of 0.7 bp costs (2015–2025, walk-forward). It appears to use *daily* data, is not peer-reviewed, and the results look implausibly smooth. I treat it as not relevant to intraday and unreliable. — [arXiv 2511.08571](https://arxiv.org/abs/2511.08571v1)

### Inferences
- **Recommended starting design for GLD:**
  - Noise-area bands with 14-day (or longer, e.g. 60–90 day) lookback, gap-adjusted using the prior 16:00 close.
  - Check signals at :00 and :30 from 10:00 ET.
  - Trailing stop at max/min(band, VWAP). Flatten at 15:55–16:00.
  - Volatility-targeted size capped at 2–4x, or lower for a retail bot.
  - Add filters to test: (a) trade only, or upsize, on CPI/NFP/FOMC days and high-volatility days; (b) the sign of the 8:20–10:00 ET move as a confirmation. Expect a lower Sharpe than SPY: the average commodity Sharpe was 0.60, and gold intraday momentum R² is about 7x smaller than SPY's.
- **GDX:** gold miners behave as equities with gold beta and are more volatile. Equity-style intraday momentum and leveraged-ETF rebalancing flows (GDX has leveraged products NUGT/DUST) might make GDX more amenable to momentum than GLD. This is inference only; I found no study.
- **GLDM/IAU:** same underlying as GLD. Use GLD for signals (deepest liquidity) and execute in whichever has the lowest all-in cost. Per-share commissions penalise low-priced ETFs.
- **Validation must-haves:** realistic spread and slippage. ORB went from a significant gross edge to zero net in the MQL5 replication. Also needed: walk-forward and out-of-sample testing for 2024–2026, and a random-direction benchmark.

### Gaps
- No published, reproducible, after-cost intraday backtest specifically on GLD, GLDM, IAU or GDX was found for any of the models above.
- No post-2024 independent out-of-sample results with numbers were found for the noise-area model.
- Several primary sources (SSRN, ScienceDirect) were inaccessible (403 or paywall). Figures attributed via CXO Advisory or search summaries are secondary.
