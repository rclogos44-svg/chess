# Risk Management and Backtesting Methodology for a Small Gold-ETF Bot (GLD/IAU/GLDM)

Note on the self-computed statistics: several GLD figures below were computed by the researcher on 2026-12-05 from Yahoo Finance daily OHLC data (downloaded with the `yfinance` Python package, 2005-01-03 to 2026-12-04, 5,516 rows). Method: annualized volatility = stdev of daily log close-to-close returns x sqrt(252); ATR(14) = Wilder smoothing of true range, divided by close; gap = open / previous close - 1; "weekend gap" = any open after a gap in calendar days (weekends and holidays). Source for the raw data: [Yahoo Finance GLD history](https://finance.yahoo.com/quote/GLD/history). These are primary calculations, not published figures. Treat them as reproducible but unaudited.

## 1. Gold volatility characteristics (GLD vol, ATR %, gaps, 2024-2026 regime change)

### Takeaway
Before 2025, GLD was a low-volatility asset: about 10-16% annualized, a median ATR(14) of about 0.8-1.2% of price, and overnight gaps above 2% only a few times a year. 2025 and especially 2026 broke that pattern. 2026 realized volatility was about 30% (21-day peak about 58% in February), median ATR was about 2%, there were 37 gaps above 2%, and on 2026-01-30 GLD had its worst day in its history (-10.3%). A bot calibrated on 2015-2024 data would badly undersize risk for 2026.

### Cited Findings
- Long-run average volatility of the USD gold price is 16.3%. The one-month annualized figure hit 54.8% in early February 2026, and the 21 trading days to 10 Feb 2026 were "the most volatile for gold since the panic phase after Lehman's collapse in autumn 2008" — [BullionVault, 10 Feb 2026](https://www.bullionvault.com/gold-news/gold-price-news/gold-silver-volatility-since-1987-021020261)
- World Gold Council: gold's annualized volatility "generally remained between 10% and 18% during most days." In 2026 it rose into "the top fifth percentile of the data series since 1971." Volatility shocks have a half-life of about 1.6 months (AR coefficient 0.65), similar to equities. Gold went from US$5,000 to US$5,500/oz "in just three days" before positions were unwound — [World Gold Council, Apr 2026](https://www.gold.org/goldhub/gold-focus/2026/04/you-asked-we-answered-has-golds-performance-structurally-changed)
- Cboe's gold volatility index (GVZ, implied from GLD options) reached 46.02 the day after gold's intraday record above $5,589 in January 2026 (search-snippet summary; not independently verified) — [Finviz](https://finviz.com/news/292647/gold-etfs-become-ground-zero-as-spot-prices-whipsaw-10-in-hours)
- Spot gold hit an all-time high of US$5,594.82 on 29 Jan 2026 and traded around US$4,567 on 28 Aug 2026 — [StashAway](https://www.stashaway.sg/r/gld-vs-iau-vs-gldm-singapore)
- Self-computed GLD statistics by calendar year ([Yahoo Finance data](https://finance.yahoo.com/quote/GLD/history)):

| Year | Ann. vol | Median ATR14 % | Max ATR14 % | Mean abs gap | 95th pct abs gap | Max abs gap | Gaps >1% | Gaps >2% | Price return |
|---|---|---|---|---|---|---|---|---|---|
| 2017 | 9.9% | 0.84 | 1.14 | 0.39% | 0.98% | 1.47% | 11 | 0 | +11.9% |
| 2018 | 9.7% | 0.78 | 0.97 | 0.36% | 0.96% | 1.46% | 11 | 0 | -3.1% |
| 2019 | 11.6% | 0.80 | 1.38 | 0.38% | 1.01% | 1.97% | 14 | 0 | +17.8% |
| 2020 | 19.5% | 1.32 | 2.84 | 0.64% | 1.63% | 4.92% | 55 | 6 | +23.9% |
| 2021 | 13.7% | 1.05 | 1.53 | 0.51% | 1.45% | 2.39% | 36 | 5 | -6.2% |
| 2022 | 15.3% | 1.16 | 1.66 | 0.52% | 1.42% | 2.86% | 41 | 5 | +0.8% |
| 2023 | 13.4% | 1.03 | 1.41 | 0.41% | 1.15% | 2.10% | 21 | 2 | +11.8% |
| 2024 | 15.0% | 1.15 | 1.51 | 0.54% | 1.32% | 3.06% | 31 | 5 | +27.0% |
| 2025 | 19.9% | 1.22 | 2.21 | 0.71% | 2.06% | 4.12% | 60 | 15 | +61.5% |
| 2026 (to 4 Dec) | 30.5% | 1.98 | 3.76 | 1.13% | 2.94% | 5.98% | 107 | 37 | -12.9% |

- Full-period GLD annualized volatility from 2005 to 2026 is 18.4% (self-computed, same data).
- GLD peaked at a close of $495.90 on 2026-01-29 and fell 10.27% on 2026-01-30, its largest one-day drop since launch. The previous record was -8.78% on 2013-04-15. Other large drops include -6.43% on 2025-10-21. The 2026 intra-year drawdown reached -34.9% (low close $322.87 on 2026-11-20). Intra-year max drawdown was -8.1% in 2024 and -10.1% in 2025 (self-computed, [Yahoo Finance data](https://finance.yahoo.com/quote/GLD/history))
- Largest GLD opening gaps on record: 5.98% (2026-01-30), 5.97% (2026-02-03), 5.52% (2013-04-15), 5.48% (2026-03-19), 5.42% (2016-06-24, Brexit), 4.92% (2020-03-24) (self-computed)
- Weekend/holiday gaps are somewhat larger than weeknight gaps in most years. In 2025 the mean absolute gap was 0.95% after weekends versus 0.64% on weeknights. In 2026 the two were about equal (1.15% vs 1.13%) (self-computed)
- From 2015 to 2026, the overnight (close-to-open) component accounted for roughly 58% of the variance of GLD daily close-to-close log returns. This is because gold trades nearly 24 hours a day in London, Asia and on COMEX while GLD trades only during US hours (self-computed; this is a ratio of variances, not an exact decomposition)
- GLD's adjusted close equals its unadjusted close on every day in the dataset (no distributions), self-computed — consistent with GLD being a grantor trust that pays no dividends (see Q4)

### Inferences
- Because roughly half of GLD's daily variance happens while US markets are closed, a stop-loss order on GLD can only execute at the next US open. Gaps through stops are therefore structural, not rare. In 2026, 95% of gaps were under about 3%, but the worst were about 6%.
- ATR, volatility and gap levels from 2017-2019 (about 0.8% ATR) are roughly 2.5x smaller than those in 2026 (about 2%). Any fixed-percentage stop or fixed-share size tuned on older data would have been stopped out constantly, or carried about 2-3x the intended risk, in 2026. This argues for volatility-normalized sizing and stops (Q2).
- WGC's 1.6-month half-life suggests volatility regimes mean-revert within a quarter. A 20-60 day volatility estimate is a sensible lookback for sizing, rather than multi-year averages.

### Gaps
- No authoritative published series of GLD realized volatility or ATR% by year was found. The table above is the researcher's own calculation and should be re-run by the bot author.
- Hourly-bar statistics (intraday ATR, hourly gap behavior) were not computed. Yahoo limits hourly history to about 730 days.
- The GVZ peak figure comes from a search snippet and was not verified against Cboe data.

## 2. ATR-based stops, volatility-targeted sizing, chandelier/trailing stops

### Takeaway
Size positions so that each trade risks a fixed fraction of equity (0.5-1%) given a stop distance of k x ATR, and/or scale exposure to a target volatility. Academic evidence (Harvey et al. 2018) shows volatility targeting reliably cuts tail events and volatility-of-volatility across assets. For commodities, though, it does not materially improve the Sharpe ratio. Treat it as a risk-control tool, not a return enhancer. No rigorous published backtest of chandelier exits on gold ETFs was found.

### Cited Findings
- Harvey, Hoyle, Korgaonkar, Rattray, Sargaison and Van Hemert, "The Impact of Volatility Targeting" (Journal of Portfolio Management, 2018), studied more than 60 assets with daily data going back as far as 1926. Volatility targeting consistently reduces the likelihood of extreme returns and the volatility of volatility. For equities it raised the Sharpe ratio (about 0.40 to about 0.48-0.51 per a secondary summary). For bonds, currencies and commodities, the effect on Sharpe was negligible. Because risk assets show a negative relation between returns and volatility, volatility scaling effectively adds momentum — [Duke PDF](https://people.duke.edu/~charvey/Research/Published_Papers/P135_The_impact_of.pdf); [Alpha Architect summary](https://alphaarchitect.com/volatility-targeting-improves-risk-adjusted-returns/); [Quantpedia summary](https://quantpedia.com/Blog/Details/the-impact-of-volatility-targeting-on-equities-bonds-commodities-and-currencies)
- In a StockCharts system test of a mean-reversion strategy with a chandelier exit on SPY/QQQ/IJR (not gold), the tighter (22,1) chandelier setting beat a looser one. IJR showed CAR/MDD of 0.86 and 83% win rate — [StockCharts, Arthur Hill 2016](https://articles.stockcharts.com/article/articles-arthurhill-2016-12-systemtrader---testing-a-mean-reverion-system-with-the-chandelier-exit-spy-qqq-ijr---rsi5/)
- Practitioner forum posts recommend a chandelier exit (highest high - 3 x ATR) for gold trends and 2.5-3.5 x ATR(14) trailing multipliers. These are unverified opinions, not test results — [MQL5 forum](https://www.mql5.com/en/forum/512605); [MQL5 forum](https://www.mql5.com/en/forum/509407)
- One practitioner notes that ATR stops have changed greatly in dollar terms because gold went from about $1,800 (2021) to about $4,000+. The same ATR multiple now covers far more dollars — [MQL5 forum](https://www.mql5.com/en/forum/509407)
- Self-computed median GLD ATR(14) was 1.15% (2024), 1.22% (2025) and 1.98% (2026) — see Q1 table ([Yahoo Finance data](https://finance.yahoo.com/quote/GLD/history))

### Inferences
- Worked sizing example, using standard fixed-fractional arithmetic with the Q1 numbers: equity $10,000, risk 0.75% = $75 per trade, stop = 2.5 x ATR. In 2024 (ATR about 1.15%), the stop distance is about 2.9%, so the position is about $2,600 (26% of equity). In 2026 (ATR about 2%), the stop distance is about 5%, so the position is about $1,500 (15% of equity). Fixed-fractional ATR sizing automatically cut exposure about 40% as volatility rose. That is the behavior wanted.
- Add a gap allowance. Since 2026's 95th-percentile gap was about 3% and its maximum about 6%, the realized loss on a gapped stop could exceed the planned 0.75% by roughly the gap size times the position weight. For example, 15% weight x 6% gap = 0.9% extra. A conservative sizing rule is shares = risk$ / (k x ATR + expected worst gap). Alternatively, cap position weight (e.g. at 25-50% of equity) regardless of ATR.
- Volatility targeting for a long-only gold sleeve: weight = target_vol / realized_vol(20-60d), capped at 1.0 (no leverage). With a 10% target, weight would have been about 0.67 in 2024 (15% vol) and about 0.33 in 2026 (30% vol). Harvey et al. suggest this reduces tail losses but should not be expected to raise gold's Sharpe ratio.
- Chandelier stops (highest high since entry - k x ATR) suit trend-following entries. Gold's 2025-2026 path — a +61% year, then a -10% single day, then a -35% drawdown — is exactly where a chandelier locks in trend gains but also gets hit by gaps. Backtests must model fills at the next open when price gaps past the stop.

### Gaps
- No peer-reviewed or reputable practitioner study was found that specifically backtests ATR or chandelier stops on GLD/gold. The bot author must test parameter ranges (e.g. k in 2-4, ATR length 10-22) themselves and check robustness (Q4).
- Hoyle and Shephard's formal conditions for when volatility scaling improves Sharpe were not reviewed.

## 3. Maximum drawdown controls, daily loss limits, kill switches

### Takeaway
There is no authoritative standard for retail bots. Practitioner consensus is layered controls: per-trade stops, a daily loss limit (often 2-3% of equity), a max-drawdown circuit breaker (often 10-20% from the equity peak), and a consecutive-loss breaker. Each should halt trading (cancel orders, go flat or reduce-only) and require a manual restart, ideally backed by a broker-side limit that works even if the bot crashes.

### Cited Findings
- Per-trade stop-losses don't cap a day's or week's losses, so separate session and cumulative circuit breakers are needed. Alerts should fire and a reason code should be logged whenever a limit trips — [ForexHustler](https://forexhustler.com/risk-management-no-code-trading-bots-position-sizing-max-loss-kill-switches)
- Example kill rule: halt when realized plus unrealized P&L falls below equity x risk% (e.g. about $1,000 on $50,000 at 2%). When layers conflict, the most severe action wins — [NexusFi automated risk controls](https://nexusfi.com/a/automation/automated-risk-controls)
- A kill switch that depends on the same connection it needs to close won't work. Use independent layers, with a broker-side daily loss limit as a last-resort safeguard — [NexusFi emergency protocols](https://nexusfi.com/a/automation/automated-trading-emergency-protocols)
- Example open-source configuration: 10% max drawdown, 3% max daily loss, and a dead-man switch that halts after 48 hours without human oversight. The kill switch cancels open orders and requires a deliberate human restart — [Alpha Oracle docs, risk management](https://ben-ripley.github.io/alpha-oracle/user-guide/concepts/risk-management.html); [Alpha Oracle dashboard](https://ben-ripley.github.io/alpha-oracle/user-guide/dashboard/risk.html)
- A breaker that only shrinks position size isn't a kill switch — [HackerNoon](https://hackernoon.com/your-trading-bot-needs-limits-before-it-needs-an-edge)
- Some tools switch to "reduce-only" (closing positions but opening none) until manually re-enabled — [Landingnet docs](https://landingnet.gitbook.io/doc/documentation/copy-trading/risks-and-safety)
- Don't raise the limit mid-day, and don't reset it to chase losses. A daily limit covers the whole session, not one position — [TradeZero](https://tradezero.com/blog/the-drawdown-circuit-breaker-building-a-quantitative-trading-halt-plan)
- Pause after N consecutive losses as well as at the daily cap — [DEV Community](https://dev.to/qcautomation/how-i-added-a-circuit-breaker-to-my-ai-trading-bot-and-why-every-algo-needs-one-4p95)

### Inferences
- Calibrate limits to gold's actual behavior. GLD's worst day was -10.3% (2026-01-30) and its 2026 drawdown was -35% (Q1). A 2-3% daily equity loss limit only binds if the position is large. With 15-25% weights it would almost never trip. A max-drawdown breaker of about 10-15% of equity, measured from the peak, combined with ATR sizing, is the meaningful control.
- For a daily-bar bot, a daily loss limit mainly protects against bugs (e.g. duplicate orders, runaway loops) rather than market moves. Order-count and position-size sanity checks (max shares, max notional, max orders per day) are equally important kill-switch triggers.
- Because GLD gaps occur at the open, a daily loss limit can be breached at 9:30 ET before any logic runs. The control should then go flat or reduce-only, not simply block new entries.
- Specific percentages in these sources are illustrative, and the sources are vendor or hobbyist blogs, not standards.

### Gaps
- No academic or regulator source specifying retail-bot loss-limit levels was found. The FINRA/SEC market-access rule (15c3-5) applies to brokers, not retail clients, and was not researched.

## 4. Backtesting pitfalls and remedies

### Takeaway
The main danger for a small bot is overfitting from trying many parameter combinations on one short, regime-dependent series. Remedies: count your trials and deflate the Sharpe ratio (Bailey & Lopez de Prado), estimate the probability of backtest overfitting (CSCV), use walk-forward or out-of-sample periods that include 2026's regime, check that neighboring parameters work too, and apply haircuts. For GLD specifically: survivorship bias is not an issue for a single, still-listed ETF; adjusted and unadjusted prices are identical (no distributions); expense drag is already embedded in the ETF price; but gaps through stops and fill assumptions are material.

### Cited Findings
- The Deflated Sharpe Ratio (Bailey & Lopez de Prado, Journal of Portfolio Management, 2014) corrects for two leading sources of performance inflation: selection bias under multiple testing, and non-normally distributed returns. It adjusts the significance threshold for the number of trials, skewness and kurtosis — [SSRN 2460551](https://papers.ssrn.com/abstract=2460551); [Wikipedia: Deflated Sharpe ratio](https://en.wikipedia.org/wiki/Deflated_Sharpe_ratio)
- The Probability of Backtest Overfitting (Bailey, Borwein, Lopez de Prado & Zhu) estimates the probability that the best in-sample configuration underperforms out-of-sample, using combinatorially symmetric cross-validation (CSCV). It was published in the Journal of Computational Finance 20(4), 2017 — [SSRN 2326253](https://papers.ssrn.com/abstract=2326253)
- An analyst who runs many simulation trials and reports only the one with the maximum Sharpe ratio overstates performance. The expected maximum Sharpe across many trials exceeds the expected Sharpe of a random trial — [Bailey & Lopez de Prado, Significance (RSS)](https://academic.oup.com/jrssig/article/18/6/22/7038278)
- Harvey & Liu, "Backtesting": the common 50% Sharpe haircut is only a rule of thumb. Haircuts are nonlinear. With an annualized Sharpe below 0.4, the haircut is "almost always more than and sometimes much larger than 50%." Above a Sharpe of 1.0, it is "at most 25%." Marginal strategies are heavily penalized because they are likely false discoveries — [Harvey & Liu, Backtesting (Duke PDF)](https://people.duke.edu/~charvey/Research/Published_Papers/P120_Backtesting.PDF)
- Expense ratios: GLD 0.40%, IAU 0.25%, GLDM 0.10%. Sources say all three track spot gold almost identically before expenses. GLD has the deepest liquidity and listed options. GLDM had no listed options at the time of writing — [StashAway](https://www.stashaway.sg/r/gld-vs-iau-vs-gldm-singapore); [ETF.com](https://www.etf.com/sections/data-dive/gld-vs-gldm-vs-iau-spot-gold-price-best-etf)
- GLD adjusted close = close on every day from 2005 to 2026 (self-computed from [Yahoo Finance data](https://finance.yahoo.com/quote/GLD/history))
- Paper/simulated fills ignore market impact, latency slippage, queue position, price improvement, regulatory fees and dividends (see Q6) — [Alpaca docs](https://docs.alpaca.markets/docs/trading/paper-trading/)

### Inferences
- Look-ahead bias: compute signals on bar t's close, and fill at bar t+1's open (or later), never at t's close using t's close data. Also lag ATR/volatility estimates by one bar. Using daily high/low to trigger intraday stops is fine, but a stop that would have triggered on a gap must fill at the open, not at the stop price.
- Survivorship bias: irrelevant for trading GLD/IAU/GLDM themselves (all still listed). It matters only if the strategy selects from a universe of gold miners or ETFs, some of which delisted.
- Adjusted vs unadjusted: for these grantor trusts there are no distributions, so it makes no difference. Do check for share splits — e.g. IAU had a reverse split in 2021, per general knowledge, which was not verified in this research. Using split-adjusted data for signals is fine, but the backtest's share count and commission math should match.
- Expense drag and tracking error: the ETF's market price already reflects the fee, because the trust sells gold to pay expenses. So a backtest on ETF prices needs no separate fee adjustment. A backtest on spot or futures data, however, should subtract about 0.10-0.40% per year and must not be compared directly with ETF fills. For a strategy that is in the market only part of the time, the expense drag is proportionally smaller.
- Slippage and commissions: GLD, IAU and GLDM trade commission-free at most US retail brokers. For a slow bot, a sensible assumption is half the bid-ask spread plus 1-2 bps per side, stressed at 2-5x. Gap fills dominate cost far more than spread does (Q1: 2026 mean absolute gap 1.13%).
- Walk-forward and robustness: given the 2025-2026 regime break, include 2026 as an out-of-sample stress period. Require performance to hold across a neighborhood of parameters (e.g. ATR multiples 2-4) rather than a single peak. Record the total number of variants tried so the DSR can be computed.
- Benchmark: compare against buy-and-hold of the same ETF (GLDM if the bot trades GLDM), over the same dates, using the same cost model. Compare CAGR, volatility, Sharpe, max drawdown and time in market. A timing strategy on gold must beat a volatility-matched buy-and-hold (e.g. buy-and-hold at a fixed weight with the same volatility), not just raw buy-and-hold. 2025 buy-and-hold made +61.5% in GLD, a very high bar.

### Gaps
- No authoritative source quantifying GLD/IAU/GLDM tracking difference versus spot (e.g. the LBMA PM fix) for 2024-2026 was retrieved. Issuer fact sheets (ssga.com, ishares.com) should be checked.
- No primary data on typical GLD/IAU/GLDM bid-ask spreads was retrieved.
- QuantStart and Robot Wealth articles on walk-forward analysis were not fetched within the tool budget. The walk-forward guidance above is general practice, not cited.

## 5. Python backtesting tools (2026 status) and benchmarking against buy-and-hold GLD

### Takeaway
As of December 2026, vectorbt (open-source v1.2.2, released 2026-11-28) and backtesting.py (v0.6.6, released 2026-07-22) are actively released on PyPI. Backtrader's last PyPI release was 1.9.78.123 in April 2023, and secondary sources describe its development as stalled. For a single-ETF daily or hourly bot, plain pandas or backtesting.py is sufficient and most transparent. vectorbt is best for parameter sweeps and robustness grids. Backtrader remains usable but is effectively unmaintained.

### Cited Findings
- PyPI latest releases (queried 2026-12-05 via the PyPI JSON API): vectorbt 1.2.2 (2026-11-28); backtesting (backtesting.py) 0.6.6 (2026-07-22); backtrader 1.9.78.123 (2023-04-19) — [PyPI vectorbt](https://pypi.org/project/vectorbt/); [PyPI backtesting](https://pypi.org/project/backtesting/); [PyPI backtrader](https://pypi.org/project/backtrader/)
- Snyk rated vectorbt "sustainable," with about 6,000 GitHub stars and 20 contributors — [Snyk](https://security.snyk.io/package/pip/vectorbt)
- vectorbt's open-source edition is described as being in maintenance mode, with the commercial VectorBT PRO under active development — [TradeSight comparison 2026](https://rmbell09-lang.github.io/tradesight/blog/python-backtesting-libraries-2026.html)
- Backtrader's development is described as "mostly stalled" (2026 comparison) and as having seen minimal activity since 2020. Its strength is event-driven realism and built-in live-trading broker integrations — [TradeSight](https://rmbell09-lang.github.io/tradesight/blog/python-backtesting-libraries-2026.html); [ForexTester](https://forextester.com/blog/backtrader-alternatives/)
- A secondary comparison: "VectorBT wins on speed, Backtrader wins on realism, and Backtesting.py wins on simplicity." In one author's test of the same strategy, Backtrader and vectorbt agreed to the cent and Backtesting.py landed within $45 — [Python in Plain English](https://python.plainenglish.io/backtrader-vs-vectorbt-vs-backtesting-py-i-ran-the-same-strategy-on-10-years-of-data-dbfce572f0da)

### Inferences
- Recommended stack for this bot: a small pandas event loop (signals on close, fill next open, with explicit gap-through-stop handling and a cost model) as the source of truth, cross-checked with backtesting.py for the single-strategy case and vectorbt for parameter-grid and robustness heatmaps. Avoid building new work on Backtrader given no release since 2023.
- backtesting.py is single-asset and bar-based. Hourly bars are supported if supplied. Check how it fills stop orders on gaps (it may fill at the open when the bar opens beyond the stop), and verify this against a hand-calculated trade.
- Benchmark implementation: run buy-and-hold of the traded ETF through the same engine and cost model. Report excess return, Sharpe difference, max drawdown, Calmar ratio, exposure-adjusted return, and the information ratio versus buy-and-hold.

### Gaps
- GitHub repository activity (commits and issues) could not be checked directly; GitHub API access was not available in this session. Maintenance status is based on PyPI release dates plus secondary sources.
- Other candidates (zipline-reloaded, NautilusTrader, bt, Lean/QuantConnect) were not assessed.

## 6. How long to paper trade, and why paper fills differ from live fills

### Takeaway
There is no fixed duration. Statistical confidence depends on the Sharpe ratio. Using Bailey & Lopez de Prado's Minimum Track Record Length under normal returns, about 2.7 years of daily returns are needed to be 95% confident a true Sharpe of 1.0 exceeds zero, and about 11 years for a Sharpe of 0.5. Paper trading therefore cannot statistically validate edge in a practical timeframe. It mainly validates execution, plumbing and risk controls. Alpaca's paper engine fills at NBBO and ignores impact, latency slippage, queue position and price improvement, so paper results tend to be optimistic for marketable orders and unrealistic for limit orders.

### Cited Findings
- Minimum Track Record Length answers: "How long should a track record be in order to have a p-level statistical confidence that its Sharpe ratio is above a given threshold?" — [PerformanceAnalytics MinTrackRecord docs](https://rdrr.io/cran/PerformanceAnalytics/man/MinTrackRecord.html)
- A fixed duration cannot be stated for any trading strategy, because the required length depends on the strategy's performance itself — [Benhamou et al., "Testing Sharpe ratio: luck or skill?" (arXiv 1905.08042)](https://arxiv.org/pdf/1905.08042)
- Illustrative MinTRL, computed by the researcher with the Bailey/Lopez de Prado formula MinTRL = 1 + (1 - skew x SR + (kurt - 1)/4 x SR^2)(z/SR)^2, assuming normal returns, a 95% one-sided test and benchmark SR = 0, with daily SR = annual SR / sqrt(252): annual SR 0.5 → about 2,728 trading days (about 10.8 years); SR 1.0 → about 683 days (about 2.7 years); SR 1.5 → about 304 days (about 1.2 years). Fat tails and negative skew lengthen these — formula per [SSRN 2460551](https://papers.ssrn.com/abstract=2460551) / [PerformanceAnalytics](https://rdrr.io/cran/PerformanceAnalytics/man/MinTrackRecord.html)
- Alpaca paper trading: "all orders submitted in paper trading will be matched against the best available current market price (NBBO)." Orders are filled only when marketable. Order size is not checked against liquidity. Eligible orders receive partial fills of random size 10% of the time. Paper trading does not account for market impact, information leakage, price slippage due to latency, order queue position, price improvement, regulatory fees, or dividends — [Alpaca Paper Trading docs](https://docs.alpaca.markets/docs/trading/paper-trading/)
- Alpaca staff say paper buys fill at the ask and sells at the bid, while live orders sometimes fill a bit better (price improvement). Users have reported paper limit orders filling 50-260 seconds after price crossed. OPG/CLS orders in paper fill at the quote like market orders, not at the opening or closing auction prices as they would live — [Alpaca forum: slippage paper vs real](https://forum.alpaca.markets/t/slippage-paper-trading-vs-real-trading/2801); [Alpaca forum: fill delays](https://forum.alpaca.markets/t/paper-trading-fill-delays-of-50-260-seconds-limit-orders-filled-minutes-after-price-crossed/18223); [Alpaca support](https://alpaca.markets/support/difference-paper-live-trading)

### Inferences
- Practical plan for a slow daily or hourly GLD bot: paper trade for at least about 3 months or about 30+ round trips (whichever is longer). The goal is not to prove edge but to confirm that live signals match the backtest signals bar by bar, fills match model assumptions, risk limits fire correctly, and there are no operational bugs. Then go live with small size and compare live fills against simultaneous paper/backtest fills.
- Track "implementation shortfall" per trade (fill price versus signal-bar reference price) in paper and live. Any persistent gap versus the backtest cost assumption should feed back into the backtest.
- Because GLD's NBBO is tight and these ETFs are very liquid, paper-versus-live differences for small market orders should be small. The larger risk is limit and stop-order logic (queue position, gap fills, OPG/CLS auction behavior), which paper mis-models.
- Judge paper results against the DSR- and haircut-adjusted backtest Sharpe, not the raw backtest Sharpe. A few months of paper results consistent with a modest Sharpe is the expected outcome, not a disappointment.

### Gaps
- The Benhamou et al. reference tables giving the number of trades needed for significance at given Sharpe levels could not be accessed.
- No published study comparing paper and live fills specifically for gold ETFs was found.
- Interactive Brokers' paper-trading fill model was not researched.
